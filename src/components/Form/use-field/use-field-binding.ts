import { useEffectEvent, useMemo, useRef } from 'react';
import { useSyncExternalStoreWithSelector } from 'use-sync-external-store/with-selector.js';

import { useEvent } from '../../../hooks/use-event';
import { useLayoutEffect } from '../../../hooks/use-layout-effect';
import { isModernFormController } from '../backend';
import {
  createModernFieldBackend,
  fieldRegistrationOptions,
  sameFieldView,
} from '../modern/field-binding';
import {
  getFieldKey,
  getFieldPath,
  normalizePath,
  writePath,
} from '../modern/values';

import type { ReactNode } from 'react';
import type { ValidateTrigger } from '../../../types/form';
import type { FormController } from '../modern/controller';
import type { FieldBackendHandle, FieldView } from '../modern/field-binding';
import type { RegistrationToken } from '../modern/types';
import type { FieldTypes } from '../types';
import type { FieldReturnValue, UseFieldProps } from './types';

export type UseFieldParams = {
  defaultValidationTrigger?: ValidateTrigger;
  /**
   * Run without a binding: `useFieldProps` sets this for an input that is
   * standalone or disabled, so that this hook is still called (stable hook
   * order) but registers nothing.
   */
  unbound?: boolean;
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
>(props: P, params: UseFieldParams, generatedId: string): FieldReturnValue<T> {
  const controller =
    !params.unbound && isModernFormController(props.form)
      ? (props.form as FormController<any>)
      : undefined;
  const path = props.field?.path ?? props.name ?? '';
  const name = typeof path === 'string' ? path : getFieldKey(path);
  const pathKey = controller ? getFieldKey(path) : '';
  const modernHandle = useMemo(
    () =>
      controller
        ? createModernFieldBackend(controller, getFieldPath(pathKey))
        : undefined,
    [controller, pathKey],
  );
  const handle = modernHandle ?? UNBOUND_HANDLE;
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
      nonInput: !name,
    };
  }

  const required =
    props.isRequired ||
    props.rules?.flat(Infinity).some((rule) => rule.required === true);
  const id =
    props.id ??
    `${props.idPrefix ? `${props.idPrefix}_` : ''}${name}-${generatedId}`;
  return {
    form: controller,
    name,
    id,
    nonInput: false,
    value: field ? field.value : props.defaultValue,
    onChange,
    onBlur,
    validateTrigger: trigger,
    isInvalid: props.isInvalid ?? !!field?.errors.length,
    isValid: props.isValid ?? !!(props.showValid && field?.status === 'valid'),
    isLoading: props.isLoading ?? field?.status === 'validating',
    ...(required ? { isRequired: true } : {}),
    ...(required && !props.isRequired && props.necessityIndicator === undefined
      ? { necessityIndicator: null }
      : {}),
    description: props.description,
    message: props.message !== undefined ? props.message : field?.errors[0],
    errorMessage:
      props.errorMessage !== undefined ? props.errorMessage : field?.errors[0],
  };
}
