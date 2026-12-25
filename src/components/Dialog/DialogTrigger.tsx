import { PressResponder } from '@react-aria/interactions';
import { useMediaQuery } from '@react-spectrum/utils';
import { Styles } from '@tenphi/tasty';
import {
  Fragment,
  ReactElement,
  RefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  OverlayTriggerProps,
  Placement,
  PositionProps,
  useOverlayTrigger,
} from 'react-aria';
import { OverlayTriggerState, useOverlayTriggerState } from 'react-stately';

import { useCombinedRefs } from '../../hooks/use-combined-refs';
import { useEvent } from '../../hooks/use-event';
import { useLayoutEffect } from '../../hooks/use-layout-effect';
import { useOpenKey } from '../../hooks/use-open-key';
import { useOverlayPosition } from '../../hooks/use-overlay-position';
import { isInsideOverlay, usePopoverSync } from '../../hooks/use-popover-sync';
import { isOwnActionsPress } from '../../utils/actions-run';
import { generateRandomId } from '../../utils/random';
import { CONTEXT_MENU_TARGET_ATTRIBUTE } from '../Menu/context-menu-target';
import { Modal } from '../Modal/Modal';
import { Popover } from '../Modal/Popover';
import { Tray } from '../Modal/Tray';
import { WithCloseBehavior } from '../Modal/types';

import { DialogContainer } from './DialogContainer';
import { DialogContext } from './DialogContext';
import { useDialogOpenSync } from './use-dialog-open-sync';
import {
  DiscardChangesDialog,
  useDismissConfirmation,
} from './use-dismiss-confirmation';
import {
  readOpener,
  resolveOpener,
  restoreFocusTo,
} from './use-retained-dialog-focus';

import type { Opener } from './use-retained-dialog-focus';

export type CubeDialogClose = (close: () => void) => ReactElement;

export interface CubeDialogTriggerProps
  extends Omit<OverlayTriggerProps, 'type'>, PositionProps, WithCloseBehavior {
  /** The Dialog and its trigger element. See the DialogTrigger [Content section](#content) for more information on what to provide as children. */
  children: [
    ReactElement | ((state: OverlayTriggerState) => ReactElement),
    CubeDialogClose | ReactElement,
  ];
  /**
   * The type of Dialog that should be rendered. See the DialogTrigger [types section](#dialog-types) for an explanation on each.
   * @default 'modal'
   */
  type?:
    | 'modal'
    | 'popover'
    | 'tray'
    | 'fullscreen'
    | 'fullscreenTakeover'
    | 'panel';
  /** The type of Dialog rendered on mobile, defaulting to `type`. See DialogTrigger [types section](#dialog-types) for an explanation on each. */
  mobileType?:
    | 'modal'
    | 'tray'
    | 'fullscreen'
    | 'fullscreenTakeover'
    | 'panel'
    | 'popover';
  placement?: Placement;
  /**
   * Has no effect: popovers render no arrow.
   * @deprecated Popovers never render an arrow, so there is nothing to hide.
   */
  hideArrow?: boolean;
  /** The ref of the element the Dialog should visually attach itself to. Defaults to the trigger button if not defined. A popover closes when this element scrolls, as one attached to its trigger does. */
  targetRef?: RefObject<HTMLElement | null>;
  /**
   * Whether passive dismissal (Escape or an outside click) can close the dialog. Explicit dialog actions can still close it.
   * A popover that is not dismissable lets an outside press through to the control it lands on, including a text field, which can take focus. It stays open when another popover opens, and closes when a modal, tray, fullscreen or panel dialog opens from another `DialogTrigger`.
   */
  isDismissable?: boolean;
  /** Whether pressing the escape key to close the dialog should be disabled. */
  isKeyboardDismissDisabled?: boolean;
  /**
   * Whether Escape, an outside click and the close button ask "Discard
   * changes?" before they close the dialog. Unset, they ask while a form
   * inside (a `DialogForm` or a `Form`) has unsaved edits. Explicit
   * actions (submit, Cancel, the `close` function) never ask, and a popover
   * never does: it closes on its own in more ways than these.
   */
  confirmDismiss?: boolean;
  /** The screen breakpoint for the mobile type */
  mobileViewport?: number;
  /** The style map for the overlay **/
  styles?: Styles;
  shouldCloseOnInteractOutside?: (element: Element) => boolean;
  onDismiss?: (action?: string) => void;
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  defaultOpen?: boolean;
  shouldFlip?: boolean;
  shouldUpdatePosition?: boolean;
  /** Minimum padding in pixels between the popover and viewport edges */
  containerPadding?: number;
  /**
   * Whether focus returns to the trigger when the dialog closes. Defaults to
   * `true`.
   *
   * The restore is skipped automatically whenever the action that closed the
   * dialog has already moved focus somewhere else, so an action that opens a
   * panel/dialog/inline editor and focuses it needs nothing here. Pass `false`
   * for the remaining case: a surface that claims focus *later* than the
   * dialog's own restore (after an async load, an entry animation, or a
   * `requestAnimationFrame`), where the trigger would otherwise take focus
   * first and produce a visible flash.
   */
  shouldRestoreFocus?: boolean;
}

