import { getFocusableTreeWalker } from '@react-aria/focus';
import { isVirtualClick } from '@react-aria/utils';
import {
  CONTAINER_STYLES,
  ContainerStyleProps,
  mergeStyles,
  Styles,
  tasty,
} from '@tenphi/tasty';
import {
  ForwardedRef,
  forwardRef,
  HTMLAttributes,
  MouseEvent,
  PointerEvent,
  ReactNode,
  RefCallback,
  useCallback,
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useMove } from 'react-aria';
import { createPortal } from 'react-dom';

import { useCombinedRefs } from '../../hooks/use-combined-refs';
import { useLocalStorage } from '../../hooks/use-local-storage';
import { useI18n } from '../../i18n/use-i18n';
import { filterComponentBaseProps } from '../../utils/component-base-props';
import { pickBaseCustomizationProps } from '../../utils/pick-base-customization-props';
import { focusProgrammatically } from '../../utils/programmatic-focus';
import { extractStyles } from '../../utils/styles';
import { Dialog } from '../Dialog/Dialog';
import {
  CubeDialogContainerProps,
  DialogContainer,
} from '../Dialog/DialogContainer';
import { DisplayTransition } from '../DisplayTransition/DisplayTransition';

import {
  LayoutContextReset,
  LayoutPanelContext,
  Side,
  useLayoutActionsContext,
  useLayoutRefsContext,
  useLayoutStateContext,
} from './LayoutContext';
import { LayoutPanelTransition } from './LayoutPanelTransition';
import { LayoutResizeHandle } from './LayoutResizeHandle';
import {
  clampSize,
  getOppositeSide,
  getPanelRoom,
  resolveClaim,
  resolveCssSize,
  resolvePanelLimit,
} from './utils';

import type { ComponentBaseProps } from '../../utils/component-base-props';

// Resize handler dimensions
const HANDLER_WIDTH = 9;
// Where the panel's edge is inside the handle, from the panel's side: the
// handle overlaps the panel's border and the content beside it
const HANDLER_OFFSET = 4;
// A collapsible panel closes when a drag brings the pointer this close to the
// Layout's edge on the panel's side.
const COLLAPSE_DISTANCE = 24;
// A press that moves the pointer no further than this, in any direction, is
// a click, not a resize.
const CLICK_TOLERANCE = 3;
// How long a click on a collapsible panel's handle waits for a second one,
// which resets the size instead of collapsing the panel.
const DOUBLE_CLICK_DELAY = 300;

const PanelElement = tasty({
  as: 'div',
  qa: 'LayoutPanel',
  styles: {
    container: 'panel / inline-size',
    position: 'absolute',
    display: 'flex',
    // A closed `hideOnClose` panel keeps its content mounted out of the layout.
    hide: {
      '': false,
      hidden: true,
    },
    flow: 'column',
    overflow: 'hidden',
    boxSizing: 'border-box',

    '$content-padding': '1x',
    // Auto-border size for sub-components (panels are always vertical)
    '$layout-border-size': '1bw',

    // Position based on side prop: docked to that side, full length.
    inset: {
      '': 0,
      'side=left': 'left dock',
      'side=right': 'right dock',
      'side=top': 'top dock',
      'side=bottom': 'bottom dock',
    },

    // Size handling with CSS-level min/max clamping
    width: {
      '': '$min-size $panel-size $max-size',
      'side=top | side=bottom': '100%',
    },
    height: {
      '': '100%',
      'side=top | side=bottom': '$min-size $panel-size $max-size',
    },

    // Visual styling
    border: {
      '': false,
      'side=left': 'right',
      'side=right': 'left',
      'side=top': 'bottom',
      'side=bottom': 'top',
    },
    fill: '#surface',
    // The stacking context the transform used to create: z-indexed content
    // stays inside the panel, below its resize handle and an overlay backdrop.
    isolation: 'isolate',

    // Transition styles - offscreen mod controls slide animation.
    // `none` at rest, not a zero translate: any transform makes the panel the
    // containing block of its fixed descendants (drag previews, popups), which
    // then position against the panel and are clipped by its overflow. `none`
    // still animates to and from the offscreen translate.
    transform: {
      '': 'none',
      'offscreen & side=left': 'translateX(-100%)',
      'offscreen & side=right': 'translateX(100%)',
      'offscreen & side=top': 'translateY(-100%)',
      'offscreen & side=bottom': 'translateY(100%)',
    },
    transition: {
      '': 'none',
      'has-transition': 'transform $transition ease-out',
    },
  },
});

