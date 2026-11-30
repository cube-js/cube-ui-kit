import { Field } from './Field';
import { Form as _Form } from './Form';
import { FormContext, FormScopeMask, useFormProps } from './FormContext';
import { useFormControllerContext } from './modern/ModernControllerContext';
import {
  FormSubscribe,
  useFormController,
  useFormFieldState,
  useFormSelector,
  useFormValue,
} from './modern/react';
import { ResetButton } from './ResetButton/ResetButton';
import { SubmitButton } from './SubmitButton/SubmitButton';
import { SubmitError } from './SubmitError';
import { useForm } from './use-form';

import type { FormRootComponent } from './Form';

export interface FormComponent extends FormRootComponent {
  Item: typeof Field;
  SubmitError: typeof SubmitError;
  Submit: typeof SubmitButton;
  Reset: typeof ResetButton;
  useForm: typeof useForm;
  useController: typeof useFormController;
  useSelector: typeof useFormSelector;
  useValue: typeof useFormValue;
  useFieldState: typeof useFormFieldState;
  Subscribe: typeof FormSubscribe;
  useControllerContext: typeof useFormControllerContext;
}

const Form: FormComponent = Object.assign(_Form, {
  Item: Field,
  useForm,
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
export * from './SubmitButton/SubmitButton';
export * from './ResetButton/ResetButton';
export * from './use-field';
export { useFormProps, Form, Field, useForm, FormContext, FormScopeMask };
export type { CubeFormProps } from './Form';
export type { CubeFieldProps } from './Field';
export type { ModernFormProps } from './ModernFormRoot';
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
export type { CubeFormInstance } from './use-form';
export type { FieldTypes, Fields } from './types';

export type {
  FormField,
  FormFieldOptions,
  FormFieldContext,
} from './modern/field';
export type { FormReadValue, FormValues } from './modern/read-types';
