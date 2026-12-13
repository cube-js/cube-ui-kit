import { ContainerStyleProps, Styles } from '@tenphi/tasty';
import {
  FormEvent,
  FormHTMLAttributes,
  forwardRef,
  ReactElement,
  ReactNode,
  Ref,
} from 'react';

import { FormBaseProps } from '../../types/form';

import { ModernFormRoot } from './ModernFormRoot';
import { FieldTypes } from './types';

import type { ComponentBaseProps } from '../../utils/component-base-props';
import type { FormController } from './modern/controller';
import type { FormCallbacks } from './modern/types';

export interface FormRootComponent {
  <T extends object = FieldTypes>(
    props: CubeFormProps<T> & { ref?: Ref<HTMLFormElement> },
  ): ReactElement;
}

/** The root owns callback bindings; subscriptions stay in descendants. */
export interface CubeFormProps<T extends object = FieldTypes>
  extends
    FormBaseProps,
    ComponentBaseProps,
    ContainerStyleProps,
    Pick<
      FormHTMLAttributes<HTMLFormElement>,
      'action' | 'autoComplete' | 'encType' | 'method' | 'target'
    > {
  /** The controller created by `Form.useController()`. */
  form: FormController<T>;
  /** Form name */
  name?: string;
  /** Seed defaults in `Form.useController({ defaultValues })` instead. */
  defaultValues?: never;
  /** Runs before a controller reset; preventDefault cancels the reset, including nested controls. */
  onReset?: (event: FormEvent<HTMLFormElement>) => void;
  /** Reserved for controller reset interception. Use onReset to cancel. */
  onResetCapture?: never;
  onSubmit?: FormCallbacks<T, ReactNode>['onSubmit'];
  onSubmitFailed?: FormCallbacks<T, ReactNode>['onSubmitFailed'];
  onValuesChange?: FormCallbacks<T, ReactNode>['onValuesChange'];
  /** Payload selection for native submission, including Enter and external buttons. */
  submitValues?: 'active' | 'all';
  /** The size of the side area with labels. Only for `labelPosition="side"` */
  labelWidth?: Styles['width'];
  orientation?: 'vertical' | 'horizontal';
}

/** @deprecated Use `CubeFormProps`: a form has one engine now. */
export type ModernFormProps<T extends object = Record<string, unknown>> =
  CubeFormProps<T>;

function Form<T extends object>(
  props: CubeFormProps<T>,
  ref: Ref<HTMLFormElement>,
) {
  return <ModernFormRoot {...props} ref={ref} />;
}

/**
 * Forms allow users to enter data that can be submitted while providing alignment and styling for form fields.
 */
const _Form = forwardRef(Form) as unknown as FormRootComponent;

(_Form as any).displayName = 'Form';

export { _Form as Form };
