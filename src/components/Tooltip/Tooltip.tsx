import { createDOMRef } from '@react-spectrum/utils';
import { DOMRefValue } from '@react-types/shared';
import {
  CONTAINER_STYLES,
  ContainerStyleProps,
  Styles,
  tasty,
} from '@tenphi/tasty';
import {
  ForwardedRef,
  forwardRef,
  useContext,
  useImperativeHandle,
  useRef,
} from 'react';
import { AriaTooltipProps, useTooltip } from 'react-aria';

import { mergeRefs } from '../../hooks/use-combined-refs';
import { useLayoutEffect } from '../../hooks/use-layout-effect';
import { mergeProps } from '../../utils/merge-props';
import { pickBaseCustomizationProps } from '../../utils/pick-base-customization-props';
import { extractStyles } from '../../utils/styles';
import { useModalLayerRef } from '../Modal/ModalContainmentProvider';

import { TooltipContext } from './TooltipContext';

import type { PlacementAxis } from '../../types';
import type { ComponentBaseProps } from '../../utils/component-base-props';

export type { AriaTooltipProps };

const TooltipElement = tasty({
  styles: {
    display: 'block',
    // The DEFAULT (dark) tooltip is intentionally scheme-invariant:
    // `#surface-inverse.85` + `#white` keep it the "always dark" tooltip in
    // light, dark, and high-contrast schemes — matching the legacy `#dark.85`
    // + `#white` design.
    //
    // The `light` variant uses the adaptive surface tokens (`#surface` +
    // `#surface-text-soft`) so it follows the page scheme. This restores the
    // softer legacy `#dark-02` look in light mode (cr≈9.2) and stays AA-safe
    // in dark mode (the previous fixed `#surface-inverse` was much darker
    // than the legacy `#dark-02`, and pairing the fixed `#white` fill with
    // the adaptive `#surface-text-soft` text — the LEGACY_ALIASES port of
    // `#dark-02` — would collapse to cr≈1.8 in dark schemes; using `#surface`
    // for the fill keeps both ends of the pair adapting together).
    fill: {
      '': '#surface-inverse.85',
      light: '#surface',
    },
    color: {
      '': '#white',
      light: '#surface-text-soft',
    },
    width: 'initial min(36x, (100dvw - 4x)) max-content',
    radius: true,
    padding: '.75x 1x',
    preset: 't4',
    backdropFilter: 'blur(.5x)',
    whiteSpace: 'pre-line',
    // The tooltip is width-capped (`min(36x, …)`) with `max-width: max-content`,
    // so a run with no spaces — a URL, a token, an identifier, an error string —
    // stays on one line and spills straight out of the bubble. `anywhere` breaks
    // it at the cap instead. It inherits, so tooltip children wrap too.
    overflowWrap: 'anywhere',
    pointerEvents: {
      '': 'none',
      material: 'auto',
    },
    // A one-device-pixel halo outlines the light tooltip.
    '$shadow-blur': '1px',
    filter: {
      '': false,
      light: 'drop-shadow(0 0 $shadow-blur #surface-text-soft.2)',
    },
    transition:
      'translate $transition ease-out, scale $transition ease-out, theme $transition ease-out',
    translate: {
      '': '0 0',
      'open & [data-placement="top"]': '0 0',
      '!open & [data-placement="top"]': '0 1x',
      'open & [data-placement="bottom"]': '0 0',
      '!open & [data-placement="bottom"]': '0 -1x',
      'open & [data-placement="left"]': '0 0',
      '!open & [data-placement="left"]': '1x 0',
      'open & [data-placement="right"]': '0 0',
      '!open & [data-placement="right"]': '-1x 0',
    },
    transformOrigin: {
      '': 'top center',
      '[data-placement="top"]': 'bottom center',
      '[data-placement="left"]': 'right center',
      '[data-placement="right"]': 'left center',
    },
    scale: {
      '': '1 1',
      '!open': '1 .8',
      '!open & ([data-placement="left"] | [data-placement="right"])': '.8 1',
    },
    opacity: {
      '': 1,
      '!open': 0.001,
    },

    // A secondary line under the title — the description an auto tooltip
    // shows when a row's label and description are both cut off. Lighter and
    // dimmed like the row's own description, from the tooltip's own color, so
    // it follows the `light` variant. Direct children only: a tooltip whose
    // body is an `Item` keeps that item's description as it is.
    Description: {
      $: '>',
      display: 'block',
      preset: 't4n',
      opacity: 0.75,
    },
  },
});

