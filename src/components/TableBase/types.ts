import type { Key } from '@react-types/shared';
import type { Styles } from '@tenphi/tasty';
import type { ReactNode } from 'react';
import type { CubeItemProps } from '../Item/Item';

export type CubeTableSortDirection = 'asc' | 'desc';
/**
 * Named row heights: 28px, 32px and 40px.
 *
 * A subset of the kit's size scale, and the same three steps `size` would give —
 * but `rowSize` moves only the ROWS. `size` also drives the header, so reaching
 * for a denser body through it drags the header down too.
 */
export type CubeTableRowSize = 'small' | 'medium' | 'large';
export type CubeTableAlign = 'start' | 'center' | 'end';
export type CubeTableRowSection = 'body' | 'pinnedTop' | 'pinnedBottom';

/**
 * `asc | desc` rather than React Aria's `ascending | descending`: we do not use
 * `useTableState`, so there is no `SortDescriptor` interop to preserve, and
 * every consumer and server query parameter already speaks `asc|desc`.
 * `aria-sort` is a one-line map in the header cell.
 */
/**
 * A rectangular block of cells, stored as two opposite corners.
 *
 * Corners rather than a set of keys so the selection survives a re-sort or a
 * page change the way a keyed row selection does: "the block between these two
 * cells" is re-resolved against the current order every render.
 */
/**
 * The key a cell range identifies a row by.
 *
 * Not the consumer's row key: a pinned total is commonly the SAME record at the
 * top and the bottom (`id: 'total'`), and one flat key space collapsed the two
 * into whichever `indexOf` found first — so a range aimed at the footer total
 * resolved against the header one. The section is part of the identity here,
 * and only here; `ctx.rowKey` stays the consumer's own.
 */
export function selectionRowKey(
  section: CubeTableRowSection,
  rowKey: Key,
): Key {
  return section === 'body' ? rowKey : `${section}:${rowKey}`;
}

export interface CubeTableCellRange {
  fromRowKey: Key;
  toRowKey: Key;
  fromColumnKey: string;
  toColumnKey: string;
}

export interface CubeTableTreeRowState {
  /** Zero-based depth in the hierarchy. */
  level: number;
  parentKey: Key | null;
  hasChildren: boolean;
  isExpanded: boolean;
}

export interface CubeTableRowExpandInfo<T = any> {
  row: T;
  rowKey: Key;
  level: number;
  parentKey: Key | null;
  expanded: boolean;
}

/** Shared root sizing contract used by both table adapters. */
export interface CubeTableLayoutProps {
  /**
   * Shrink-wraps the frame to its rendered rows instead of filling the
   * available flex pane. This mode disables virtualization because there is no
   * bounded vertical viewport to virtualize against.
   *
   * @default false
   */
  isAutoHeight?: boolean;
}

/** Shared opt-in hierarchy contract used by both table adapters. */
export interface CubeTableTreeProps<T = any> {
  /**
   * Returns a row's already-loaded children. Supplying this enables tree mode
   * and makes `data` the top-level row collection.
   */
  getRowChildren?: (row: T) => readonly T[] | undefined;
  /** Column that owns the indentation and disclosure control. */
  treeColumnKey?: string;
  /** Controlled expanded row keys. */
  expandedKeys?: Key[];
  /** Initially expanded row keys. */
  defaultExpandedKeys?: Key[];
  /** Called after a user expands or collapses a row. */
  onExpand?: (keys: Key[], info: CubeTableRowExpandInfo<T>) => void;
}

export interface CubeTableSort {
  /** `key` of the sorted column. */
  columnKey: string;
  direction: CubeTableSortDirection;
}

/* ── render contexts ─────────────────────────────────────────────────────── */

