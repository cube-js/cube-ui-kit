import {
  bodyRowContext,
  flattenTableTree,
  treeRowState,
} from '../TableBase/table-tree';

import type { Key } from '@react-types/shared';
import type { TableTreeNode } from '../TableBase/table-tree';
import type { CubeTableRowContext } from '../TableBase/types';

export interface PageRowsOptions<T> {
  /** A flat page's rows. */
  rows?: readonly T[];
  /** A tree page's visible rows in display order, in place of `rows`. */
  nodes?: readonly TableTreeNode<T>[];
  /** The tree's expanded rows. */
  expandedKeys?: ReadonlySet<Key>;
  getRowKey: (row: T, index: number) => Key;
  isFullWidthRow?: (ctx: CubeTableRowContext<T>) => boolean;
}

/**
 * The rows of one page that span the table, by their index on the page. Each
 * row is asked with the context it renders with, its tree state included.
 * `isSelected` is always `false`: a row's shape doesn't follow its selection.
 */
export function getFullWidthRows<T>({
  rows = [],
  nodes,
  expandedKeys = new Set(),
  getRowKey,
  isFullWidthRow,
}: PageRowsOptions<T>): ReadonlySet<number> | undefined {
  if (!isFullWidthRow) return undefined;

  const contexts = nodes
    ? nodes.map((node, index) =>
        bodyRowContext(
          node.row,
          node.key,
          index,
          false,
          treeRowState(node, expandedKeys.has(node.key)),
        ),
      )
    : rows.map((row, index) =>
        bodyRowContext(row, getRowKey(row, index), index, false),
      );
  const indices = new Set<number>();

  contexts.forEach((ctx, index) => {
    if (isFullWidthRow(ctx)) indices.add(index);
  });

  return indices.size ? indices : undefined;
}

export interface RowNumberOffsetOptions<T> extends Omit<
  PageRowsOptions<T>,
  'nodes'
> {
  paginationMode: 'client' | 'server' | 'off';
  /** The page shown, from 1. */
  page: number;
  pageSize: number;
  /** Every flat row, sorted, when the table is not a tree. */
  rows?: readonly T[];
  /** Every root, sorted, when the table is a tree. */
  treeRoots?: readonly TableTreeNode<T>[];
}

/**
 * How many data rows come before the page, so its numbers carry on from the
 * pages before it. A full-width row shows no number and takes none: each
 * earlier page is split as `getFullWidthRows` splits the page shown.
 *
 * A server page cannot see the pages before it, so it counts every earlier
 * row; a server tree page starts at 1.
 */
export function getRowNumberOffset<T>({
  paginationMode,
  page,
  pageSize,
  rows = [],
  treeRoots,
  ...pageOptions
}: RowNumberOffsetOptions<T>): number {
  const pageStart = (page - 1) * pageSize;

  if (paginationMode === 'off' || pageStart <= 0) return 0;
  if (paginationMode === 'server') return treeRoots ? 0 : pageStart;
  if (!treeRoots && !pageOptions.isFullWidthRow) return pageStart;

  let count = 0;

  for (let start = 0; start < pageStart; start += pageSize) {
    const nodes = treeRoots
      ? flattenTableTree(
          treeRoots.slice(start, start + pageSize),
          pageOptions.expandedKeys,
        )
      : undefined;
    const pageRows = nodes ? undefined : rows.slice(start, start + pageSize);
    const fullWidth = getFullWidthRows({
      ...pageOptions,
      rows: pageRows,
      nodes,
    });

    count += (nodes ?? pageRows ?? []).length - (fullWidth?.size ?? 0);
  }

  return count;
}

/**
 * The number each row of the page shows, counting on from `offset`: none for
 * a full-width row.
 */
export function getRowNumbers(
  offset: number,
  rowCount: number,
  fullWidthRows?: ReadonlySet<number>,
) {
  let count = offset;

  return Array.from({ length: rowCount }, (_, index) => {
    if (fullWidthRows?.has(index)) return undefined;

    count += 1;

    return count;
  });
}
