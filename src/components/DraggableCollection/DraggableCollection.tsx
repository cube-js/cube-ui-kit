import {
  getInteractionModality,
  setInteractionModality,
} from '@react-aria/interactions';
import {
  KeyboardEvent,
  ReactNode,
  RefObject,
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  DragItem,
  DragPreview,
  DragPreviewRenderer,
  DroppableCollectionReorderEvent,
  ListKeyboardDelegate,
  mergeProps,
  useDraggableCollection,
  useDroppableCollection,
} from 'react-aria';
// Whether a keyboard or screen reader drag runs. The public barrel does not
// export it; react-aria-components reads it from this path too.
import { isVirtualDragging } from 'react-aria/private/dnd/DragManager';
import { announce } from 'react-aria/private/live-announcer/LiveAnnouncer';
import {
  DraggableCollectionState,
  DroppableCollectionState,
  MultipleSelectionManager,
  useDraggableCollectionState,
  useDroppableCollectionState,
} from 'react-stately';

import { useEvent } from '../../hooks/use-event';
import { useI18n } from '../../i18n/use-i18n';
import { isItemDisabled } from '../../utils/disabled-behavior';

import {
  createDropTargetDelegate,
  getItemByText,
  getScrolledListDropProps,
} from './pointer-drag';

import type { Collection, DropOperation, Key, Node } from '@react-types/shared';

const getAllowedDropOperations = (): DropOperation[] => ['move'];
const NO_KEYS: ReadonlySet<Key> = new Set();
const never = () => false;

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

/** The selected items that drag together, for a collection that drags them. */
export interface DragSelection {
  /** Whether grabbing this item drags the selection rather than it alone. */
  isSelected: (key: Key) => boolean;
  /** What the drag takes, in the collection's order. */
  selectedKeys: Set<Key>;
}

