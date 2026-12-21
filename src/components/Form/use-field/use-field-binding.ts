import { useEffectEvent, useMemo, useRef } from 'react';
import { useSyncExternalStoreWithSelector } from 'use-sync-external-store/with-selector.js';

import { useEvent } from '../../../hooks/use-event';
import { useLayoutEffect } from '../../../hooks/use-layout-effect';
import { isFormController } from '../backend';
import {
  canEditField,
  createControllerFieldBackend,
  fieldRegistrationOptions,
  sameFieldView,
} from '../engine/field-binding';
import {
  getFieldKey,
  getFieldPath,
  normalizePath,
  writePath,
} from '../engine/values';

import type { ReactNode } from 'react';
import type {
  NecessityIndicator,
  ValidateTrigger,
  ValidationProps,
} from '../../../types/form';
import type { FormController } from '../engine/controller';
import type { FieldBackendHandle, FieldView } from '../engine/field-binding';
import type { RegistrationToken } from '../engine/types';
import type { FieldTypes } from '../types';
import type { UseFieldProps } from './types';

export type UseFieldParams = {
  defaultValidationTrigger?: ValidateTrigger;
  /**
   * Run without a binding: `useFieldProps` sets this for an input that is
   * standalone or disabled, so that this hook is still called (stable hook
   * order) but registers nothing.
   */
  unbound?: boolean;
};

/** What the binding hands `useFieldProps`: the field's value, handlers and state. */
type FieldBinding = ValidationProps & {
  id: string;
  name: string;
  value: any;
  validateTrigger?: ValidateTrigger;
  form?: FormController<any>;
  isLoading?: boolean;
  onChange?: (
    value: any,
    dontTouch: boolean,
    validateTrigger: ValidateTrigger,
  ) => void;
  /**
   * @deprecated Use `errorMessage` for error messages and `description` for field descriptions instead.
   * Message for the field. Some additional information or error notice
   */
  message?: ReactNode;
  /** Description for the field. Will be placed below the label */
  description?: ReactNode;
  /** Error message for the field. Always displayed in danger state regardless of validation state */
  errorMessage?: ReactNode;
  isRequired?: boolean;
  /**
   * Set to `null` when `isRequired` was derived from a `required` rule rather
   * than authored, which suppresses the label marker while leaving validation
   * and `aria-required` in place. Absent otherwise, so an authored indicator
   * survives the merge in `useFieldProps`.
   */
  necessityIndicator?: NecessityIndicator | null;
  onBlur: () => void;
};

const noop = () => {};
const selectView = (view: FieldView | undefined) => view;

const UNBOUND_VIEW: FieldView = {
  value: undefined,
  errors: [],
  status: 'unvalidated',
};

/** The handle of a field without a controller: it holds and reports nothing. */
const UNBOUND_HANDLE: FieldBackendHandle = {
  subscribe: () => noop,
  getSnapshot: () => UNBOUND_VIEW,
  getServerSnapshot: () => UNBOUND_VIEW,
  register: () => undefined,
  change: noop,
  blur: noop,
};

/**
 * One unconditional subscription/registration boundary. Without a controller
 * it runs the same hooks against an inert handle, so an input can gain or lose
 * its controller without remounting or changing hook order.
 */
export function useFieldBinding<
  T extends FieldTypes,
  P extends UseFieldProps<T>,
>(props: P, params: UseFieldParams, generatedId: string): FieldBinding {
  const controller =
    !params.unbound && isFormController(props.form)
      ? (props.form as FormController<any>)
      : undefined;
  const path = props.field?.path ?? props.name ?? '';
  const name = typeof path === 'string' ? path : getFieldKey(path);
  const pathKey = controller ? getFieldKey(path) : '';
  const controllerHandle = useMemo(
    () =>
      controller
        ? createControllerFieldBackend(controller, getFieldPath(pathKey))
        : undefined,
    [controller, pathKey],
  );
  const handle = controllerHandle ?? UNBOUND_HANDLE;
  const field = useSyncExternalStoreWithSelector(
    handle.subscribe,
    handle.getSnapshot,
    handle.getServerSnapshot,
    selectView,
    sameFieldView,
  );
  const registration = useRef<RegistrationToken<ReactNode> | undefined>(
    undefined,
  );
  // The field registers with its options, so the first `update()` below is
  // not a rules change: the errors it mounts with stay.
  const getRegistrationOptions = useEffectEvent(() =>
    fieldRegistrationOptions(props, params.defaultValidationTrigger),
  );
  useLayoutEffect(() => {
    const token = handle.register(getRegistrationOptions());
    registration.current = token;
    return () => {
      token?.release({ deferValueRemoval: true });
      if (registration.current === token) registration.current = undefined;
    };
  }, [handle]);
  useLayoutEffect(() => {
    registration.current?.update(
      fieldRegistrationOptions(props, params.defaultValidationTrigger),
    );
  });
  const trigger =
    props.validateTrigger ?? params.defaultValidationTrigger ?? 'onBlur';
  const onChange = useEvent((input: unknown, dontTouch: boolean) => {
    // A control reports `NaN` for a number field the user cleared. The form
    // stores `null`, its empty value, so `required` judges the field, its
    // format rules skip it, and it compares equal to an empty default.
    const value = controller && Number.isNaN(input) ? null : input;

    if (controller && props.shouldUpdate !== undefined) {
      const previous = controller.getValues();
      if (
        props.shouldUpdate === false ||
        (typeof props.shouldUpdate === 'function' &&
          !props.shouldUpdate(
            previous,
            writePath(previous, normalizePath(path), value),
          ))
      )
        return;
    }
    handle.change(value, dontTouch, trigger);
  });
  const onBlur = useEvent(() => handle.blur());
  if (!controller) {
    return {
      id: props.id ?? '',
      name,
      value: undefined,
      onBlur,
    };
  }

  const required =
    props.isRequired ||
    props.rules?.flat(Infinity).some((rule) => rule.required === true);
  // An input the user can't edit shows none of the form's validation results,
  // as `:invalid` skips such an HTML control. Its errors stay in the store
  // and show again once it is editable. A run in flight still shows: it
  // settles and counts.
  const checked = canEditField(props) ? field : undefined;
  const id =
    props.id ??
    `${props.idPrefix ? `${props.idPrefix}_` : ''}${name}-${generatedId}`;
  return {
    form: controller,
    name,
    id,
    value: field ? field.value : props.defaultValue,
    onChange,
    onBlur,
    validateTrigger: trigger,
    isInvalid: props.isInvalid ?? !!checked?.errors.length,
    isValid:
      props.isValid ?? !!(props.showValid && checked?.status === 'valid'),
    isLoading: props.isLoading ?? field?.status === 'validating',
    ...(required ? { isRequired: true } : {}),
    ...(required && !props.isRequired && props.necessityIndicator === undefined
      ? { necessityIndicator: null }
      : {}),
    description: props.description,
    message: props.message !== undefined ? props.message : checked?.errors[0],
    errorMessage:
      props.errorMessage !== undefined
        ? props.errorMessage
        : checked?.errors[0],
  };
}