// The handle's box. It is a sibling of the panel (in a Fragment), positioned
// relative to the Layout; LayoutResizeHandle draws the edge inside it.
const PANEL_HANDLE_STYLES: Styles = {
  // Device pixels: the handle's thickness, so its offsets stay whole pixels.
  '$handle-size': `${HANDLER_WIDTH}px`,
  // The edge line lies on the panel's own border. In use it widens to both
  // sides of it: half a pixel into the panel, half over the content beside it.
  '$handle-edge-inset': `(${HANDLER_OFFSET}px - 1bw)`,

  // Handler size
  width: {
    '': '100%',
    horizontal: '$handle-size',
  },
  height: {
    '': '$handle-size',
    horizontal: '100%',
  },

  // Position handler with direct offset (no centering needed)
  inset: {
    '': 0,
    'side=top': `calc($panel-size - ${HANDLER_OFFSET}px) top, 0 left right`,
    'side=bottom': `calc($panel-size - ${HANDLER_OFFSET}px) bottom, 0 left right`,
    'side=left': `calc($panel-size - ${HANDLER_OFFSET}px) left, 0 top bottom`,
    'side=right': `calc($panel-size - ${HANDLER_OFFSET}px) right, 0 top bottom`,
  },

  // Offscreen transforms only (no centering needed with direct offset positioning)
  transform: {
    '': 'translateX(0)',
    'offscreen & side=left': `translateX(calc(-1 * $panel-size - ${HANDLER_WIDTH - HANDLER_OFFSET}px))`,
    'offscreen & side=right': `translateX(calc($panel-size + ${HANDLER_WIDTH - HANDLER_OFFSET}px))`,
    'offscreen & side=top': `translateY(calc(-1 * $panel-size - ${HANDLER_WIDTH - HANDLER_OFFSET}px))`,
    'offscreen & side=bottom': `translateY(calc($panel-size + ${HANDLER_WIDTH - HANDLER_OFFSET}px))`,
  },

  // Transition must match panel for synchronized animation
  transition: {
    '': 'theme',
    'has-transition': 'transform $transition ease-out, theme',
  },
};

// Overlay backdrop for overlay mode - covers the content area behind the panel
const OverlayBackdrop = tasty({
  qa: 'PanelOverlay',
  styles: {
    position: 'absolute',
    inset: 0,
    // fill: '#white.2',
    backdropFilter: 'invert(.15)',
    cursor: 'pointer',
    opacity: {
      '': 0,
      visible: 1,
    },
    pointerEvents: {
      '': 'none',
      visible: 'auto',
    },
    // oxlint-disable-next-line tasty/no-raw-transition-duration -- a one-off 150ms backdrop fade: $scrollbar-transition has the value but times scrollbar fades, and $overlay-transition would slow it to 250ms
    transition: 'opacity .15s ease-out',
  },
});

/** Panel rendering mode */
export type LayoutPanelMode = 'default' | 'sticky' | 'overlay' | 'dialog';

export interface CubeLayoutPanelProps
  extends ComponentBaseProps, ContainerStyleProps {
  /** Side of the layout where panel is positioned */
  side: Side;
  /**
   * Panel rendering mode:
   * - `default`: Standard panel that pushes content aside
   * - `sticky`: Panel floats over content without pushing it
   * - `overlay`: Panel with dismissable backdrop overlay; focus moves into it
   *   when it opens and back to the opener when it closes
   * - `dialog`: Panel renders as a modal dialog
   */
  mode?: LayoutPanelMode;
  /** Panel size (width for left/right, height for top/bottom) - controlled */
  size?: number | string;
  /** Default panel size for uncontrolled state */
  defaultSize?: number | string;
  /** Minimum panel size */
  minSize?: number | string;
  /** Maximum panel size */
  maxSize?: number | string;
  /** Enable resize functionality */
  isResizable?: boolean;
  /**
   * Let the user collapse a resizable panel from its resize handle: with a
   * click on it, or with a drag that holds the panel at its minimum size and
   * collapses it once the pointer comes within 24px of the Layout's edge.
   * The panel closes through `onOpenChange(false)`. A click keeps its size;
   * a drag reports the size it was dragged to through `onSizeChange`, and
   * the panel opens again at its `defaultSize`, or without one at that size.
   * A second click within 300ms resets the size instead of collapsing, and a
   * mouse resting on the handle shows a hint with these gestures. Needs
   * `isResizable`, and a controlled panel (`isOpen` with `onOpenChange`)
   * with a control that opens it again: nothing opens an uncontrolled panel
   * once it closes. Default: false
   */
  isCollapsible?: boolean;
  /** Size change callback */
  onSizeChange?: (size: number) => void;
  /** Controlled open state */
  isOpen?: boolean;
  /** Default open state */
  defaultIsOpen?: boolean;
  /** Open state change callback */
  onOpenChange?: (isOpen: boolean) => void;
  /** Enable slide transition on open/close */
  hasTransition?: boolean;
  /**
   * Hide the closed panel instead of unmounting its content, so the content
   * keeps its state (an unsent draft, scroll position, a request in flight)
   * until the panel reopens. A hidden panel takes no space and no focus.
   * The content mounts once, even while the panel starts closed, so mount
   * effects and a native `autoFocus` do not run again on reopen. Content that
   * mounts while closed is hidden: `autoFocus` does nothing and measurements
   * read zero until the panel opens. In dialog mode the dialog is kept the
   * same way, and moves focus itself as a dialog that mounts on open does: to
   * an autofocused kit control on every open, and on close back to its
   * opener, or to the trigger of the menu or popover it sat in once that has
   * closed
   * (DialogContainer's docs list what still differs);
   * `dialogProps.hideOnClose` takes precedence. Default: false
   */
  hideOnClose?: boolean;
  /**
   * Whether the panel can be dismissed by clicking the overlay (overlay mode), pressing Escape,
   * or, in overlay mode, moving focus into the main content.
   * Only applies to `overlay` and `dialog` modes. Default: true
   */
  isDismissable?: boolean;
  /** Styles for the overlay backdrop in overlay mode */
  overlayStyles?: Styles;
  /**
   * @deprecated Use `mode="dialog"` instead. Switch to dialog mode (renders panel inside Dialog)
   */
  isDialog?: boolean;
  /** Controlled dialog open state (used with mode="dialog") */
  isDialogOpen?: boolean;
  /** Default dialog open state */
  defaultIsDialogOpen?: boolean;
  /** Dialog open state change callback */
  onDialogOpenChange?: (isOpen: boolean) => void;
  /** Props passed to DialogContainer when in dialog mode */
  dialogProps?: Omit<
    CubeDialogContainerProps,
    'isDismissable' | 'onDismiss' | 'isOpen'
  >;
  /** Styles for the Dialog root in dialog mode, separate from inline panel styles. */
  dialogStyles?: Styles;
  /** Padding for content areas inside the panel. Default: '1x' */
  contentPadding?: Styles['padding'];
  /** localStorage key for persisting panel size. When provided, size is stored and restored across instances. */
  sizeStorageKey?: string;
  /** Styles for the panel */
  styles?: Styles;
  children?: ReactNode;
}