export interface DraggableCollectionProps {
  state: {
    collection: Collection<Node<any>>;
    /**
     * The same items with their current names, which drop indicators, a drag's
     * `text/plain` and move announcements read. The collection by default.
     */
    namedItems?: Collection<Node<any>>;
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
  shouldAcceptItemDrop?: (
    targetKey: Key,
    draggedKeys: ReadonlySet<Key>,
  ) => boolean;
  /**
   * Makes a drag of a selected item take the whole selection. Without it only
   * the grabbed item drags, whatever is selected. For a flat collection only:
   * its items must share one parent. Keep its identity while the selection and
   * the items stay the same.
   */
  dragSelection?: DragSelection;
  /**
   * Whether an item may be dragged. Asked once per item and render, so it costs
   * nothing for the items a virtual window leaves out. `dragSelection` must
   * leave out the items it refuses. Without it, every enabled item may be.
   */
  isItemDraggable?: (key: Key) => boolean;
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

/**
 * The drag state, with the selection's keys handed out as they are. React Aria
 * asks for a drag's keys on every render of every item, to describe it, and
 * its own answer walks the whole selection each time.
 */
function withSharedDragKeys(
  state: DraggableCollectionState,
  { isSelected, selectedKeys }: DragSelection,
): DraggableCollectionState {
  // On the prototype, not a copy: `draggedKey` and `draggingKeys` are live
  // getters.
  return Object.create(state, {
    getKeysForDrag: {
      value: (key: Key) => (isSelected(key) ? selectedKeys : new Set([key])),
    },
  });
}

/**
 * One of the dragged keys, for a place between two items. All React Aria asks
 * there is whether each dragged item has the target's parent, once per drop
 * indicator per step of a keyboard drag. A drag selection's items share one
 * parent, so one answers for all.
 */
function firstOf(keys: Set<Key>): Set<Key> {
  for (const key of keys) return new Set([key]);

  return keys;
}

/**
 * What this collection's drag holds, and whether a place in the collection has
 * accepted it since it started. React Aria asks about both while it renders
 * and between renders, so neither is state.
 */
function createDragRecord() {
  let heldKeys = NO_KEYS;
  let isAccepted = false;

  return {
    start(keys: ReadonlySet<Key>) {
      heldKeys = keys;
      isAccepted = false;
    },
    end() {
      heldKeys = NO_KEYS;
    },
    holds: (key: Key) => heldKeys.has(key),
    noteTarget() {
      isAccepted = true;
    },
    hasTarget: () => isAccepted,
  };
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
  dragSelection,
  isItemDraggable,
  renderPreview,
  getItemData,
  children,
}: DraggableCollectionProps) {
  const { t } = useI18n();
  const namedItems = state.namedItems ?? state.collection;

  const handleReorder = useEvent((e: DroppableCollectionReorderEvent) => {
    if (!onReorder) return;

    const { dropPosition, key: targetKey } = e.target;
    // The order is of strings, whatever type the collection's keys are.
    const moving = new Set(Array.from(e.keys, String));
    const movedKeys = orderedKeys.filter((key) => moving.has(key));
    const target = String(targetKey);

    if (!movedKeys.length || !orderedKeys.includes(target)) return;

    const newKeys = orderedKeys.flatMap((key) => {
      const kept = moving.has(key) ? [] : [key];

      if (key !== target) return kept;

      return dropPosition === 'before'
        ? [...movedKeys, ...kept]
        : [...kept, ...movedKeys];
    });

    onReorder(newKeys);
  });

  const getItems = useCallback(
    (keys: Set<Key>): DragItem[] => {
      dragKeysRef.current = [...keys];

      return [...keys].map((key) => {
        const item = namedItems.getItem(key);
        return {
          'text/plain': item?.textValue || String(key),
          ...getItemData?.(key),
        };
      });
    },
    [namedItems, getItemData],
  );

  const [currentDrag] = useState(createDragRecord);

  // Proxy selectionManager to choose the selection react-aria's drag logic
  // sees: `dragSelection`, or none. Without this, react-aria drags ALL selected
  // items when any selected item is grabbed (hardcoded in
  // useDraggableCollectionState → internal getKeys).
  // The proxy also answers `isDisabled`, for a disabled item and for one that
  // `isItemDraggable` refuses: react-aria gives such an item no drag props and
  // no drag description. It reads the collection, as a disabled item stays
  // focusable (`disabledBehavior: 'selection'`) and the real manager no longer
  // reports it. An item being dragged keeps its drag props whatever changes, or
  // the end of its drag would reach nobody.
  // All other methods (setFocusedKey, …) delegate to the real manager.
  // `bind(target)` preserves `this` for methods on the prototype chain.
  const dragSelectionManager = useMemo(
    () =>
      new Proxy(state.selectionManager, {
        get(target, prop) {
          if (prop === 'selectedKeys')
            return dragSelection?.selectedKeys ?? NO_KEYS;
          if (prop === 'isSelected') return dragSelection?.isSelected ?? never;
          if (prop === 'isDisabled') {
            return (key: Key) =>
              !currentDrag.holds(key) &&
              (isItemDisabled(
                {
                  collection: state.collection,
                  disabledKeys: state.disabledKeys,
                },
                key,
              ) ||
                isItemDraggable?.(key) === false);
          }
          const value = Reflect.get(target, prop);
          return typeof value === 'function' ? value.bind(target) : value;
        },
      }),
    [
      state.selectionManager,
      state.collection,
      state.disabledKeys,
      dragSelection,
      isItemDraggable,
      currentDrag,
    ],
  );

  const previewRef = useRef<DragPreviewRenderer>(null);

  const baseDragState = useDraggableCollectionState({
    collection: state.collection,
    selectionManager: dragSelectionManager,
    getItems,
    getAllowedDropOperations,
    preview: renderPreview ? previewRef : undefined,
    onDragStart: ({ keys }) => currentDrag.start(keys),
    onDragEnd: () => currentDrag.end(),
  });
  const dragState = dragSelection
    ? withSharedDragKeys(baseDragState, dragSelection)
    : baseDragState;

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
  const dropState: DroppableCollectionState = {
    ...baseDropState,
    collection: namedItems,
    getDropOperation(e) {
      const { target } = e;

      if (
        target.type === 'item' &&
        target.dropPosition === 'on' &&
        !(e.isInternal && shouldAcceptItemDrop?.(target.key, e.draggingKeys))
      ) {
        return 'cancel';
      }

      const operation = baseDropState.getDropOperation(
        dragSelection && target.type === 'item' && target.dropPosition !== 'on'
          ? { ...e, draggingKeys: firstOf(e.draggingKeys) }
          : e,
      );

      if (operation !== 'cancel') currentDrag.noteTarget();

      return operation;
    },
  };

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
    () => createDropTargetDelegate(state.collection, listRef, orientation),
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
    dragState.endDrag({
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

  // React Aria starts a keyboard drag, then looks for its first target, and
  // with none it holds the item while no key moves it. It can't refuse a drag
  // and exports nothing that ends one, so end it with the Escape it listens
  // for. A target outside the collection takes focus from the dragged item, and
  // one that can't is for the pointer. A drag that a screen reader's click
  // starts has no first target on purpose.
  const endDragWithoutTarget = useEffectEvent(() => {
    const focused = document.activeElement;

    if (
      isVirtualDragging() &&
      getInteractionModality() === 'keyboard' &&
      !currentDrag.hasTarget() &&
      focused?.getAttribute('data-key') === String(dragState.draggedKey)
    ) {
      focused.dispatchEvent(
        new globalThis.KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
          cancelable: true,
        }),
      );
    }
  });

  useEffect(() => {
    if (!isDragActive) return;

    // React Aria asked for its frame as the drag started, so it has looked by
    // the time this one runs.
    const frame = requestAnimationFrame(() => endDragWithoutTarget());

    return () => cancelAnimationFrame(frame);
  }, [isDragActive]);

  // Alt+Arrow keyboard shortcut for reordering.
  // Uses capture phase so we read focusedKey BEFORE react-aria moves focus.
  // Skip when the event originates from a text input — Alt+Arrow is
  // word-by-word cursor navigation on macOS.
  const handleKeyDownCapture = useEvent((e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    const { focusedKey } = state.selectionManager;
    const isAltEnter = e.altKey && e.key === 'Enter';

    // Alt+Enter picks up an item that Enter opens. Outside macOS React Aria
    // doesn't count a key pressed with Alt as keyboard use, and after a click it
    // would start the drag without its first target.
    if (isAltEnter) setInteractionModality('keyboard');

    // On an item that doesn't drag it does nothing: past here it would open the
    // item's link as an Alt+click, which skips the app's router and loads the
    // whole page.
    if (
      isAltEnter &&
      focusedKey != null &&
      target.getAttribute('data-key') === String(focusedKey) &&
      isItemDraggable?.(focusedKey) === false
    ) {
      e.preventDefault();
      e.stopPropagation();

      return;
    }

    if (!e.altKey || !onReorder) return;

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

    const idx = orderedKeys.indexOf(String(focusedKey));

    // The keyboard reaches an item that doesn't drag, which stays where it is.
    if (idx === -1 || dragSelectionManager.isDisabled(focusedKey!)) return;

    const targetIdx = idx + direction;

    if (targetIdx < 0 || targetIdx >= orderedKeys.length) return;

    const newKeys = [...orderedKeys];
    [newKeys[idx], newKeys[targetIdx]] = [newKeys[targetIdx], newKeys[idx]];
    onReorder(newKeys);

    const nameOf = (key: string) =>
      getItemByText(namedItems, key)?.textValue || key;
    const names = {
      item: nameOf(orderedKeys[idx]),
      target: nameOf(orderedKeys[targetIdx]),
    };

    // React Aria says where its own keyboard drag goes. This move is ours.
    announce(
      direction > 0
        ? t(
            'draggableCollection.movedAfter',
            'Moved {{item}} after {{target}}',
            names,
          )
        : t(
            'draggableCollection.movedBefore',
            'Moved {{item}} before {{target}}',
            names,
          ),
      'polite',
    );
  });

  return (
    <>
      {children(dragState, dropState, {
        ...mergeProps(collectionProps, {
          onKeyDownCapture: handleKeyDownCapture,
        }),
        ...getScrolledListDropProps(collectionProps, orientation),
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