export interface CubeTableCellContext<T = any> {
  row: T;
  rowKey: Key;
  rowIndex: number;
  columnKey: string;
  columnIndex: number;
  section: CubeTableRowSection;
  /** Whether the ROW is selected, matching `isRowFocused` below. */
  isSelected: boolean;
  /**
   * Not yet wired — always absent.
   *
   * Optional rather than `boolean`, because there is nowhere honest to compute
   * it from where this context is built: focus lives in the DOM, so populating
   * it means moving the `render` / `cellStyles` call sites into `TableRow`.
   * Declaring it required and passing `false` would just be a documented lie.
   */
  isRowFocused?: boolean;
  /**
   * Whether a dragged row would drop onto this ROW now: the row under the
   * pointer, or the keyboard drag's target, that `dropOnRow.isTarget` accepts.
   * `false` while nothing is dragged. Optional only so a context built by hand
   * still type-checks; the table always sets it.
   */
  isDropTarget?: boolean;
  /** Present only when `getRowChildren` enables tree mode. */
  tree?: CubeTableTreeRowState;
}

/**
 * What `cellMenu` and `onCellMenuAction` receive: the cell's own context, plus
 * the selected range when the cell is one of several selected, so one menu can
 * act on the cell or on the block around it.
 */
export interface CubeTableCellMenuContext<
  T = any,
> extends CubeTableCellContext<T> {
  /** The selected range, present only when it covers this cell and others. */
  range?: CubeTableCellRange;
}

export interface CubeTableRowContext<T = any> {
  row: T;
  rowKey: Key;
  rowIndex: number;
  section: CubeTableRowSection;
  isSelected: boolean;
  /** Not yet wired — always absent. See `CubeTableCellContext` for why. */
  isFocused?: boolean;
  /** Whether a dragged row would drop onto this row now. See `CubeTableCellContext`. */
  isDropTarget?: boolean;
  /** Present only when `getRowChildren` enables tree mode. */
  tree?: CubeTableTreeRowState;
}

/** Visual/behavioural overrides a table adapter may attach to a single row. */
export interface CubeTableRowRenderProps {
  isDimmed?: boolean;
  mods?: Record<string, boolean | undefined>;
  styles?: Styles;
  height?: number;
  qa?: string;
  tooltip?: string;
}

export interface CubeTableHeaderContext {
  columnKey: string;
  columnIndex: number;
  sort: CubeTableSortDirection | null;
  isSortable: boolean;
  isResizing: boolean;
  width: number | null;
}

/** Presentational path entry used to build multi-row column headers. */
export interface CubeTableColumnGroupHeader {
  key: string;
  title?: ReactNode;
}

/* ── column ──────────────────────────────────────────────────────────────── */

/**
 * Rich header content. The title slots map 1:1 onto the `Item` rendered
 * inside the header `<th>`, so a header gets icon / description / tooltip /
 * suffix for free, and `styles` style that `Item`. `actions`, then `menu`
 * behind a `⋮` trigger, sit beside it at the cell's end, whatever the
 * column's `align`.
 */
export interface CubeTableColumnHeader {
  icon?: CubeItemProps['icon'];
  rightIcon?: CubeItemProps['rightIcon'];
  prefix?: ReactNode;
  suffix?: ReactNode;
  description?: ReactNode;
  descriptionPlacement?: CubeItemProps['descriptionPlacement'];
  /** `true` = auto tooltip when the label is truncated. */
  tooltip?: CubeItemProps['tooltip'];
  /** Controls at the cell's end, whatever its `align`, before the `menu` trigger. */
  actions?: ReactNode;
  /**
   * Hide `actions` and the `menu` trigger until the header cell is hovered or
   * keyboard-focused. They keep their place, except in an end-aligned column,
   * where the title gives way to them as they show, so it lines up with the
   * values at rest. Shown at rest on a device without hover. @default true
   */
  autoHideActions?: boolean;
  /**
   * A column menu, opened from a `⋮` trigger after the header's `actions` and —
   * unless the table says otherwise — by right-click, Shift+F10 or the Menu key.
   *
   * `Menu.Item` children. Opaque: the table mounts the node and reports the
   * pressed key back through `onColumnMenuAction`, so what a "pin" or a "drill
   * down" means stays in the consuming app. The exception is the reserved sort
   * keys (`sort-asc`, `sort-desc`, `clear-sort`), which the table labels,
   * disables when redundant, and applies itself before telling the consumer.
   *
   * An empty menu renders no trigger at all, rather than one that opens nothing.
   * Ignored when `header.render` takes the cell over.
   */
  menu?: ReactNode;
  /** Props for the `⋮` trigger. Merged over the table's `columnMenuTriggerProps`. */
  menuTriggerProps?: Record<string, any>;
  /** Props for the `Menu`. Merged over the table's `columnMenuProps`. */
  menuProps?: Record<string, any>;
  /** Called before the table-level `onColumnMenuAction`. */
  onMenuAction?: (action: string) => void;
  theme?: CubeItemProps['theme'];
  /**
   * Full takeover of the header cell's content. Overrides `title` and every
   * slot — including `actions` and `menu`, which are simply not rendered. A
   * takeover that wants a menu owns the trigger too.
   */
  render?: (ctx: CubeTableHeaderContext) => ReactNode;
  /**
   * Styles for the title's `Item`. They don't reach `actions` or the `menu`
   * trigger, which sit outside it. To color the whole header cell, use the
   * column's `color` with `colorScope: ['header']`.
   */
  styles?: Styles;
}

