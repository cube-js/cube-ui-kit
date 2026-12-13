import { FORM_BACKEND, isFormController } from '../backend';

import { createFormField } from './field';
import { createFormStore } from './store';

import type { ReactNode } from 'react';
import type { FormField, FormFieldOptions } from './field';
import type {
  CheckedFormDependencies,
  CheckedFormPath,
  FormValueAtPath,
} from './path-types';
import type { FormReadValue } from './read-types';
import type {
  FormStore,
  FormStoreOptions,
  SetValueOptions,
  FieldState as StoreFieldState,
  StoreFieldValidationResult,
  FormState as StoreFormState,
  StoreSubmitFailure,
  StoreSubmitResult,
  StoreValidationResult,
} from './types';
import type { StoreValidationRule } from './validation';
import type { FormPath } from './values';

export type FormValidationRule = StoreValidationRule<ReactNode>;
export type FormValidationResult = StoreValidationResult<ReactNode>;
export type FormFieldValidationResult = StoreFieldValidationResult<ReactNode>;
export type FormSubmitFailure = StoreSubmitFailure<ReactNode>;
export type FormFieldState<Value = unknown> = Omit<
  StoreFieldState<ReactNode>,
  'value' | 'defaultValue'
> & {
  readonly value: FormReadValue<Value> | undefined;
  readonly defaultValue: FormReadValue<Value> | undefined;
};

export type FormSubmitResult = StoreSubmitResult<ReactNode>;

export type FormState<T extends object = Record<string, unknown>> =
  StoreFormState<T, ReactNode>;

export type UseFormControllerOptions<
  T extends object = Record<string, unknown>,
> = FormStoreOptions<T, ReactNode>;

/** Public commands; registration and pipeline state tokens stay internal. */
export type FormController<T extends object = Record<string, unknown>> =
  Readonly<
    Pick<
      FormStore<T, ReactNode>,
      | typeof FORM_BACKEND
      | 'validate'
      | 'submit'
      | 'blur'
      | 'getSnapshot'
      | 'getValues'
      | 'getActiveValues'
      | 'subscribe'
      | 'setValues'
      | 'batch'
      | 'setDefaultValues'
      | 'adoptDefaultValues'
      | 'reset'
      | 'touch'
      | 'setFieldErrors'
      | 'clearFieldErrors'
      | 'setSubmitError'
      | 'clearSubmitError'
    > & {
      getFieldSnapshot<const Path extends FormPath>(
        path: CheckedFormPath<T, Path>,
      ): FormFieldState<FormValueAtPath<T, Path>> | undefined;
      getValue<const Path extends FormPath>(
        path: CheckedFormPath<T, Path>,
      ): FormReadValue<FormValueAtPath<T, Path>> | undefined;
      setValue<const Path extends FormPath>(
        path: CheckedFormPath<T, Path>,
        value: FormValueAtPath<T, NoInfer<Path>> | undefined,
        options?: SetValueOptions,
      ): void;
      field<
        const Path extends FormPath,
        const Dependencies extends readonly FormPath[] = readonly FormPath[],
      >(
        path: CheckedFormPath<T, Path>,
        options?: FormFieldOptions<T, FormValueAtPath<T, NoInfer<Path>>> & {
          dependsOn?: Dependencies & CheckedFormDependencies<T, Dependencies>;
        },
      ): FormField<FormValueAtPath<T, Path>>;
    }
  >;

// Symbol.for also lets two copies of the kit share a controller, just as the
// backend brand does. This symbol and the store are not package exports.
const CONTROLLER_STORE = Symbol.for('@cube-dev/ui-kit/form-controller-store');

interface ControllerInternals<T extends object> {
  store: FormStore<T, ReactNode>;
  getServerSnapshot(): FormState<T>;
  getRootElement(): HTMLFormElement | undefined;
  bindRootElement(element: HTMLFormElement | null): () => void;
}

/** Pure allocation for the creation hook; no listeners or external effects. */
export function createFormController<T extends object>(
  options?: UseFormControllerOptions<T>,
): FormController<T> {
  const store = createFormStore<T, ReactNode>(options);
  const serverSnapshot = store.getSnapshot();
  let rootElement: HTMLFormElement | undefined;
  const internals: ControllerInternals<T> = {
    store,
    getServerSnapshot: () => serverSnapshot,
    getRootElement: () => rootElement,
    bindRootElement(element) {
      rootElement = element ?? undefined;
      return () => {
        if (rootElement === element) rootElement = undefined;
      };
    },
  };
  const controller = Object.freeze({
    [FORM_BACKEND]: 'modern' as const,
    [CONTROLLER_STORE]: internals,
    validate: store.validate,
    submit: store.submit,
    blur: store.blur,
    getSnapshot: store.getSnapshot,
    getFieldSnapshot: store.getFieldSnapshot,
    getValue: store.getValue,
    getValues: store.getValues,
    getActiveValues: store.getActiveValues,
    subscribe: store.subscribe,
    setValue: store.setValue,
    setValues: store.setValues,
    batch: store.batch,
    setDefaultValues: store.setDefaultValues,
    adoptDefaultValues: store.adoptDefaultValues,
    reset: store.reset,
    touch: store.touch,
    setFieldErrors: store.setFieldErrors,
    clearFieldErrors: store.clearFieldErrors,
    setSubmitError: store.setSubmitError,
    clearSubmitError: store.clearSubmitError,
    field: (path: FormPath, config?: FormFieldOptions<T, unknown>) =>
      createFormField(controller, path, config),
  }) as FormController<T>;
  return controller;
}

export function getControllerInternals<T extends object>(
  controller: FormController<T>,
  receiver: string,
): ControllerInternals<T> {
  const internals = isFormController(controller)
    ? (controller as unknown as Record<symbol, ControllerInternals<T>>)[
        CONTROLLER_STORE
      ]
    : undefined;
  if (!internals) {
    throw new Error(
      `${receiver} requires a form controller created by Form.useController().`,
    );
  }
  return internals;
}
