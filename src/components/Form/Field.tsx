import { Styles } from '@tenphi/tasty';
import { ReactNode } from 'react';

import { useValidationProps } from '../../hooks/use-validation-props';
import { FieldBaseProps } from '../../types/form';
import { warnAboutLegacyTooltip } from '../../utils/legacy-tooltip';
import { FieldWrapper } from '../FieldWrapper/FieldWrapper';

import { useFormProps } from './FormContext';

export interface CubeFieldProps extends Pick<
  FieldBaseProps,
  | 'id'
  | 'label'
  | 'labelPosition'
  | 'labelStyles'
  | 'labelProps'
  | 'labelSuffix'
  | 'labelTooltip'
  | 'extra'
  | 'description'
  | 'message'
  | 'errorMessage'
  | 'necessityIndicator'
  | 'isRequired'
  | 'isOptional'
  | 'isHidden'
  | 'isDisabled'
  | 'isInvalid'
  | 'isValid'
  | 'validationState'
> {
  styles?: Styles;
  /**
   * The content the label describes: a value, a snippet, a group of controls.
   * Not an input: an input takes its label, description and messages itself.
   */
  children?: ReactNode;
}

/**
 * A label, description and messages around content that is not an input. It
 * follows the layout of an enclosing `<Form>` and binds nothing.
 */
export function Field(props: CubeFieldProps) {
  const {
    id,
    children,
    label,
    labelPosition = 'top',
    labelStyles,
    labelProps,
    labelSuffix,
    labelTooltip,
    extra,
    description,
    message,
    errorMessage,
    necessityIndicator,
    isRequired,
    isOptional,
    isHidden,
    isDisabled,
    isInvalid,
    isValid,
    styles,
  } = useValidationProps(useFormProps(props)) as CubeFieldProps;

  if (label) {
    warnAboutLegacyTooltip(props);
  }

  if (children == null) return null;

  return (
    <FieldWrapper
      isHidden={isHidden}
      isDisabled={isDisabled}
      isInvalid={!!isInvalid}
      isValid={!!isValid}
      necessityIndicator={necessityIndicator}
      isRequired={isRequired}
      isOptional={isOptional}
      label={label}
      labelProps={id ? { ...labelProps, for: id } : labelProps}
      extra={extra}
      labelTooltip={labelTooltip}
      message={message}
      description={description}
      errorMessage={errorMessage}
      Component={<>{children}</>}
      styles={styles}
      labelPosition={labelPosition}
      labelStyles={labelStyles}
      labelSuffix={labelSuffix}
    />
  );
}
