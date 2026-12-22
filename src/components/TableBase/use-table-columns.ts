import { useMemo } from 'react';

import type {
  CubeResolvedColumn,
  CubeTableColumn,
  CubeTableColumnLayout,
} from './types';

/**
 * How narrow auto layout makes a column that declares neither `width` nor
 * `minWidth`, when the table overflows.
 */
export const DEFAULT_MIN_WIDTH = 150;

/**
 * Where a drag, the arrow keys, Home and a fit stop unless the column declares
 * `minWidth`, or a narrower px `width`: the header's two 16px paddings and its
 * 8px handle.
 */
const RESIZE_MIN_WIDTH = 40;

/** `true` for a column that is as wide as its content. */
function isContentWidthColumn<T>(column: CubeTableColumn<T>): boolean {
  return column.width === 'content';
}

/**
 * The current widths of the columns up to and including `throughKey`, in
 * visual order, so a resize of that column moves nothing to its left. Without
 * a key, every column's.
 *
 * A column with no explicit width is `flex: 1` and shares the leftover (see the
 * spec builder below). Making only the DRAGGED column fixed leaves every other
 * one in the flex pool, re-splitting a leftover that just changed — so one
 * divider moved all of them, including columns to the LEFT of the handle, which
 * cannot be what dragging a right edge means. Measured before this existed:
 * dragging column B by +8px took 3px off A, C and D each.
 *
 * The columns AFTER the handle stay out of it, as in React Aria's table: the
 * flexible ones give way to the drag and keep following the container, so the
 * table keeps filling its box. With none there, the table grows or shrinks.
 *
 * Structural columns are skipped — they are sized by the table, not the user —
 * and so are content columns, which would otherwise stop following their
 * content the moment a neighbour was dragged.
 *
 * Whole pixels, rounded as running edges rather than one width at a time, so
 * the frozen columns keep the total they had. Rounded one by one, each drifted
 * by up to half a pixel: a table that filled its frame ended a pixel or two
 * short of it, or scrolled a pixel sideways. A width already whole keeps its
 * value.
 */
export function freezeColumnWidths<T>(
  layout: CubeTableColumnLayout<T> | null,
  base: Record<string, number>,
  throughKey?: string,
): Record<string, number> {
  const columns = layout?.columns ?? [];
  const frozen =
    throughKey == null
      ? columns
      : columns.slice(0, columns.findIndex((c) => c.key === throughKey) + 1);
  const widths = { ...base };
  let exactEdge = 0;
  let roundedEdge = 0;

  for (const column of frozen) {
    if (column.isStructural || column.isContentWidth || column.width == null) {
      continue;
    }

    exactEdge += column.width;

    // A whole width is taken as it is: rounding an edge the float sum left a
    // hair under a half pixel could turn a 300 the user set into 301.
    const edge = Number.isInteger(column.width)
      ? roundedEdge + column.width
      : Math.round(exactEdge);

    widths[column.key] = edge - roundedEdge;
    roundedEdge = edge;
  }

  return widths;
}

/**
 * Reads `key` as a data path. A plain key is a single property lookup; dots
 * walk nested objects (`'owner.name'`). Anything richer belongs in `getValue`.
 */
export function readPath(row: any, path: string): unknown {
  if (row == null) return undefined;
  if (!path.includes('.')) return row[path];

  let current: any = row;

  for (const part of path.split('.')) {
    if (current == null) return undefined;
    current = current[part];
  }

  return current;
}

/** Only the value-pipeline members, so both raw and resolved columns fit. */
type ValueColumn<T> = Pick<CubeTableColumn<T>, 'key' | 'getValue' | 'format'>;

export function getColumnValue<T>(
  column: ValueColumn<T>,
  row: T,
  rowIndex: number,
): unknown {
  return column.getValue
    ? column.getValue(row, rowIndex)
    : readPath(row, column.key);
}

/**
 * Display text for a cell — what client sort, client search and TSV copy all
 * operate on. Deliberately NOT the rendered output: `render` may return
 * arbitrary React, and stringifying that is how cloud's filter ended up
 * matching `"[object Object]"` against the query `"object"`.
 *
 * Returns `null` when the column cannot produce text, so callers can skip it
 * rather than coerce a non-primitive.
 */
export function getColumnText<T>(
  column: ValueColumn<T>,
  row: T,
  rowIndex: number,
): string | null {
  const value = getColumnValue(column, row, rowIndex);

  if (column.format) return column.format(value, row, rowIndex);
  if (value == null) return '';

  const type = typeof value;

  if (type === 'string') return value as string;
  if (type === 'number' || type === 'boolean' || type === 'bigint') {
    return String(value);
  }
  if (value instanceof Date) return value.toISOString();

  return null;
}

function clamp(value: number, min: number, max: number | null): number {
  return Math.min(Math.max(value, min), max ?? Number.POSITIVE_INFINITY);
}