/**
 * DialogTrigger serves as a wrapper around a Dialog and its associated trigger, linking the Dialog's
 * open state with the trigger's press state. Additionally, it allows you to customize the type and
 * positioning of the Dialog.
 */
export function DialogTrigger(props: CubeDialogTriggerProps) {
  let {
    children,
    type = 'modal',
    mobileType = type,
    hideArrow,
    targetRef,
    onDismiss,
    isDismissable = true,
    isKeyboardDismissDisabled,
    confirmDismiss,
    styles,
    mobileViewport = 700,
    hideOnClose,
    shouldCloseOnInteractOutside,
    shouldRestoreFocus = true,
    ...positionProps
  } = props;

  if (!Array.isArray(children) || children.length > 2) {
    throw new Error('DialogTrigger must have exactly 2 children');
  }
  // if a function is passed as the second child, it won't appear in toArray
  let [trigger, content] = children;

  // The type asked for, before a phone width swaps in `mobileType`: a popover
  // shown as a tray still sizes to its content.
  const requestedType = type;

  // Apply the mobile type at the configured breakpoint.
  let isMobile = useMediaQuery(`(max-width: ${mobileViewport}px)`);
  if (isMobile) {
    // handle cases where desktop popovers need a close button for the mobile modal view
    if (type !== 'modal' && mobileType === 'modal') {
      isDismissable = true;
    }

    type = mobileType;
  }

  let state = useOverlayTriggerState(props);

  if (typeof trigger === 'function') {
    trigger = trigger(state);
  }

  // A dialog reopened while it still plays its exit mounts afresh, as one
  // opened after it does, so its opening focus runs again — see `useOpenKey`.
  // Its `FocusScope` then reads the trigger as where focus returns, as the
  // trigger took focus back when the dialog closed (`DialogTriggerBase`,
  // `PopoverTrigger`). `DialogContainer` has no trigger, so focus stays in a
  // dialog it closes, and it keeps that dialog, and where focus returns, for a
  // reopen during the exit. A kept dialog (`hideOnClose`) keeps its contents
  // across openings.
  const openKey = useOpenKey(state.isOpen);
  const dialog = (
    <Fragment key={hideOnClose ? undefined : openKey}>
      {typeof content === 'function' ? content(state.close) : content}
    </Fragment>
  );

  let wasOpen = useRef(false);
  let isExiting = useRef(false);
  let onExiting = () => (isExiting.current = true);
  let onExited = () => (isExiting.current = false);

  wasOpen.current = state.isOpen;

  // Shared identity + refs for `usePopoverSync`. Allocating here (rather than
  // inside the branch-specific sub-trees) keeps a single sync registration for
  // the lifetime of the trigger, even when `type` flips between popover and
  // modal at the mobile breakpoint. The refs are then threaded into the
  // appropriate branch so existing positioning / useOverlayTrigger hooks keep
  // their original ref targets and `usePopoverSync`'s `contains()` check has a
  // real DOM node to query.
  const dialogSyncId = useMemo(() => generateRandomId(), []);
  const syncTriggerRef = useRef<HTMLElement | null>(null);
  const syncOverlayRef = useRef<HTMLElement | null>(null);

  // Only popover-type Dialogs participate in the "press inside dismisses
  // me" / "peer popover opening dismisses me" behaviours: modals, trays,
  // fullscreen and panel Dialogs are persistent workspaces and must not be
  // yanked closed via the EventBus (which would bypass `isDismissable` and
  // call `state.close()` directly). Non-popover types DO still EMIT
  // `popover:open`, so opening a modal correctly dismisses peer popovers.
  //
  // A popover that is not dismissable does not listen to `popover:open`: a
  // peer popover leaves it open, as any other outside press does. A modal,
  // tray, fullscreen or panel Dialog opening still closes it, through
  // `useDialogOpenSync` below.
  const isPopoverFlavored = type === 'popover';
  usePopoverSync({
    menuId: dialogSyncId,
    isOpen: state.isOpen,
    onClose: () => state.close(),
    triggerRef: syncTriggerRef,
    containerRef: syncOverlayRef,
    dismissOnInnerButtonPress: isPopoverFlavored,
    closeOnPeerOpen: isPopoverFlavored && isDismissable,
  });
  useDialogOpenSync({
    emits: !isPopoverFlavored,
    closes: isPopoverFlavored && !isDismissable,
    state,
    triggerRef: syncTriggerRef,
    overlayRef: syncOverlayRef,
  });

  useEffect(() => {
    return () => {
      if (
        (wasOpen.current || isExiting.current) &&
        type !== 'popover' &&
        type !== 'tray'
      ) {
        console.warn(
          'CubeUIKit: A DialogTrigger unmounted while open. This is likely due to being placed within a trigger that unmounts or inside a conditional. Consider using a DialogContainer instead.',
        );
      }
    };
  }, []);

  const { requestDismiss, registerUnsavedChanges, confirmationProps } =
    useDismissConfirmation(
      type === 'popover' ? false : confirmDismiss,
      state.isOpen,
    );

  function close(action?: string) {
    onDismiss && onDismiss(action);
    state.close();
  }

  // Explicit dialog actions close at once. A passive dismissal (Escape or an
  // outside click) needs `isDismissable`, and asks first while the dialog
  // holds unsaved edits.
  function onClose(action, fromAction = false) {
    if (fromAction) close(action);
    else if (isDismissable) requestDismiss(() => close(action));
  }

  const confirmation = confirmationProps && (
    <DialogContainer {...confirmationProps}>
      <DiscardChangesDialog />
    </DialogContainer>
  );

  if (type === 'popover') {
    return (
      <PopoverTrigger
        {...positionProps}
        hideOnClose={hideOnClose}
        state={state}
        styles={styles}
        targetRef={targetRef}
        trigger={trigger}
        content={dialog}
        isDismissable={isDismissable}
        isKeyboardDismissDisabled={isKeyboardDismissDisabled}
        hideArrow={hideArrow}
        shouldCloseOnInteractOutside={shouldCloseOnInteractOutside}
        shouldRestoreFocus={shouldRestoreFocus}
        syncTriggerRef={syncTriggerRef}
        syncOverlayRef={syncOverlayRef}
        triggerType={type}
        onClose={onClose}
      />
    );
  }

  let renderOverlay = () => {
    switch (type) {
      case 'panel':
      case 'fullscreen':
      case 'fullscreenTakeover':
      case 'modal':
        return (
          <Modal
            ref={syncOverlayRef}
            hideOnClose={hideOnClose}
            isOpen={state.isOpen}
            isDismissable={isDismissable}
            type={type}
            isKeyboardDismissDisabled={isKeyboardDismissDisabled}
            styles={styles}
            shouldCloseOnInteractOutside={shouldCloseOnInteractOutside}
            onClose={onClose}
            onExiting={onExiting}
            onExited={onExited}
          >
            {dialog}
          </Modal>
        );
      case 'tray':
        return (
          <Tray
            ref={syncOverlayRef}
            hideOnClose={hideOnClose}
            isOpen={state.isOpen}
            isKeyboardDismissDisabled={isKeyboardDismissDisabled}
            styles={styles}
            onClose={onClose}
          >
            {dialog}
          </Tray>
        );
    }
  };

  return (
    <>
      <DialogTriggerBase
        type={type}
        requestedType={requestedType}
        state={state}
        isDismissable={isDismissable}
        trigger={trigger}
        overlay={renderOverlay()}
        hideOnClose={hideOnClose}
        syncTriggerRef={syncTriggerRef}
        overlayRef={syncOverlayRef}
        shouldRestoreFocus={shouldRestoreFocus}
        requestDismiss={requestDismiss}
        registerUnsavedChanges={registerUnsavedChanges}
        onClose={onClose}
      />
      {confirmation}
    </>
  );
}

