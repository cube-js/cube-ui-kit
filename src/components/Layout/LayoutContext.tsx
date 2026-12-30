import {
  createContext,
  MutableRefObject,
  ReactNode,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';

import { useEvent } from '../../hooks/use-event';

import {
  clampSize,
  getAskedSize,
  getOppositeSide,
  getPanelRoom,
  resolvePanelLimit,
} from './utils';

import type { PanelClaim } from './utils';

export type Side = 'left' | 'top' | 'right' | 'bottom';

/**
 * Refs context - stable refs that don't change and don't trigger re-renders.
 * Provides portal container ref for panels to render into.
 */
export interface LayoutRefsContextValue {
  /** Container element ref for panels to portal into */
  panelContainerRef: MutableRefObject<HTMLDivElement | null>;
  /** Whether the panel container is mounted and ready for portals */
  isPanelContainerReady: boolean;
  /** Callback ref to set on the panel container element */
  setPanelContainer: (element: HTMLDivElement | null) => void;
}

export const LayoutRefsContext = createContext<LayoutRefsContextValue | null>(
  null,
);

export function useLayoutRefsContext(): LayoutRefsContextValue | null {
  return useContext(LayoutRefsContext);
}

/** Callback to dismiss an overlay panel */
export type OverlayDismissCallback = () => void;

/**
 * Actions context - stable functions and configuration that don't change.
 * Separating these from state prevents unnecessary re-renders when only state changes.
 */
export interface LayoutActionsContextValue {
  /** Register a panel on a specific side */
  registerPanel: (side: Side) => void;
  /** Unregister a panel from a specific side */
  unregisterPanel: (side: Side) => void;
  /** Update what a registered panel takes from the layout */
  updatePanelClaim: (side: Side, claim: PanelClaim | undefined) => void;
  /** Set global dragging state (when any panel is being resized) */
  setDragging: (isDragging: boolean) => void;
  /** Mark the layout as ready (after initial mount) */
  markReady: () => void;
  /** Update the container dimensions (called from ResizeObserver) */
  updateContainerSize: (width: number, height: number) => void;
  /** Register an overlay panel's dismiss callback. Returns unregister function. */
  registerOverlayPanel: (dismiss: OverlayDismissCallback) => () => void;
  /** Dismiss all overlay panels */
  dismissOverlayPanels: () => void;
  /** Whether transitions are enabled for panels (stable config value) */
  hasTransition: boolean;
  /** Minimum size reserved for the content area between panels */
  minContentSize: number;
}

/** State context - reactive state that triggers re-renders */
export interface LayoutStateContextValue {
  /** What each panel asks for */
  panelClaims: Partial<Record<Side, PanelClaim>>;
  /** The space each panel takes from the content */
  panelSizes: Record<Side, number>;
  isDragging: boolean;
  isReady: boolean;
  hasOverlayPanels: boolean;
  containerWidth: number;
  containerHeight: number;
}

export const LayoutActionsContext =
  createContext<LayoutActionsContextValue | null>(null);
export const LayoutStateContext = createContext<LayoutStateContextValue | null>(
  null,
);

/** Private transition coordination; not part of the public Layout context API. */
export const LayoutPanelTransitionContext = createContext<{
  isClippingPanels: boolean;
  registerPanelTransition: () => () => void;
} | null>(null);

export function useLayoutActionsContext(): LayoutActionsContextValue | null {
  return useContext(LayoutActionsContext);
}

export function useLayoutStateContext(): LayoutStateContextValue | null {
  return useContext(LayoutStateContext);
}

/** Combined layout context value for convenience */
export interface LayoutContextValue
  extends
    LayoutActionsContextValue,
    LayoutStateContextValue,
    LayoutRefsContextValue {}

/**
 * Combined hook that returns all layout context values.
 * Convenience wrapper around the individual context hooks.
 * Returns null if used outside of a Layout component.
 */
export function useLayoutContext(): LayoutContextValue | null {
  const actions = useLayoutActionsContext();
  const state = useLayoutStateContext();
  const refs = useLayoutRefsContext();

  if (!actions || !state || !refs) {
    return null;
  }

  return { ...actions, ...state, ...refs };
}

/**
 * The space each panel takes from the content: what a resizable panel asks
 * for, and what a fixed one gets.
 */
function getPanelSizes(
  claims: LayoutStateContextValue['panelClaims'],
  containerWidth: number,
  containerHeight: number,
  minContentSize: number,
): Record<Side, number> {
  const getSize = (side: Side) => {
    const claim = claims[side];

    if (!claim) return 0;

    const dimension =
      side === 'left' || side === 'right' ? containerWidth : containerHeight;

    const askedSize = getAskedSize(claim, dimension);

    // Not measured yet, or a panel that clamps its own size to the room.
    if (!dimension || !claim.isFixed) return askedSize;

    const room = getPanelRoom(
      dimension,
      dimension - minContentSize,
      askedSize,
      claims[getOppositeSide(side)],
    );

    return clampSize(
      askedSize,
      resolvePanelLimit(claim.min, dimension),
      undefined,
      room,
    );
  };

  return {
    left: getSize('left'),
    top: getSize('top'),
    right: getSize('right'),
    bottom: getSize('bottom'),
  };
}

export interface LayoutProviderProps {
  children: ReactNode;
  /** Whether transitions are enabled for panels */
  hasTransition?: boolean;
  /** Minimum size reserved for the content area between panels. Default: 320 */
  minContentSize?: number;
}

export function LayoutProvider({
  children,
  hasTransition = false,
  minContentSize = 320,
}: LayoutProviderProps) {
  const registeredPanels = useRef<Set<Side>>(new Set());
  const overlayPanelCallbacks = useRef<Set<OverlayDismissCallback>>(new Set());
  const panelContainerRef = useRef<HTMLDivElement | null>(null);
  const [isPanelContainerReady, setIsPanelContainerReady] = useState(false);

  // Callback ref for panel container - triggers re-render when container mounts
  const setPanelContainer = useEvent((element: HTMLDivElement | null) => {
    panelContainerRef.current = element;
    setIsPanelContainerReady(element !== null);
  });

  const [panelClaims, setPanelClaims] = useState<
    Partial<Record<Side, PanelClaim>>
  >({});
  const [isDragging, setIsDragging] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [hasOverlayPanels, setHasOverlayPanels] = useState(false);
  const [panelTransitionCount, setPanelTransitionCount] = useState(0);
  const [containerWidth, setContainerWidth] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);

  const updatePanelClaim = useEvent(
    (side: Side, claim: PanelClaim | undefined) => {
      setPanelClaims((prev) =>
        prev[side] === claim ? prev : { ...prev, [side]: claim },
      );
    },
  );

  const registerPanel = useEvent((side: Side) => {
    if (registeredPanels.current.has(side)) {
      throw new Error(
        `Layout: Only one panel per side is allowed. ` +
          `A panel is already registered on the "${side}" side.`,
      );
    }

    // Check for axis conflict
    const isHorizontal = side === 'left' || side === 'right';
    const conflictingSides: Side[] = isHorizontal
      ? ['top', 'bottom']
      : ['left', 'right'];

    for (const conflictSide of conflictingSides) {
      if (registeredPanels.current.has(conflictSide)) {
        throw new Error(
          `Layout: Panels from different axes cannot be combined. ` +
            `Cannot register "${side}" panel when "${conflictSide}" panel exists. ` +
            `Use either horizontal (left/right) or vertical (top/bottom) panels.`,
        );
      }
    }

    registeredPanels.current.add(side);
  });

  const unregisterPanel = useEvent((side: Side) => {
    registeredPanels.current.delete(side);
    updatePanelClaim(side, undefined);
  });

  const setDragging = useEvent((dragging: boolean) => {
    setIsDragging(dragging);
  });

  const markReady = useEvent(() => {
    setIsReady(true);
  });

  const registerOverlayPanel = useEvent((dismiss: OverlayDismissCallback) => {
    overlayPanelCallbacks.current.add(dismiss);
    setHasOverlayPanels(true);

    // Return unregister function
    return () => {
      overlayPanelCallbacks.current.delete(dismiss);
      setHasOverlayPanels(overlayPanelCallbacks.current.size > 0);
    };
  });

  const dismissOverlayPanels = useEvent(() => {
    overlayPanelCallbacks.current.forEach((dismiss) => dismiss());
  });

  const registerPanelTransition = useCallback(() => {
    setPanelTransitionCount((count) => count + 1);
    return () => setPanelTransitionCount((count) => count - 1);
  }, [setPanelTransitionCount]);

  const updateContainerSize = useEvent((width: number, height: number) => {
    setContainerWidth((prev) => (prev === width ? prev : width));
    setContainerHeight((prev) => (prev === height ? prev : height));
  });

  // Actions context - stable because all callbacks use useEvent
  const actionsValue = useMemo(
    () => ({
      registerPanel,
      unregisterPanel,
      updatePanelClaim,
      setDragging,
      markReady,
      updateContainerSize,
      hasTransition,
      minContentSize,
      registerOverlayPanel,
      dismissOverlayPanels,
    }),
    // Only hasTransition and minContentSize can change - the callbacks are
    // stable useEvent ones, listed so React Compiler can preserve the memo.
    [
      registerPanel,
      unregisterPanel,
      updatePanelClaim,
      setDragging,
      markReady,
      updateContainerSize,
      hasTransition,
      minContentSize,
      registerOverlayPanel,
      dismissOverlayPanels,
    ],
  );

  // State context - changes when state updates
  const stateValue = useMemo(
    () => ({
      panelClaims,
      // Computed with the container's size, so the content and a fixed panel
      // follow it in one render.
      panelSizes: getPanelSizes(
        panelClaims,
        containerWidth,
        containerHeight,
        minContentSize,
      ),
      isDragging,
      isReady,
      hasOverlayPanels,
      containerWidth,
      containerHeight,
    }),
    [
      panelClaims,
      minContentSize,
      isDragging,
      isReady,
      hasOverlayPanels,
      containerWidth,
      containerHeight,
    ],
  );

  // Refs context - includes container ready state
  const refsValue = useMemo(
    () => ({
      panelContainerRef,
      isPanelContainerReady,
      setPanelContainer,
    }),
    [isPanelContainerReady, setPanelContainer],
  );

  return (
    <LayoutRefsContext.Provider value={refsValue}>
      <LayoutActionsContext.Provider value={actionsValue}>
        <LayoutStateContext.Provider value={stateValue}>
          <LayoutPanelTransitionContext.Provider
            value={{
              isClippingPanels: panelTransitionCount > 0,
              registerPanelTransition,
            }}
          >
            {children}
          </LayoutPanelTransitionContext.Provider>
        </LayoutStateContext.Provider>
      </LayoutActionsContext.Provider>
    </LayoutRefsContext.Provider>
  );
}

