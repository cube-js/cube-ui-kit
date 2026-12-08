import {
  bodyRowContext,
  flattenTableTree,
  treeRowState,
} from '../TableBase/table-tree';

import type { Key } from '@react-types/shared';
import type { TableTreeNode } from '../TableBase/table-tree';
import type { CubeTableRowContext } from '../TableBase/types';

export interface RowNumberOffsetOptions<T> {
  paginationMode: 'client' | 'server' | 'off';
  /** The page shown, from 1. */
  page: number;
  pageSize: number;
  /** Every flat row, sorted, when the table is not a tree. */
  rows?: readonly T[];
  /** Every root, sorted, when the table is a tree. */
  treeRoots?: readonly TableTreeNode<T>[];
  /** The tree's expanded rows. */
  expandedKeys?: ReadonlySet<Key>;
  getRowKey: (row: T, index: number) => Key;
  isFullWidthRow?: (ctx: CubeTableRowContext<T>) => boolean;
}

/**
 * How many data rows come before the page, so its numbers carry on from the
 * pages before it. A full-width row shows no number and takes none.
 *
 * Each earlier row is asked with the context it has when its page renders. A
 * server page cannot see the pages before it, so it counts every earlier row;
 * a server tree page starts at 1.
 */
export function getRowNumberOffset<T>({
  paginationMode,
  page,
  pageSize,
  rows = [],
  treeRoots,
  expandedKeys = new Set(),
  getRowKey,
  isFullWidthRow,
}: RowNumberOffsetOptions<T>): number {
  const pageStart = (page - 1) * pageSize;

  if (paginationMode === 'off' || pageStart <= 0) return 0;
  if (paginationMode === 'server') return treeRoots ? 0 : pageStart;
  if (!treeRoots && !isFullWidthRow) return Math.min(pageStart, rows.length);

  let count = 0;

  for (let start = 0; start < pageStart; start += pageSize) {
    const pageContexts = treeRoots
      ? flattenTableTree(
          treeRoots.slice(start, start + pageSize),
          expandedKeys,
        ).map((node, index) =>
          bodyRowContext(
            node.row,
            node.key,
            index,
            false,
            treeRowState(node, expandedKeys),
          ),
        )
      : rows
          .slice(start, start + pageSize)
          .map((row, index) =>
            bodyRowContext(row, getRowKey(row, index), index, false),
          );

    pageContexts.forEach((ctx) => {
      if (!isFullWidthRow?.(ctx)) count += 1;
    });
  }

  return count;
}