export interface UseTableColumnsOptions<T> {
  columns: CubeTableColumn<T>[];
  /** Content-box width of the scroller, or `null` before the first measure. */
  containerWidth: number | null;
  /** User-resized widths, keyed by column key. Wins over `column.width`. */
  columnWidths?: Record<string, number>;
  /**
   * Measured widths of `width: 'content'` columns, keyed by column key. A
   * content column without one shares the leftover like a flex column.
   */
  contentWidths?: Record<string, number>;
  /** Extra leading columns owned by the table (selection, drag handle). */
  leadingColumns?: CubeTableColumn<T>[];
  /** Extra trailing columns owned by the table (row actions), pinned to the end. */
  trailingColumns?: CubeTableColumn<T>[];
}

/** A column's sizing inputs, before the container is split between columns. */
interface ColumnSpec<T> {
  column: CubeTableColumn<T>;
  isStructural: boolean;
  fixed: number | null;
  minWidth: number;
  resizeMinWidth: number;
  maxWidth: number | null;
  flex: number | null;
}

/**
 * The visible columns in visual order. Pinned columns lead and trail
 * regardless of their position in the source array, so `aria-colindex` and DOM
 * order agree and nothing needs CSS `order:` to be reshuffled.
 */
function orderColumns<T>(columns: CubeTableColumn<T>[]): CubeTableColumn<T>[] {
  const visible = columns.filter((column) => !column.isHidden);

  return [
    ...visible.filter((c) => c.pin === 'start'),
    ...visible.filter((c) => !c.pin),
    ...visible.filter((c) => c.pin === 'end'),
  ];
}

function toColumnSpec<T>(
  column: CubeTableColumn<T>,
  isStructural: boolean,
  columnWidths: Record<string, number> | undefined,
  contentWidths: Record<string, number> | undefined,
): ColumnSpec<T> {
  const declared = typeof column.width === 'number' ? column.width : null;
  const measured = isContentWidthColumn(column)
    ? contentWidths?.[column.key]
    : undefined;
  // Two floors, neither derived from a current width, which made them ratchet.
  // Auto layout keeps a column without an explicit width at `minWidth`, so an
  // unmeasured content column does not collapse; a gesture, and a measured
  // content column, whose width is explicit, go down to `resizeMinWidth`. A
  // declared px width under 40 is its own floor, so no gesture widens it.
  const minWidth =
    column.minWidth ?? declared ?? (isStructural ? 0 : DEFAULT_MIN_WIDTH);
  const resizeMinWidth =
    column.minWidth ?? Math.min(RESIZE_MIN_WIDTH, declared ?? RESIZE_MIN_WIDTH);
  const maxWidth = column.maxWidth ?? null;
  const explicit =
    columnWidths?.[column.key] ??
    declared ??
    (measured != null ? clamp(measured, resizeMinWidth, maxWidth) : null);

  return {
    column,
    isStructural,
    fixed: explicit,
    minWidth,
    resizeMinWidth,
    maxWidth,
    flex: explicit != null ? null : (column.flex ?? 1),
  };
}

function sumFlex<T>(specs: ColumnSpec<T>[]): number {
  return specs.reduce((sum, s) => sum + (s.flex ?? 1), 0);
}

/**
 * Splits `available` pixels across the flex columns by weight, as CSS flexbox
 * resolves flexible lengths. Each pass assigns proportional widths, settles the
 * columns that hit a bound, and re-splits the leftover among the rest.
 *
 * When both bounds are hit in one pass, only the side that outweighs the other
 * settles: settling both could leave less than the minimums of the rest, and
 * the table came out wider than its box although everything fits.
 */
function distributeFlexWidths<T>(
  flexSpecs: ColumnSpec<T>[],
  available: number,
  resolved: Map<string, number>,
): void {
  let remaining = available;
  let pool = flexSpecs;

  while (pool.length > 0) {
    const totalFlex = sumFlex(pool) || 1;
    const split = pool.map((spec) => {
      const ideal = (remaining * (spec.flex ?? 1)) / totalFlex;
      const width = clamp(ideal, spec.minWidth, spec.maxWidth);

      return { spec, width, excess: width - ideal };
    });
    const totalExcess = split.reduce((sum, s) => sum + s.excess, 0);

    for (const { spec, width } of split) resolved.set(spec.column.key, width);

    // No bound was hit, or they cancel out: this split stands.
    if (totalExcess === 0) break;

    const settled = split.filter((s) => s.excess * totalExcess > 0);

    remaining -= settled.reduce((sum, s) => sum + s.width, 0);
    pool = split.filter((s) => !settled.includes(s)).map((s) => s.spec);
  }
}

/**
 * Each column's pixel width, keyed by column key; none before the container is
 * measured. When even the minimums do not fit, every column takes its minimum
 * and the table overflows.
 */
