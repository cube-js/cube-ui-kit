import { FORM_BACKEND } from '../backend';

import { rulesSignature, runRules } from './validation';
import {
  createValueSnapshotter,
  defineValue,
  formValueEqual,
  freezeContainer,
  getFieldKey,
  hasPath,
  isEmptyFormValue,
  isPlainObject,
  normalizePath,
  pathValueChanged,
  readonlySet,
  readPath,
  sameMembers,
  writePath,
} from './values';

import type { FormValues } from './read-types';
import type {
  CallbackBinding,
  FormCallbacks,
  FormChange,
  FormStore,
  FormStoreOptions,
  RegistrationOptions,
  RegistrationToken,
  SetValueOptions,
  StoreFieldState,
  StoreFieldValidationResult,
  StoreFormState,
  StoreSubmitResult,
  StoreValidationResult,
  SubmissionToken,
  ValidationToken,
} from './types';
import type { FormPath } from './values';

interface PreparedRegistration<ErrorValue> extends Omit<
  RegistrationOptions<ErrorValue>,
  'dependsOn'
> {
  readonly dependsOn?: readonly (readonly string[])[];
}

interface Registration<ErrorValue> {
  options: PreparedRegistration<ErrorValue>;
  signature: string;
  order: number;
  defaultConsidered: boolean;
}

interface FieldRecord<ErrorValue> {
  name: string;
  path: readonly string[];
  /** Defaults create aggregate metadata; explicit commands/fields own guards. */
  explicit: boolean;
  registrations: Set<Registration<ErrorValue>>;
  owner?: Registration<ErrorValue>;
  fieldDefault?: { value: unknown };
  touched: boolean;
  /** A user write changed it; a blur, `touch()` or a programmatic set never does. */
  edited: boolean;
  /** Counts user writes, so a submit can tell one that came after its payload. */
  userWrites: number;
  errors: readonly ErrorValue[];
  /**
   * Errors cleared for a delayed revalidation; they still count as shown, like
   * kept errors, until a run settles or the errors are cleared for good.
   */
  errorsHidden?: boolean;
  status: StoreFieldState['status'];
  validationRevision: number;
  validation?: AbortController;
  reads?: Map<string, readonly string[]>;
  readsAll?: boolean;
}

const EMPTY_ERRORS = Object.freeze([]);
const EMPTY_OBJECT = Object.freeze({});
const EMPTY_FIELDS = Object.freeze(Object.create(null)) as Readonly<
  Record<string, never>
>;

function related(a: readonly string[], b: readonly string[]): boolean {
  return a
    .slice(0, Math.min(a.length, b.length))
    .every((key, index) => key === b[index]);
}

function sameDependencies(
  a: readonly unknown[] = [],
  b: readonly unknown[] = [],
) {
  return (
    a.length === b.length &&
    a.every((value, index) => Object.is(value, b[index]))
  );
}

function samePaths(
  a: readonly (readonly string[])[] = [],
  b: readonly (readonly string[])[] = [],
) {
  return (
    a.length === b.length &&
    a.every((path, index) => sameDependencies(path, b[index]))
  );
}

interface ActivePath {
  terminal: boolean;
  children: Map<string, ActivePath>;
}

/** Only traverse path ancestors; a field's value (even cyclic data) is a leaf. */
function projectActive(
  value: unknown,
  path: ActivePath,
  previous: unknown,
): unknown {
  if (path.terminal) return value;
  const result: Record<string, unknown> | unknown[] = Array.isArray(value)
    ? []
    : {};
  if (isPlainObject(value) || Array.isArray(value)) {
    for (const [key, child] of path.children) {
      if (!Object.hasOwn(value, key)) continue;
      defineValue(
        result,
        key,
        projectActive(
          Reflect.get(value, key),
          child,
          readPath(previous, [key]),
        ),
      );
    }
  }
  return formValueEqual(result, previous) ? previous : freezeContainer(result);
}

/**
 * Framework-neutral store, registration ownership, and async pipelines.
 * Not exported from the package; React receives the public command facade.
 */
export function createFormStore<
  T extends object = Record<string, unknown>,
  ErrorValue = unknown,
