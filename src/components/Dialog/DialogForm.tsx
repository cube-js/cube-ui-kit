import { useRef } from 'react';

import { useEvent } from '../../hooks/use-event';
import { useLayoutEffect } from '../../hooks/use-layout-effect';
import { useI18n } from '../../i18n/use-i18n';
import { Button } from '../Button/Button';
import { ButtonGroup } from '../ButtonGroup/ButtonGroup';
import { Content } from '../Content/Content';
import { Footer } from '../Footer/Footer';
import { getControllerInternals } from '../Form/engine/controller';
import { FormRoot } from '../Form/FormRoot';
import { SubmitButton } from '../Form/SubmitButton';
import { Header } from '../Header/Header';
import { useOpenTransitionContext } from '../Modal/OpenTransitionContext';
import { Title } from '../Title/Title';

import { withDefaultButtonText } from './default-button-text';
import { Dialog } from './Dialog';
import { useDialogContext } from './DialogContext';

import type { ReactElement } from 'react';
import type { CubeButtonProps } from '../Button/Button';
import type { FormController } from '../Form/engine/controller';
import type { CubeFormProps } from '../Form/Form';
import type { CubeSubmitButtonProps } from '../Form/SubmitButton';
import type { FieldTypes } from '../Form/types';
import type { CubeDialogProps } from './Dialog';

/**
 * DialogForms are a specific type of Dialog. They contain forms to fill.
 */
export interface CubeDialogFormProps<T extends object = FieldTypes>
  extends
    Omit<CubeDialogProps, 'children'>,
    Omit<CubeFormProps<T>, 'role' | 'children' | 'width'> {
  width?: CubeDialogProps['width'];
  /** Whether the submit button has a `danger` theme */
  danger?: boolean;
  /** Properties for submit button. Use `children` to change text. */
  submitProps?: Omit<CubeSubmitButtonProps<T>, 'form'>;
  /** Properties for cancel button. Use `children` to change text. */
  cancelProps?: CubeButtonProps;
  /** Preserve form values after submission or dismissal. */
  preserve?: boolean;
  /**
   * Whether Escape, an outside click and the close button ask "Discard
   * changes?" before they close the dialog. Unset, they ask while a field the
   * user edited differs from its default, unless `preserve` is set. An
   * explicit `confirmDismiss` on the `DialogTrigger` or `DialogContainer` wins.
   */
  confirmDismiss?: boolean;
  /** Whether to hide action button so developer can manually specify them */
  noActions?: boolean;
  /** The title of the dialog */
  title?: string;
  /** Children nodes or render function  */
  children?:
    | CubeFormProps<T>['children']
    | ((onLocalDismiss: () => void) => CubeFormProps<T>['children']);
}

export interface CubeDialogFormRef {
  open: () => void;
  close: () => void;
}

interface DialogSession<T extends object> {
  form: FormController<T>;
  preserve?: boolean;
  ended: boolean;
  wasOpen: boolean;
  /** Ended without `preserve`: reset once the dialog no longer shows it. */
  resetPending: boolean;
  /** The reset waits for a hidden field's blur (`settleAfterBlur`). */
  awaitingBlur?: boolean;
}

/** Ends the editing session: pending work is cancelled at once. */
function endSession<T extends object>(session?: DialogSession<T>) {
  if (!session || session.ended) return;
  session.ended = true;
  getControllerInternals(session.form, '<DialogForm>').store.cancelSubmission();
  session.resetPending = !session.preserve;
}

/**
 * Resets an ended session's form. Only once nothing shows it any more: a reset
 * during the exit animation made the closing dialog flash its defaults.
 */
function settleSession<T extends object>(session?: DialogSession<T>) {
  if (!session?.resetPending) return;
  session.resetPending = false;
  session.form.reset();
}

/**
 * Settles a session whose form left the screen. A retained root stays
 * mounted, so a field in it can still hold focus; its blur comes later, when
 * focus returns to the trigger, and would touch and validate the field after
 * the reset, so the next session opened with an error. The reset waits for
 * that blur instead. It runs on the document after the field's own handler,
 * and a reopening settles the session first anyway.
 */
function settleAfterBlur<T extends object>(
  session: DialogSession<T> | undefined,
  root: Element | null | undefined,
) {
  const focused = root?.ownerDocument.activeElement;
  if (!session?.resetPending || !root || !focused || !root.contains(focused)) {
    settleSession(session);
    return;
  }
  if (session.awaitingBlur) return;
  session.awaitingBlur = true;
  const doc = root.ownerDocument;
  const settle = (event: FocusEvent) => {
    if (!root.contains(event.target as Node)) return;
    doc.removeEventListener('focusout', settle);
    session.awaitingBlur = false;
    settleSession(session);
  };
  doc.addEventListener('focusout', settle);
}

/**
 * A form inside a dialog. The dialog owns the editing session, including
 * retained and hidden roots.
 */
