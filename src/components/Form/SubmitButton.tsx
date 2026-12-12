import { FocusableRef } from '@react-types/shared';
import { forwardRef } from 'react';

import { useProviderProps } from '../../providers/Provider';
import { Button, CubeButtonProps } from '../Button/Button';

import { isModernFormController } from './backend';
import { useFormProps } from './FormContext';
import { ModernSubmitButton } from './modern/ModernActions';
import { FieldTypes } from './types';

import type { FormController } from './modern/controller';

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

  if (isModernFormController(resolved.form)) {
    return (
      <ModernSubmitButton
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
