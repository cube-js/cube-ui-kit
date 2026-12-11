import { useObjectRef } from '@react-aria/utils';
import { BaseProps, Styles, tasty } from '@tenphi/tasty';
import { ForwardedRef, forwardRef, ReactNode } from 'react';
import { useModal, useOverlay, usePreventScroll } from 'react-aria';

import { mergeRefs } from '../../hooks/use-combined-refs';
import { useFrameFocusDismiss } from '../../hooks/use-frame-focus-dismiss';
import { useOverlayEscapeGuard } from '../../hooks/use-overlay-escape-guard';
import { mergeProps } from '../../utils/merge-props';

import {
  ModalContainmentProvider,
  useModalContainment,
} from './ModalContainmentProvider';
import { Overlay } from './Overlay';
import { ModalProps, TransitionState, WithCloseBehavior } from './types';
import { Underlay } from './Underlay';

import type { Props } from '../../types/props';

export const OVERLAY_WRAPPER_STYLES: Styles = {
  position: 'fixed',
  display: 'grid',
  left: 0,
  top: 0,
  placeItems: {
    '': 'center',
    'type=fullscreen': 'center',
    'type=fullscreenTakeover | type=panel': 'stretch',
  },
  // `$overlay-inset-left` keeps the space an app's own fixed side chrome takes,
  // so a dialog centers in the area to its right. A takeover or panel spans
  // the whole viewport.
  padding: {
    '': '($overlay-inset-left, 0px) left',
    'type=fullscreenTakeover | type=panel': 0,
  },
  boxSizing: 'border-box',
  width: '100vw',
  height: '100dvh',
  pointerEvents: 'none',
  zIndex: 10,
  transition: {
    // steps(2, start) over twice the exit fade flips visibility to hidden
    // exactly when the $overlay-transition fade ends.
    '': 'visibility (2 * $overlay-transition) steps(2, start)',
    open: 'visibility 0s linear',
  },
};

const ModalWrapperElement = tasty({
  qa: 'ModalWrapper',
  styles: OVERLAY_WRAPPER_STYLES,
});

const ModalElement = tasty({
  styles: {
    display: 'grid',
    hide: {
      '': true,
      'enter | entered': false,
      exit: false,
      unmounted: true,
    },
    zIndex: 10,
    height: {
      '': 'max 90dvh',
      'type=fullscreenTakeover | type=panel': '100dvh 100dvh',
      'type=fullscreen': '(100dvh - 8x) (100dvh - 8x)',
      'type=panel': 'auto',
    },
    width: {
      // The dialog limits its own width; a cap here would also clip a width
      // that sets its own max.
      '': '$min-dialog-size 100dvw',
      'type=panel': 'auto',
    },
    pointerEvents: 'none',
    transition:
      'opacity $overlay-transition linear, transform $overlay-transition ease-in-out',
    transform: {
      '': 'initial',
      'type=modal & !open': 'translate(0, -3x) scale(1, 1)',
      '(type^=fullscreen | type=panel) & !open':
        'translate(0, 0) scale(1.02, 1.02)',
    },
    opacity: {
      '': 0,
      open: 0.9999,
    },
  },
});

export interface CubeModalProps
  extends
    Omit<ModalProps, 'container' | 'type' | 'nodeRef'>,
    WithCloseBehavior {
  container?: HTMLElement;
  qa?: BaseProps['qa'];
  onClose?: (action?: string) => void;
  type?: 'modal' | 'fullscreen' | 'fullscreenTakeover' | 'panel';
  styles?: Styles;
  shouldCloseOnInteractOutside?: (element: Element) => boolean;
}

function Modal(props: CubeModalProps, ref: ForwardedRef<HTMLElement>) {
  let { qa, children, onClose, type, styles, ...otherProps } = props;
  let domRef = useObjectRef(ref);
  // A panel leaves the page readable; every other type covers it and hides it.
  const coversPage = type !== 'panel';

  let { overlayProps: rawOverlayProps, underlayProps } = useOverlay(
    { ...props },
    domRef,
  );

  // React Aria never sees a press inside an `<iframe>` on the page. No press
  // reaches a frame behind a type that covers the page.
  useFrameFocusDismiss({ ...props, coversPage }, domRef);

  // Focus can stay in a modal while it closes, after a press on it or a close
  // that restores focus nowhere; it must not answer for `Escape` meanwhile —
  // see `useOverlayEscapeGuard`.
  const overlayProps = useOverlayEscapeGuard(rawOverlayProps, props.isOpen);

  const { containment, ref: containmentRef } = useModalContainment(
    coversPage,
    !!props.isOpen,
  );

  return (
    <ModalContainmentProvider value={containment}>
      <Overlay {...otherProps}>
        {type !== 'fullscreenTakeover' && type !== 'panel' && (
          <Underlay {...underlayProps} />
        )}
        <ModalWrapper
          ref={mergeRefs(domRef, containmentRef)}
          qa={qa}
          type={type}
          overlayProps={overlayProps}
          styles={styles}
          onClose={onClose}
        >
          {children}
        </ModalWrapper>
      </Overlay>
    </ModalContainmentProvider>
  );
}

interface ModalWrapperProps extends TransitionState {
  children?: ReactNode;
  qa?: BaseProps['qa'];
  isOpen?: boolean;
  type?: 'modal' | 'fullscreen' | 'fullscreenTakeover' | 'panel';
  placement?: 'top' | 'bottom';
  styles?: Styles;
  overlayProps?: Props;
  onClose?: () => void;
}

let ModalWrapper = forwardRef(function ModalWrapper(
  props: ModalWrapperProps,
  ref,
) {
  let {
    qa,
    children,
    isOpen,
    type,
    placement,
    styles,
    overlayProps,
    transitionState,
    ...otherProps
  } = props;

  usePreventScroll({ isDisabled: transitionState !== 'entered' });

  let { modalProps } = useModal({ isDisabled: transitionState !== 'entered' });

  return (
    <ModalWrapperElement data-type={type} data-placement={placement}>
      <ModalElement
        qa={qa || 'Modal'}
        styles={styles}
        mods={{
          open: isOpen,
          enter: transitionState === 'enter',
          exit: transitionState === 'exit',
          unmounted: transitionState === 'unmounted',
          entered: transitionState === 'entered',
        }}
        data-type={type}
        data-placement={placement}
        {...mergeProps(otherProps, overlayProps, modalProps)}
        ref={ref}
      >
        {children}
      </ModalElement>
    </ModalWrapperElement>
  );
});

let _Modal = forwardRef(Modal);

_Modal.displayName = 'Modal';

export { _Modal as Modal };