function resolveWidths<T>(
  specs: ColumnSpec<T>[],
  containerWidth: number | null,
): { resolved: Map<string, number>; isOverflowing: boolean } {
  const resolved = new Map<string, number>();
  const isMeasured = containerWidth != null && containerWidth > 0;

  if (!isMeasured) return { resolved, isOverflowing: false };

  const minTotal = specs.reduce((sum, s) => sum + (s.fixed ?? s.minWidth), 0);

  if (minTotal > containerWidth) {
    for (const spec of specs) {
      resolved.set(spec.column.key, spec.fixed ?? spec.minWidth);
    }

    return { resolved, isOverflowing: true };
  }

  const fixedTotal = specs.reduce((sum, s) => sum + (s.fixed ?? 0), 0);

  distributeFlexWidths(
    specs.filter((s) => s.fixed == null),
    containerWidth - fixedTotal,
    resolved,
  );

  for (const spec of specs) {
    if (spec.fixed != null) resolved.set(spec.column.key, spec.fixed);
  }

  return { resolved, isOverflowing: false };
}

/**
 * Sets each pinned column's sticky offset, which accumulates inwards from its
 * edge, and marks the innermost pinned column on each side. Returns the width
 * pinned to each side.
 */
function applyPinOffsets<T>(columns: CubeResolvedColumn<T>[]): {
  pinnedStartWidth: number;
  pinnedEndWidth: number;
} {
  let pinnedStartWidth = 0;
  let pinnedEndWidth = 0;

  for (const column of columns) {
    if (column.pin !== 'start') continue;
    column.pinOffset = pinnedStartWidth;
    pinnedStartWidth += column.width ?? column.minWidth;
  }

  for (let i = columns.length - 1; i >= 0; i--) {
    const column = columns[i];
    if (column.pin !== 'end') continue;
    column.pinOffset = pinnedEndWidth;
    pinnedEndWidth += column.width ?? column.minWidth;
  }

  const lastPinnedStart = columns.filter((c) => c.pin === 'start').at(-1);
  const firstPinnedEnd = columns.find((c) => c.pin === 'end');

  if (lastPinnedStart) lastPinnedStart.isPinEdge = true;
  if (firstPinnedEnd) firstPinnedEnd.isPinEdge = true;

  return { pinnedStartWidth, pinnedEndWidth };
}

function resolveColumnLayout<T>({
  columns,
  containerWidth,
  columnWidths,
  contentWidths,
  leadingColumns,
  trailingColumns,
}: UseTableColumnsOptions<T>): CubeTableColumnLayout<T> {
  // A leading structural column joins the start-pinned block, if there is one,
  // at its outer end: row numbers and the checkbox stay with a pinned column.
  // A trailing one, the row's actions, pins to the end on its own, so they stay
  // in reach of a row that scrolls sideways.
  const pinsStart = columns.some((c) => !c.isHidden && c.pin === 'start');
  const leading = (leadingColumns ?? []).map((c) =>
    pinsStart ? { ...c, pin: 'start' as const } : c,
  );
  const trailing = (trailingColumns ?? []).map((c) => ({
    ...c,
    pin: 'end' as const,
  }));
  const structuralKeys = new Set([...leading, ...trailing].map((c) => c.key));
  const specs = orderColumns([...leading, ...columns, ...trailing]).map(
    (column) =>
      toColumnSpec(
        column,
        structuralKeys.has(column.key),
        columnWidths,
        contentWidths,
      ),
  );
  const { resolved, isOverflowing } = resolveWidths(specs, containerWidth);

  const out: CubeResolvedColumn<T>[] = specs.map((spec, index) => ({
    ...spec.column,
    index,
    ariaColIndex: index + 1,
    width: resolved.get(spec.column.key) ?? null,
    minWidth: spec.minWidth,
    resizeMinWidth: spec.resizeMinWidth,
    maxWidth: spec.maxWidth,
    flex: spec.flex,
    align: spec.column.align ?? 'start',
    pinOffset: null,
    isPinEdge: false,
    isStructural: spec.isStructural,
    isContentWidth: isContentWidthColumn(spec.column),
  }));

  const { pinnedStartWidth, pinnedEndWidth } = applyPinOffsets(out);

  const totalWidth = out.every((c) => c.width != null)
    ? out.reduce((sum, c) => sum + (c.width ?? 0), 0)
    : null;

  return {
    columns: out,
    pinnedStartWidth,
    pinnedEndWidth,
    totalWidth,
    isOverflowing,
  };
}

/**
 * Normalizes the public column list into resolved leaves: visual order, ARIA
 * indices, pixel widths, and sticky offsets for pinned columns.
 *
 * Width resolution mirrors ag-grid's `fitGridWidth`: fixed columns take their
 * width, the remainder is split across flex columns by weight, and each result
 * is clamped to `[minWidth, maxWidth]`. Clamping perturbs the sum, so the
 * residual is redistributed across the still-unclamped columns until it
 * settles. When even the minimums do not fit, every column takes its minimum
 * and the table scrolls horizontally.
 */
export function useTableColumns<T>({
  columns,
  containerWidth,
  columnWidths,
  contentWidths,
  leadingColumns,
  trailingColumns,
}: UseTableColumnsOptions<T>): CubeTableColumnLayout<T> {
  return useMemo(
    () =>
      resolveColumnLayout({
        columns,
        containerWidth,
        columnWidths,
        contentWidths,
        leadingColumns,
        trailingColumns,
      }),
    [
      columns,
      containerWidth,
      columnWidths,
      contentWidths,
      leadingColumns,
      trailingColumns,
    ],
  );
}