function PopoverTrigger(allProps) {
  let {
    state,
    styles,
    targetRef,
    trigger,
    content,
    hideArrow,
    onClose,
    isDismissable,
    isKeyboardDismissDisabled,
    hideOnClose,
    shouldCloseOnInteractOutside,
    shouldRestoreFocus,
    keepOpenOnScroll,
    syncTriggerRef,
    syncOverlayRef,
    triggerType,
    ...props
  } = allProps;

  let triggerRef = useRef<HTMLButtonElement>(null);
  let overlayRef = useRef<HTMLDivElement>(null);
  // What the popover is positioned against, and closes on scroll with.
  let anchorRef = targetRef || triggerRef;

  // Mirror the trigger/overlay DOM nodes into the parent-owned sync refs.
  //
  // We deliberately do NOT use `useCombinedRefs` here: that hook returns a
  // brand new internal ref and propagates to the passed refs via a regular
  // `useEffect` (post-commit). `useOverlayPosition` below reads
  // `triggerRef.current` in its own layout effect during the SAME commit, so
  // if `triggerRef` only receives the DOM node via a delayed effect, the
  // first measurement sees `null` and the popover positions at the document
  // origin until something forces a re-measure.
  //
  // Keeping `triggerRef`/`overlayRef` as the direct React refs preserves
  // synchronous assignment for `useOverlayPosition`. The sync refs are only
  // ever read inside `popover:open` handlers, which fire via setTimeout(0),
  // so a layout-effect mirror is more than fast enough.
  useLayoutEffect(() => {
    if (syncTriggerRef) {
      syncTriggerRef.current = targetRef?.current ?? triggerRef.current ?? null;
    }
    if (syncOverlayRef) {
      syncOverlayRef.current = overlayRef.current ?? null;
    }
  });

  let {
    overlayProps: popoverProps,
    placement,
    arrowProps,
    updatePosition,
  } = useOverlayPosition({
    targetRef: anchorRef,
    overlayRef: overlayRef,
    placement: props.placement,
    containerPadding: props.containerPadding,
    offset: props.offset ?? 8,
    crossOffset: props.crossOffset,
    shouldFlip: props.shouldFlip,
    shouldUpdatePosition: props.shouldUpdatePosition,
    isOpen: state.isOpen,
  });

  let overlayTriggerState = state;

  if (keepOpenOnScroll) {
    overlayTriggerState = { ...state, close: updatePosition };
  }

  // Registers the close (or, with `keepOpenOnScroll`, the reposition) that
  // `useOverlayPosition` runs when the anchor scrolls. It is looked up by the
  // anchor element, so it has to be registered there: with `targetRef` the
  // trigger ref is never attached, and the popover stayed open while its
  // anchor scrolled away.
  let { triggerProps, overlayProps } = useOverlayTrigger(
    { type: 'dialog' },
    overlayTriggerState,
    anchorRef,
  );

  let triggerPropsWithRef = {
    ...triggerProps,
    ref: targetRef ? undefined : triggerRef,
  };

  // Mirror the Select/ComboBox/MenuTrigger pattern: when an outside click lands
  // on ANOTHER popover trigger, return `false` so react-aria's `useOverlay`
  // does NOT `stopPropagation()` the click. The click then reaches that trigger,
  // its popover opens, and `usePopoverSync` closes this one via the EventBus.
  // Without this, react-aria swallows every outside click and a single click on
  // a sibling trigger can't open it while this popover is open.
  const resolveShouldCloseOnInteractOutside = useEvent(
    (el: Element): boolean => {
      // The caller's own predicate is asked FIRST, so an explicit "keep me open
      // for this element" wins over every automatic behaviour below (CUB-4113).
      // It used to be consulted last, which made the prop inert for every
      // `Button` / `ItemButton`: those carry `data-popover-dismiss`, so the
      // auto-dismiss branch matched and closed the popover before the predicate
      // was ever asked.
      //
      // Asked before every lookup below, not just inside the "outside any
      // trigger" branch: a trigger can own interactive controls of its own, and
      // those used to be decided without the predicate ever being asked.
      //
      // React Aria hands over the element the pointer landed on — for a
      // `Button` that is the label inside it, not the `<button>` — so a
      // predicate that guards an element has to use `contains()` rather than an
      // identity check.
      if (shouldCloseOnInteractOutside && !shouldCloseOnInteractOutside(el)) {
        return false;
      }

      // A press in an overlay opened from this one isn't outside it.
      if (isInsideOverlay(el, overlayRef.current)) return false;

      const ownTrigger = targetRef?.current ?? triggerRef.current;

      // A press on our OWN trigger's actions run — an `ItemButton` row's
      // `actions`, a picker's clear button — is not a press outside. The run is
      // rendered as a sibling of the trigger (see `ItemActionsWrapper`), so the
      // `contains` checks below cannot recognise it and we dismissed instead,
      // which cost the action its press: the first press on `Reset` while the
      // popover was open only closed the popover and never ran.
      if (isOwnActionsPress(el, ownTrigger)) return false;

      const popoverTriggerEl = el.closest('[data-popover-trigger]');
      if (!popoverTriggerEl) {
        if (el.closest('[data-popover-keep]')) return false;
        // Plain interactive controls (Button, ItemButton) opt in via
        // `data-popover-dismiss`. Schedule the close after the click finishes so
        // the control's `onPress` runs first instead of losing the click to
        // useOverlay's stopPropagation.
        if (el.closest('[data-popover-dismiss]')) {
          setTimeout(() => state.close(), 0);
          return false;
        }
        return true;
      }
      // Clicking our own trigger again should dismiss us.
      if (popoverTriggerEl === ownTrigger || ownTrigger?.contains(el))
        return true;
      // A `useContextMenu` target, such as a table with a menu per row, is
      // marked as a trigger but opens nothing on an ordinary press. Close
      // after the press, as `data-popover-dismiss` and `MenuTrigger` do, so
      // the target still gets it. `data-popover-keep` inside it still keeps.
      if (
        popoverTriggerEl.hasAttribute(CONTEXT_MENU_TARGET_ATTRIBUTE) &&
        !el.closest('[data-popover-keep]')
      ) {
        setTimeout(() => state.close(), 0);
        return false;
      }
      // Another popover's trigger: let the click through so it can open.
      return false;
    },
  );

  // Hand focus back as the popover closes, not when its dialog's `FocusScope`
  // unmounts at the end of the exit: until then focus sits in a popover that
  // is going away, and the key pressed next lands there, so `Enter` picked or
  // cleared the option a picker's list was on (CUB-8552). Modal types hand it
  // back as they close too, in `DialogTriggerBase`.
  //
  // It goes where that scope would send it: to the element focused when the
  // popover opened, read in the render that opens it, and only while focus is
  // still in the popover or lost to `<body>`. Focus left in another overlay
  // that is closing is that overlay's to return, as a page menu whose item
  // closed this popover returns it to its own trigger. After a timeout, as in
  // `MenuTrigger`, so an action that moved focus to a surface it opened has
  // done so first. Reopened before it runs, the cleanup cancels it.
  //
  // Reopened during its exit, it also keeps the newest earlier opener that
  // still resolves, as a fallback for when the new one is gone by the close or
  // inside the popover: focus can still be in the closing contents, which the
  // reopen replaces, or lost to `<body>`. An opener a reopen has replaced no
  // longer resolves, so the fallback passes on through any number of them.
  // A kept dialog (`hideOnClose`) is not replaced, so an opener inside it
  // still resolves and can displace the fallback: after two such reopens in
  // one task, focus returns at the end of the exit instead, through
  // `useRetainedDialogFocus`, as before. Both clear once an exit ends, so an
  // opening after that starts afresh.
  const [opening, setOpening] = useState<{
    isOpen: boolean;
    opener: Opener | null;
    fallback: Opener | null;
  }>({ isOpen: false, opener: null, fallback: null });

  if (opening.isOpen !== state.isOpen) {
    setOpening(
      state.isOpen
        ? {
            isOpen: true,
            opener: readOpener(),
            fallback: resolveOpener(opening.opener)
              ? opening.opener
              : opening.fallback,
          }
        : { ...opening, isOpen: false },
    );
  }

  // Its return ran long before, so a closed popover holds no removed opener.
  const onExited = () =>
    setOpening((current) =>
      current.isOpen
        ? current
        : { isOpen: false, opener: null, fallback: null },
    );

  const { opener, fallback } = opening;

  useEffect(() => {
    if (state.isOpen || !shouldRestoreFocus || (!opener && !fallback)) return;

    const timer = setTimeout(() => {
      const popover = overlayRef.current;
      const activeElement = document.activeElement;

      if (
        activeElement &&
        activeElement !== document.body &&
        !popover?.contains(activeElement)
      ) {
        return;
      }

      const node = [opener, fallback]
        .map(resolveOpener)
        .find((candidate) => candidate && !popover?.contains(candidate));

      if (node) restoreFocusTo(node);
    }, 0);

    return () => clearTimeout(timer);
  }, [state.isOpen, opener, fallback, shouldRestoreFocus]);

  let overlay = (
    <Popover
      ref={overlayRef}
      styles={styles}
      hideOnClose={hideOnClose}
      isOpen={state.isOpen}
      // oxlint-disable-next-line tasty/no-style-prop -- React Aria's overlay positioning computes these coordinates
      style={popoverProps.style}
      placement={placement ?? undefined}
      arrowProps={arrowProps}
      // Not dismissable: an outside press is left alone entirely, so it
      // reaches the control it landed on and nothing below is asked.
      isDismissable={isDismissable}
      isKeyboardDismissDisabled={isKeyboardDismissDisabled}
      hideArrow={hideArrow}
      shouldCloseOnInteractOutside={resolveShouldCloseOnInteractOutside}
      onClose={onClose}
      onExited={onExited}
    >
      {content}
    </Popover>
  );

  return (
    <DialogTriggerBase
      type="popover"
      state={state}
      triggerProps={triggerPropsWithRef}
      dialogProps={overlayProps}
      trigger={trigger}
      overlay={overlay}
      overlayRef={overlayRef}
      isDismissable={isDismissable}
      shouldRestoreFocus={shouldRestoreFocus}
      onClose={onClose}
    />
  );
}

