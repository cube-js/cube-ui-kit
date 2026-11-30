import { tasty } from '@tenphi/tasty';
import {
  FocusEvent,
  Key,
  RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { useEvent } from '../../../_internal/hooks/use-event';
import { useLayoutEffect } from '../../../utils/react/use-layout-effect';
import { useViewportSize } from '../../../utils/react/use-viewport-size';
import { DisplayTransition } from '../../helpers/DisplayTransition/DisplayTransition';
import { Portal } from '../../portal/Portal';
import { AnnouncedToastItem } from '../Toast/AnnouncedToastItem';

import { NotificationItem } from './NotificationItem';

import type { InternalToast } from '../Toast/types';
import type { DismissReason, InternalNotification } from './types';

// ─── Constants ───────────────────────────────────────────────────────

const COLLAPSE_VISIBLE_HEIGHT = 10;
const CONTAINER_OFFSET = 16;
const ITEM_GAP = 8;
const DEFAULT_ITEM_HEIGHT = 56;

// ─── Styled Elements ─────────────────────────────────────────────────

const OverlayContainerElement = tasty({
  styles: {
    position: 'fixed',
    // `$overlay-inset-top` lets an app keep the stack below a fixed bar of its own.
    top: '(2x + ($overlay-inset-top, 0px))',
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 100,
    padding: '1x',
    height: '0',
    pointerEvents: 'none',
  },
});

const OverlayItemWrapper = tasty({
  styles: {
    position: 'absolute',
    // A collapsed stack still peeks from the viewport's top edge, above any inset.
    top: {
      '': '$item-top',
      isCollapsed: '($item-top - ($overlay-inset-top, 0px))',
    },
    left: '50%',
    zIndex: {
      '': 'auto',
      isCollapsed: '$item-index',
    },
    transform: {
      '': 'translateX(-50%) translateY(-50%)',
      'isMeasured & isShown': 'translateX(-50%) translateY(0)',
    },
    // Sized to its content: the container has no width of its own. Capped,
    // never floored, so a long toast wraps inside the viewport. The cap
    // matches NotificationCard's own width.
    width: 'initial max-content min((100vw - 4x), 50x)',
    pointerEvents: {
      '': 'auto',
      isCollapsed: 'none',
    },
    transition: {
      '': 'opacity $transition ease-in, transform $transition ease-in',
      isMeasured:
        'top $transition ease-in, opacity $transition ease-in, transform $transition ease-in',
    },
    // A collapsed stack shows only its newest item, whether or not it is
    // still shown, so the collapsed states outrank `isShown`.
    opacity: {
      '': 0,
      isShown: 1,
      isCollapsed: 0,
      'isCollapsed & isNewest': 1,
    },
  },
});

// ─── Unified Item Type ───────────────────────────────────────────────

type OverlayItem =
  | { kind: 'toast'; data: InternalToast }
  | { kind: 'notification'; data: InternalNotification };

function getItemId(item: OverlayItem): string {
  return item.data.internalId;
}

function isItemExiting(item: OverlayItem): boolean {
  return item.data.isExiting === true;
}

function getItemCreatedAt(item: OverlayItem): number {
  return item.data.createdAt;
}

// ─── useItemPositions Hook ───────────────────────────────────────────

interface ItemPositionsResult {
  heights: Record<string, number>;
  /** Set of item IDs that have been measured AND painted at their correct position. */
  settledIds: Set<string>;
  positions: Map<string, number>;
  lastPositionsRef: ReturnType<typeof useRef<Map<string, number>>>;
  itemRefs: ReturnType<typeof useRef<Map<string, HTMLDivElement>>>;
  createRefCallback: (
    itemId: string,
    displayRef: (el: HTMLElement | null) => void,
  ) => (el: HTMLDivElement | null) => void;
}

/**
 * Manages height measurement, position calculation, and ref tracking
 * for overlay items. Extracted from OverlayContainer for readability.
 */
function useItemPositions(visibleItems: OverlayItem[]): ItemPositionsResult {
  const [heights, setHeights] = useState<Record<string, number>>({});
  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const lastPositionsRef = useRef<Map<string, number>>(new Map());

  // Items that have been measured AND painted at their correct position.
  // Lags one frame behind `heights` so the browser paints the item at
  // its final `top` before the CSS `top` transition is enabled.
  const [settledIds, setSettledIds] = useState<Set<string>>(new Set());

  // Measure heights using layout effect to avoid visible layout shifts.
  // Runs every render but bails early if nothing changed.
  useLayoutEffect(() => {
    const newHeights: Record<string, number> = {};
    let hasChanges = false;
    let hasRemovals = false;

    itemRefs.current.forEach((el, id) => {
      const height = el.offsetHeight || DEFAULT_ITEM_HEIGHT;
      newHeights[id] = height;

      if (heights[id] !== height) {
        hasChanges = true;
      }
    });

    for (const id of Object.keys(heights)) {
      if (!itemRefs.current.has(id)) {
        hasRemovals = true;
      }
    }

    if (hasChanges || hasRemovals) {
      setHeights(newHeights);
    }

    // Drop a removed item's settled id with its height, so a restored
    // notification settles again under its old id. Pruning later, from the
    // `heights` effect, left an update pending after each removal's sync
    // commit, which React 19 counts as nested ("Maximum update depth").
    if (hasRemovals) {
      setSettledIds((prev) => {
        const next = new Set([...prev].filter((id) => id in newHeights));

        return next.size === prev.size ? prev : next;
      });
    }
  });

  // A wrapped toast changes height with the viewport, not only on a render.
  // Re-rendering on a viewport resize lets the measurement above restack the
  // items. A height change from content that re-renders on its own, outside
  // this container, still waits for the container's next render.
  useViewportSize();

  // After heights change, schedule settledIds update for the next frame.
  // This ensures the item is painted at its correct position (with no top
  // transition) before we enable the transition.
  useEffect(() => {
    const heightKeys = Object.keys(heights);
    const newIds = heightKeys.filter((id) => !settledIds.has(id));

    if (newIds.length === 0) return;

    // A removal changes `heights`, which cancels this frame, so the ids to
    // add are still current when it runs.
    const frame = requestAnimationFrame(() => {
      setSettledIds((prev) => new Set([...prev, ...newIds]));
    });

    return () => cancelAnimationFrame(frame);
  }, [heights]);

  const createRefCallback =
    (itemId: string, displayRef: (el: HTMLElement | null) => void) =>
    (el: HTMLDivElement | null) => {
      displayRef(el);

      if (el) {
        itemRefs.current.set(itemId, el);
      } else {
        itemRefs.current.delete(itemId);
      }
    };

  const positions = useMemo(() => {
    const posMap = new Map<string, number>();
    let currentTop = 0;

    for (const item of visibleItems) {
      const id = getItemId(item);
      posMap.set(id, currentTop);
      const height = heights[id] ?? DEFAULT_ITEM_HEIGHT;
      currentTop += height + ITEM_GAP;
    }

    return posMap;
  }, [visibleItems, heights]);

  useEffect(() => {
    positions.forEach((pos, id) => {
      lastPositionsRef.current.set(id, pos);
    });
  }, [positions]);

  return {
    heights,
    settledIds,
    positions,
    lastPositionsRef,
    itemRefs,
    createRefCallback,
  };
}

// ─── useCollapseState Hook ───────────────────────────────────────────

interface CollapseStateResult {
  isCollapsed: boolean;
  handleMouseEnter: () => void;
  handleMouseMove: () => void;
  handleMouseLeave: () => void;
  handleFocus: () => void;
  handleBlur: (e: FocusEvent) => void;
  containerRef: RefObject<HTMLDivElement | null>;
}

/**
 * Manages collapse/expand behavior and pause state for the overlay container.
 * Extracted from OverlayContainer for readability.
 */
function useCollapseState(
  canCollapse: boolean,
  allItems: OverlayItem[],
  itemRefs: ReturnType<typeof useRef<Map<string, HTMLDivElement>>>,
  onPauseChange: (paused: boolean) => void,
): CollapseStateResult {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const boundsRef = useRef<DOMRect | null>(null);

  const updateBounds = () => {
    const refs = itemRefs.current;

    if (!refs || refs.size === 0) {
      boundsRef.current = null;
      return;
    }

    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;

    refs.forEach((el) => {
      const rect = el.getBoundingClientRect();
      minX = Math.min(minX, rect.left);
      minY = Math.min(minY, rect.top);
      maxX = Math.max(maxX, rect.right);
      maxY = Math.max(maxY, rect.bottom);
    });

    if (typeof DOMRect !== 'undefined') {
      boundsRef.current = new DOMRect(minX, minY, maxX - minX, maxY - minY);
    } else {
      boundsRef.current = {
        x: minX,
        y: minY,
        width: maxX - minX,
        height: maxY - minY,
        top: minY,
        right: maxX,
        bottom: maxY,
        left: minX,
        toJSON: () => ({}),
      } as DOMRect;
    }
  };

  // Track mouse for collapse — expand when mouse leaves bounds
  useEffect(() => {
    if (!isCollapsed) return;

    const handleMouseMove = (e: MouseEvent) => {
      const bounds = boundsRef.current;

      if (!bounds) {
        setIsCollapsed(false);
        onPauseChange(false);
        return;
      }

      const padding = 20;
      const isInBounds =
        e.clientX >= bounds.left - padding &&
        e.clientX <= bounds.right + padding &&
        e.clientY >= bounds.top - padding &&
        e.clientY <= bounds.bottom + padding;

      if (!isInBounds) {
        setIsCollapsed(false);
        onPauseChange(false);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [isCollapsed, onPauseChange]);

  // An empty container must not carry hover state into the next toast stack.
  useEffect(() => {
    updateBounds();

    if (allItems.length === 0) {
      setIsCollapsed(false);
      onPauseChange(false);
    }
  }, [allItems, updateBounds, onPauseChange]);

  const handleMouseEnter = () => {
    onPauseChange(true);
  };

  // Layout and enter animations can put an item under a stationary pointer
  // and fire mouseenter. Collapse only after the user moves over the stack.
  const handleMouseMove = () => {
    if (canCollapse && !isCollapsed) {
      updateBounds();
      setIsCollapsed(true);
    }
  };

  const handleMouseLeave = () => {
    if (!isCollapsed) {
      onPauseChange(false);
    }
  };

  const handleFocus = () => {
    onPauseChange(true);
  };

  const handleBlur = (e: FocusEvent) => {
    if (
      containerRef.current &&
      !containerRef.current.contains(e.relatedTarget as Node)
    ) {
      onPauseChange(false);
    }
  };

  return {
    isCollapsed,
    handleMouseEnter,
    handleMouseMove,
    handleMouseLeave,
    handleFocus,
    handleBlur,
    containerRef,
  };
}

// ─── Overlay Container ───────────────────────────────────────────────
//
// INTENTIONAL: Position calculations are done manually (absolute positioning + JS
// height tracking) rather than relying on CSS flexbox/grid layout. This is
// deliberate — the container mixes enter/exit animations, collapse behavior, and
// heterogeneous item sizes (toasts vs notifications) which require per-item
// position control. CSS-only solutions (e.g., flex column with gap) break when
// items exit asynchronously or when collapse transforms need to be computed per-item.

export interface OverlayContainerProps {
  toasts: InternalToast[];
  notifications: InternalNotification[];
  onToastExitComplete: (internalId: string) => void;
  onNotificationExitComplete: (internalId: string) => void;
  onNotificationDismiss: (id: Key, reason: DismissReason) => void;
  onNotificationRestore: (id: Key) => void;
  onPauseChange: (paused: boolean) => void;
}

export function OverlayContainer({
  toasts,
  notifications,
  onToastExitComplete,
  onNotificationExitComplete,
  onNotificationDismiss,
  onNotificationRestore,
  onPauseChange,
}: OverlayContainerProps) {
  // Merge toasts and notifications into a single ordered list
  const allItems: OverlayItem[] = useMemo(() => {
    const items: OverlayItem[] = [
      ...toasts.map((t): OverlayItem => ({ kind: 'toast', data: t })),
      ...notifications.map((n): OverlayItem => ({
        kind: 'notification',
        data: n,
      })),
    ];

    // Sort by createdAt ascending (oldest first = bottom of stack, newest last = top)
    items.sort((a, b) => getItemCreatedAt(a) - getItemCreatedAt(b));

    return items;
  }, [toasts, notifications]);

  const visibleItems = useMemo(
    () => allItems.filter((item) => !isItemExiting(item)),
    [allItems],
  );
  const hasNotifications = notifications.some((n) => !n.isExiting);
  const hasActionableToasts = toasts.some((t) => !t.isExiting && t.actions);
  const canCollapse = !hasNotifications && !hasActionableToasts;

  const {
    heights,
    settledIds,
    positions,
    lastPositionsRef,
    itemRefs,
    createRefCallback,
  } = useItemPositions(visibleItems);

  const {
    isCollapsed,
    handleMouseEnter,
    handleMouseMove,
    handleMouseLeave,
    handleFocus,
    handleBlur,
    containerRef,
  } = useCollapseState(canCollapse, allItems, itemRefs, onPauseChange);

  // ─── Callbacks ─────────────────────────────────────────────────────

  // When the user dismisses a notification they were hovering, the element
  // is removed from the DOM so mouseLeave never fires. Explicitly unpause
  // so remaining notifications' timers resume.
  const handleNotificationDismiss = useEvent(
    (id: Key, reason: DismissReason) => {
      onNotificationDismiss(id, reason);
      onPauseChange(false);
    },
  );

  const handleExitComplete = useEvent((item: OverlayItem) => {
    const id = getItemId(item);
    lastPositionsRef.current?.delete(id);

    if (item.kind === 'toast') {
      onToastExitComplete(item.data.internalId);
    } else {
      onNotificationExitComplete(item.data.internalId);
    }
  });

  // A plain function (not useEvent) because this is called during render.
  // useEvent defers the ref update to useLayoutEffect, so during render
  // it would still read the previous closure's positions/heights.
  const getItemLayout = (item: OverlayItem, index: number, total: number) => {
    const id = getItemId(item);
    const baseTop = positions.get(id) ?? lastPositionsRef.current?.get(id) ?? 0;
    const height = heights[id] ?? DEFAULT_ITEM_HEIGHT;

    if (!isCollapsed || !canCollapse) {
      return { tokens: { '$item-top': `${baseTop}px` }, isCollapsed: false };
    }

    const collapsedTop = COLLAPSE_VISIBLE_HEIGHT - CONTAINER_OFFSET - height;

    return {
      tokens: { '$item-top': `${collapsedTop}px`, '$item-index': index },
      isCollapsed: true,
      isNewest: index === total - 1,
    };
  };

  // Build a visibleIndex lookup map to avoid O(n²) findIndex inside render loop
  const visibleIndexMap = new Map<string, number>(
    visibleItems.map((item, index) => [getItemId(item), index]),
  );

  if (allItems.length === 0) return null;

  return (
    <Portal>
      <OverlayContainerElement
        ref={containerRef}
        // Portaled outside any open Dialog, so React Aria would count a press
        // on a toast as a press outside it: the Dialog closed and the action
        // never ran. A top layer is never "outside", stays reachable by focus
        // from a Dialog's contained scope and visible to screen readers, as
        // React Aria's own toast region does.
        data-react-aria-top-layer=""
        onFocus={handleFocus}
        onBlur={handleBlur}
      >
        {allItems.map((item) => {
          const itemId = getItemId(item);
          const visibleIndex = visibleIndexMap.get(itemId) ?? 0;
          const isExiting = isItemExiting(item);

          return (
            <DisplayTransition
              key={itemId}
              isShown={!isExiting}
              onRest={(transition) => {
                if (transition === 'exit') {
                  handleExitComplete(item);
                }
              }}
            >
              {({ isShown, ref }) => {
                const { tokens, ...layoutMods } = getItemLayout(
                  item,
                  visibleIndex,
                  visibleItems.length,
                );

                return (
                  <OverlayItemWrapper
                    ref={createRefCallback(itemId, ref)}
                    mods={{
                      isShown,
                      isMeasured: settledIds.has(itemId),
                      ...layoutMods,
                    }}
                    tokens={tokens}
                    onMouseEnter={handleMouseEnter}
                    onMouseMove={handleMouseMove}
                    onMouseLeave={handleMouseLeave}
                  >
                    {item.kind === 'toast' ? (
                      <AnnouncedToastItem
                        {...item.data.itemProps}
                        title={item.data.title}
                        description={item.data.description}
                        theme={item.data.theme}
                        icon={item.data.icon}
                        isLoading={item.data.isLoading}
                        actions={item.data.actions}
                      />
                    ) : (
                      <NotificationItem
                        notification={item.data}
                        onDismiss={handleNotificationDismiss}
                        onRestore={onNotificationRestore}
                      />
                    )}
                  </OverlayItemWrapper>
                );
              }}
            </DisplayTransition>
          );
        })}
      </OverlayContainerElement>
    </Portal>
  );
}
