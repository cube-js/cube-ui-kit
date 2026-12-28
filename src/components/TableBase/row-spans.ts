import { useMemo } from 'react';

import { bodyRowContext, treeRowState } from './table-tree';
import { orderColumns } from './use-table-columns';

import type { Key } from '@react-types/shared';
import type { TableTreeNode } from './table-tree';
import type { CubeResolvedColumn, CubeTableColumn } from './types';
import type { ColumnWindowSegment } from './use-column-window';

/** Browsers clamp a native `colspan` to this many columns. */
export const MAX_NATIVE_COLSPAN = 1000;

/** The first and the last column of a wide cell, by `column.index`. */
export type CellSpan = readonly [first: number, last: number];

/**
 * The wide cells (`column.colSpan`) of the page's body rows. Rendering, the
 * keyboard, the cell range, copy and merged runs all read this one, so they
 * can't disagree on what a cell covers.
 */
export interface RowSpans {
  /** The wide cells of the row at `rowIndex` in the page's rows, if any. */
  at: (rowIndex: number) => readonly CellSpan[] | undefined;
  /** The `column.index` of a visible data column, or -1. */
  indexOf: (columnKey: string) => number;
}

/** The wide cell the column at `index` belongs to: its own, or one over it. */
export function spanOver(
  spans: readonly CellSpan[] | undefined,
  index: number,
): CellSpan | undefined {
  return spans?.find(([first, last]) => first <= index && index <= last);
}

/** Whether another column's wide cell takes the place of this column's. */
export function isCovered(
  spans: readonly CellSpan[] | undefined,
  index: number,
) {
  const span = spanOver(spans, index);

  return span != null && span[0] !== index;
}

/**
 * The column window's segments as one row with wide cells draws them: without
 * the cells they cover, and with the gaps they reach into shortened. A wide
 * cell's segment carries the last column it covers.
 */
export function coverSegments<T>(
  segments: readonly ColumnWindowSegment<T>[],
  columns: readonly CubeResolvedColumn<T>[],
  spans: readonly CellSpan[],
) {
  const covered: ColumnWindowSegment<T>[] = [];
  let index = 0;

  for (const segment of segments) {
    const cell = spanOver(spans, index);

    if (segment.column) {
      if (!cell) covered.push(segment);
      else if (cell[0] === index)
        covered.push({ ...segment, last: columns[cell[1]] });
      index += 1;
    } else {
      // The window keeps every column a wide cell can start in, so one that
      // reaches into a gap covers the start of it.
      const span = segment.span - (cell ? cell[1] - index + 1 : 0);

      if (span > 0) covered.push({ ...segment, span });
      index += segment.span;
    }
  }

  return covered;
}

/** A column a wide cell can start in, and the last column it can cover. */
interface SpanStart<T> {
  column: CubeTableColumn<T>;
  index: number;
  limit: number;
}

interface SpanModel<T> {
  starts: SpanStart<T>[];
  /** The visible data columns, in display order. */
  keys: string[];
  /** The `column.index` of the first of them. */
  offset: number;
}

/** `undefined` when no visible column has `colSpan`. */
function getSpanModel<T>(
  columns: CubeTableColumn<T>[],
  offset: number,
): SpanModel<T> | undefined {
  if (!columns.some((column) => column.colSpan && !column.isHidden))
    return undefined;

  const ordered = orderColumns(columns);
  const starts: SpanStart<T>[] = [];
  // From the end, where each part of the table (pinned to the start,
  // scrolling, pinned to the end) shows its last column first.
  let end = ordered.length - 1;

  for (let index = end; index >= 0; index--) {
    const column = ordered[index];

    if (column.pin !== ordered[end].pin) end = index;
    if (!column.colSpan) continue;

    starts.unshift({
      column,
      index: offset + index,
      limit: offset + Math.min(end, index + MAX_NATIVE_COLSPAN - 1),
    });
  }

  return { starts, keys: ordered.map((column) => column.key), offset };
}

/** Where the rows come from: the page's, as the table renders them. */
interface SpanRows<T> {
  rows: readonly T[];
  /** Parallel to `rows`; without it, `getRowKey` gives the keys. */
  rowKeys?: readonly Key[];
  getRowKey: (row: T, index: number) => Key;
  /** A tree's visible rows, parallel to `rows`. */
  nodes?: readonly TableTreeNode<T>[];
  expandedKeys?: ReadonlySet<Key>;
  /** Rows drawn as one cell, which `colSpan` isn't asked about. */
  fullWidthRows?: ReadonlySet<number>;
}

function askRow<T>(
  { starts }: SpanModel<T>,
  source: SpanRows<T>,
  rowIndex: number,
): readonly CellSpan[] | undefined {
  if (source.fullWidthRows?.has(rowIndex)) return undefined;

  const row = source.rows[rowIndex];
  const node = source.nodes?.[rowIndex];
  const rowCtx = bodyRowContext(
    row,
    source.rowKeys?.[rowIndex] ?? source.getRowKey(row, rowIndex),
    rowIndex,
    false,
    node && treeRowState(node, !!source.expandedKeys?.has(node.key)),
  );
  const spans: CellSpan[] = [];
  let covered = -1;

  for (const { column, index, limit } of starts) {
    if (index <= covered) continue;

    const count = column.colSpan!({
      ...rowCtx,
      columnKey: column.key,
      columnIndex: index,
    });
    const last = Math.min(index + Math.floor(count ?? 1) - 1, limit);

    if (last > index) {
      spans.push([index, last]);
      covered = last;
    }
  }

  return spans.length ? spans : undefined;
}

/**
 * Not inside the hook: React Compiler takes a `Map` made in a `useMemo` for a
 * value that depends on nothing, and would keep its answers for good.
 */
function createRowSpans<T>(model: SpanModel<T>, source: SpanRows<T>): RowSpans {
  const answers = new Map<number, readonly CellSpan[] | undefined>();

  return {
    at: (rowIndex) => {
      if (!answers.has(rowIndex))
        answers.set(rowIndex, askRow(model, source, rowIndex));

      return answers.get(rowIndex);
    },
    indexOf: (columnKey) => {
      const index = model.keys.indexOf(columnKey);

      return index < 0 ? -1 : model.offset + index;
    },
  };
}

export interface UseRowSpansOptions<T> extends SpanRows<T> {
  /** The table's data columns, before their widths are resolved. */
  columns: CubeTableColumn<T>[];
  /** The table's own columns before them, such as the row number. */
  leadingColumns?: readonly unknown[];
}

/**
 * Asks the columns' `colSpan` about a row the first time something needs it,
 * and keeps the answer until the rows or the columns change: a scroll asks
 * about the rows it brings in, and a key press or a range step about those it
 * reaches. `undefined` for a table with no `colSpan`.
 *
 * Takes the columns without their widths, so a resize asks nothing again. The
 * table's own columns are at the ends of the row (`orderColumns`), so a span
 * over the data columns never reaches one.
 */
export function useRowSpans<T>({
  columns,
  leadingColumns,
  rows,
  rowKeys,
  getRowKey,
  nodes,
  expandedKeys,
  fullWidthRows,
}: UseRowSpansOptions<T>): RowSpans | undefined {
  const offset = leadingColumns?.length ?? 0;
  const model = useMemo(() => getSpanModel(columns, offset), [columns, offset]);

  return useMemo(
    () =>
      model &&
      createRowSpans(model, {
        rows,
        rowKeys,
        getRowKey,
        nodes,
        expandedKeys,
        fullWidthRows,
      }),
    [model, rows, rowKeys, getRowKey, nodes, expandedKeys, fullWidthRows],
  );
}
