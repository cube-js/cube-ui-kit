import { useResizeObserver } from '@react-aria/utils';
import {
  BlockStyleProps,
  ColorStyleProps,
  FlowStyleProps,
  INNER_STYLES,
  mergeStyles,
  OUTER_STYLES,
  OuterStyleProps,
  Styles,
  tasty,
} from '@tenphi/tasty';
import {
  CSSProperties,
  FocusEvent,
  ForwardedRef,
  forwardRef,
  HTMLAttributes,
  KeyboardEvent,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { useCombinedRefs } from '../../hooks/use-combined-refs';
import { filterComponentBaseProps } from '../../utils/component-base-props';
import { isDevEnv } from '../../utils/is-dev-env';
import { isComposingKey } from '../../utils/overlay-key-propagation';
import { extractStyles } from '../../utils/styles';
import { Alert } from '../Alert/Alert';

import {
  LayoutNestedContext,
  LayoutPanelTransitionContext,
  LayoutProvider,
  useLayoutActionsContext,
  useLayoutRefsContext,
  useLayoutStateContext,
} from './LayoutContext';

import type { ComponentBaseProps } from '../../utils/component-base-props';

const LayoutElement = tasty({
  as: 'div',
  qa: 'Layout',
  styles: {
    position: 'relative',
    display: 'block',
    overflow: {
      '': 'visible',
      'do-not-overflow': 'hidden',
    },
    flexGrow: 1,
    placeSelf: 'stretch',
    height: {
      '': 'auto',
      'auto-height': 'fixed 100%',
      collapsed: '6x',
    },

    '$content-padding': '1x',
    // Auto-border size for sub-components (set when layout is vertical)
    '$layout-border-size': {
      '': '0',
      vertical: '1bw',
    },

    Inner: {
      // .base-class[data-hover] > [data-element="Inner"] { ...}
      // Direct child selector required for nested layouts
      $: '>',
      container: 'layout / inline-size',
      position: 'absolute',
      inset: '$inset-top $inset-right $inset-bottom $inset-left',
      display: 'flex',
      flow: 'column',
      placeContent: 'stretch',
      placeItems: 'stretch',
      // Disable transition during panel resize for snappy feedback
      // Also disable transition when not ready to prevent initial animation
      // Only animate when has-transition is enabled (and not dragging/not-ready)
      transition: {
        '': 'none',
        'has-transition': 'inset $transition ease-out',
        'dragging | not-ready': 'none',
      },
    },
  },
});

// The collapse warning sits on top of `Inner` rather than in place of it.
// `Inner` is absolutely positioned, so an in-flow sibling would paint beneath
// it; match its box and take the layer above.
const DEV_WARNING_STYLES: Styles = {
  position: 'absolute',
  inset: '0',
  zIndex: 1,
  overflow: 'auto',
};

export interface CubeLayoutProps
  extends
    ComponentBaseProps,
    OuterStyleProps,
    BlockStyleProps,
    ColorStyleProps,
    FlowStyleProps {
  /** Switch to grid display mode */
  isGrid?: boolean;
  /** Grid template columns (when isGrid=true) */
  columns?: Styles['gridColumns'];
  /** Grid template rows (when isGrid=true) */
  rows?: Styles['gridRows'];
  /** Grid template shorthand */
  template?: Styles['gridTemplate'];
  /** Padding for content areas (Layout.Content components). Default: '1x' */
  contentPadding?: Styles['padding'];
  /** Enable transition animation for Inner content when panels open/close */
  hasTransition?: boolean;
  /** Minimum size reserved for the content area between panels. Default: 320 */
  minContentSize?: number;
  /** Styles for wrapper and Inner sub-element */
  styles?: Styles;
  children?: ReactNode;
  /** Ref for the inner content element */
  innerRef?: ForwardedRef<HTMLDivElement>;
  /** Props to spread on the Inner sub-element */
  innerProps?: HTMLAttributes<HTMLDivElement>;
  /**
   * @internal Force show dev warning even in production (for storybook testing)
   */
  _forceShowDevWarning?: boolean;
  /**
   * When true, applies overflow: hidden to the root element.
   * By default, overflow is visible.
   */
  doNotOverflow?: boolean;
}

function LayoutInner(
  props: CubeLayoutProps & { forwardedRef?: ForwardedRef<HTMLDivElement> },
) {
  const layoutActions = useLayoutActionsContext();
  const layoutState = useLayoutStateContext();
  const layoutRefs = useLayoutRefsContext();
  const localRef = useRef<HTMLDivElement>(null);
  const [isAutoHeight, setIsAutoHeight] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const {
    isGrid,
    columns,
    rows,
    template,
    contentPadding,
    hasTransition = false,
    minContentSize,
    styles,
    children,
    style,
    forwardedRef,
    innerRef: innerRefProp,
    innerProps,
    _forceShowDevWarning,
    doNotOverflow,
    ...otherProps
  } = props;

  const combinedInnerRef = useCombinedRefs(innerRefProp);
  const updateContainerSize = layoutActions?.updateContainerSize;

  useResizeObserver({
    ref: localRef,
    box: 'border-box',
    onResize: useCallback(() => {
      if (localRef.current) {
        updateContainerSize?.(
          localRef.current.offsetWidth,
          localRef.current.offsetHeight,
        );
      }
    }, [updateContainerSize]),
  });

  // Extract outer wrapper styles and inner content styles
  const outerStyles = extractStyles(otherProps, OUTER_STYLES);
  const innerStyles = extractStyles(otherProps, INNER_STYLES);

  // Calculate if the layout flow is vertical (for auto-border feature)
  // Default flow is 'column' (vertical), only horizontal when explicitly set to 'row'
  const isVertical = useMemo(() => {
    const flowFromProp = innerStyles?.flow;
    const flowFromStyles = (styles?.Inner as Record<string, unknown>)?.flow;
    const flowValue = flowFromProp ?? flowFromStyles;

    return typeof flowValue !== 'string' || !flowValue.startsWith('row');
  }, [innerStyles?.flow, styles?.Inner]);

  // Merge styles using the same pattern as LayoutPane
  const finalStyles = useMemo(() => {
    // Handle grid mode and grid properties
    const gridStyles: Styles = {};

    if (isGrid) {
      gridStyles.display = 'grid';
    }

    if (columns) {
      gridStyles.gridColumns = columns;
    }

    if (rows) {
      gridStyles.gridRows = rows;
    }

    if (template) {
      gridStyles.gridTemplate = template;
    }

    return mergeStyles(
      outerStyles,
      // oxlint-disable-next-line tasty/no-runtime-styles-mutation -- forwards the consumer's `contentPadding` prop
      contentPadding != null ? { '$content-padding': contentPadding } : null,
      styles,
      // oxlint-disable-next-line tasty/no-runtime-styles-mutation -- Inner merges the consumer's `styles.Inner`, its inner style props and the grid props (`columns`, `rows`, `template`)
      { Inner: mergeStyles(innerStyles, gridStyles, styles?.Inner as Styles) },
    );
  }, [
    outerStyles,
    innerStyles,
    contentPadding,
    styles,
    isGrid,
    columns,
    rows,
    template,
  ]);

  // Calculate inset values from panel sizes
  const panelSizes = layoutState?.panelSizes ?? {
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
  };

  const isDragging = layoutState?.isDragging ?? false;
  const isReady = layoutState?.isReady ?? true;
  const markReady = layoutActions?.markReady;
  const dismissOverlayPanels = layoutActions?.dismissOverlayPanels;
  const hasOverlayPanels = layoutState?.hasOverlayPanels ?? false;
  const isClippingPanels =
    useContext(LayoutPanelTransitionContext)?.isClippingPanels ?? false;

  // Mark layout as ready after first paint
  // Using useEffect + requestAnimationFrame ensures:
  // 1. Panels register in useLayoutEffect → correct insets before first paint
  // 2. First paint with not-ready=true (transition disabled)
  // 3. After paint completes → enables transitions for subsequent changes
  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      markReady?.();
    });

    return () => cancelAnimationFrame(frameId);
  }, [markReady]);

  // A Layout under a `display: none` ancestor, such as a closed `hideOnClose`
  // panel, has no height to judge yet. Each check waits until the Layout is
  // shown, then runs once. Gaining a box re-runs a pending check, so one first
  // shown at 0×0 is never judged.
  const hasBox =
    (layoutState?.containerWidth ?? 0) > 0 ||
    (layoutState?.containerHeight ?? 0) > 0;
  const isHeightCheckedRef = useRef(false);
  const isCollapseCheckedRef = useRef(false);

  // Auto-height detection: if layout collapses to 0 height after initialization,
  // automatically set height to 100% to prevent invisible layout
  useEffect(() => {
    const element = localRef.current;

    if (!isReady || !element || isHeightCheckedRef.current) return;
    if (!isShown(element)) return;

    isHeightCheckedRef.current = true;

    if (element.offsetHeight === 0) {
      setIsAutoHeight(true);
    }
  }, [isReady, hasBox]);

  // Second check: if still 0 height after auto-height was applied,
  // show collapsed state with warning
  useEffect(() => {
    if (!isAutoHeight || isCollapseCheckedRef.current) return;

    // Use requestAnimationFrame to check after styles have been applied
    const frameId = requestAnimationFrame(() => {
      const element = localRef.current;

      if (!element || !isShown(element)) return;

      isCollapseCheckedRef.current = true;

      if (element.offsetHeight === 0) {
        setIsCollapsed(true);
      }
    });

    return () => cancelAnimationFrame(frameId);
  }, [isAutoHeight, hasBox]);

  const insetTokens = useMemo(
    () => ({
      '$inset-top': `${panelSizes.top}px`,
      '$inset-right': `${panelSizes.right}px`,
      '$inset-bottom': `${panelSizes.bottom}px`,
      '$inset-left': `${panelSizes.left}px`,
    }),
    // The numbers, as the object is new on every step of a container resize.
    [panelSizes.top, panelSizes.right, panelSizes.bottom, panelSizes.left],
  );

  // Remove consumer longhands while clipping so they cannot override the shorthand.
  // Restoring the original style object also restores the latest consumer values.
  let transitionStyle: CSSProperties | undefined = style;
  if (isClippingPanels) {
    transitionStyle = { ...style };
    delete transitionStyle.overflowX;
    delete transitionStyle.overflowY;
    delete transitionStyle.overflowInline;
    delete transitionStyle.overflowBlock;
    transitionStyle.overflow = 'clip';
    transitionStyle.overflowClipMargin = '0px';
  }

  const mods = useMemo(
    () => ({
      dragging: isDragging,
      'not-ready': !isReady,
      'has-transition': hasTransition,
      'auto-height': isAutoHeight && !isCollapsed,
      collapsed: isCollapsed,
      vertical: isVertical,
      'do-not-overflow': doNotOverflow,
    }),
    [
      isDragging,
      isReady,
      hasTransition,
      isAutoHeight,
      isCollapsed,
      isVertical,
      doNotOverflow,
    ],
  );

  // Combine local ref with forwarded ref
  const setRefs = (element: HTMLDivElement | null) => {
    localRef.current = element;

    if (typeof forwardedRef === 'function') {
      forwardedRef(element);
    } else if (forwardedRef) {
      forwardedRef.current = element;
    }
  };

  // Show dev warning when collapsed and in dev mode (or forced for stories)
  const showDevWarning = isCollapsed && (_forceShowDevWarning || isDevEnv());

  // Handle focus entering the Inner element - dismiss overlay panels
  const handleInnerFocus = useCallback(
    (e: FocusEvent<HTMLDivElement>) => {
      // Only dismiss if there are overlay panels
      if (!hasOverlayPanels) return;

      const inner = e.currentTarget;

      // Panels portal out of Inner but stay its React children, so focus inside
      // a panel (or a popover opened from it) bubbles here too. Only focus that
      // lands in Inner's own DOM, the main content, can dismiss.
      if (!inner.contains(e.target as Node)) return;

      // Check if focus is coming from outside the Inner element
      const relatedTarget = e.relatedTarget as Node | null;

      // If relatedTarget is null or not inside the Inner element,
      // focus is entering from outside - dismiss overlay panels
      if (!relatedTarget || !inner.contains(relatedTarget)) {
        dismissOverlayPanels?.();
      }
    },
    [hasOverlayPanels, dismissOverlayPanels],
  );

  // Handle Escape key anywhere in the Layout - dismiss overlay panels.
  // An Escape a control inside already handled is its own: a code editor
  // closing its autocomplete prevents the default and lets the key bubble.
  // Either way it stops here, so an enclosing dialog doesn't close on it.
  // The Escape that cancels an IME composition is the IME's: it stops here
  // too, and dismisses nothing.
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!hasOverlayPanels || e.key !== 'Escape') return;

      e.stopPropagation();

      if (e.isDefaultPrevented() || isComposingKey(e)) return;

      e.preventDefault();
      dismissOverlayPanels?.();
    },
    [hasOverlayPanels, dismissOverlayPanels],
  );

  return (
    <LayoutElement
      ref={setRefs}
      {...filterComponentBaseProps(otherProps, { eventProps: true })}
      mods={{ ...mods, ...otherProps.mods }}
      styles={finalStyles}
      tokens={{ ...insetTokens, ...otherProps.tokens }}
      // oxlint-disable-next-line tasty/no-style-prop -- forwards the consumer's public `style`; while clipping, the overflow shorthand must also beat its inline longhands
      style={transitionStyle}
      onKeyDown={hasOverlayPanels ? handleKeyDown : undefined}
    >
      {/* All children go inside the Inner element - panels will portal themselves out */}
      <div
        ref={combinedInnerRef}
        data-element="Inner"
        onFocus={handleInnerFocus}
        {...innerProps}
      >
        {children}
      </div>
      {/* Container for panels to portal into - rendered after Inner so panels paint on top via DOM order */}
      <div ref={layoutRefs?.setPanelContainer} data-element="PanelContainer" />
      {/* Overlaid, never substituted for `children`. A zero-height measurement is
          not proof of a mistake - a collapsed accordion and a container
          mid-animation both measure zero - so unmounting the subtree
          would turn a wrong guess into an outage, and remounting it on the way
          back would drop whatever state it held. */}
      {showDevWarning ? (
        <Alert theme="danger" styles={DEV_WARNING_STYLES}>
          <b>UIKit:</b> <b>&lt;Layout/&gt;</b> has collapsed to <b>0</b> height.
          Ensure the parent container has a defined height or use the{' '}
          <b>height</b> prop on <b>&lt;Layout/&gt;</b>.
        </Alert>
      ) : null}
    </LayoutElement>
  );
}

// False under a `display: none` ancestor. jsdom has no `checkVisibility`, so
// there every Layout counts as shown.
function isShown(element: HTMLElement) {
  return element.checkVisibility?.() ?? true;
}

/**
 * Layout component provides a vertical flex layout with overflow-safe content.
 * Uses a two-element architecture (wrapper + content) to ensure content never overflows.
 */
function Layout(props: CubeLayoutProps, ref: ForwardedRef<HTMLDivElement>) {
  const { hasTransition, minContentSize } = props;
  // Nested inside one of another Layout's regions, or placed straight inside
  // another Layout: either way its footer is not the page's.
  const isInRegion = useContext(LayoutNestedContext);
  const isInLayout = useLayoutStateContext() != null;

  return (
    <LayoutNestedContext.Provider value={isInRegion || isInLayout}>
      <LayoutProvider
        hasTransition={hasTransition}
        minContentSize={minContentSize}
      >
        <LayoutInner {...props} forwardedRef={ref} />
      </LayoutProvider>
    </LayoutNestedContext.Provider>
  );
}

const _Layout = forwardRef(Layout);

_Layout.displayName = 'Layout';

export { _Layout as Layout };