>(
  inputOptions: FormStoreOptions<T, ErrorValue> = {},
): FormStore<T, ErrorValue> {
  const options = { ...inputOptions };
  const ownValue = createValueSnapshotter();
  const records = new Map<string, FieldRecord<ErrorValue>>();
  // Subscription identity belongs to the registration, not to the callback.
  const listeners = new Set<{ notify: () => void }>();
  let values: object = ownValue(options.defaultValues ?? {});
  let defaults = values;
  let submitError: unknown;
  let submission: AbortController | undefined;
  let binding:
    | { callbacks: FormCallbacks<T, ErrorValue>; onSubmitted?: () => void }
    | undefined;
  let order = 0;
  let depth = 0;
  let notifying = false;
  let disposed = false;
  let pending = false;
  let changes: FormChange[] = [];
  const cancellations = new Set<AbortController>();

  let state: StoreFormState<T, ErrorValue> = Object.freeze({
    values: values as FormValues<T>,
    defaultValues: defaults as FormValues<T>,
    activeValues: EMPTY_OBJECT as FormValues<T>,
    fields: EMPTY_FIELDS,
    dirtyFields: readonlySet<string>([]),
    touchedFields: readonlySet<string>([]),
    isDirty: false,
    isTouched: false,
    isValid: false,
    isInvalid: false,
    isValidating: false,
    isSubmitting: false,
    canReset: false,
    submitError: undefined,
    revision: 0,
  });

  function assertLive() {
    if (disposed) throw new Error('Cannot use a disposed form store.');
  }

  function report(error: unknown) {
    try {
      if (options.onListenerError) options.onListenerError(error);
      else console.error('[form-store] Listener failed', error);
    } catch (reportError) {
      // An error reporter must not break delivery to the remaining listeners.
      console.error('[form-store] Error reporter failed', reportError);
    }
  }

  function developmentError(message: string) {
    if (process.env.NODE_ENV === 'production') return;
    try {
      if (options.onDevelopmentError) options.onDevelopmentError(message);
      else console.error(`[form-store] ${message}`);
    } catch (error) {
      report(error);
    }
  }

  function ensure(path: FormPath, explicit = true): FieldRecord<ErrorValue> {
    const normalized = normalizePath(path);
    const name = getFieldKey(normalized);
    let record = records.get(name);
    if (!record) {
      record = {
        name,
        path: normalized,
        explicit,
        registrations: new Set(),
        touched: false,
        edited: false,
        userWrites: 0,
        errors: EMPTY_ERRORS,
        status: 'unvalidated',
        validationRevision: 0,
      };
      records.set(name, record);
    }
    record.explicit ||= explicit;
    return record;
  }

  function dirty(record: FieldRecord<ErrorValue>): boolean {
    return (
      hasPath(values, record.path) &&
      !(record.owner?.options.isEqual ?? formValueEqual)(
        readPath(values, record.path),
        readPath(defaults, record.path),
      )
    );
  }

  /**
   * Whether the field takes part in validation: it is registered and one of
   * its inputs can be edited. The user can't fix a field that is only disabled
   * or read-only, so it starts no run of its own and leaves `isValid` and
   * `isInvalid`, as HTML bars such a control from validation. Its value and
   * state stay, a run already in flight settles (`checking`), and the field
   * counts again once an input can edit it.
   */
  function validates(record: FieldRecord<ErrorValue>): boolean {
    for (const registration of record.registrations) {
      if (registration.options.editable !== false) return true;
    }
    return false;
  }

  /**
   * Whether the field has a run in flight. It settles and counts, editable or
   * not, so it keeps `isValidating` set and a submit made meanwhile checks the
   * field: a form made read-only while it validates neither toggles itself
   * nor submits unchecked.
   */
  function checking(record: FieldRecord<ErrorValue>): boolean {
    return !!record.registrations.size && record.status === 'validating';
  }

  /** Typed into and cleared over an empty default: dirty, but nothing to lose. */
  function emptiedEmpty(record: FieldRecord<ErrorValue>): boolean {
    return (
      isEmptyFormValue(readPath(values, record.path)) &&
      isEmptyFormValue(readPath(defaults, record.path))
    );
  }

  function invalidate(record: FieldRecord<ErrorValue>, keepErrors = false) {
    const controller = record.validation;
    record.validation = undefined;
    record.reads = undefined;
    record.readsAll = false;
    record.validationRevision++;
    record.status = 'unvalidated';
    if (!keepErrors) {
      record.errors = EMPTY_ERRORS;
      record.errorsHidden = false;
    }
    // Abort handlers are user code. Deliver them after the complete snapshot
    // publishes, so they cannot interleave writes with the command cancelling
    // them (or resurrect a token that command later overwrites).
    if (controller) cancellations.add(controller);
  }

  /**
   * Invalidates a field whose registration changed (a mount, the owner
   * leaving, an ownership change) but keeps the errors it shows, and the
   * `invalid` status with them: a server error set with `setFieldErrors`
   * before the field mounted, or the errors it had before a remount, stay
   * until an edit or a validation replaces them. Errors under a validation
   * this aborts are dropped, since that validation was replacing them.
   */
  function invalidateKeepingErrors(record: FieldRecord<ErrorValue>) {
    const wasInvalid = record.status === 'invalid';
    invalidate(record, !record.validation);
    if (wasInvalid && record.errors.length) record.status = 'invalid';
  }

  function cancelPending() {
    for (const controller of Array.from(cancellations)) {
      cancellations.delete(controller);
      controller.abort();
    }
  }

  function dependencyChanged(
    record: FieldRecord<ErrorValue>,
    previous: object,
  ) {
    return (
      record.owner?.options.dependsOn?.some((path) =>
        pathValueChanged(previous, values, path),
      ) ?? false
    );
  }

  function validationReadChanged(
    record: FieldRecord<ErrorValue>,
    previous: object,
  ) {
    if (!record.validation) return false;
    if (record.readsAll && previous !== values) return true;
    for (const path of record.reads?.values() ?? []) {
      if (pathValueChanged(previous, values, path)) return true;
    }
    return false;
  }

  function invalidateRelated(
    path: readonly string[],
    previous: object,
    config?: SetValueOptions,
    keepErrors = false,
  ) {
    for (const record of records.values()) {
      const dependency = dependencyChanged(record, previous);
      const fieldChanged =
        related(path, record.path) ||
        pathValueChanged(previous, values, record.path);
      const showsErrors = !!record.errors.length || !!record.errorsHidden;
      if (
        fieldChanged ||
        dependency ||
        validationReadChanged(record, previous)
      ) {
        const revalidate =
          (fieldChanged || dependency) &&
          !!config &&
          validates(record) &&
          (config.validate === 'always' ||
            (config.validate !== 'never' &&
              (record.owner?.options.validateTrigger === 'onChange' ||
                showsErrors ||
                (dependency && record.status !== 'unvalidated'))));
        // An immediate run replaces the errors it keeps; a delayed one would
        // show them for a value the user already replaced, so they hide until
        // it settles.
        const delayed = revalidate && !!record.owner?.options.validationDelay;
        if (keepErrors) invalidateKeepingErrors(record);
        else invalidate(record, revalidate && !delayed);
        if (delayed && showsErrors) record.errorsHidden = true;
        if (revalidate) void validateRecord(record, false);
      }
    }
  }

  function activeValues(): object {
    const tree: ActivePath = { terminal: false, children: new Map() };
    // A registered parent includes its complete object, including inactive
    // descendants. Register only the leaves to submit only those leaves.
    for (const record of records.values()) {
      if (!record.registrations.size || !hasPath(values, record.path)) continue;
      let node = tree;
      for (const key of record.path) {
        let child = node.children.get(key);
        if (!child) {
          child = { terminal: false, children: new Map() };
          node.children.set(key, child);
        }
        node = child;
      }
      node.terminal = true;
    }
    return projectActive(values, tree, state.activeValues) as object;
  }

  function buildSnapshot(): StoreFormState<T, ErrorValue> {
    const fields: Record<string, StoreFieldState<ErrorValue>> = Object.create(
      null,
    );
    const dirtyNames = new Set<string>();
    const touchedNames = new Set<string>();
    let activeCount = 0;
    let validatedCount = 0;
    let validCount = 0;
    let invalid = false;
    let validating = false;
    let resettable = submitError != null;
    for (const record of records.values()) {
      const field: StoreFieldState<ErrorValue> = {
        name: record.name,
        value: readPath(values, record.path),
        defaultValue: readPath(defaults, record.path),
        errors: record.errors,
        status: record.status,
        touched: record.touched,
        dirty: dirty(record),
        active: record.registrations.size > 0,
        registrationCount: record.registrations.size,
        validationRevision: record.validationRevision,
      };
      const previous = state.fields[record.name];
      Object.defineProperty(fields, record.name, {
        value: formValueEqual(field, previous)
          ? previous
          : Object.freeze(field),
        enumerable: true,
      });
      if (field.active) activeCount++;
      validating ||= checking(record);
      if (field.dirty) dirtyNames.add(record.name);
      if (field.touched) touchedNames.add(record.name);
      resettable ||=
        field.dirty ||
        field.touched ||
        !!field.errors.length ||
        field.status !== 'unvalidated';
      if (validates(record)) {
        validatedCount++;
        if (field.status === 'valid') validCount++;
        invalid ||= field.status === 'invalid';
      }
    }
    const next: StoreFormState<T, ErrorValue> = {
      values: values as FormValues<T>,
      defaultValues: defaults as FormValues<T>,
      activeValues: activeValues() as FormValues<T>,
      fields: formValueEqual(fields, state.fields)
        ? state.fields
        : Object.freeze(fields),
      dirtyFields: sameMembers(dirtyNames, state.dirtyFields)
        ? state.dirtyFields
        : readonlySet(dirtyNames),
      touchedFields: sameMembers(touchedNames, state.touchedFields)
        ? state.touchedFields
        : readonlySet(touchedNames),
      isDirty: dirtyNames.size > 0,
      isTouched: touchedNames.size > 0,
      // A form with no active fields is invalid; one whose fields no input can
      // edit is valid, as HTML's `checkValidity()` with every control barred.
      isValid: activeCount > 0 && validCount === validatedCount,
      isInvalid: invalid,
      isValidating: validating,
      isSubmitting: !!submission,
      canReset: !submission && resettable,
      submitError,
      revision: state.revision,
    };
    if (formValueEqual(next, state)) return state;
    return Object.freeze({ ...next, revision: state.revision + 1 });
  }

  function flush() {
    if (depth || notifying || disposed) return;
    notifying = true;
    try {
      while ((pending || cancellations.size) && !disposed) {
        pending = false;
        const events = changes;
        changes = [];
        const previous = state;
        state = buildSnapshot();
        const published = state;
        if (state !== previous) {
          for (const listener of Array.from(listeners)) {
            if (!listeners.has(listener)) continue;
            try {
              listener.notify();
            } catch (error) {
              report(error);
            }
          }
        }
        if (events.length && !disposed && resolveCallbacks().onValuesChange) {
          // One callback per transaction; names are unioned, user source wins,
          // and the final command supplies the transaction's kind.
          const change: FormChange = Object.freeze({
            names: Object.freeze(
              Array.from(new Set(events.flatMap((event) => event.names))),
            ),
            source: events.some((event) => event.source === 'user')
              ? 'user'
              : 'program',
            kind: events[events.length - 1].kind,
          });
          try {
            const result = resolveCallbacks().onValuesChange?.(
              published.values,
              change,
            );
            if (result) Promise.resolve(result).catch(report);
          } catch (error) {
            report(error);
          }
        }
        cancelPending();
      }
    } finally {
      notifying = false;
    }
  }

  function batch(fn: () => void) {
    assertLive();
    depth++;
    try {
      fn();
    } finally {
      depth--;
      pending = true;
      flush();
    }
  }

  function event(
    names: string[],
    kind: FormChange['kind'],
    source: FormChange['source'] = 'program',
  ) {
    if (names.length) changes.push({ names, kind, source });
  }

  function write(
    path: FormPath,
    value: unknown,
    config: SetValueOptions = {},
  ): boolean {
    const normalized = normalizePath(path);
    const previous = values;
    const next = writePath(values, normalized, ownValue(value));
    const record = ensure(normalized);
    const changed = next !== values;
    if (changed) {
      values = next;
      invalidateRelated(record.path, previous, config);
    }
    if (config.touch ?? config.source === 'user') record.touched = true;
    if (config.source === 'user') {
      record.edited = true;
      record.userWrites++;
    }
    if (changed && (config.notify ?? config.source === 'user')) {
      event([record.name], 'set', config.source);
    }
    return changed;
  }

  function setValue(path: FormPath, value: unknown, config?: SetValueOptions) {
    // Validate paths before entering a transaction (no partial invalid writes).
    const normalized = normalizePath(path);
    const prepared = { ...config };
    batch(() => {
      write(normalized, value, prepared);
    });
  }

  function setValues(next: Partial<T>, config?: SetValueOptions) {
    assertLive();
    const prepared = { ...config };
    const entries = Object.entries(next).map(
      ([name, value]) => [normalizePath(name), ownValue(value)] as const,
    );
    // Copying input or an invalid array-length write can throw. Check every
    // value/path before the first write, including when inside an outer batch.
    let checked = values;
    for (const [path, value] of entries)
      checked = writePath(checked, path, value);
    batch(() => {
      for (const [path, value] of entries) write(path, value, prepared);
    });
  }

  function prepareRegistration(
    path: FormPath,
    config: RegistrationOptions<ErrorValue>,
  ): PreparedRegistration<ErrorValue> {
    const prepared = {
      ...config,
      deps: config.deps ? Object.freeze([...config.deps]) : undefined,
      dependsOn: config.dependsOn?.map((dependency) =>
        Object.freeze(normalizePath(dependency)),
      ),
      rules: config.rules?.map((rule) =>
        Object.freeze({
          ...rule,
          ...(rule.enum ? { enum: Object.freeze([...rule.enum]) } : {}),
        }),
      ),
    };
    if (Object.hasOwn(prepared, 'defaultValue')) {
      prepared.defaultValue = ownValue(prepared.defaultValue);
      const normalized = normalizePath(path);
      if (!hasPath(values, normalized) && !hasPath(defaults, normalized)) {
        writePath(values, normalized, prepared.defaultValue);
        writePath(defaults, normalized, prepared.defaultValue);
      }
    }
    return prepared;
  }

  function seed(
    record: FieldRecord<ErrorValue>,
    registration: Registration<ErrorValue>,
  ) {
    if (
      registration.defaultConsidered ||
      !Object.hasOwn(registration.options, 'defaultValue')
    )
      return;
    registration.defaultConsidered = true;
    const value = ownValue(registration.options.defaultValue);
    if (!hasPath(values, record.path) && !hasPath(defaults, record.path)) {
      const previous = values;
      values = writePath(values, record.path, value);
      defaults = writePath(defaults, record.path, value);
      record.fieldDefault = { value };
      // A seeded default is not an edit: the errors this field and the
      // fields related to it mount with, such as a server error set before
      // they mounted, stay.
      invalidateRelated(record.path, previous, undefined, true);
    } else if (
      record.fieldDefault &&
      record.registrations.size > 1 &&
      !formValueEqual(record.fieldDefault.value, value)
    ) {
      developmentError(
        `Field "${record.name}" registered with conflicting defaultValue; the first default is kept.`,
      );
    }
  }

  function register(
    path: FormPath,
    config: RegistrationOptions<ErrorValue> = {},
  ): RegistrationToken<ErrorValue> {
    assertLive();
    const normalized = normalizePath(path);
    const prepared = prepareRegistration(normalized, config);
    const signature = rulesSignature(prepared.rules, {
      hashFunctions: prepared.rulesKey === undefined,
    });
    const record = ensure(normalized);
    const registration: Registration<ErrorValue> = {
      options: prepared,
      signature,
      order: ++order,
      defaultConsidered: false,
    };
    let released = false;
    batch(() => {
      record.registrations.add(registration);
      record.owner = registration;
      seed(record, registration);
      invalidateKeepingErrors(record);
    });
    return Object.freeze({
      name: record.name,
      get released() {
        return released || disposed;
      },
      update(next: RegistrationOptions<ErrorValue>) {
        if (released || disposed) return;
        const prepared = prepareRegistration(record.path, next);
        const signature = rulesSignature(prepared.rules, {
          hashFunctions: prepared.rulesKey === undefined,
        });
        const validationChanged =
          registration.signature !== signature ||
          registration.options.rulesKey !== prepared.rulesKey ||
          !sameDependencies(registration.options.deps, prepared.deps) ||
          !samePaths(registration.options.dependsOn, prepared.dependsOn) ||
          registration.options.validationDelay !== prepared.validationDelay ||
          registration.options.validateTrigger !== prepared.validateTrigger ||
          registration.options.errorPolicy !== prepared.errorPolicy;
        const hasNewDefault =
          !registration.defaultConsidered &&
          Object.hasOwn(prepared, 'defaultValue');
        if (
          !hasNewDefault &&
          !validationChanged &&
          (registration.options.preserve ?? true) ===
            (prepared.preserve ?? true) &&
          registration.options.isEqual === prepared.isEqual
        ) {
          // Keep the latest closures/messages without invalidating equivalent
          // rules. Editability decides only whether the field counts, so it
          // republishes without taking ownership or touching the field's
          // state: a run in flight, such as the one a submit that disables
          // its own form started, still settles.
          if (
            (registration.options.editable ?? true) ===
            (prepared.editable ?? true)
          )
            registration.options = prepared;
          else
            batch(() => {
              registration.options = prepared;
            });
          return;
        }
        batch(() => {
          registration.options = prepared;
          registration.signature = signature;
          registration.order = ++order;
          // Only an ownership change invalidates; equivalent options pushed
          // after every React commit must not cause a publication loop.
          const revalidate =
            validationChanged && record.status !== 'unvalidated';
          // A field no input can edit drops what its old options found, since
          // no run replaces it.
          const runs = revalidate && validates(record);
          if (record.owner !== registration || validationChanged) {
            if (revalidate) invalidate(record, runs);
            else invalidateKeepingErrors(record);
          }
          record.owner = registration;
          seed(record, registration);
          if (runs) void validateRecord(record, false);
        });
      },
      release(config: { deferValueRemoval?: boolean } = {}) {
        if (released || disposed) return;
        released = true;
        batch(() => {
          record.registrations.delete(registration);
          if (record.owner === registration) {
            record.owner = Array.from(record.registrations).sort(
              (a, b) => b.order - a.order,
            )[0];
            invalidateKeepingErrors(record);
          }
          if (!record.registrations.size) {
            if (registration.options.preserve === false) {
              const removeValue = () => {
                const previous = values;
                values = writePath(values, record.path, undefined, true);
                record.touched = false;
                record.edited = false;
                invalidateRelated(record.path, previous, { validate: 'auto' });
                if (!hasPath(defaults, record.path))
                  records.delete(record.name);
              };
              if (config.deferValueRemoval) {
                // Unregister and abort immediately. Only destructive retention
                // cleanup waits one microtask, allowing Strict Mode's effect
                // replay to reconnect without losing the current value.
                const revision = record.validationRevision;
                queueMicrotask(() => {
                  if (
                    !disposed &&
                    records.get(record.name) === record &&
                    !record.registrations.size &&
                    record.validationRevision === revision
                  )
                    batch(removeValue);
                });
              } else removeValue();
            }
            // A field with errors keeps its record, so they show again when
            // it remounts, as its draft value does.
            if (
              !hasPath(values, record.path) &&
              !hasPath(defaults, record.path) &&
              !record.errors.length
            )
              records.delete(record.name);
          }
        });
      },
    });
  }

  function replaceDefaults(next: Partial<T>) {
    const entries = Object.keys(next);
    entries.forEach((name) => normalizePath(name));
    defaults = ownValue(next);
    for (const name of entries) ensure(name, false);
    for (const record of records.values()) record.fieldDefault = undefined;
  }

  function setDefaultValues(
    next: Partial<T>,
    config: { currentValues?: 'preserve' | 'replace' } = {},
  ) {
    const replace = config.currentValues === 'replace';
    batch(() => {
      replaceDefaults(next);
      if (replace) {
        values = defaults;
        for (const record of records.values()) {
          invalidate(record);
          record.touched = false;
          record.edited = false;
        }
        event(Array.from(records.keys()), 'defaults');
      }
      spendCleanEdits();
    });
  }

  function adoptDefaultValues(
    next: Partial<T>,
    config: {
      when?: 'untouched' | 'clean' | 'always';
      preserveDirty?: boolean;
    } = {},
  ) {
    const when = config.when ?? 'untouched';
    const preserveDirty = config.preserveDirty ?? false;
    batch(() => {
      // Retain edits at the narrowest guarded field path. This also protects a
      // nested edited leaf when the server replaces its containing object.
      const candidates = Array.from(records.values());
      const preserved = candidates
        .filter((record) => {
          // An implicitly tracked parent must not shield untouched siblings
          // when an explicit nested field is the actual edited control.
          if (
            !record.explicit &&
            candidates.some(
              (child) =>
                child.explicit &&
                child.path.length > record.path.length &&
                related(record.path, child.path),
            )
          )
            return false;
          return (
            (when === 'untouched' && record.touched) ||
            (when === 'clean' && dirty(record)) ||
            (preserveDirty && dirty(record))
          );
        })
        .map((record) => ({
          path: record.path,
          exists: hasPath(values, record.path),
          value: readPath(values, record.path),
        }));
      const previous = values;
      replaceDefaults(next);
      values = defaults;
      for (const saved of preserved.sort(
        (a, b) => a.path.length - b.path.length,
      )) {
        values = writePath(values, saved.path, saved.value, !saved.exists);
      }
      const names: string[] = [];
      for (const record of records.values()) {
        const changed = pathValueChanged(previous, values, record.path);
        if (
          changed ||
          dependencyChanged(record, previous) ||
          validationReadChanged(record, previous)
        )
          invalidate(record);
        if (changed) names.push(record.name);
      }
      event(names, 'adopt');
      spendCleanEdits();
    });
  }

  // A new baseline that matches what the user typed, or replaces it, spends
  // the edit: a later set from code is not the user's.
  function spendCleanEdits() {
    for (const record of records.values()) {
      if (record.edited && !dirty(record)) record.edited = false;
    }
  }

  // What a submit carried, and how many user writes each field had then.
  function snapshotSubmission(include: 'active' | 'all') {
    return {
      payload: include === 'all' ? values : activeValues(),
      userWrites: new Map(
        Array.from(records.values(), (record) => [record, record.userWrites]),
      ),
    };
  }

  // A successful submit saved what it carried, so those fields hold no unsaved
  // edits until the user changes them again. A field the user changed while
  // the request ran, or one the payload left out, keeps its edit. A value the
  // code wrote meanwhile (a normalized one, say) is not the user's.
  function spendSubmittedEdits({
    payload,
    userWrites,
  }: ReturnType<typeof snapshotSubmission>) {
    for (const record of records.values()) {
      if (
        record.edited &&
        hasPath(payload, record.path) &&
        userWrites.get(record) === record.userWrites
      )
        record.edited = false;
    }
  }

  function reset(config: { values?: Partial<T> } = {}) {
    batch(() => {
      if (Object.hasOwn(config, 'values')) replaceDefaults(config.values ?? {});
      values = defaults;
      const names = Array.from(records.keys());
      for (const record of records.values()) {
        invalidate(record);
        record.touched = false;
        record.edited = false;
        if (!record.registrations.size && !hasPath(values, record.path))
          records.delete(record.name);
      }
      const previous = submission;
      submission = undefined;
      submitError = undefined;
      if (previous) cancellations.add(previous);
      event(names, 'reset');
    });
  }

  function setFieldErrors(path: FormPath, errors: readonly ErrorValue[]) {
    assertLive();
    const copied = errors.length ? Object.freeze([...errors]) : EMPTY_ERRORS;
    batch(() => {
      const record = ensure(path);
      const status = copied.length ? 'invalid' : 'valid';
      if (record.status === status && formValueEqual(record.errors, copied))
        return;
      invalidate(record);
      record.errors = copied;
      record.status = status;
    });
  }

  function startValidation(path: FormPath): ValidationToken<ErrorValue> {
    assertLive();
    const record = records.get(getFieldKey(path));
    if (!record?.registrations.size)
      throw new Error('Only active form fields can validate.');
    const controller = new AbortController();
    batch(() => {
      invalidate(record, true);
      record.validation = controller;
      record.status = 'validating';
    });
    const current = () =>
      !disposed &&
      record.validation === controller &&
      !controller.signal.aborted;
    return Object.freeze({
      signal: controller.signal,
      complete(errors: readonly ErrorValue[]) {
        if (!current()) return false;
        const copied = errors.length
          ? Object.freeze([...errors])
          : EMPTY_ERRORS;
        batch(() => {
          record.validation = undefined;
          record.reads = undefined;
          record.readsAll = false;
          record.errorsHidden = false;
          record.errors = copied;
          record.status = copied.length ? 'invalid' : 'valid';
        });
        return true;
      },
      cancel() {
        if (current())
          batch(() => {
            invalidate(record, true);
          });
      },
    });
  }

  function startSubmission(): SubmissionToken | undefined {
    assertLive();
    if (submission) return undefined;
    const controller = new AbortController();
    batch(() => {
      submission = controller;
      submitError = undefined;
    });
    return Object.freeze({
      signal: controller.signal,
      complete(result?: { error: unknown }) {
        if (disposed || submission !== controller || controller.signal.aborted)
          return false;
        const error = result?.error;
        batch(() => {
          submission = undefined;
          submitError = error;
        });
        return true;
      },
    });
  }

  function validateRecord(
    record: FieldRecord<ErrorValue>,
    immediate: boolean,
    parentSignal?: AbortSignal,
  ): Promise<StoreFieldValidationResult<ErrorValue>> {
    const result = (errors: readonly ErrorValue[], stale = false) => ({
      name: record.name,
      errors,
      isValid: !stale && !errors.length,
      stale,
    });
    if (parentSignal?.aborted)
      return Promise.resolve(result(EMPTY_ERRORS, true));
    const config = record.owner?.options;
    const rules = config?.rules ?? [];
    const token = startValidation(record.path);
    const revision = record.validationRevision;
    if (token.signal.aborted || parentSignal?.aborted) {
      token.cancel();
      return Promise.resolve(result(EMPTY_ERRORS, true));
    }
    if (!rules.length) {
      record.reads = undefined;
      record.readsAll = false;
      const committed = token.complete(EMPTY_ERRORS);
      return Promise.resolve(
        result(
          EMPTY_ERRORS,
          !committed || record.validationRevision !== revision,
        ),
      );
    }
    const validationValues = values;
    const reads = new Map<string, readonly string[]>();
    record.reads = reads;
    record.readsAll = false;
    const value = readPath(validationValues, record.path);
    return new Promise((resolve) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      let settled = false;
      const finish = (errors: readonly ErrorValue[], stale: boolean) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        token.signal.removeEventListener('abort', abort);
        parentSignal?.removeEventListener('abort', cancel);
        resolve(result(errors, stale));
      };
      const abort = () => finish(EMPTY_ERRORS, true);
      const cancel = () => token.cancel();
      token.signal.addEventListener('abort', abort, { once: true });
      parentSignal?.addEventListener('abort', cancel, { once: true });
      const run = async () => {
        timer = undefined;
        const errors = await runRules(
          value,
          rules,
          {
            name: record.name,
            signal: token.signal,
            getValue: (path) => {
              const normalized = normalizePath(path);
              if (!settled && !token.signal.aborted) {
                reads.set(getFieldKey(normalized), normalized);
                if (pathValueChanged(validationValues, values, normalized))
                  token.cancel();
              }
              return readPath(validationValues, normalized);
            },
            getValues: () => {
              if (!settled && !token.signal.aborted) {
                record.readsAll = true;
                if (values !== validationValues) token.cancel();
              }
              return validationValues as FormValues<T>;
            },
          },
          config?.errorPolicy ?? options.errorPolicy ?? 'first',
        );
        if (!settled) {
          const committed = token.complete(errors);
          finish(
            Object.freeze(errors),
            !committed ||
              record.validationRevision !== revision ||
              !!parentSignal?.aborted,
          );
        }
      };
      const delay = immediate ? 0 : (config?.validationDelay ?? 0);
      if (delay > 0) timer = setTimeout(() => void run(), delay);
      else void run();
    });
  }

  function validate(
    paths?: readonly FormPath[],
    config: { immediate?: boolean; signal?: AbortSignal } = {},
  ): Promise<StoreValidationResult<ErrorValue>> {
    assertLive();
    const targets = paths
      ? Array.from(new Set(paths.map(getFieldKey))).map((key) =>
          records.get(key),
        )
      : Array.from(records.values());
    const active = targets.filter(
      (record): record is FieldRecord<ErrorValue> =>
        !!record && (validates(record) || checking(record)),
    );
    let runs: Promise<StoreFieldValidationResult<ErrorValue>>[] = [];
    let revisions: number[] = [];
    batch(() => {
      runs = active.map((record) =>
        validateRecord(record, config.immediate ?? true, config.signal),
      );
      // Capture before publishing: a synchronous subscriber can edit/reset.
      revisions = active.map((record) => record.validationRevision);
    });
    return Promise.all(runs).then((results) => {
      const fields = results.map((result, index) => {
        const record = active[index];
        return record.validationRevision === revisions[index] &&
          !!record.registrations.size &&
          !config.signal?.aborted
          ? result
          : { ...result, stale: true, isValid: false };
      });
      const stale =
        fields.some((field) => field.stale) || !!config.signal?.aborted;
      return {
        fields,
        stale,
        isValid:
          !stale &&
          targets.some((record) => !!record?.registrations.size) &&
          fields.every((field) => field.isValid),
      };
    });
  }

  function blur(path: FormPath, schedule: (validate: () => void) => void) {
    const record = records.get(getFieldKey(path));
    if (!record?.registrations.size) return;
    batch(() => {
      record.touched = true;
      if (
        (record.owner?.options.validateTrigger ?? 'onBlur') !== 'onBlur' ||
        !validates(record)
      )
        return;
      const revision = record.validationRevision;
      // A later run is redundant once the field has validated or changed, and
      // restarting it would cancel that newer run (a submit's, for one).
      schedule(() => {
        if (
          !disposed &&
          validates(record) &&
          record.validationRevision === revision
        )
          void validateRecord(record, false);
      });
    });
  }

  function resolveCallbacks(): FormCallbacks<T, ErrorValue> {
    return { ...options, ...binding?.callbacks };
  }

  function cancelSubmission() {
    batch(() => {
      if (submission) cancellations.add(submission);
      submission = undefined;
    });
  }

  function bindCallbacks(
    callbacks: FormCallbacks<T, ErrorValue>,
    onSubmitted?: () => void,
  ): CallbackBinding<T, ErrorValue> {
    assertLive();
    if (binding)
      developmentError(
        'A second Form root owns this controller; the newest callback binding wins.',
      );
    const own = { callbacks: { ...callbacks }, onSubmitted };
    binding = own;
    let released = false;
    return Object.freeze({
      update(next: FormCallbacks<T, ErrorValue>) {
        if (!released && !disposed && binding === own)
          own.callbacks = { ...next };
      },
      release() {
        if (released || disposed) return;
        released = true;
        if (binding === own) {
          binding = undefined;
          cancelSubmission();
        }
      },
    });
  }

  async function submit(
    config: { include?: 'active' | 'all' } = {},
  ): Promise<StoreSubmitResult<ErrorValue>> {
    const token = startSubmission();
    if (!token) return { status: 'ignored', reason: 'submitting' };
    const include = config.include ?? 'active';
    // Cancellation settles promptly even if a validator or callback ignores its signal.
    return new Promise((resolve) => {
      let settled = false;
      const finish = (result: StoreSubmitResult<ErrorValue>) => {
        if (settled) return;
        settled = true;
        token.signal.removeEventListener('abort', abort);
        resolve(result);
      };
      const abort = () => finish({ status: 'stale' });
      token.signal.addEventListener('abort', abort, { once: true });
      if (token.signal.aborted) {
        abort();
        return;
      }
      const run = async () => {
        const pendingValidation = validate(undefined, { signal: token.signal });
        const validatedRecords = Array.from(records.values()).filter(
          (record) => validates(record) || checking(record),
        );
        const validated = new Set(validatedRecords);
        const revisions = validatedRecords.map(
          (record) => record.validationRevision,
        );
        const validation = await pendingValidation;
        if (settled) return;
        // A field that mounted or became editable meanwhile went unchecked. One
        // that became uneditable still counts: the submit checked it while the
        // user could edit it, such as when the submit disables its own form.
        const changedSinceValidation =
          validatedRecords.length !== validation.fields.length ||
          Array.from(records.values()).some(
            (record) => validates(record) && !validated.has(record),
          ) ||
          validatedRecords.some(
            (record, index) =>
              !record.registrations.size ||
              record.validationRevision !== revisions[index],
          );
        if (validation.stale || changedSinceValidation) {
          token.complete();
          finish({ status: 'stale' });
          return;
        }
        const owner = binding;
        const callbacks = resolveCallbacks();
        let result: StoreSubmitResult<ErrorValue>;
        // Not `validation.isValid`, which is false without fields: a form with
        // no inputs, such as a confirmation dialog, still submits.
        const invalidFields = validation.fields.filter(
          (field) => !field.isValid,
        );
        if (invalidFields.length) {
          const errors = Object.fromEntries(
            invalidFields.map((field) => [field.name, field.errors]),
          );
          result = { status: 'invalid', errors: Object.freeze(errors) };
          try {
            await callbacks.onSubmitFailed?.({
              status: 'invalid',
              errors: Object.freeze(errors),
            });
          } catch (error) {
            report(error);
          }
          if (!settled) {
            token.complete();
            finish(result);
          }
          return;
        }
        const submitted = snapshotSubmission(include);
        try {
          await callbacks.onSubmit?.(submitted.payload as FormValues<T>, {
            include,
            signal: token.signal,
          });
          result = { status: 'submitted' };
        } catch (error) {
          if (settled) return;
          // Keep the guard active while failure callbacks run.
          batch(() => {
            submitError = error;
          });
          try {
            await callbacks.onSubmitFailed?.({ status: 'failed', error });
          } catch (failure) {
            report(failure);
          }
          result = { status: 'failed', error };
        }
        if (!settled) {
          if (result.status === 'submitted') spendSubmittedEdits(submitted);
          token.complete(
            result.status === 'failed' ? { error: result.error } : undefined,
          );
          finish(result);
          // Finish before a wrapper closes/unmounts its root. Closing must not
          // turn a successful submission into a stale result.
          if (result.status === 'submitted' && binding === owner) {
            try {
              owner?.onSubmitted?.();
            } catch (error) {
              report(error);
            }
          }
        }
      };
      void run().catch((error) => {
        if (!settled) {
          token.complete({ error });
          finish({ status: 'failed', error });
        }
      });
    });
  }

  function subscribe(listener: () => void) {
    assertLive();
    const entry = { notify: listener };
    listeners.add(entry);
    return () => {
      listeners.delete(entry);
    };
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    listeners.clear();
    binding = undefined;
    changes = [];
    pending = false;
    for (const record of records.values()) {
      record.registrations.clear();
      record.owner = undefined;
      invalidate(record);
    }
    const previous = submission;
    submission = undefined;
    if (previous) cancellations.add(previous);
    state = buildSnapshot();
    records.clear();
    cancelPending();
  }

  for (const name of Object.keys(values)) ensure(name, false);
  state = buildSnapshot();

  return Object.freeze({
    [FORM_BACKEND]: 'modern' as const,
    getSnapshot: () => state,
    getFieldSnapshot: (path: FormPath) => state.fields[getFieldKey(path)],
    getValue: (path: FormPath) => readPath(values, normalizePath(path)),
    getValues: () => values as FormValues<T>,
    getActiveValues: () => activeValues() as FormValues<T>,
    subscribe,
    subscribeSelector<Selected>(
      selector: (snapshot: StoreFormState<T, ErrorValue>) => Selected,
      listener: (value: Selected, previous: Selected) => void,
      isEqual: (a: Selected, b: Selected) => boolean = Object.is,
    ) {
      let selected = selector(state);
      return subscribe(() => {
        const next = selector(state);
        if (isEqual(selected, next)) return;
        const previous = selected;
        selected = next;
        listener(next, previous);
      });
    },
    register,
    validate,
    submit,
    bindCallbacks,
    cancelSubmission,
    updateCallbacks(callbacks: FormCallbacks<T, ErrorValue>) {
      options.onSubmit = callbacks.onSubmit;
      options.onSubmitFailed = callbacks.onSubmitFailed;
      options.onValuesChange = callbacks.onValuesChange;
    },
    blur: (path: FormPath) => blur(path, (validate) => validate()),
    blurLater: blur,
    setValue,
    setValues,
    batch,
    setDefaultValues,
    adoptDefaultValues,
    reset,
    touch(path: FormPath, touched = true) {
      batch(() => {
        const record = ensure(path);
        record.touched = touched;
        if (!touched) record.edited = false;
      });
    },
    hasUserEdits() {
      for (const record of records.values()) {
        if (record.edited && dirty(record) && !emptiedEmpty(record)) {
          return true;
        }
      }
      return false;
    },
    setFieldErrors,
    clearFieldErrors: (path: FormPath) => setFieldErrors(path, EMPTY_ERRORS),
    startValidation,
    startSubmission,
    setSubmitError(error: unknown) {
      batch(() => {
        submitError = error;
      });
    },
    clearSubmitError() {
      batch(() => {
        submitError = undefined;
      });
    },
    dispose,
    debug: Object.freeze({
      listenerCount: () => listeners.size,
      registrationCount: () =>
        Array.from(records.values()).reduce(
          (count, record) => count + record.registrations.size,
          0,
        ),
    }),
  }) as FormStore<T, ErrorValue>;
}
