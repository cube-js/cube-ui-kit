import { useEvent } from '../../../hooks/use-event';
import { useProviderProps } from '../../../providers/Provider';
import { Button } from '../../Button/Button';

import { getControllerInternals } from './controller';
import { useFormSelector } from './react';

import type { FocusableRef } from '@react-types/shared';
import type { MouseEvent } from 'react';
import type { CubeButtonProps } from '../../Button/Button';
import type { FormController } from './controller';

export function ControllerSubmitButton({
  form,
  buttonRef,
  onClick,
  disableOnInvalid = false,
  ...props
}: CubeButtonProps & {
  form: FormController<any>;
  buttonRef: FocusableRef<HTMLElement>;
  disableOnInvalid?: boolean;
}) {
  const { isDisabled: contextDisabled } = useProviderProps(
    {} as CubeButtonProps,
  );
  const submitting = useFormSelector(form, (state) => state.isSubmitting);
  const invalid = useFormSelector(form, (state) => state.isInvalid);
  const click = useEvent((event: MouseEvent<HTMLElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    const root = getControllerInternals(form, '<Form.Submit>').getRootElement();
    const button = event.currentTarget as HTMLButtonElement;
    if (root && button.form === root && button.type === 'submit') return;
    event.preventDefault();
    if (root?.isConnected) root.requestSubmit();
    else void form.submit();
  });
  return (
    <Button
      ref={buttonRef}
      type="primary"
      htmlType="submit"
      {...props}
      onClick={click}
      // While submitting, the loading state alone blocks presses: `disabled` would drop focus
      // out of an enclosing dialog, where Escape still cancels the submission. So a caller's own
      // `isLoading` adds to the submission's and can't turn it off.
      isLoading={submitting || props.isLoading}
      isDisabled={
        contextDisabled || props.isDisabled || (disableOnInvalid && invalid)
      }
    />
  );
}

export function ControllerResetButton({
  form,
  buttonRef,
  onClick,
  ...props
}: CubeButtonProps & {
  form: FormController<any>;
  buttonRef: FocusableRef<HTMLElement>;
}) {
  const { isDisabled: contextDisabled } = useProviderProps(
    {} as CubeButtonProps,
  );
  const canReset = useFormSelector(form, (state) => state.canReset);
  const reset = useEvent((event: MouseEvent<HTMLElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    const root = getControllerInternals(form, '<Form.Reset>').getRootElement();
    const button = event.currentTarget as HTMLButtonElement;
    if (root && button.form === root && button.type === 'reset') return;
    event.preventDefault();
    if (root?.isConnected) root.reset();
    else form.reset();
  });
  return (
    <Button
      ref={buttonRef}
      type="primary"
      htmlType="button"
      {...props}
      onClick={reset}
      isDisabled={contextDisabled || props.isDisabled || !canReset}
    />
  );
}
