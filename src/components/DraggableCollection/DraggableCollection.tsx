import {
  KeyboardEvent,
  ReactNode,
  RefObject,
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
} from 'react';
import {
  DragItem,
  DragPreview,
  DragPreviewRenderer,
  DroppableCollectionReorderEvent,
  ListDropTargetDelegate,
  ListKeyboardDelegate,
  mergeProps,
  useDraggableCollection,
  useDroppableCollection,
} from 'react-aria';
// Whether a keyboard or screen reader drag runs. The public barrel does not
// export it; react-aria-components reads it from this path too.
import { isVirtualDragging } from 'react-aria/private/dnd/DragManager';
import {
  DraggableCollectionState,
  DroppableCollectionState,
  MultipleSelectionManager,
  useDraggableCollectionState,
  useDroppableCollectionState,
} from 'react-stately';

import { useEvent } from '../../hooks/use-event';
import { isItemDisabled } from '../../utils/disabled-behavior';

import { useHeldObject } from './use-held-object';

import type { Collection, DropOperation, Key, Node } from '@react-types/shared';

const getAllowedDropOperations = (): DropOperation[] => ['move'];

/**
 * Creates a no-op mock of DraggableCollectionState.
 * Used to satisfy useDraggableItem when drag is disabled (Rules of Hooks).
 */
export function createMockDragState(
  collection: Collection<Node<any>>,
  selectionManager: MultipleSelectionManager,
): DraggableCollectionState {
  return {
    collection,
    selectionManager,
    isDragging: () => false,
    getKeysForDrag: () => new Set<Key>(),
    getItems: () => [],
    draggedKey: null,
    draggingKeys: new Set<Key>(),
    getAllowedDropOperations: () => [],
    isDisabled: false,
    startDrag: () => {},
    moveDrag: () => {},
    endDrag: () => {},
  };
}

// =============================================================================
// Types
// =============================================================================

export interface DraggableCollectionProps {
  state: {
    collection: Collection<Node<any>>;
    selectionManager: MultipleSelectionManager;
    disabledKeys: Set<Key>;
  };
  listRef: RefObject<HTMLElement | null>;
  orderedKeys: string[];
  orientation: 'horizontal' | 'vertical';
  onReorder?: (newOrder: string[]) => void;
  /**
   * Dropping *onto* an item rather than between items — a row that is a folder,
   * a tab that is a group. Mutually exclusive with reordering in practice: a
   * collection that accepts item drops usually has a meaningful order already.
   */
  onItemDrop?: (targetKey: Key, draggedKeys: Key[]) => void;
  /**
   * Whether a drop of the dragged items on an item would land. Asked only for a
   * drag of this collection's own items: no other drag may drop on an item.
   * Without it, none may.
   */
  shouldAcceptItemDrop?: (targetKey: Key, draggedKeys: Key[]) => boolean;
  /**
   * The image dragged under the cursor. Receives the keys being dragged rather
   * than React Aria's serialized `DragItem`s, because a caller that wants to
   * render an icon needs the record, not its `text/plain` form.
   *
   * Without one the browser drags a screenshot of the source element, which for
   * a full-width table row is a page-wide slab.
   */
  renderPreview?: (keys: Key[]) => ReactNode;
  /**
   * More drag types for a dragged item, keyed by MIME type, beside its
   * `text/plain` text (which an entry here replaces). A drop target outside
   * the collection reads them to learn which items it got, where the text
   * alone can repeat.
   */
  getItemData?: (key: Key) => Record<string, string> | undefined;
  /** Render function receiving drag/drop states and merged collection+keyboard props */
  children: (
    dragState: DraggableCollectionState,
    dropState: DroppableCollectionState,
    collectionProps: Record<string, unknown>,
  ) => ReactNode;
}

// =============================================================================
// Component
// =============================================================================

/**
 * Generic wrapper that enables drag-and-drop reordering for a collection.
 *
 * Used by both DraggableTabList (horizontal) and DraggableListBox (vertical).
 * Encapsulates all drag/drop hook calls so they are only invoked when
 * reordering is actually enabled.
 */
