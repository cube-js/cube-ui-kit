import {
  ForwardedRef,
  forwardRef,
  isValidElement,
  ReactNode,
  useContext,
} from 'react';

import { useI18n } from '../../i18n/use-i18n';
import { Alert } from '../Alert/Alert';
import { CubeAlertProps } from '../Alert/types';

import { FormControllerContext } from './engine/FormControllerContext';
import { useFormSelector } from './engine/react';

import type { FormController } from './engine/controller';

type SubmitErrorContextProps = {
  submitError?: unknown;
};

export interface CubeSubmitErrorProps extends CubeAlertProps {
  form?: FormController<any>;
  renderError?: (error: unknown) => ReactNode;
}

function ErrorAlert(
  {
    submitError,
    renderError,
    ...props
  }: CubeSubmitErrorProps & SubmitErrorContextProps,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const { t } = useI18n();

  if (!submitError) {
    return null;
  }

  if (renderError)
    return (
      <Alert ref={ref} theme="danger" {...props}>
        {renderError(submitError)}
      </Alert>
    );

  if (
    !isValidElement(submitError as ReactNode) &&
    typeof submitError !== 'string'
  ) {
    submitError = t('form.internalError', 'Internal error');
  }

  return (
    <Alert ref={ref} theme="danger" {...props}>
      {submitError as ReactNode}
    </Alert>
  );
}

const ForwardedErrorAlert = forwardRef(ErrorAlert);

function ControllerSubmitError({
  form,
  alertRef,
  ...props
}: CubeSubmitErrorProps & {
  form: FormController<any>;
  alertRef: ForwardedRef<HTMLDivElement>;
}) {
  const submitError = useFormSelector(form, (state) => state.submitError);
  return (
    <ForwardedErrorAlert {...props} ref={alertRef} submitError={submitError} />
  );
}

function SubmitError(
  { form, ...props }: CubeSubmitErrorProps,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const context = useContext(FormControllerContext);
  const controller = form ?? context;
  return controller ? (
    <ControllerSubmitError {...props} form={controller} alertRef={ref} />
  ) : null;
}

/**
 * An alert that shows a form error message received from the onSubmit callback.
 */
const _SubmitError = forwardRef(SubmitError);

_SubmitError.displayName = 'SubmitError';

export { _SubmitError as SubmitError };
