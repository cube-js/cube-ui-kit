import { useFormControllerContext } from './engine/FormControllerContext';
import {
  FormSubscribe,
  useFormController,
  useFormFieldState,
  useFormSelector,
  useFormValue,
} from './engine/react';
import { Field } from './Field';
import { Form as _Form } from './Form';
import { FormScopeMask, useFormProps } from './FormContext';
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
export type { CubeFormProps } from './Form';
export type { CubeFieldProps } from './Field';
export type { FormScopeValue } from './FormContext';
export type {
  FormController,
  FormState,
  FormFieldState,
  FormSubmitFailure,
  UseFormControllerOptions,
  FormValidationRule,
  FormValidationResult,
  FormFieldValidationResult,
  FormSubmitResult,
} from './engine/controller';
export type { FormSelectorOptions, FormSubscribeProps } from './engine/react';
export type {
  FormChange,
  SetValueOptions,
  FormSubmitContext,
} from './engine/types';
export type { FormValidationContext } from './engine/validation';
export type { FormPath } from './engine/values';
export type { FormValueAtPath } from './engine/path-types';
export type { FieldTypes } from './types';

export type {
  FormField,
  FormFieldOptions,
  FormFieldContext,
} from './engine/field';
export type { FormReadValue, FormValues } from './engine/read-types';