/* ── column colour ───────────────────────────────────────────────────────── */

/**
 * A palette theme a column can borrow its tint from.
 *
 * Resolved through the same runtime generator as a custom colour, seeded from the
 * theme's own hue and saturation in `palette-config` — so it tracks a re-seeded
 * palette, and it gets the banding step the palette itself does not define.
 *
 * `special` is absent deliberately: it is a standalone `mode: 'fixed'` theme with
 * no tinted-surface ramp to borrow.
 */
export type CubeTableColumnTheme =
  'primary' | 'purple' | 'success' | 'danger' | 'warning' | 'note';

/**
 * How a column is tinted.
 *
 * Every form but the last is *derived*: only a hue and a saturation are kept, and
 * the tone ramp plus an `AA`/`AAA` text floor are re-solved per colour scheme. So
 * a column stays readable in light, dark and high contrast without the caller
 * checking — which is the part hand-picked hex pairs get wrong.
 */
export type CubeTableColumnColor =
  /** A palette theme name. */
  | CubeTableColumnTheme
  /** Any colour Glaze parses — hex, `rgb()`, `hsl()`, `okhsl()`, `oklch()`. */
  | (string & {})
  /** The seed said directly. `saturation` is 0–100. */
  | { hue: number; saturation?: number }
  /**
   * Full manual control, as tasty colour strings (`'#note-surface'`, `'#purple.10'`).
   *
   * Nothing is derived and nothing is contrast-checked — this is the escape
   * hatch, and readability in every scheme becomes the caller's problem.
   * `fillBand` defaults to `fill`, which turns banding off for the column.
   */
  | { fill: string; fillBand?: string; text?: string };

/**
 * Which parts of a column `color` reaches.
 *
 * @default ['header','body','totals']
 */
export type CubeTableColumnColorScope = 'header' | 'body' | 'totals';

export interface CubeTableColumn<T = any> {
  /**
   * Column id. Also the default data path — dot notation is supported
   * (`'owner.name'`). Anything beyond a path needs `getValue`.
   */
  key: string;
  /** Header label. Shorthand for `header` with no extra slots. */
  title?: ReactNode;
  header?: CubeTableColumnHeader;
  /**
   * Renders `<th scope="row">` instead of `<td>`, names the row for screen
   * readers, and hosts the `rowLink` anchor. Defaults to the first
   * visible non-structural column when a row link is present. Set `false` to
   * exclude a column from that implicit default.
   */
  isRowHeader?: boolean;