/** `defaultSize` in pixels, as the double-click reset and a reopen read it. */
function parseDefaultSize(defaultSize: number | string) {
  return (
    (typeof defaultSize === 'number'
      ? defaultSize
      : parseInt(defaultSize, 10)) || 280
  );
}

function matchesContainerSize(
  container: HTMLElement | null | undefined,
  isHorizontal: boolean,
  dimension: number,
) {
  return (
    (isHorizontal ? container?.offsetWidth : container?.offsetHeight) ===
    dimension
  );
}

function LayoutPanel(
  props: CubeLayoutPanelProps,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const layoutActions = useLayoutActionsContext();
  const layoutState = useLayoutStateContext();
  const layoutRefs = useLayoutRefsContext();

  if (!layoutActions || !layoutState || !layoutRefs) {
    throw new Error(
      'Layout.Panel must be used within a Layout component. ' +
        'Ensure your panel is rendered inside a <Layout> parent.',
    );
  }

  const {
    side = 'left',
    mode: modeProp,
    size: providedSize,
    defaultSize = 280,
    minSize = 200,
    maxSize,
    isResizable = false,
    isCollapsible = false,
    onSizeChange,
    isOpen: providedIsOpen,
    defaultIsOpen = true,
    onOpenChange,
    hasTransition: hasTransitionProp,
    hideOnClose = false,
    isDismissable = true,
    overlayStyles,
    // Deprecated prop - use mode="dialog" instead
    isDialog = false,
    isDialogOpen: providedIsDialogOpen,
    defaultIsDialogOpen = false,
    onDialogOpenChange,
    dialogProps,
    dialogStyles,
    contentPadding,
    sizeStorageKey,
    children,
    styles,
    mods,
    ...otherProps
  } = props;

  // Resolve mode from prop or deprecated isDialog
  const mode: LayoutPanelMode = modeProp ?? (isDialog ? 'dialog' : 'default');
  const isDialogMode = mode === 'dialog';
  const isOverlayMode = mode === 'overlay';
  const isStickyMode = mode === 'sticky';

  // Use prop value if provided, otherwise fall back to context value
  const hasTransition = hasTransitionProp ?? layoutActions.hasTransition;

  const combinedRef = useCombinedRefs(ref);
  const prevProvidedSizeRef = useRef(providedSize);
  const isHorizontal = side === 'left' || side === 'right';
  const { t } = useI18n();
  // The resize handle controls the panel, so a resizable panel needs an id.
  const generatedId = useId();
  const panelId = otherProps.id ?? generatedId;
  // One key per side: a translated sentence can't take the side as a word.
  const resizeLabel = {
    left: t('layout.resizeLeftPanel', 'Resize left panel'),
    top: t('layout.resizeTopPanel', 'Resize top panel'),
    right: t('layout.resizeRightPanel', 'Resize right panel'),
    bottom: t('layout.resizeBottomPanel', 'Resize bottom panel'),
  }[side];

  const { containerWidth, containerHeight } = layoutState;
  const { minContentSize } = layoutActions;
  const containerDimension = isHorizontal ? containerWidth : containerHeight;

  // Panel open state
  const [internalIsOpen, setInternalIsOpen] = useState(defaultIsOpen);
  const isOpen = providedIsOpen ?? internalIsOpen;
  const isTransitionActive =
    hasTransition && !isDialogMode && layoutRefs.isPanelContainerReady;
  const [visualState, setVisualState] = useState({
    isShown: isOpen,
    isTransitionActive,
  });

  // A newly mounted DisplayTransition starts at the requested visibility.
  if (visualState.isTransitionActive !== isTransitionActive) {
    setVisualState({ isShown: isOpen, isTransitionActive });
  }
  const isPanelShown = isTransitionActive ? visualState.isShown : isOpen;

  // Dialog open state
  const [internalIsDialogOpen, setInternalIsDialogOpen] =
    useState(defaultIsDialogOpen);
  const dialogOpen = providedIsDialogOpen ?? internalIsDialogOpen;

  // Persistent size storage
  const [storedSize, setStoredSize] = useLocalStorage<number | null>(
    sizeStorageKey ?? null,
    null,
  );

  // Resize state
  const [isDragging, setIsDragging] = useState(false);
  // The size the panel asks for. One the user can resize is clamped to its
  // limits here, and stays at the clamped size. A fixed one keeps what it asks
  // for, and is clamped only as it is drawn, so it comes back with the room.
  const [size, setSize] = useState<number>(() => {
    const initialSize =
      typeof providedSize === 'number'
        ? providedSize
        : storedSize != null
          ? storedSize
          : typeof defaultSize === 'number'
            ? defaultSize
            : 280;

    return isResizable ? clampSize(initialSize, minSize, maxSize) : initialSize;
  });

  // The pointer press on the resize handle, from its pointerdown until its
  // click, which arrives after its drag has ended, or until a drag ends with
  // no click to come: the size it started from, where the pointer is from
  // there along the resize axis (unclamped) and across it, and what the press
  // is: still a click (`press`), a drag, or a drag that collapsed the panel.
  const pressRef = useRef<{
    startSize: number;
    offset: number;
    across: number;
    isSecondClick: boolean;
    phase: 'press' | 'drag' | 'collapsed';
  } | null>(null);
  // A click on a collapsible panel's handle, waiting to see whether a second
  // one follows.
  const [isCollapsePending, setIsCollapsePending] = useState(false);
  // The size a panel a drag collapsed opens again at, its `defaultSize`, and
  // the size the drag left it at. Applied as it opens, never while it is
  // still shown, so its width does not change as it closes.
  const reopenSizeRef = useRef<{ size: number; from: number } | null>(null);
  // The size a keyboard step, or a drag with no pointer press, moved to,
  // until that size renders. A keyboard step runs its start, move and end in
  // one keydown, before the new size renders, so the end reads it here, and so
  // does the next step when keydowns arrive faster than renders.
  const stepSizeRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    stepSizeRef.current = null;
  }, [size]);

  const extractedStyles = extractStyles(otherProps, CONTAINER_STYLES);

  // Merge styles with contentPadding support
  const finalStyles = useMemo(
    () =>
      mergeStyles(
        styles,
        // oxlint-disable-next-line tasty/no-runtime-styles-mutation -- forwards the consumer's `contentPadding` prop
        contentPadding != null ? { '$content-padding': contentPadding } : null,
        extractedStyles,
      ),
    [extractedStyles, contentPadding, styles],
  );

  // Resolve user's maxSize to pixels for JS-level clamping.
  // Percentage bounds belong to the inline host, not the dialog's host.
  const resolvedMax = useMemo(() => {
    if (typeof maxSize === 'number') return maxSize;
    if (
      typeof maxSize === 'string' &&
      containerDimension > 0 &&
      (!isDialogMode || !maxSize.trim().endsWith('%'))
    ) {
      return resolveCssSize(maxSize, containerDimension);
    }
    return undefined;
  }, [maxSize, containerDimension, isDialogMode]);

  // The minimum in pixels. The clamp of `size` below applies only a number; the
  // Layout also applies `px` and `%`, and CSS applies any unit.
  const resolvedMin = resolvePanelLimit(minSize, containerDimension);

  // What the panel asks its Layout for. Only one in `default` mode pushes the
  // content. The content sits against the panel's border, resizable or not;
  // the resize handle overlaps both and paints over the content. A resizable
  // panel applies its maximum to `size` itself.
  // Memoized, as a new claim renders the Layout.
  const roundedSize = Math.round(size);
  const claim = useMemo(
    () =>
      mode === 'default'
        ? {
            size: roundedSize,
            min: minSize,
            max: isResizable ? undefined : maxSize,
            isFixed: !isResizable,
          }
        : undefined,
    [mode, roundedSize, minSize, maxSize, isResizable],
  );
  const oppositeClaim = layoutState.panelClaims[getOppositeSide(side)];

  // Natural boundary: the room the content and the opposite panel leave.
  const naturalMax =
    !isDialogMode && containerDimension > 0
      ? getPanelRoom(
          containerDimension - minContentSize,
          // Closed too, so the panel keeps its size as it slides out.
          claim?.isFixed ? resolveClaim(claim, containerDimension).size : 0,
          oppositeClaim && resolveClaim(oppositeClaim, containerDimension),
        )
      : Infinity;

  // Effective max combines user's maxSize with natural boundary
  const effectiveMax = useMemo(() => {
    const values: number[] = [];
    if (resolvedMax != null) values.push(resolvedMax);
    if (Number.isFinite(naturalMax)) values.push(naturalMax);
    return values.length > 0 ? Math.min(...values) : undefined;
  }, [resolvedMax, naturalMax]);

  // Clamp size to min/max constraints (including natural boundaries)
  const clampValue = useCallback(
    (value: number) => clampSize(value, minSize, undefined, effectiveMax),
    [minSize, effectiveMax],
  );

  // One close per task: a consumer that moves focus into the main content in
  // `onOpenChange(false)` would otherwise dismiss the still-registered panel
  // a second time.
  const closeRequestedRef = useRef(false);

  const handleOpenChange = useCallback(
    (newIsOpen: boolean) => {
      if (!newIsOpen) {
        if (closeRequestedRef.current) return;

        closeRequestedRef.current = true;
        queueMicrotask(() => {
          closeRequestedRef.current = false;
        });
      }

      setInternalIsOpen(newIsOpen);
      onOpenChange?.(newIsOpen);
    },
    [onOpenChange],
  );

  const setContextDragging = layoutActions.setDragging;

  const { moveProps } = useMove({
    onMoveStart() {
      if (!isResizable || isDialogMode) return;
      setIsDragging(true);
      setContextDragging(true);
    },
    onMove(e) {
      if (!isResizable || isDialogMode) return;

      if (e.pointerType === 'keyboard') {
        // Keyboard resize: 10px per step, 50px with Shift
        const step = e.shiftKey ? 50 : 10;
        // For keyboard, deltaX/deltaY are direction indicators (-1, 0, 1)
        const rawDelta = isHorizontal ? e.deltaX : e.deltaY;
        const direction = side === 'right' || side === 'bottom' ? -1 : 1;
        const delta = rawDelta * step * direction;

        stepSizeRef.current = clampValue((stepSizeRef.current ?? size) + delta);
        setSize(stepSizeRef.current);
        return;
      }

      // Pointer resize: use exact delta values
      const delta = isHorizontal
        ? e.deltaX * (side === 'right' ? -1 : 1)
        : e.deltaY * (side === 'bottom' ? -1 : 1);
      const press = pressRef.current;

      // No press seen: `useMove` handles mouse and touch events instead of
      // pointer events where there are none, as in jsdom under test, and a
      // test may send no `pointerdown` at all. Such a drag moves by steps.
      if (!press) {
        stepSizeRef.current = clampValue((stepSizeRef.current ?? size) + delta);
        setSize(stepSizeRef.current);
        return;
      }

      if (press.phase === 'collapsed') return;

      press.offset += delta;
      press.across += isHorizontal ? e.deltaY : e.deltaX;

      // A press that moves, either way (sliding along the edge too), is a
      // drag.
      if (
        press.phase === 'press' &&
        Math.hypot(press.offset, press.across) > CLICK_TOLERANCE
      ) {
        press.phase = 'drag';
      }

      // The size the pointer asks for. The edge follows it within the limits,
      // so it stays under the pointer when the pointer comes back from past
      // one.
      const pointerSize = press.startSize + press.offset;

      // Only a drag toward the edge collapses: a panel resting near the edge
      // still opens by a drag away from it.
      if (
        isCollapsible &&
        press.phase === 'drag' &&
        press.offset < 0 &&
        pointerSize <= COLLAPSE_DISTANCE
      ) {
        // A drag to the minimum, then a close, however fast the pointer got
        // here: the release reports that size. The rest of the press moves
        // nothing.
        press.phase = 'collapsed';
        setSize(clampValue(pointerSize));
        setIsDragging(false);
        setContextDragging(false);
        handleOpenChange(false);
        return;
      }

      setSize(clampValue(pointerSize));
    },
    onMoveEnd(e) {
      setIsDragging(false);
      setContextDragging(false);
      if (isDialogMode && !isDragging) return;

      const press = e.pointerType === 'keyboard' ? null : pressRef.current;

      // A press that barely moved is a click on a collapsible panel's handle,
      // and leaves the size as it was. Its record waits for the click.
      if (isCollapsible && press?.phase === 'press') {
        setSize(press.startSize);
        return;
      }

      // A drag is no click: its press is over. It ends where the pointer is,
      // or, for one that collapsed the panel, where it was as it collapsed.
      // Reported here, not from a state updater, which React may run twice
      // when the release lands before the last move has rendered.
      if (press) {
        pressRef.current = null;

        const finalSize = Math.round(
          clampValue(press.startSize + press.offset),
        );

        // A panel a drag collapsed opens again at its `defaultSize`, when it
        // has one, or else at the size it was dragged to. Stored at once, as
        // storage is read only as the panel mounts, so a panel mounted again
        // while closed opens at it too.
        reopenSizeRef.current =
          press.phase === 'collapsed' && props.defaultSize != null
            ? {
                size: Math.round(clampValue(parseDefaultSize(defaultSize))),
                from: finalSize,
              }
            : null;

        setSize(finalSize);
        onSizeChange?.(finalSize);
        setStoredSize(reopenSizeRef.current?.size ?? finalSize);
        return;
      }

      // A keyboard step, or a drag with no press, ends at the size it moved
      // to, rounded, and reports it here rather than from a state updater,
      // which runs during render.
      const finalSize = Math.round(clampValue(stepSizeRef.current ?? size));

      setSize(finalSize);
      onSizeChange?.(finalSize);
      setStoredSize(finalSize);
    },
  });

  // Sync provided size with internal state (only when providedSize actually changes)
  // This prevents resetting size when only isDragging changes (which would cause a flash)
  useEffect(() => {
    if (prevProvidedSizeRef.current !== providedSize) {
      if (
        !isDialogMode &&
        !matchesContainerSize(
          layoutRefs.panelContainerRef.current?.parentElement,
          isHorizontal,
          containerDimension,
        )
      ) {
        return;
      }

      prevProvidedSizeRef.current = providedSize;
      if (typeof providedSize === 'number' && !isDragging) {
        setSize(isResizable ? clampValue(providedSize) : providedSize);
      }
    }
  }, [
    providedSize,
    isDragging,
    isResizable,
    clampValue,
    isDialogMode,
    isHorizontal,
    containerDimension,
    layoutRefs.panelContainerRef,
  ]);

  // Dialogs retain inline size; only inline panels follow the host's bounds,
  // and only resizable ones keep the size they were clamped to.
  const applyInlineBounds = useEffectEvent(() => {
    if (
      !matchesContainerSize(
        layoutRefs.panelContainerRef.current?.parentElement,
        isHorizontal,
        containerDimension,
      )
    ) {
      return;
    }

    const clamped = clampValue(size);

    if (clamped === size) return;

    setSize(clamped);
    onSizeChange?.(Math.round(clamped));
    setStoredSize(Math.round(clamped));
  });

  useEffect(() => {
    if (isResizable && !isDialogMode && !isDragging && containerDimension > 0) {
      // In an iframe ResizeObserver can precede responsive mode delivery.
      // Let that mode settle before shrinking and persisting the inline size.
      const frame = requestAnimationFrame(() => applyInlineBounds());
      return () => cancelAnimationFrame(frame);
    }
  }, [
    isResizable,
    isDialogMode,
    isDragging,
    clampValue,
    containerDimension,
    isHorizontal,
    layoutRefs.panelContainerRef,
  ]);

  const { registerPanel, unregisterPanel, updatePanelClaim } = layoutActions;
  const { isReady } = layoutState;

  // Register on mount, unregister on unmount
  // Using useLayoutEffect ensures registration happens before browser paint
  useLayoutEffect(() => {
    registerPanel(side);

    return () => {
      unregisterPanel(side);
    };
  }, [side, registerPanel, unregisterPanel]);

  // A resizable panel claims its `size` as it is, not clamped to the room: the
  // room can depend on the opposite panel's claim, so two such panels would
  // keep changing each other's. CSS --max-size clamps what is drawn at once,
  // and the auto-shrink effect above converges `size`.
  useLayoutEffect(() => {
    updatePanelClaim(side, isPanelShown ? claim : undefined);
  }, [side, isPanelShown, claim, updatePanelClaim]);

  // Dismiss handler for overlay mode (click on overlay)
  const handleDismiss = useCallback(() => {
    if (isDismissable) {
      handleOpenChange(false);
    }
  }, [isDismissable, handleOpenChange]);

  // Register overlay panel with Layout context for coordinated dismissal
  const { registerOverlayPanel } = layoutActions;

  useEffect(() => {
    // Only register if in overlay mode, open, and dismissable
    if (isOverlayMode && isOpen && isDismissable) {
      const unregister = registerOverlayPanel(() => handleOpenChange(false));
      return unregister;
    }
  }, [
    isOverlayMode,
    isOpen,
    isDismissable,
    registerOverlayPanel,
    handleOpenChange,
  ]);

  // Overlay focus: move into the panel on open, back to the opener on close.
  // Declared after the registration effect on purpose: its cleanup then runs
  // after the panel unregisters, so a restore into the main content dismisses
  // nothing.
  const openerRef = useRef<Element | null>(null);
  const panelNodeRef = useRef<HTMLDivElement | null>(null);
  // Focus as the panel shows (its contents may mount now), before a native
  // `autoFocus` inside them moves it (see OpenerProbe).
  const mountFocusRef = useRef<Element | null>(null);

  // A panel open on the Layout's first render leaves page focus alone.
  const recordOpener = useEffectEvent(() => {
    const active =
      mountFocusRef.current ??
      panelNodeRef.current?.ownerDocument.activeElement ??
      null;

    mountFocusRef.current = null;

    openerRef.current =
      isOverlayMode && isReady && !panelNodeRef.current?.contains(active)
        ? active
        : null;
  });

  const moveFocusIn = useEffectEvent(() => {
    const panel = panelNodeRef.current;
    const opener = openerRef.current;

    const active = panel?.ownerDocument.activeElement;

    // Focus already moved elsewhere as the panel opened, such as to a field
    // with `autoFocus` inside it: leave it there. Focus another overlay panel just
    // returned, as it closed in the same commit, does not count.
    if (
      !panel ||
      !opener ||
      (active !== opener && active !== lastReturnedFocus)
    ) {
      return;
    }

    const target =
      getFocusableTreeWalker(panel, { tabbable: true }).nextNode() ??
      getFocusableTreeWalker(panel).nextNode();

    // The panel enters translated offscreen, so focus must not scroll.
    focusProgrammatically(target as HTMLElement | null, {
      preventScroll: true,
    });
  });

  // Return focus only if it is still in the panel or was lost with it; focus
  // the user or the consumer moved elsewhere stays there.
  const returnFocus = useEffectEvent(() => {
    const opener = openerRef.current;
    const panel = panelNodeRef.current;

    openerRef.current = null;

    if (
      !isOverlayMode ||
      !(opener instanceof HTMLElement) ||
      !opener.isConnected ||
      opener === opener.ownerDocument.body
    ) {
      return;
    }

    const active = opener.ownerDocument.activeElement;

    if (
      active != null &&
      active !== opener.ownerDocument.body &&
      !panel?.contains(active)
    ) {
      return;
    }

    focusProgrammatically(opener, { preventScroll: true });
    lastReturnedFocus = opener;
    queueMicrotask(() => {
      lastReturnedFocus = null;
    });
  });

  // Opening a panel a drag collapsed: at the size it opens again at, from
  // the first frame it is drawn in.
  const openAtReopenSize = useEffectEvent(() => {
    const reopen = reopenSizeRef.current;

    reopenSizeRef.current = null;

    // Not once something else, such as the keyboard, has resized it since.
    if (reopen == null || Math.round(size) !== reopen.from) return;

    setSize(reopen.size);
    onSizeChange?.(reopen.size);
    setStoredSize(reopen.size);
  });

  useLayoutEffect(() => {
    if (!isOpen) return;

    recordOpener();
    openAtReopenSize();
  }, [isOpen]);

  // Passive, so a menu item that refocuses itself while closing its menu has
  // done so before focus moves in.
  useEffect(() => {
    if (!isOpen) return;

    moveFocusIn();

    return () => returnFocus();
  }, [isOpen]);

  const handleDialogOpenChange = useCallback(
    (newIsOpen: boolean) => {
      setInternalIsDialogOpen(newIsOpen);
      onDialogOpenChange?.(newIsOpen);
    },
    [onDialogOpenChange],
  );

  // Panel context value for child components (like LayoutPanelHeader)
  const panelContextValue = useMemo(
    () => ({
      onOpenChange: handleOpenChange,
      isOpen,
    }),
    [handleOpenChange, isOpen],
  );

  // Dialog mode context value - uses dialog state instead of panel state
  const dialogPanelContextValue = useMemo(
    () => ({
      onOpenChange: handleDialogOpenChange,
      isOpen: dialogOpen,
    }),
    [handleDialogOpenChange, dialogOpen],
  );

  const panelMods = useMemo(
    () => ({
      side,
      drag: isDragging,
      horizontal: isHorizontal,
      // Only enable transition after layout is ready to prevent initial animation
      'has-transition': hasTransition && isReady,
    }),
    [side, isDragging, isHorizontal, hasTransition, isReady],
  );

  // Build --max-size CSS variable combining user maxSize and natural boundary
  const maxSizeCss = useMemo(() => {
    const parts: string[] = [];

    if (maxSize != null) {
      parts.push(typeof maxSize === 'number' ? `${maxSize}px` : maxSize);
    }

    if (containerDimension > 0 && Number.isFinite(naturalMax)) {
      parts.push(`${naturalMax}px`);
    }

    if (parts.length === 0) return undefined;
    return parts.length === 1 ? parts[0] : `min(${parts.join(', ')})`;
  }, [maxSize, naturalMax, containerDimension]);

  const panelTokens = useMemo(
    () => ({
      '$panel-size': `${size}px`,
      '$min-size': typeof minSize === 'number' ? `${minSize}px` : minSize,
      '$max-size': maxSizeCss,
    }),
    [size, minSize, maxSizeCss],
  );

  // Combine refs for panel element
  const panelRefCallback = useCallback(
    (node: HTMLDivElement | null, transitionRef?: RefCallback<HTMLElement>) => {
      // Update the combined ref
      (combinedRef as { current: HTMLDivElement | null }).current = node;
      // Call transition ref if provided
      transitionRef?.(node);
    },
    [combinedRef],
  );

  // Home and End: the smallest size, or the largest the Layout leaves room for.
  const handleJump = (limit: 'min' | 'max') => {
    const target = limit === 'min' ? resolvedMin : effectiveMax;

    if (target == null) return;

    const nextSize = Math.round(clampValue(target));

    setSize(nextSize);
    onSizeChange?.(nextSize);
    setStoredSize(nextSize);
  };

  // Reset to default size on double-click
  const handleResetSize = useCallback(() => {
    const clampedSize = clampValue(parseDefaultSize(defaultSize));
    setSize(clampedSize);
    onSizeChange?.(clampedSize);
    setStoredSize(clampedSize);
  }, [defaultSize, clampValue, onSizeChange, setStoredSize]);

  // A click collapses the panel once no second click can make it a double
  // one, which resets the size instead.
  const collapseOnClick = useEffectEvent(() => {
    setIsCollapsePending(false);

    if (isOpen) handleOpenChange(false);
  });

  useEffect(() => {
    if (!isCollapsePending) return;

    const timer = setTimeout(() => collapseOnClick(), DOUBLE_CLICK_DELAY);

    return () => clearTimeout(timer);
  }, [isCollapsePending]);

  const onHandlePointerDown = (e: PointerEvent<HTMLElement>) => {
    // A finger pressed while another drags is no press of its own: `useMove`
    // follows the pointer that pressed first.
    if (e.button !== 0 || isDragging) return;

    pressRef.current = {
      // Where the handle is drawn: `$panel-size`, within the limits JS knows.
      startSize: clampValue(size),
      offset: 0,
      across: 0,
      isSecondClick: isCollapsePending,
      phase: 'press',
    };
    // A panel its consumer kept open after a drag collapse: a new press
    // starts from what is drawn, and so does its next opening.
    reopenSizeRef.current = null;

    if (!isCollapsible) return;

    setIsCollapsePending(false);
  };

  // On a collapsible panel's handle a click collapses the panel, and a second
  // one within the delay resets its size: a double-click, or a double tap,
  // which not every touch browser reports as one.
  const onHandleClick = (e: MouseEvent<HTMLElement>) => {
    const press = pressRef.current;

    pressRef.current = null;

    // Pointer gestures only: not a click no press made, such as a screen
    // reader's default action or `click()`.
    if (
      isVirtualClick(e.nativeEvent) ||
      !isCollapsible ||
      press?.phase !== 'press'
    ) {
      return;
    }

    if (press.isSecondClick) {
      handleResetSize();
    } else {
      setIsCollapsePending(true);
    }
  };

  const handleHint = isCollapsible
    ? [
        t('layout.handleHintDrag', 'Drag to resize'),
        t('layout.handleHintClick', 'Click to collapse'),
        t('layout.handleHintDoubleClick', 'Double-click to reset size'),
      ].join('\n')
    : undefined;

  // `isHidden` keeps the element tree of an open panel, so content never remounts.
  // Without a transition, a rendered closed panel is a hidden one.
  const renderPanelContent = (
    offscreen = false,
    transitionRef?: RefCallback<HTMLElement>,
    isHidden = !isOpen,
  ) => {
    const showOverlay = isOverlayMode && !offscreen;

    return (
      <>
        {/* Mounted only while shown, so an open from hidden reads live focus. */}
        {isOverlayMode && !isHidden && <OpenerProbe focusRef={mountFocusRef} />}
        {/* Overlay backdrop for overlay mode */}
        {isOverlayMode && !isHidden && (
          <OverlayBackdrop
            mods={{ visible: showOverlay }}
            styles={overlayStyles}
            aria-hidden="true"
            onClick={handleDismiss}
          />
        )}
        <PanelElement
          ref={(node: HTMLDivElement | null) => {
            // Kept after detach: StrictMode detaches refs before it replays
            // the effects that still need the panel.
            if (node) panelNodeRef.current = node;
            panelRefCallback(node, transitionRef);
          }}
          {...filterComponentBaseProps(otherProps, { eventProps: true })}
          id={isResizable ? panelId : otherProps.id}
          mods={{ ...panelMods, ...mods, offscreen, hidden: isHidden }}
          styles={finalStyles}
          tokens={{ ...panelTokens, ...otherProps.tokens }}
          data-side={side}
        >
          <LayoutPanelContext.Provider value={panelContextValue}>
            <LayoutContextReset>{children}</LayoutContextReset>
          </LayoutPanelContext.Provider>
        </PanelElement>
        {isResizable && !isHidden && (
          <LayoutResizeHandle
            qa="PanelResizeHandler"
            side={side}
            anchor={side}
            label={resizeLabel}
            controls={panelId}
            size={size}
            isDragging={isDragging}
            minSize={resolvedMin}
            maxSize={effectiveMax}
            isCollapsible={isCollapsible}
            styles={PANEL_HANDLE_STYLES}
            mods={{
              offscreen,
              'has-transition': hasTransition && isReady,
            }}
            tokens={panelTokens}
            moveProps={moveProps}
            onPointerDown={onHandlePointerDown}
            hint={handleHint}
            onJump={handleJump}
            onClick={onHandleClick}
            // A collapsible panel counts its own double click: see
            // `onHandleClick`.
            onDoubleClick={isCollapsible ? undefined : handleResetSize}
          />
        )}
      </>
    );
  };

  // Dialog mode - uses its own portal via DialogContainer
  if (isDialogMode) {
    return (
      <DialogContainer
        isOpen={dialogOpen}
        isDismissable={isDismissable}
        hideOnClose={hideOnClose}
        onDismiss={() => handleDialogOpenChange(false)}
        {...dialogProps}
      >
        <Dialog
          {...pickBaseCustomizationProps(otherProps)}
          qa={otherProps.qa}
          // The panel's name names its dialog, as it names the inline panel.
          aria-label={otherProps['aria-label']}
          aria-labelledby={otherProps['aria-labelledby']}
          mods={mods}
          isDismissable={false}
          styles={dialogStyles}
        >
          <LayoutPanelContext.Provider value={dialogPanelContextValue}>
            <LayoutContextReset>{children}</LayoutContextReset>
          </LayoutPanelContext.Provider>
        </Dialog>
      </DialogContainer>
    );
  }

  // Wait for portal container to be ready before rendering
  if (!layoutRefs.isPanelContainerReady) {
    return null;
  }

  const portalContainer = layoutRefs.panelContainerRef.current!;

  // Panel with transition - portal to panel container
  if (hasTransition) {
    return createPortal(
      <DisplayTransition
        isShown={isOpen}
        animateOnMount={false}
        exposeUnmounted={hideOnClose}
        onToggle={(isShown) => setVisualState({ isShown, isTransitionActive })}
      >
        {({ phase, isShown, isExiting, ref: transitionRef }) => {
          const isHidden = phase === 'unmounted';

          return (
            <LayoutPanelTransition
              isShown={isShown}
              isExiting={isExiting}
              isHidden={isHidden}
            >
              {renderPanelContent(!isShown, transitionRef, isHidden)}
            </LayoutPanelTransition>
          );
        }}
      </DisplayTransition>,
      portalContainer,
    );
  }

  // Simple panel (no transition) - portal to panel container
  if (!isOpen && !hideOnClose) return null;

  return createPortal(renderPanelContent(false), portalContainer);
}

// Focus another overlay panel returned in the current task.
let lastReturnedFocus: Element | null = null;

// Rendered before the panel's contents, so its layout effect reads focus
// before React applies a native `autoFocus` inside them.
function OpenerProbe({ focusRef }: { focusRef: { current: Element | null } }) {
  useLayoutEffect(() => {
    focusRef.current = document.activeElement;
  }, [focusRef]);

  return null;
}

const _LayoutPanel = forwardRef(LayoutPanel);

_LayoutPanel.displayName = 'Layout.Panel';

export { _LayoutPanel as LayoutPanel };
