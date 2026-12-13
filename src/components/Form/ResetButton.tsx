import { FocusableRef } from '@react-types/shared';
import { forwardRef } from 'react';

import { useProviderProps } from '../../providers/Provider';
import { Button, CubeButtonProps } from '../Button/Button';

import { isModernFormController } from './backend';
import { useFormProps } from './FormContext';
import { ModernResetButton } from './modern/ModernActions';
import { FieldTypes } from './types';

import type { FormController } from './modern/controller';

export interface CubeResetButtonProps<
  T extends object = FieldTypes,
> extends Omit<CubeButtonProps, 'form'> {
  /** The controller, when the button is not inside its `<Form>`. */
  form?: FormController<T>;
}

function ResetButton(
  props: CubeResetButtonProps,
  ref: FocusableRef<HTMLElement>,
) {
  const resolved = useFormProps(props);
  const { isDisabled: isContextDisabled } = useProviderProps(
    {} as CubeButtonProps,
  );

  if (isModernFormController(resolved.form)) {
    return (
      <ModernResetButton
        {...resolved}
        form={resolved.form as FormController}
        buttonRef={ref}
      />
    );
  }

  // No controller: a plain reset button for a native form.
  const { form: _form, isDisabled, ...otherProps } = resolved;

  return (
    <Button
      ref={ref}
      type="primary"
      htmlType="reset"
      isDisabled={isDisabled || isContextDisabled}
      {...otherProps}
    />
  );
}

const _ResetButton = forwardRef(ResetButton);

_ResetButton.displayName = 'ResetButton';

export { _ResetButton as ResetButton };