  /* sizing */
  /**
   * Fixed width in px, or `'content'`: as wide as the header and the widest
   * rendered cell, within `minWidth` and `maxWidth`. A content column is
   * measured when the table's data, its pinned rows or its definition change
   * (keep the columns and the pinned rows stable), from the rows rendered
   * then — every row with `isVirtualized={false}`.
   * Scrolling, expanding rows, client-side paging, sorting and search, and
   * rows appended to the end of the data (infinite loading, a load-more) keep
   * the width, and cut a longer value that comes into view later; any other
   * change to the data, such as a new server page, sort or search, is
   * measured again. Mutually exclusive with `flex`.
   */
  width?: number | 'content';
  /** Weight for the leftover space. @default 1 when `width` is unset */
  flex?: number;
  /**
   * Auto layout never shrinks the column below this; undeclared, a smaller
   * `maxWidth` lowers the default. A drag, the arrow keys, Home or a fit
   * (double-click or Enter on the handle) go down to a declared `minWidth`,
   * else 40px, or a declared px `width` under that.
   * @default 150
   */
  minWidth?: number;
  maxWidth?: number;
  /** Inherits the table's `isResizable`. */
  isResizable?: boolean;
  /**
   * Inherits the table's `isColumnReorderable`; `false` pins this column in
   * place while the others still move around it.
   */
  isReorderable?: boolean;
  /** Stick to the start/end edge during horizontal scroll. */
  pin?: 'start' | 'end';
  /** Hide without losing width or order state. */
  isHidden?: boolean;

  /* value pipeline */
  /** @default (row) => get(row, key) */
  getValue?: (row: T, rowIndex: number) => unknown;
  /** Raw value → display text. Feeds client sort, client search and TSV copy. */
  format?: (value: any, row: T, rowIndex: number) => string;
  /** Client-side comparator over raw `getValue` results. */
  compare?: (a: any, b: any, rowA: T, rowB: T) => number;

  /* rendering */
  /** A returned string is wrapped in a truncating `TextItem`. */
  render?: (
    value: any,
    row: T,
    rowIndex: number,
    ctx: CubeTableCellContext<T>,
  ) => ReactNode;
  /**
   * Tasty styles for this column's body cells: tokens (`#surface-text-soft-2`),
   * units, presets, recipes and state maps all work, and a state key asks about
   * the cell itself (`@own(pinned=bottom)`). They win over the table's own cell
   * paint, its column tint and the table-level `cellStyles`.
   *
   * The function form runs per cell, so it can vary with `ctx` (the row, its
   * section, its selection). Cells whose styles are equal share one class, so a
   * function returning a few distinct objects costs a few classes, not one per
   * cell.
   */
  cellStyles?: Styles | ((ctx: CubeTableCellContext<T>) => Styles | undefined);
  /**
   * Props for each body cell. Event handlers run after the table's own (cell
   * selection), rather than in place of them.
   */
  cellProps?: (ctx: CubeTableCellContext<T>) => Record<string, any> | undefined;
  /**
   * How many displayed columns this column's cell covers in a row, itself
   * included: a group label over the columns beside it, with the row's other
   * values in their own cells. A number above 1 makes a wide cell; `undefined`
   * or 1 is an ordinary one. The cells it covers are not rendered.
   *
   * ```tsx
   * colSpan: ({ tree }) => (tree?.hasChildren ? 2 : undefined)
   * ```
   *
   * It counts displayed columns, so hiding or reordering columns changes which
   * ones it covers: account for it in the number. It stops at the edge of its
   * part of the table (pinned to the start, scrolling, pinned to the end) and
   * before the row menu.
   *
   * Set it only on the columns where a wide cell can start: such a column stays
   * mounted while the table scrolls sideways.
   *
   * Asked for body rows, never for pinned ones or for a row `isFullWidthRow`
   * takes, and never for a column another wide cell covers. `ctx.isSelected`
   * and `ctx.isDropTarget` are always `false`: a row's shape follows neither.
   */
  colSpan?: (ctx: CubeTableCellContext<T>) => number | undefined;

  /**
   * Tints the column — header, cells and pinned totals — with an adaptive fill
   * and a text colour solved to stay readable on it in every scheme.
   *
   * Row banding survives: the tint carries its own band one tone step away, so
   * the stripe still reads down the column instead of being painted over.
   */
  color?: CubeTableColumnColor;
  /** Narrows what `color` reaches. @default ['header','body','totals'] */
  colorScope?: readonly CubeTableColumnColorScope[];

