import { useObjectRef } from '@react-aria/utils';
import { BaseProps, mergeStyles, Styles, tasty } from '@tenphi/tasty';
import { ForwardedRef, forwardRef, ReactNode } from 'react';
import {
  AriaOverlayProps,
  useModal,
  useOverlay,
  usePreventScroll,
} from 'react-aria';

import { mergeRefs } from '../../hooks/use-combined-refs';
import { useFrameFocusDismiss } from '../../hooks/use-frame-focus-dismiss';
import { useOverlayEscapeGuard } from '../../hooks/use-overlay-escape-guard';
import { mergeProps } from '../../utils/merge-props';

import { OVERLAY_WRAPPER_STYLES } from './Modal';
import {
  ModalContainmentProvider,
  useModalContainment,
} from './ModalContainmentProvider';
import { CubeOverlayProps, Overlay } from './Overlay';
import { TransitionState } from './types';
import { Underlay } from './Underlay';

import type { Props } from '../../types/props';

const TrayWrapperElement = tasty({
  qa: 'TrayWrapper',
  styles: mergeStyles(OVERLAY_WRAPPER_STYLES, {
    placeContent: 'end center',
    placeItems: 'end center',
  }),
});

const TrayElement = tasty({
  styles: {
    display: 'initial',
    hide: {
      '': true,
      'enter | entered': false,
      exit: false,
      unmounted: true,
    },
    zIndex: 10,
    height: 'max 90dvh',
    width: '$min-dialog-size ((100vw - ($overlay-inset-left, 0px)) * .9)',
    pointerEvents: 'auto',
    // The decelerating curve popovers use: most of the way at once, then a
    // long settle, so a tray looks in place early and gone early.
    transition:
      'translate $overlay-transition cubic-bezier(0, 0, .2, 1), opacity $overlay-transition cubic-bezier(0, 0, .2, 1), visibility 0ms linear',
    // Attached to the bottom edge, a tray comes out of that edge: closed, it
    // sits one full height below its place. Reduced motion keeps the fade.
    // `none` in place, not a zero translate: any translate makes the tray the
    // containing block of its fixed descendants, which would then position
    // against it and be clipped. `none` still animates to and from `0 100%`.
    translate: {
      '': '0 100%',
      'open | @reduced-motion': 'none',
    },
    opacity: {
      '': 0,
      open: '.9999',
    },
  },
});

export interface CubeTrayProps extends AriaOverlayProps, CubeOverlayProps {
  container?: HTMLElement;
  qa?: BaseProps['qa'];
  onClose?: (action?: string) => void;
  isFixedHeight?: boolean;
  isNonModal?: boolean;
  styles?: Styles;
  children?: ReactNode;
  isKeyboardDismissDisabled?: boolean;
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  defaultOpen?: boolean;
  /**
   * Predicate that decides whether the overlay should close in response to an
   * interaction outside of it. When the function returns `false`, react-aria's
   * `useOverlay` no longer calls `stopPropagation`/`preventDefault` on the
   * outside event, which lets sibling triggers receive the click.
   */
  shouldCloseOnInteractOutside?: (element: Element) => boolean;
}

interface CubeTrayWrapperProps extends CubeTrayProps, TransitionState {
  isOpen?: boolean;
  overlayProps?: Props;
}

function Tray(props: CubeTrayProps, ref: ForwardedRef<HTMLElement>) {
  let {
    qa,
    children,
    onClose,
    isFixedHeight,
    isNonModal,
    styles,
    shouldCloseOnInteractOutside,
    ...otherProps
  } = props;
  let domRef = useObjectRef(ref);

  let { overlayProps: rawOverlayProps, underlayProps } = useOverlay(
    { ...props, isDismissable: true, shouldCloseOnInteractOutside },
    domRef,
  );

  // Its underlay covers the page, so no press reaches a frame outside it. It
  // joins the hook's stack only, so a frame inside it keeps open the overlay it
  // was opened from.
  useFrameFocusDismiss({ isOpen: props.isOpen, coversPage: true }, domRef);

  // Same as `Modal`: a tray pressed while it closes must not take `Escape`.
  const overlayProps = useOverlayEscapeGuard(rawOverlayProps, props.isOpen);

  // Same as `Modal`: the page behind an open tray is hidden.
  const { containment, ref: containmentRef } = useModalContainment(
    !isNonModal,
    !!props.isOpen,
  );

  return (
    <ModalContainmentProvider value={containment}>
      <Overlay {...otherProps}>
        <Underlay {...underlayProps} />
        <TrayWrapper
          ref={mergeRefs(domRef, containmentRef)}
          qa={qa}
          overlayProps={overlayProps}
          isFixedHeight={isFixedHeight}
          isNonModal={isNonModal}
          styles={styles}
          onClose={onClose}
        >
          {children}
        </TrayWrapper>
      </Overlay>
    </ModalContainmentProvider>
  );
}

let TrayWrapper = forwardRef(function TrayWrapper(
  props: CubeTrayWrapperProps,
  ref,
) {
  let {
    qa,
    children,
    isOpen,
    styles,
    isFixedHeight,
    isNonModal,
    overlayProps,
    transitionState,
    ...otherProps
  } = props;
  usePreventScroll({ isDisabled: transitionState === 'unmounted' });
  let { modalProps } = useModal({
    isDisabled: isNonModal || transitionState === 'unmounted',
  });

  let domProps = mergeProps(otherProps, overlayProps);

  return (
    <TrayWrapperElement
      mods={{
        open: isOpen,
      }}
    >
      <TrayElement
        qa={qa || 'Tray'}
        data-overlay-layer=""
        styles={styles}
        mods={{
          open: isOpen,
          enter: transitionState === 'enter',
          exit: transitionState === 'exit',
          unmounted: transitionState === 'unmounted',
          entered: transitionState === 'entered',
          'fixed-height': isFixedHeight,
        }}
        {...domProps}
        {...modalProps}
        ref={ref}
      >
        {children}
      </TrayElement>
    </TrayWrapperElement>
  );
});

let _Tray = forwardRef(Tray);

_Tray.displayName = 'Tray';

export { _Tray as Tray };
