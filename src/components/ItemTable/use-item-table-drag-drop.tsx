import { useMemo } from 'react';

import { useEvent } from '../../hooks/use-event';
import { hasTableTreeAncestorIn } from '../TableBase/table-tree';
import { deriveTreeSelection } from '../TableBase/use-table-selection';

import { ItemTableDragPreview } from './ItemTableDragPreview';

import type { Key } from '@react-types/shared';
import type { DragSelection } from '../DraggableCollection/DraggableCollection';
import type { TableTreeModel } from '../TableBase/table-tree';
import type { CubeTableSelectionState } from '../TableBase/use-table-selection';
import type { CubeItemTableProps } from './types';

export interface UseItemTableDragDropOptions<T> extends Pick<
  CubeItemTableProps<T>,
  | 'onReorder'
  | 'dropOnRow'
  | 'getItemDragInfo'
  | 'getRowDragData'
  | 'isRowDraggable'
> {
  /** The rows on screen, in order. */
  rows: readonly T[];
  /** Keys parallel to `rows` in tree mode; flat rows use `getRowKey`. */
  rowKeys?: readonly Key[];
  getRowKey: (row: T, index: number) => Key;
  treeModel: TableTreeModel<T> | null;
  isReorderable: boolean;
  selection: Pick<
    CubeTableSelectionState<T>,
    'isEnabled' | 'isSelected' | 'canSelect' | 'isRowDisabled' | 'collection'
  >;
  isRowSelectable?: (row: T) => boolean;
  /**
   * A search hides rows of a tree whose branches reflect their children's
   * selection, so a branch can read as selected for the ones on screen alone.
   */
  hasHiddenBranchRows: boolean;
}

/**
 * The keys selected in the whole tree, where a search doesn't hide the row that
 * keeps its parent unchecked. Dragging that parent would take the row along.
 */
function selectedInWholeTree<T>(
  treeModel: TableTreeModel<T>,
  {
    isSelected,
    canSelect,
  }: Pick<CubeTableSelectionState<T>, 'isSelected' | 'canSelect'>,
  isRowSelectable: ((row: T) => boolean) | undefined,
): ReadonlySet<Key> {
  const { roots, byKey, childrenOf } = treeModel;

  return deriveTreeSelection(
    new Set([...byKey.keys()].filter(isSelected)),
    roots.map((node) => node.key),
    childrenOf,
    (key) => canSelect(key) && (isRowSelectable?.(byKey.get(key)!.row) ?? true),
  ).checked;
}

/**
 * Reads the rows of a drag's keys, once per drag, which keeps its set of keys:
 * one keyboard step can ask about many targets that `isAllowed` refuses.
 */
function draggedRowsReader<T>(rowByKey: ReadonlyMap<string, T>) {
  const cache = new WeakMap<ReadonlySet<Key>, T[]>();

  return (keys: ReadonlySet<Key>): T[] => {
    let rows = cache.get(keys);

    if (!rows) {
      rows = Array.from(keys, (key) => rowByKey.get(String(key))).filter(
        (row): row is T => row !== undefined,
      );
      cache.set(keys, rows);
    }

    return rows;
  };
}

/**
 * Row drag and drop: reordering flat rows, dropping rows onto a row, which
 * selected rows a drag of one of them takes, the preview under the cursor and
 * what a row carries out of the table. Returns the props `DraggableCollection`
 * takes for them, each handler `undefined` while its feature is off, and
 * whether any feature is on.
 */