export function DraggableCollection({
  state,
  listRef,
  orderedKeys,
  orientation,
  onReorder,
  onItemDrop,
  shouldAcceptItemDrop,
  renderPreview,
  getItemData,
  children,
}: DraggableCollectionProps) {
  const handleReorder = useEvent((e: DroppableCollectionReorderEvent) => {
    if (!onReorder) return;

    const { target, keys: movableKeys } = e;
    const { dropPosition, key: targetKey } = target;
    const movableKey = [...movableKeys][0] as string;

    const movableIndex = orderedKeys.indexOf(movableKey);
    const targetIndex = orderedKeys.indexOf(String(targetKey));

    if (movableIndex === -1 || targetIndex === -1) return;

    const newKeys =
      movableIndex !== targetIndex
        ? orderedKeys.reduce((arr, key, i) => {
            if (i === movableIndex) {
              return arr;
            }

            if (i === targetIndex) {
              if (dropPosition === 'before') {
                arr.push(movableKey);
                arr.push(key);
              } else {
                arr.push(key);
                arr.push(movableKey);
              }
            } else {
              arr.push(key);
            }

            return arr;
          }, [] as string[])
        : orderedKeys;

    onReorder(newKeys);
  });

  const getItems = useCallback(
    (keys: Set<Key>): DragItem[] => {
      dragKeysRef.current = [...keys];

      return [...keys].map((key) => {
        const item = state.collection.getItem(key);
        return {
          'text/plain': item?.textValue || String(key),
          ...getItemData?.(key),
        };
      });
    },
    [state.collection, getItemData],
  );

  // Proxy selectionManager to hide selection from react-aria's drag logic.
  // Without this, react-aria drags ALL selected items when any selected item
  // is grabbed (hardcoded in useDraggableCollectionState → internal getKeys).
  // The proxy intercepts `selectedKeys` and `isSelected` so every item looks
  // unselected for drag. It answers `isDisabled` from the collection: a
  // disabled item stays focusable (`disabledBehavior: 'selection'`), so the
  // real manager no longer reports it, and react-aria would let it be dragged.
  // All other methods (setFocusedKey, …) delegate to the real manager.
  // `bind(target)` preserves `this` for methods on the prototype chain.
  const dragSelectionManager = useMemo(
    () =>
      new Proxy(state.selectionManager, {
        get(target, prop) {
          if (prop === 'selectedKeys') return new Set<Key>();
          if (prop === 'isSelected') return () => false;
          if (prop === 'isDisabled') {
            return (key: Key) =>
              isItemDisabled(
                {
                  collection: state.collection,
                  disabledKeys: state.disabledKeys,
                },
                key,
              );
          }
          const value = Reflect.get(target, prop);
          return typeof value === 'function' ? value.bind(target) : value;
        },
      }),
    [state.selectionManager, state.collection, state.disabledKeys],
  );

  const previewRef = useRef<DragPreviewRenderer>(null);

  const currentDragState = useDraggableCollectionState({
    collection: state.collection,
    selectionManager: dragSelectionManager,
    getItems,
    getAllowedDropOperations,
    preview: renderPreview ? previewRef : undefined,
  });

  // React Stately returns a new object on every render. Its data lives in refs
  // behind getters, so one object serves until the drag itself changes, and a
  // memoized item skips the renders between.
  const dragState = useHeldObject(currentDragState, [
    currentDragState.draggingKeys,
    state.collection,
    dragSelectionManager,
    getItems,
  ]);

  useDraggableCollection(
    {
      getItems,
      getAllowedDropOperations,
    },
    dragState,
    listRef,
  );

  const handleItemDrop = useEvent((e: any) => {
    // The keys below are this collection's last drag, not a drag from
    // elsewhere.
    if (!onItemDrop || !e.isInternal) return;

    const keys = [...(e.dropOperation === 'cancel' ? [] : dragKeysRef.current)];

    onItemDrop(e.target.key, keys);
  });

  // The keys being dragged, captured at drag start: by the time the drop lands
  // React Aria has already cleared them from the drag state.
  const dragKeysRef = useRef<Key[]>([]);

  const baseDropState = useDroppableCollectionState({
    collection: state.collection,
    selectionManager: state.selectionManager,
    onReorder: onReorder ? handleReorder : undefined,
    onItemDrop: onItemDrop ? handleItemDrop : undefined,
  });

  // `'on'` is offered only for an item that accepts a drag of this
  // collection's own items; everything else falls back to reordering, or to
  // nothing. React Aria's `shouldAcceptItemDrop` sees neither whether the drag
  // is internal nor its keys, so the check wraps `getDropOperation`, which the
  // pointer and the keyboard drag both ask.
  const currentDropState: DroppableCollectionState = {
    ...baseDropState,
    getDropOperation(e) {
      const { target } = e;

      if (
        target.type === 'item' &&
        target.dropPosition === 'on' &&
        !(
          e.isInternal &&
          shouldAcceptItemDrop?.(target.key, [...e.draggingKeys])
        )
      ) {
        return 'cancel';
      }

      return baseDropState.getDropOperation(e);
    },
  };
  const dropState = useHeldObject(currentDropState, [
    baseDropState.target,
    state.collection,
    state.selectionManager,
    shouldAcceptItemDrop,
    !onReorder,
    !onItemDrop,
  ]);

  const keyboardDelegate = useMemo(
    () =>
      new ListKeyboardDelegate({
        collection: state.collection,
        disabledKeys: state.disabledKeys,
        ref: listRef,
        orientation,
      }),
    [state.collection, state.disabledKeys, listRef, orientation],
  );

  const dropTargetDelegate = useMemo(
    () =>
      new ListDropTargetDelegate(state.collection, listRef, {
        orientation,
      }),
    [state.collection, listRef, orientation],
  );

  const { collectionProps } = useDroppableCollection(
    {
      keyboardDelegate,
      dropTargetDelegate,
      onReorder: onReorder ? handleReorder : undefined,
      onItemDrop: onItemDrop ? handleItemDrop : undefined,
    },
    dropState,
    listRef,
  );

  // Force-cancel drag on Escape. Native HTML5 drag cancels visually, but some
  // browsers (Safari) don't fire `dragend` synchronously, leaving react-aria's
  // `isDragging` stale until a second keypress. A keyboard drag is React Aria's
  // to cancel: it puts focus back on the dragged item, which ending the drag
  // here first would unmount from a virtual window.
  const isDragActive = dragState.draggingKeys.size > 0;
  const cancelNativeDrag = useEffectEvent(() => {
    currentDragState.endDrag({
      type: 'dragend',
      keys: new Set(dragKeysRef.current),
      x: 0,
      y: 0,
      dropOperation: 'cancel',
      isInternal: false,
    });
  });

  useEffect(() => {
    if (!isDragActive) return;

    const handleEscape = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && !isVirtualDragging()) {
        cancelNativeDrag();
      }
    };

    document.addEventListener('keydown', handleEscape, true);

    return () => document.removeEventListener('keydown', handleEscape, true);
  }, [isDragActive]);

  // Alt+Arrow keyboard shortcut for reordering.
  // Uses capture phase so we read focusedKey BEFORE react-aria moves focus.
  // Skip when the event originates from a text input — Alt+Arrow is
  // word-by-word cursor navigation on macOS.
  const handleKeyDownCapture = useEvent((e: KeyboardEvent) => {
    if (!e.altKey || !onReorder) return;

    const target = e.target as HTMLElement;

    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target.isContentEditable
    ) {
      return;
    }

    const moveKeys =
      orientation === 'vertical'
        ? { backward: 'ArrowUp', forward: 'ArrowDown' }
        : { backward: 'ArrowLeft', forward: 'ArrowRight' };

    const direction =
      e.key === moveKeys.backward ? -1 : e.key === moveKeys.forward ? 1 : 0;

    if (direction === 0) return;

    e.preventDefault();
    e.stopPropagation();

    const { focusedKey } = state.selectionManager;
    const idx = orderedKeys.indexOf(String(focusedKey));

    // The keyboard reaches a disabled item, which stays where it is.
    if (idx === -1 || dragSelectionManager.isDisabled(focusedKey!)) return;

    const targetIdx = idx + direction;

    if (targetIdx < 0 || targetIdx >= orderedKeys.length) return;

    const newKeys = [...orderedKeys];
    [newKeys[idx], newKeys[targetIdx]] = [newKeys[targetIdx], newKeys[idx]];
    onReorder(newKeys);
  });

  return (
    <>
      {children(dragState, dropState, {
        ...mergeProps(collectionProps, {
          onKeyDownCapture: handleKeyDownCapture,
        }),
      })}
      {renderPreview ? (
        // Rendered off-screen by React Aria and snapshotted at drag start. The
        // keys come from the ref rather than the `DragItem`s the render
        // function is handed, which only carry `text/plain`.
        <DragPreview ref={previewRef}>
          {() => {
            const preview = renderPreview(dragKeysRef.current);
            return preview ? <>{preview}</> : null;
          }}
        </DragPreview>
      ) : null}
    </>
  );
}
