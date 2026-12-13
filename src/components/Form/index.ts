import { Field } from './Field';
import { Form as _Form } from './Form';
import { FormScopeMask, useFormProps } from './FormContext';
import { useFormControllerContext } from './modern/ModernControllerContext';
import {
  FormSubscribe,
  useFormController,
  useFormFieldState,
  useFormSelector,
  useFormValue,
} from './modern/react';
import { ResetButton } from './ResetButton';
import { SubmitButton } from './SubmitButton';
import { SubmitError } from './SubmitError';

import type { FormRootComponent } from './Form';

export interface FormComponent extends FormRootComponent {
  SubmitError: typeof SubmitError;
  Submit: typeof SubmitButton;
  Reset: typeof ResetButton;
  useController: typeof useFormController;
  useSelector: typeof useFormSelector;
  useValue: typeof useFormValue;
  useFieldState: typeof useFormFieldState;
  Subscribe: typeof FormSubscribe;
  useControllerContext: typeof useFormControllerContext;
}

const Form: FormComponent = Object.assign(_Form, {
  useController: useFormController,
  useSelector: useFormSelector,
  useValue: useFormValue,
  useFieldState: useFormFieldState,
  Subscribe: FormSubscribe,
  useControllerContext: useFormControllerContext,
  Submit: SubmitButton,
  Reset: ResetButton,
  SubmitError,
});

export * from './SubmitError';
export * from './SubmitButton';
export * from './ResetButton';
export * from './use-field';
export { useFormProps, Form, Field, FormScopeMask };
export type { CubeFormProps, ModernFormProps } from './Form';
export type { CubeFieldProps } from './Field';
export type { FormScopeValue } from './FormContext';
export type {
  FormController,
  ModernFormState,
  ModernFieldState,
  ModernSubmitFailure,
  UseFormControllerOptions,
  ModernValidationRule,
  ModernValidationResult,
  ModernFieldValidationResult,
  ModernSubmitResult,
} from './modern/controller';
export type { FormSelectorOptions, FormSubscribeProps } from './modern/react';
export type {
  FormChange,
  SetValueOptions,
  ModernSubmitContext,
} from './modern/types';
export type { ModernValidationContext } from './modern/validation';
export type { FormPath } from './modern/values';
export type { FormValueAtPath } from './modern/path-types';
export type { FieldTypes } from './types';

export type {
  FormField,
  FormFieldOptions,
  FormFieldContext,
} from './modern/field';
export type { FormReadValue, FormValues } from './modern/read-types';
