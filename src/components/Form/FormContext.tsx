import { createContext, ReactNode, useContext } from 'react';

import { FormBaseProps } from '../../types/form';

import { FormControllerContext } from './engine/FormControllerContext';

/**
 * Presentation and configuration that a `<Form>` root hands to the fields
 * below it. No controller in here: that travels in its own context.
 */
export interface FormPresentationContextValue {
  labelPosition?: FormBaseProps['labelPosition'];
  labelStyles?: FormBaseProps['labelStyles'];
  orientation?: 'vertical' | 'horizontal';
  necessityIndicator?: FormBaseProps['necessityIndicator'];
  validateTrigger?: FormBaseProps['validateTrigger'];
  requiredMark?: boolean;
  showValid?: boolean;
  idPrefix?: string;
}

/** What a group hands to the inputs it scopes. */
export interface FormScopeValue {
  isRequired?: boolean;
  isInvalid?: boolean;
  isValid?: boolean;
  isDisabled?: boolean;
}

const EMPTY_PRESENTATION: FormPresentationContextValue = {};
export const EMPTY_FORM_SCOPE: FormScopeValue = {};

export const FormPresentationContext =
  createContext<FormPresentationContextValue>(EMPTY_PRESENTATION);

/** A `<Form>` root resets it, so a form nested in a group starts unscoped. */
export const FormScopeContext = createContext<FormScopeValue>(EMPTY_FORM_SCOPE);

/**
 * Scope the inputs below to a new form context. Radio/Checkbox groups use it
 * for their options: they see the group's validation state, but neither the
 * surrounding form's presentation props nor its controller, so a nested `name`
 * never registers as an independent field.
 */
export function FormScopeMask({
  value,
  children,
}: {
  value: FormScopeValue;
  children?: ReactNode;
}) {
  return (
    <FormControllerContext.Provider value={null}>
      <FormPresentationContext.Provider value={EMPTY_PRESENTATION}>
        <FormScopeContext.Provider value={value}>
          {children}
        </FormScopeContext.Provider>
      </FormPresentationContext.Provider>
    </FormControllerContext.Provider>
  );
}

/**
 * Merge order: the form's presentation, then its controller, then a group's
 * scope, then the props.
 */
export function useFormProps(props) {
  const presentation = useContext(FormPresentationContext);
  const scope = useContext(FormScopeContext);
  const controller = useContext(FormControllerContext);

  return {
    ...presentation,
    ...(controller ? { form: controller } : {}),
    ...scope,
    ...props,
  };
}