/**
 * Private: `true` inside a Layout region (Content, Pane, Panel and the other
 * parts that reset the context) and inside a Layout that is itself nested, so
 * a footer rendered there is not page-level. Not reset by `LayoutContextReset`,
 * and not part of the public Layout context API.
 */
export const LayoutNestedContext = createContext(false);

/**
 * Provider that resets the layout context for sub-components.
 * Used to prevent panels in nested Layouts from affecting parent layouts.
 */
export function LayoutContextReset({ children }: { children: ReactNode }) {
  return (
    <LayoutNestedContext.Provider value>
      <LayoutRefsContext.Provider value={null}>
        <LayoutActionsContext.Provider value={null}>
          <LayoutStateContext.Provider value={null}>
            <LayoutPanelTransitionContext.Provider value={null}>
              {children}
            </LayoutPanelTransitionContext.Provider>
          </LayoutStateContext.Provider>
        </LayoutActionsContext.Provider>
      </LayoutRefsContext.Provider>
    </LayoutNestedContext.Provider>
  );
}

// Panel context - provides panel-level callbacks to child components
export interface LayoutPanelContextValue {
  /** Callback to change the panel's open state */
  onOpenChange: (isOpen: boolean) => void;
  /** Current open state of the panel */
  isOpen: boolean;
}

export const LayoutPanelContext = createContext<LayoutPanelContextValue | null>(
  null,
);

export function useLayoutPanelContext(): LayoutPanelContextValue | null {
  return useContext(LayoutPanelContext);
}