  /* behaviour */
  /**
   * Aligns the column's values and its header together: the title lines up
   * with the values below it. @default 'start'
   */
  align?: CubeTableAlign;
  /**
   * Opt IN, per column — a table is not sortable until at least one column says
   * so, and `sortMode` then defaults to `'client'`.
   *
   * (This read `@default true` for a long time, which was never what the code
   * did: `TableView` requires `isSortable === true` before a header becomes a
   * control at all.)
   *
   * @default false
   */
  isSortable?: boolean;
  /** Two-state cycling (asc ↔ desc), never back to unsorted. @default false */
  disallowSortRemoval?: boolean;
  /** Include in the built-in client search. @default true */
  isSearchable?: boolean;
  /** Include in TSV copy. @default true */
  isCopyable?: boolean;
  /** Wrap text and let the row grow to fit. */
  autoHeight?: boolean;

  /** Consumer-owned bag. Never reaches the DOM. */
  meta?: Record<string, unknown>;
}

/* ── resolved layout (internal, but exported for adapters) ───────────────── */

export interface CubeResolvedColumn<T = any>
  // `width`, `minWidth`, `maxWidth`, `flex` and `align` are all resolved here,
  // so they narrow from optional to definite and must be replaced, not extended.
  extends Omit<
    CubeTableColumn<T>,
    'width' | 'minWidth' | 'maxWidth' | 'flex' | 'align'
  > {
  /** Position among the visible leaf columns, 0-based. */
  index: number;
  /** `aria-colindex`, 1-based and document-absolute. */
  ariaColIndex: number;
  /** Resolved pixel width, or `null` while the container is unmeasured. */
  width: number | null;
  /** The auto-layout floor: the declared `minWidth`, `width`, or 150 capped at `maxWidth`. */
  minWidth: number;
  /**
   * Where every resize gesture stops, the fit included: the declared
   * `minWidth`, else 40px, or a declared px `width` under that. Never derived
   * from the current width.
   */
  resizeMinWidth: number;
  maxWidth: number | null;
  flex: number | null;
  align: CubeTableAlign;
  /** Cumulative sticky offset in px for a pinned column. */
  pinOffset: number | null;
  /** `true` for the last pinned-start / first pinned-end column. */
  isPinEdge: boolean;
  /** `width: 'content'`: measured from its cells, and never windowed. */
  isContentWidth: boolean;
  /** Structural columns (selection, drag handle, row menu) never enter sorting,
   *  search, copy, or the value pipeline. */
  isStructural: boolean;
}

export interface CubeTableColumnLayout<T = any> {
  columns: CubeResolvedColumn<T>[];
  pinnedStartWidth: number;
  pinnedEndWidth: number;
  /** Sum of resolved widths, or `null` while unmeasured. */
  totalWidth: number | null;
  /** `true` when the columns cannot fit and the table scrolls horizontally. */
  isOverflowing: boolean;
}

/**
 * How a load is presented.
 *
 * - `line` — keep the rows as they are while a highlight sweeps along the
 *   header's bottom edge. With no rows yet, the body stays blank at a
 *   one-line empty state's height.
 * - `overlay` — keep the previous rows visible, dimmed, under a sweeping band.
 *   A server page or a re-sort never blanks the table. Skeleton rows with no
 *   rows yet.
 * - `skeleton` — discard the previous rows and show placeholders.
 * - `none` — no visuals beyond `aria-busy`; the page owns the indicator. With
 *   no rows yet, the body stays blank as under `line`.
 */
export type CubeTableLoadingIndicator =
  'line' | 'overlay' | 'skeleton' | 'none';

export type CubeTableSelectionMode = 'none' | 'single' | 'multiple';

/**
 * What the header checkbox acts on.
 *
 * - `page` — the rows on the current page.
 * - `filtered` — every row passing the current search/filter, across pages.
 * - `all` — emits the `'all'` sentinel, meaning "everything, including rows the
 *   client has not loaded". The consumer decides what that means for its query.
 */
export type CubeTableSelectAllMode = 'page' | 'filtered' | 'all';