function DialogTriggerBase(props: any) {
  const ref = useCombinedRefs<HTMLElement>(props.ref);
  const wasOpenRef = useRef(false);
  const overlayRef: RefObject<HTMLElement | null> | undefined =
    props.overlayRef;

  // Mirror the press-responder DOM node into the parent's sync trigger ref.
  // Done via `useLayoutEffect` rather than threading through `useCombinedRefs`
  // for consistency with `PopoverTrigger` (see comment there) — keeps the
  // sync-ref population deterministic regardless of branch.
  useLayoutEffect(() => {
    if (props.syncTriggerRef) {
      props.syncTriggerRef.current = ref.current ?? null;
    }
  });

  let {
    type,
    requestedType,
    state,
    onClose,
    isDismissable,
    dialogProps = {},
    triggerProps = {},
    overlay,
    trigger,
    shouldRestoreFocus = true,
    requestDismiss,
    registerUnsavedChanges,
  } = props;

  let context = {
    type,
    requestedType,
    // Explicit dialog actions can close even when passive dismissal is disabled.
    onClose: (action?: string) => onClose?.(action, true),
    isDismissable,
    isOpen: state.isOpen,
    requestDismiss,
    registerUnsavedChanges,
    // Reaches `Dialog`'s `FocusScope`, which restores at the end of the exit
    // whatever `PopoverTrigger`'s return at close leaves for a popover-type
    // dialog (`Dialog` itself, for a retained one). `useDialog` filters it out
    // of the DOM props.
    shouldRestoreFocus,
    ...dialogProps,
  };

  // Whether focus has been claimed by something outside the closing dialog —
  // the signal that an action handed focus off and the trigger must not take
  // it back. Same rule as `MenuTrigger` (see CUB-3962): an action that opens
  // a panel, another dialog or an inline editor focuses that surface, and
  // restoring here would undo the hand-off.
  //
  // Focus still inside the overlay means nobody claimed it (the pressed
  // control keeps focus while the overlay plays its ~350ms exit animation),
  // and focus on `<body>` or on a detached node means the focused element
  // went away with the dialog. Both belong back on the trigger.
  const hasFocusMovedOutsideDialog = useEvent(() => {
    const activeElement = document.activeElement;

    if (!activeElement || activeElement === document.body) return false;
    if (!activeElement.isConnected) return false;

    return !(
      overlayRef?.current?.contains(activeElement) ||
      ref.current?.contains(activeElement)
    );
  });

  // Restore focus manually when the dialog closes.
  //
  // Live for modal/tray/fullscreen/panel types only: in the popover branch
  // `triggerProps` carries its own `ref`, which overrides the `ref={ref}` on
  // `PressResponder` below, so `ref.current` stays null and this is a no-op.
  // Popovers hand focus back from `PopoverTrigger` as they close instead, to
  // the element focused when they opened (with `targetRef`, the trigger is
  // not what they are anchored to). `Dialog`'s own `<FocusScope restoreFocus>`
  // still restores at the end of the exit whatever that leaves, as `Dialog`
  // does for a dialog `hideOnClose` keeps mounted; all of them decline to
  // restore when focus moved elsewhere.
  useEffect(() => {
    if (!state.isOpen && wasOpenRef.current) {
      wasOpenRef.current = false;
      if (!shouldRestoreFocus) return;
      if (hasFocusMovedOutsideDialog()) return;
      ref.current?.focus();
    } else if (state.isOpen) {
      wasOpenRef.current = true;
    }
  }, [state.isOpen, shouldRestoreFocus, hasFocusMovedOutsideDialog]);

  // Mark popover-type DialogTrigger children with `data-popover-trigger` so
  // `Button` / `ItemButton`'s default dismiss-on-press behaviour treats them
  // as popover triggers (skips the dismiss). Modal/tray/fullscreen children
  // intentionally stay UNMARKED — when a modal-type DialogTrigger lives
  // inside a popover footer, pressing it should dismiss the parent popover
  // (matching the "modal takes over" native UX).
  const triggerExtraProps =
    type === 'popover' ? { 'data-popover-trigger': '' } : {};

  return (
    <Fragment>
      <PressResponder
        ref={ref}
        {...triggerProps}
        {...triggerExtraProps}
        isPressed={
          state.isOpen &&
          type !== 'modal' &&
          type !== 'fullscreen' &&
          type !== 'fullscreenTakeover'
        }
        onPress={state.toggle}
      >
        {trigger}
      </PressResponder>
      <DialogContext.Provider value={context}>{overlay}</DialogContext.Provider>
    </Fragment>
  );
}