export function DialogForm<T extends object = FieldTypes>(
  props: CubeDialogFormProps<T>,
): ReactElement {
  const {
    form,
    qa,
    title,
    danger,
    submitProps,
    cancelProps,
    noActions,
    preserve,
    confirmDismiss,
    children,
    onDismiss,
    name,
    defaultValues,
    onSubmit,
    onSubmitFailed,
    onValuesChange,
    onReset,
    onResetCapture,
    submitValues,
    labelStyles,
    labelPosition,
    labelWidth,
    orientation,
    requiredMark,
    necessityIndicator,
    isDisabled,
    isReadOnly,
    isInvalid,
    isValid,
    validationState,
    validateTrigger,
    showValid,
    action,
    method,
    target,
    encType,
    autoComplete,
    ...dialogProps
  } = props;
  const { t } = useI18n();
  const { onClose, isOpen } = useDialogContext();
  const internals = getControllerInternals(form, '<DialogForm>');
  const transition = useOpenTransitionContext();
  const isClosing =
    isOpen === undefined
      ? transition?.transitionState === 'exit' ||
        transition?.transitionState === 'unmounted'
      : !isOpen;
  // The form stays on screen while the overlay plays its exit. A retained root
  // reaches `unmounted`; any other root unmounts (the cleanup below). With no
  // overlay there is no exit to wait for.
  const isOffScreen = transition
    ? transition.transitionState === 'unmounted'
    : isClosing;
  const session = useRef<DialogSession<T> | undefined>(undefined);
  const end = () => {
    endSession(session.current);
    if (!transition) settleSession(session.current);
  };
  const dismiss = useEvent(() => {
    end();
    onClose?.();
    onDismiss?.();
  });
  const submitted = useEvent(() => {
    end();
    onClose?.();
  });

  // Escape, outside clicks, and controlled closing belong to the container.
  // Only an open -> closed transition ends a session; hidden initial mounts
  // must not discard a controller that the caller has already populated. The
  // reset waits for the exit to finish, or for a reopening during it: that
  // starts the new session clean, so nothing can erase its edits later.
  useLayoutEffect(() => {
    if (session.current?.form !== form) {
      session.current = {
        form,
        preserve,
        ended: false,
        wasOpen: !isClosing,
        resetPending: false,
      };
    }
    const current = session.current;
    const reopened = !isClosing && !current.wasOpen;
    current.preserve = preserve;
    if (isClosing && current.wasOpen) endSession(current);
    if (reopened) settleSession(current);
    else if (isOffScreen) settleAfterBlur(current, internals.getRootElement());
    if (reopened) current.ended = false;
    current.wasOpen = !isClosing;
  });

  // Portals may relocate (remounting this component) and Strict Mode reconnects
  // effects. A replacement root owns the same session; only a detached
  // controller should reset after real removal. Capture that controller's
  // session, so replacing it cannot apply the new controller's preserve policy.
  useLayoutEffect(() => {
    const own = session.current;
    return () => {
      // An ended session is over once its root goes, so its pending reset is
      // due now. Not left to the check below: a root that remounts during the
      // exit (portal relocation) still has a root element, and the new
      // instance starts a session record of its own, so the reset would be
      // lost and the next opening would show the discarded edits.
      settleSession(own);
      queueMicrotask(() => {
        if (internals.getRootElement()) return;
        endSession(own);
        settleSession(own);
      });
    };
  }, [form, internals]);

  return (
    <Dialog {...dialogProps} qa={`${qa || ''}Dialog`} onDismiss={dismiss}>
      <Header>
        <Title ellipsis>{title}</Title>
      </Header>
      {/*
        The form wraps BOTH slots rather than sitting inside `Content`, so the
        actions can live in a pinned `Footer` while the body scrolls. They still
        have to be inside the `<form>` for submit to work, which is why the form
        is the outer one of the two (CUB-4920). A form placed directly in a
        `Dialog` lays itself out as the dialog's column (see `FormElement`).

        A press on any of its buttons, custom actions included, must not
        dismiss a popover the dialog lives in: a save has to survive
        validation and a slow request. Only presses, though. The broader
        `data-popover-keep` also tells a field's open listbox that a click
        anywhere in the form is not outside it, so the listbox stayed open
        (CUB-5251).
      */}
      <FormRoot
        data-popover-keep-on-press
        form={form}
        qa={qa || 'DialogForm'}
        name={name}
        defaultValues={defaultValues}
        onSubmit={onSubmit}
        onSubmitted={submitted}
        // The root reports the user's edits to the dialog. `preserve` keeps
        // them anyway, so it never asks.
        confirmDismiss={confirmDismiss ?? (preserve ? false : undefined)}
        onSubmitFailed={onSubmitFailed}
        onValuesChange={onValuesChange}
        onReset={onReset}
        onResetCapture={onResetCapture}
        submitValues={submitValues}
        labelStyles={labelStyles}
        labelPosition={labelPosition}
        labelWidth={labelWidth}
        orientation={orientation}
        requiredMark={requiredMark}
        necessityIndicator={necessityIndicator}
        isDisabled={isDisabled}
        isReadOnly={isReadOnly}
        isInvalid={isInvalid}
        isValid={isValid}
        validationState={validationState}
        validateTrigger={validateTrigger}
        showValid={showValid}
        action={action}
        method={method}
        target={target}
        encType={encType}
        autoComplete={autoComplete}
      >
        <Content>
          {typeof children === 'function' ? children(dismiss) : children}
        </Content>

        {!noActions && (
          <Footer>
            <ButtonGroup>
              <SubmitButton
                qa={`${qa || ''}SubmitButton`}
                theme={danger ? 'danger' : undefined}
                {...withDefaultButtonText(
                  submitProps,
                  t('dialogForm.submit', 'Submit'),
                )}
              />
              <Button
                qa={`${qa || ''}CancelButton`}
                onPress={dismiss}
                {...withDefaultButtonText(
                  cancelProps,
                  t('dialogForm.cancel', 'Cancel'),
                )}
              />
            </ButtonGroup>
          </Footer>
        )}
      </FormRoot>
    </Dialog>
  );
}
