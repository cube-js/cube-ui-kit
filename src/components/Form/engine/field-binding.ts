import { afterPress, trackPresses } from './after-press';
import { getControllerInternals } from './controller';
import { getFieldKey, hasPath, normalizePath, readPath } from './values';

import type { ReactNode } from 'react';
import type { FieldCoreProps, ValidateTrigger } from '../../../types/form';
import type { FormController, FormState } from './controller';
import type {
  RegistrationOptions,
  RegistrationToken,
  StoreFieldState,
} from './types';
import type { FormPath } from './values';

/** The only state a bound input renders; metadata stays in selector subscribers. */
export type FieldView = Pick<
  StoreFieldState<ReactNode>,
  'value' | 'errors' | 'status'
>;

export interface FieldBackendHandle {
  subscribe(listener: () => void): () => void;
  getSnapshot(): FieldView | undefined;
  getServerSnapshot(): FieldView | undefined;
  register(
    options?: RegistrationOptions<ReactNode>,
  ): RegistrationToken<ReactNode> | undefined;
  change(value: unknown, dontTouch: boolean, trigger: ValidateTrigger): void;
  blur(): void;
}

export function sameFieldView(a?: FieldView, b?: FieldView) {
  return (
    Object.is(a?.value, b?.value) &&
    a?.errors === b?.errors &&
    a?.status === b?.status
  );
}

export function createControllerFieldBackend(
  form: FormController<any>,
  name: FormPath,
): FieldBackendHandle {
  const { store, getServerSnapshot } = getControllerInternals(
    form,
    `The "${name}" field`,
  );
  const key = getFieldKey(name);
  const path = normalizePath(name);
  const views = new WeakMap<object, FieldView>();
  const view = (state: FormState): FieldView | undefined => {
    if (state.fields[key]) return state.fields[key];
    if (!hasPath(state.values, path)) return undefined;
    let cached = views.get(state);
    if (!cached) {
      cached = Object.freeze({
        value: readPath(state.values, path),
        errors: Object.freeze([]),
        status: 'unvalidated',
      });
      views.set(state, cached);
    }
    return cached;
  };
  return {
    subscribe: store.subscribe,
    getSnapshot: () => view(store.getSnapshot()),
    getServerSnapshot: () => view(getServerSnapshot()),
    register: (options) => {
      trackPresses();
      return store.register(name, options);
    },
    change: (value, dontTouch) =>
      store.setValue(name, value, {
        source: 'user',
        touch: !dontTouch,
        validate: dontTouch ? 'never' : 'auto',
      }),
    // A blur that adds an error can move the button a press started on, so
    // its validation waits for that press to end.
    blur: () => store.blurLater(name, afterPress),
  };
}

/**
 * Whether the user can edit the input: neither disabled nor read-only, its own
 * state or inherited from the form or a provider. A field no input can edit
 * takes no part in validation, as HTML bars such a control from it.
 */
export function canEditField(props: {
  isDisabled?: boolean;
  isReadOnly?: boolean;
}): boolean {
  return !props.isDisabled && !props.isReadOnly;
}

export function fieldRegistrationOptions(
  props: FieldCoreProps & {
    defaultValue?: unknown;
    validateTrigger?: ValidateTrigger;
    isDisabled?: boolean;
    isReadOnly?: boolean;
  },
  defaultTrigger?: ValidateTrigger,
): RegistrationOptions<ReactNode> {
  const rules = props.rules?.flat(Infinity);
  return {
    ...(Object.hasOwn(props, 'defaultValue')
      ? { defaultValue: props.defaultValue }
      : {}),
    preserve: props.preserve,
    dependsOn: props.dependsOn,
    deps: props.deps,
    isEqual: props.isEqual,
    rules:
      props.isRequired && !rules?.some((rule) => rule.required)
        ? [{ required: true }, ...(rules ?? [])]
        : rules,
    rulesKey: props.rulesKey,
    validationDelay: props.validationDelay,
    validateTrigger: props.validateTrigger ?? defaultTrigger ?? 'onBlur',
    errorPolicy: props.errorPolicy,
    editable: canEditField(props),
  };
}
