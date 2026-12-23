import { ReactNode, RefObject } from 'react';
import {
  DraggableCollectionState,
  DroppableCollectionState,
  ListState,
} from 'react-stately';

import { useHeldObject } from '../../hooks/use-held-object';
import { DraggableCollection } from '../DraggableCollection/DraggableCollection';

// =============================================================================
// Types
// =============================================================================

export interface DraggableListBoxProps {
  /** List state from React Stately (useListState) */
  state: Pick<
    ListState<any>,
    'collection' | 'selectionManager' | 'disabledKeys'
  >;
  /** Ref to the list container element */
  listRef: RefObject<HTMLElement | null>;
  /** Current ordered keys */
  orderedKeys: string[];
  /** Callback when items are reordered */
  onReorder?: (newOrder: string[]) => void;
  /** Render function that receives drag/drop states */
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
 * Hands the drag states on as objects that change only with the drag. React
 * Stately returns new ones on every render, a move of focus included, and
 * keeps their data in refs behind getters. One object serves until then, so a
 * memoized option skips the renders between.
 */
function HeldDragStates({
  dragState,
  dropState,
  isReorderHandled,
  children,
}: {
  dragState: DraggableCollectionState;
  dropState: DroppableCollectionState;
  /** Whether the list has `onReorder`, without which no drop lands */
  isReorderHandled: boolean;
  children: (
    dragState: DraggableCollectionState,
    dropState: DroppableCollectionState,
  ) => ReactNode;
}) {
  const heldDragState = useHeldObject(dragState, [
    dragState.draggingKeys,
    dragState.collection,
    dragState.selectionManager,
  ]);
  const heldDropState = useHeldObject(dropState, [
    dropState.target,
    dropState.collection,
    dropState.selectionManager,
    isReorderHandled,
  ]);

  return <>{children(heldDragState, heldDropState)}</>;
}

/**
 * Wrapper that enables drag-and-drop reordering for a vertical ListBox.
 *
 * Thin wrapper around DraggableCollection with vertical orientation.
 */
export function DraggableListBox({
  state,
  listRef,
  orderedKeys,
  onReorder,
  children,
}: DraggableListBoxProps) {
  return (
    <DraggableCollection
      state={state}
      listRef={listRef}
      orderedKeys={orderedKeys}
      orientation="vertical"
      onReorder={onReorder}
    >
      {(dragState, dropState, collectionProps) => (
        <HeldDragStates
          dragState={dragState}
          dropState={dropState}
          isReorderHandled={!!onReorder}
        >
          {(heldDragState, heldDropState) =>
            children(heldDragState, heldDropState, collectionProps)
          }
        </HeldDragStates>
      )}
    </DraggableCollection>
  );
}
