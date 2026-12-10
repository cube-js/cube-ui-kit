import { useObjectRef } from '@react-aria/utils';
import { BaseProps, tasty } from '@tenphi/tasty';
import { ForwardedRef, forwardRef, HTMLAttributes } from 'react';
import { AriaOverlayProps, useModal, useOverlay } from 'react-aria';

import { mergeRefs } from '../../hooks/use-combined-refs';
import { useFrameFocusDismiss } from '../../hooks/use-frame-focus-dismiss';
import { useOverlayEscapeGuard } from '../../hooks/use-overlay-escape-guard';
import { mergeProps } from '../../utils/merge-props';

import { useModalLayerRef } from './ModalContainmentProvider';
import { CubeOverlayProps, Overlay } from './Overlay';
import { TransitionState } from './types';

import type { PlacementAxis } from '../../types';
import type { Props } from '../../types/props';

const PopoverElement = tasty({
  role: 'presentation',
  styles: {
    display: 'initial',
    hide: {
      '': true,
      'enter | entered': false,
      exit: false,
      unmounted: true,
    },
    pointerEvents: 'auto',
    position: 'absolute',
    // Fades and scales out of its trigger, as Select's and ListBoxPopover's
    // lists do. `useOverlayPosition` sets the trigger's place in the style it
    // positions this with, over this default. The curve decelerates, so it
    // looks open, or gone, early in the duration.
    '$trigger-anchor-point': 'top center',
    transformOrigin: '$trigger-anchor-point',
    transition:
      'opacity $disclosure-transition cubic-bezier(0, 0, .2, 1), visibility 0ms linear, scale $disclosure-transition cubic-bezier(0, 0, .2, 1)',
    scale: {
      '': '.9',
      open: '1',
    },
    opacity: {
      '': 0,
      open: '.9999',
    },
  },
});

export interface CubePopoverProps
  extends BaseProps, AriaOverlayProps, CubeOverlayProps, TransitionState {
  container?: HTMLElement;
  placement?: PlacementAxis;
  arrowProps?: HTMLAttributes<HTMLElement>;
  /** @deprecated Has no effect: the popover renders no arrow. */
  hideArrow?: boolean;
  isOpen?: boolean;
  onClose?: () => void;
  shouldCloseOnBlur?: boolean;
  isNonModal?: boolean;
  isDismissable?: boolean;
  shouldCloseOnInteractOutside?: (element: Element) => boolean;
}

function Popover(props: CubePopoverProps, ref: ForwardedRef<HTMLElement>) {
  let {
    qa,
    style,
    styles,
    children,
    placement,
    arrowProps,
    isNonModal,
    isDismissable = true,
    ...otherProps
  } = props;

  let domRef = useObjectRef(ref);

  // `useOverlay` has to run here rather than inside `PopoverWrapper`, on the
  // *logical* open state — `Overlay` hands its child an `isOpen` that only
  // turns true once the enter animation has settled. Registering the overlay
  // that late leaves it out of React Aria's visible-overlay stack for the first
  // frames, and `Escape` silently does nothing until the popover finishes
  // animating in. `Modal` and `Tray` call it from the same place for the same
  // reason.
  const overlayOptions = {
    ...props,
    isDismissable: isDismissable && props.isOpen,
  };
  let { overlayProps: rawOverlayProps } = useOverlay(overlayOptions, domRef);

  // React Aria never sees a press inside an `<iframe>` on the page.
  useFrameFocusDismiss(overlayOptions, domRef);

  // ...and a popover that has already closed must not answer for `Escape`
  // while it animates out — see `useOverlayEscapeGuard`.
  const overlayProps = useOverlayEscapeGuard(rawOverlayProps, props.isOpen);

  // Opened inside a modal, it stays readable while the modal hides the page.
  const layerRef = useModalLayerRef();

  return (
    <Overlay {...otherProps}>
      <PopoverWrapper
        ref={mergeRefs(domRef, layerRef)}
        qa={qa}
        // oxlint-disable-next-line tasty/no-style-prop -- forwards the consumer's public `style` prop, which carries the overlay position
        style={style}
        styles={styles}
        placement={placement}
        arrowProps={arrowProps}
        isNonModal={isNonModal}
        overlayProps={overlayProps}
      >
        {children}
      </PopoverWrapper>
    </Overlay>
  );
}

interface PopoverWrapperProps
  extends Omit<CubePopoverProps, 'isDismissable'>, TransitionState {
  overlayProps?: Props;
}

const PopoverWrapper = forwardRef(function PopoverWrapper(
  props: PopoverWrapperProps,
  ref,
) {
  let {
    qa,
    children,
    placement = 'bottom',
    arrowProps,
    // `isOpen` here is the transition's settled state, not the trigger's — it
    // drives the enter/exit styles only.
    isOpen,
    style,
    styles,
    isNonModal,
    transitionState,
    overlayProps,
    ...otherProps
  } = props;
  let { modalProps } = useModal({
    isDisabled: isNonModal,
  });

  return (
    <PopoverElement
      qa={qa || 'Popover'}
      data-overlay-layer=""
      {...mergeProps(otherProps, overlayProps, modalProps)}
      ref={ref}
      styles={styles}
      mods={{
        open: isOpen,
        enter: transitionState === 'enter',
        exit: transitionState === 'exit',
        unmounted: transitionState === 'unmounted',
        entered: transitionState === 'entered',
      }}
      data-placement={placement}
      // oxlint-disable-next-line tasty/no-style-prop -- forwards the consumer's public `style` prop, which carries the overlay position
      style={style}
    >
      {children}
    </PopoverElement>
  );
});

const _Popover = forwardRef(Popover);

_Popover.displayName = 'Popover';

export { _Popover as Popover };
