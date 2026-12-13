import { FocusableRef } from '@react-types/shared';
import { forwardRef } from 'react';

import { useProviderProps } from '../../providers/Provider';
import { Button, CubeButtonProps } from '../Button/Button';

import { isFormController } from './backend';
import { ControllerSubmitButton } from './engine/ControllerActions';
import { useFormProps } from './FormContext';
import { FieldTypes } from './types';

import type { FormController } from './engine/controller';

export interface CubeSubmitButtonProps<
  T extends object = FieldTypes,
> extends Omit<CubeButtonProps, 'form'> {
  /** The controller, when the button is not inside its `<Form>`. */
  form?: FormController<T>;
  /** Disable after validation fails. Defaults to false so submit can show errors. */
  disableOnInvalid?: boolean;
}

function SubmitButton(
  props: CubeSubmitButtonProps,
  ref: FocusableRef<HTMLElement>,
) {
  const resolved = useFormProps(props);
  const { isDisabled: isContextDisabled } = useProviderProps(
    {} as CubeButtonProps,
  );

  if (isFormController(resolved.form)) {
    return (
      <ControllerSubmitButton
        {...resolved}
        form={resolved.form as FormController}
        buttonRef={ref}
      />
    );
  }

  // No controller: a plain submit button for a native form.
  const {
    form: _form,
    disableOnInvalid: _disableOnInvalid,
    isDisabled,
    ...otherProps
  } = resolved;

  return (
    <Button
      ref={ref}
      type="primary"
      htmlType="submit"
      isDisabled={isDisabled || isContextDisabled}
      {...otherProps}
    />
  );
}

const _SubmitButton = forwardRef(SubmitButton);

_SubmitButton.displayName = 'SubmitButton';

export { _SubmitButton as SubmitButton };