const TooltipTipElement = tasty({
  styles: {
    position: 'absolute',
    // The arrow is drawn by its borders around a one-device-pixel core.
    '$tip-size': '1px',
    width: '$tip-size',
    height: '$tip-size',
    border: '.5x #clear top left right',
    // The arrow's color is its top border, and `tipStyles` recolors it here. In
    // a `border` state map, a `borderTop` from `tipStyles` would lose to the
    // `light` state.
    // oxlint-disable-next-line tasty/prefer-shorthand-property -- `tipStyles` recolors the arrow through `borderTop`; see above
    borderTop: {
      '': '.5x solid #surface-inverse.85',
      light: '.5x solid #surface',
    },
    inset: {
      '': 'auto',
      '[data-placement="top"]': '100% top, 50% left',
      '[data-placement="bottom"]': '100% bottom, 50% left',
      '[data-placement="left"]': '50% top, 100% left',
      '[data-placement="right"]': '50% top, 100% right',
    },
    transform: {
      '': 'translate((-.375x - $tip-size), 0)',
      '[data-placement="bottom"]':
        'translate((-.375x - $tip-size), 0) rotate(180deg)',
      '[data-placement="left"]': 'translate(-.25x, -.25x) rotate(270deg)',
      '[data-placement="right"]': 'translate(.25x, -.25x) rotate(90deg)',
    },
    transition: 'theme',
  },
});

export interface CubeTooltipProps
  extends ComponentBaseProps, ContainerStyleProps, AriaTooltipProps {
  tipStyles?: Styles;
  /**
   * @deprecated Has no effect. No icon is ever rendered.
   */
  showIcon?: boolean;
  placement?: PlacementAxis;
  isMaterial?: boolean;
  isOpen?: boolean;
  isLight?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  defaultOpen?: boolean;
  /**
   * Whether the tooltip moves to the opposite side of its trigger when there
   * is not enough room on the requested one.
   * @default true
   */
  shouldFlip?: boolean;
}

function Tooltip(
  props: CubeTooltipProps,
  ref: ForwardedRef<DOMRefValue<HTMLDivElement>>,
) {
  let {
    ref: overlayRef,
    transitionRef,
    arrowProps,
    state,
    overlayProps,
    isMaterial: isMaterialContext,
    isLight: isLightContext,
    phase,
    isShown,
    updatePosition,
    ...tooltipProviderProps
  } = useContext(TooltipContext);

  const defaultRef = useRef<HTMLDivElement>(null);
  // Opened inside a modal, the tooltip stays readable while the modal hides
  // the page.
  const layerRef = useModalLayerRef();
  const combinedRef = mergeRefs(
    transitionRef,
    overlayRef ?? defaultRef,
    layerRef,
  );
  const finalOverlayRef = overlayRef ?? defaultRef;

  props = mergeProps(props, tooltipProviderProps);

  let {
    placement = 'top',
    isOpen,
    tipStyles,
    isMaterial = isMaterialContext,
    isLight = isLightContext,
    ...otherProps
  } = props;

  const styles = extractStyles(otherProps, CONTAINER_STYLES);

  let { tooltipProps } = useTooltip(props, state);

  // Sync ref with overlayRef from context.
  useImperativeHandle(ref, () => createDOMRef(finalOverlayRef));

  // Extract primary placement direction for consistent styling
  const placementDirection = placement?.split(' ')[0] || placement || 'top';

  const mods = {
    material: isMaterial,
    light: isLight,
    open: isShown ?? isOpen,
  };

  // Update position when tooltip becomes visible
  useLayoutEffect(() => {
    updatePosition?.();
  }, []);

  return (
    <TooltipElement
      {...pickBaseCustomizationProps(props)}
      {...tooltipProps}
      {...overlayProps}
      ref={combinedRef}
      qa={otherProps.qa}
      styles={styles}
      mods={{ ...mods, ...props.mods }}
      // oxlint-disable-next-line tasty/no-style-prop -- combines caller styles with React Aria positioning
      style={{ ...props.style, ...overlayProps?.style }}
      data-placement={placementDirection}
      data-phase={phase}
      // A material tooltip takes presses, and it is portaled out of the
      // Dialog or Popover its trigger sits in. React Aria never counts a press
      // inside a top layer as outside an overlay, so a press on the tooltip
      // does not close the overlay under it. Empty, as a layer that stays:
      // the kit marks a closing overlay `"true"`.
      data-react-aria-top-layer={isMaterial ? '' : undefined}
    >
      {props.children}
      <TooltipTipElement
        data-placement={placementDirection}
        styles={tipStyles}
        mods={mods}
        {...arrowProps}
      />
    </TooltipElement>
  );
}

/**
 * Display container for Tooltip content. Has a directional arrow dependent on its placement.
 */
let _Tooltip = forwardRef(Tooltip);

_Tooltip.displayName = 'Tooltip';

export { _Tooltip as Tooltip };