export function useItemTableDragDrop<T>({
  rows,
  rowKeys,
  getRowKey,
  treeModel,
  isReorderable,
  selection,
  isRowSelectable,
  hasHiddenBranchRows,
  onReorder,
  dropOnRow,
  getItemDragInfo,
  getRowDragData,
  isRowDraggable,
}: UseItemTableDragDropOptions<T>) {
  const orderedKeys = useMemo(
    () =>
      rows.map((row, index) =>
        String(rowKeys?.[index] ?? getRowKey(row, index)),
      ),
    [rows, rowKeys, getRowKey],
  );

  const handleReorder = useEvent((nextKeys: string[]) => {
    const byKey = new Map(
      rows.map((row, index) => [String(getRowKey(row, index)), row]),
    );

    onReorder?.(
      nextKeys,
      nextKeys
        .map((key) => byKey.get(key))
        .filter((row): row is T => row !== undefined),
    );
  });

  const rowByKeyForDrop = useMemo(() => {
    const map = new Map<string, T>();

    rows.forEach((row, index) =>
      map.set(String(rowKeys?.[index] ?? getRowKey(row, index)), row),
    );

    return map;
  }, [rows, rowKeys, getRowKey]);

  const getDraggedRows = useMemo(
    () => draggedRowsReader(rowByKeyForDrop),
    [rowByKeyForDrop],
  );

  /**
   * The rows a drop of `draggedKeys` on `targetKey` hands `onDrop`, or `null`
   * when that drop would do nothing. The hover asks the same question, so a row
   * is offered as the target only when the drop would land.
   */
  const resolveItemDrop = (targetKey: Key, draggedKeys: ReadonlySet<Key>) => {
    if (!dropOnRow) return null;

    const target = rowByKeyForDrop.get(String(targetKey));

    if (!target || !dropOnRow.isTarget(target)) return null;

    // Rows cannot be dropped on one of themselves, or inside it.
    if (
      draggedKeys.has(targetKey) ||
      (treeModel && hasTableTreeAncestorIn(treeModel, targetKey, draggedKeys))
    ) {
      return null;
    }

    const dragged = getDraggedRows(draggedKeys);

    if (!dragged.length) return null;
    if (dropOnRow.isAllowed && !dropOnRow.isAllowed(dragged, target)) {
      return null;
    }

    return { dragged, target };
  };

  const handleItemDrop = useEvent((targetKey: Key, draggedKeys: Key[]) => {
    const drop = resolveItemDrop(targetKey, new Set(draggedKeys));

    if (drop) void dropOnRow!.onDrop(drop.dragged, drop.target);
  });

  const renderDragPreview = useEvent((keys: Key[]) => (
    <ItemTableDragPreview<T>
      rows={keys
        .map((key) => rowByKeyForDrop.get(String(key)))
        .filter((row): row is T => row !== undefined)}
      getItemDragInfo={getItemDragInfo!}
    />
  ));

  const shouldAcceptItemDrop = useEvent(
    (targetKey: Key, draggedKeys: ReadonlySet<Key>) =>
      resolveItemDrop(targetKey, draggedKeys) != null,
  );

  const getItemData = (key: Key) => {
    const row = rowByKeyForDrop.get(String(key));

    return row === undefined ? undefined : getRowDragData?.(row);
  };

  // Its identity follows the consumer's function: the drag state asks again
  // only when an answer can have changed.
  const isItemDraggable = useMemo(
    () =>
      isRowDraggable &&
      ((key: Key) => {
        const row = rowByKeyForDrop.get(String(key));

        return row === undefined || isRowDraggable(row);
      }),
    [isRowDraggable, rowByKeyForDrop],
  );

  const canReorder = !treeModel && isReorderable;
  // Reordering, dropping onto a row and dragging rows out of the table all
  // need the drag machinery.
  const isEnabled = canReorder || dropOnRow != null || getRowDragData != null;

  const {
    isEnabled: isSelectable,
    isSelected: isRowSelected,
    canSelect,
    isRowDisabled,
    collection,
  } = selection;

  /**
   * The page's selected rows, in its order. Apart from `dragSelection`, so that
   * an inline `isRowDraggable`, new on every render, asks about these alone and
   * never has the whole page walked again.
   */
  const selected = useMemo((): DragSelection | undefined => {
    if (!isEnabled || !isSelectable) return undefined;

    const whole =
      treeModel && hasHiddenBranchRows
        ? selectedInWholeTree(
            treeModel,
            { isSelected: isRowSelected, canSelect },
            isRowSelectable,
          )
        : null;
    const isSelected = (key: Key) =>
      isRowSelected(key) && (whole?.has(key) ?? true);

    return {
      isSelected,
      selectedKeys: new Set(
        collection
          .getKeys()
          .filter((key) => isSelected(key) && !isRowDisabled(key)),
      ),
    };
  }, [
    isEnabled,
    isSelectable,
    collection,
    isRowSelected,
    canSelect,
    isRowDisabled,
    treeModel,
    isRowSelectable,
    hasHiddenBranchRows,
  ]);

  /**
   * The rows a drag of a selected row takes: the selected ones that drag, a
   * tree's without those that go along with a dragged ancestor. The same object
   * until the rows, the selection or `isRowDraggable` change, so that rendering
   * a row or moving a drag never walks the rows again.
   */
  const dragSelection = useMemo((): DragSelection | undefined => {
    if (!selected || (!isItemDraggable && !treeModel)) return selected;

    const draggable = isItemDraggable
      ? new Set([...selected.selectedKeys].filter(isItemDraggable))
      : selected.selectedKeys;

    return {
      isSelected: selected.isSelected,
      selectedKeys: treeModel
        ? new Set(
            [...draggable].filter(
              (key) => !hasTableTreeAncestorIn(treeModel, key, draggable),
            ),
          )
        : draggable,
    };
  }, [selected, isItemDraggable, treeModel]);

  return {
    isEnabled,
    orderedKeys,
    onReorder: canReorder ? handleReorder : undefined,
    onItemDrop: dropOnRow ? handleItemDrop : undefined,
    shouldAcceptItemDrop: dropOnRow ? shouldAcceptItemDrop : undefined,
    dragSelection,
    isItemDraggable,
    renderPreview: getItemDragInfo ? renderDragPreview : undefined,
    getItemData: getRowDragData ? getItemData : undefined,
  };
}
