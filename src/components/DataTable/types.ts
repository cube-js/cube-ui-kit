import type { Key } from '@react-types/shared';
import type { ContainerStyleProps, Styles } from '@tenphi/tasty';
import type { ReactNode, RefObject } from 'react';
import type { SizeName } from '../../tokens';
import type { ComponentBaseProps } from '../../utils/component-base-props';
import type { CubeTablePageInfo } from '../Pagination';
import type {
  CubeTableCellMenuContext,
  CubeTableCellRange,
  CubeTableColumn,
  CubeTableLayoutProps,
  CubeTableLoadingIndicator,
  CubeTableRowContext,
  CubeTableRowSection,
  CubeTableRowSize,
  CubeTableSort,
  CubeTableTreeProps,
} from '../TableBase/types';

/**
 * A `DataTable` column.
 *
 * The same shape `ItemTable` uses. `dataType` is the one addition, and it is
 * deliberately presentational — alignment and numeric formatting — rather than
 * a Cube type: nothing in `TableBase`, `ItemTable` or `DataTable` knows what a measure is.
 */
export interface CubeDataTableColumn<T = any> extends CubeTableColumn<T> {
  /**
   * Drives the default alignment and numeric font. `number` right-aligns and
   * switches to tabular figures so digits line up down the column. The figures
   * sit under the column's own `cellStyles`, in either form, so those still
   * apply and can override them.
   */
  dataType?: 'string' | 'number' | 'boolean' | 'date' | 'unknown';
  /**
   * Merges this column's cell into the one above it when `true`: the two rows
   * continue one group. Asked for each body row with the row displayed just
   * above it, after the table's own sorting, so a run never crosses a page or
   * a full-width row.
   *
   * The merge is drawn, not structural: a continuing cell hides its value
   * (screen readers still read it), drops the separator above it while the
   * column divider stays, and takes its run's band. Every row keeps its own
   * cell, so selection, copy and sorting use each row's own value.
   *
   * What a screen reader hears in a continuing cell is the column's text
   * value, from `format` or the raw value, never `render`: a column that maps
   * codes to labels only in `render` should also give `format`. The band comes
   * from `#row-band` and `#row-band-odd`, so override those, not `#row-base`.
   *
   * Merging equal values is `(row, previous) => row.region === previous.region`;
   * a group key keeps two neighbouring groups with the same label apart.
   */
  isMergedWithPrevious?: (row: T, previousRow: T) => boolean;
}

/**
 * A header band spanning one or more DataTable columns.
 *
 * Groups are presentational: sorting, resizing, selection and the value
 * pipeline continue to operate on the leaf columns in `children`.
 */
export interface CubeDataTableColumnGroup<T = any> {
  /** Stable identity within the column tree. */
  key: string;
  title?: ReactNode;
  children: CubeDataTableColumnDefinition<T>[];
}

/** A leaf column or a nested header group. */
export type CubeDataTableColumnDefinition<T = any> =
  CubeDataTableColumn<T> | CubeDataTableColumnGroup<T>;

/** What a page can ask of a `DataTable` from code, through `apiRef`. */
export interface CubeDataTableApi {
  /**
   * Scrolls a body or pinned cell into view, clear of the sticky header and of
   * the pinned rows and columns, and turns to its row's client page first.
   * Focus and the selection stay as they are.
   *
   * Resolves to `true` once the cell is in the DOM and in view, and to `false`
   * when the table doesn't show the row or the column, or when another call, a
   * scroll by the user or an unmount ends this one.
   *
   * Keys are those of `selectedCellRange`: a pinned row's is
   * `pinnedTop:<key>` or `pinnedBottom:<key>`.
   */
  scrollToCell: (rowKey: Key, columnKey: string) => Promise<boolean>;
}

export interface CubeDataTableProps<T = any>
  extends
    ComponentBaseProps,
    ContainerStyleProps,
    CubeTableLayoutProps,
    CubeTableTreeProps<T> {
  /* ── data ─────────────────────────────────────────────────────────── */
  data: readonly T[];
  columns: CubeDataTableColumnDefinition<T>[];
  rowKey?: string;
  getRowKey?: (row: T, index: number) => Key;
  /**
   * Filled with the table's methods while it is mounted: `scrollToCell` brings
   * a cell into view. `ref` is the root element.
   */
  apiRef?: RefObject<CubeDataTableApi | null>;

  /**
   * Totals and subtotals, pinned above and below the scrolling rows. Ordinary
   * rows as far as the columns are concerned — the consumer decides what a
   * total means.
   */
  pinnedTopRows?: readonly T[];
  pinnedBottomRows?: readonly T[];

  /* ── status ───────────────────────────────────────────────────────── */
  isLoading?: boolean;
  /** @default 'overlay' */
  loadingIndicator?: CubeTableLoadingIndicator;
  skeletonRowCount?: number;
  error?: ReactNode;
  emptyLabel?: ReactNode;
  noResultsLabel?: ReactNode;
  isFiltered?: boolean;

  /* ── shape ────────────────────────────────────────────────────────── */
  /**
   * `plain` has no frame: the footer and the room beside or below the columns
   * and rows show whatever the table sits on. `card` frames the table with a
   * border, a card radius and its own surface.
   *
   * @default 'plain'
   */
  shape?: 'plain' | 'card';
  /** @default 'small' — an analytical grid packs more rows than a list. */
  size?: SizeName;
  /**
   * Row height as a named step: `small` 28px, `medium` 32px, `large` 40px.
   *
   * Only the rows — the header keeps whatever `size` gives it, so a denser body
   * does not drag the header down with it. `rowHeight` wins when both are set.
   *
   * Unset, the row height comes from `size` as before, which at this table's
   * default (`size="small"`) is the same 32px `medium` gives. They diverge only
   * if you also move `size`: `size="large"` alone is 48px rows.
   */
  rowSize?: CubeTableRowSize;
  /** An exact height in px, when none of the named steps is the answer. */
  rowHeight?: number;
  /**
   * Height of each header row in px. With `isHeaderWrapped`, the minimum: a
   * row grows to its tallest label.
   */
  headerHeight?: number;
  /**
   * Wrap header labels at word boundaries instead of cutting them. Each header
   * row, group rows included, grows to its tallest label, and the sticky header
   * and pinned-top rows follow. A label that is still cut, such as one long
   * word, keeps its tooltip.
   * @default false
   */
  isHeaderWrapped?: boolean;
  /** @default true — banding is what makes a wide row readable across. */
  isStriped?: boolean;
  isHeaderHidden?: boolean;
  isHeaderSticky?: boolean;
  /**
   * Slide rows to their new positions when the sort changes, instead of
   * teleporting them. @default true
   */
  isRowMoveAnimated?: boolean;
  /**
   * Numbers the data rows down the side, continuously across pages; see Row
   * Numbers in the DataTable docs. @default false
   */
  showRowNumbers?: boolean;

  /* ── sorting ──────────────────────────────────────────────────────── */
  /** @default 'client' */
  sortMode?: 'client' | 'server' | 'off';
  /**
   * Multi-column, unlike `ItemTable`'s single `sort`: an analytical grid is
   * routinely sorted by one dimension then another, and Cloud's reports send
   * an array of sorts to the query.
   */
  sorts?: CubeTableSort[];
  defaultSorts?: CubeTableSort[];
  onSortsChange?: (sorts: CubeTableSort[]) => void;

  /* ── pagination ───────────────────────────────────────────────────── */
  /** @default 'client' */
  paginationMode?: 'client' | 'server' | 'off';
  page?: number;
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  pageSize?: number;
  defaultPageSize?: number;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
  total?: number;
  totalPages?: number;
  hasNextPage?: boolean;
  summary?: boolean | ((info: CubeTablePageInfo) => ReactNode);
  /** @default true */
  autoHidePagination?: boolean;
  footerStart?: ReactNode;
  footerCenter?: ReactNode;
  footerEnd?: ReactNode;

  /* ── cell selection ───────────────────────────────────────────────── */
  /**
   * A list is acted on by row; a result grid is read by cell. Click selects a
   * cell, shift-click and drag grow a rectangle, and ⌘/Ctrl+C copies it.
   *
   * `'cell'` allows one cell at a time; `'none'` turns the whole thing off.
   * @default 'range'
   */
  cellSelectionMode?: 'none' | 'cell' | 'range';
  /**
   * Vetoes individual cells. A pinned total's label cell is the motivating case:
   * `"Total"` is a caption for the row, not a figure, and there is nothing
   * useful to do with it selected.
   *
   * ```tsx
   * isCellSelectable={({ section, columnKey }) =>
   *   !(section === 'pinnedBottom' && columnKey === 'region')
   * }
   * ```
   *
   * A vetoed cell is inert — it cannot anchor or receive a range, never
   * highlights, and copies as an empty field so a block spanning it keeps its
   * shape.
   */
  isCellSelectable?: (ctx: {
    row: T;
    rowKey: Key;
    columnKey: string;
    section: CubeTableRowSection;
  }) => boolean;
  selectedCellRange?: CubeTableCellRange | null;
  defaultSelectedCellRange?: CubeTableCellRange | null;
  onCellRangeChange?: (range: CubeTableCellRange | null) => void;

  /* ── cell menu ────────────────────────────────────────────────────── */
  /**
   * A body cell's menu: `Menu.Item` children, or `null` for a cell with none.
   *
   * It opens by the table menu rules: a click on the cell when it is the only
   * one selected, a secondary click (right-click, two-finger click, Ctrl+click
   * on a Mac), a touch long press, and Shift+F10 or the Menu key on the active
   * cell. A secondary click inside the selected range keeps the range, and
   * `ctx.range` carries it when the range covers more than one cell.
   *
   * A link or selected text keeps the browser's own menu on a right-click, and
   * so does a `null` menu. On a touch screen a long press on any cell belongs to
   * the cell menu, so a `null` menu opens nothing there.
   *
   * With `cellSelectionMode="none"` the cells still take keyboard focus, so
   * Shift+F10 reaches the menu, but nothing is selected and a click does not
   * open it. In a tree table the menu opens on cells, not on rows, and a group
   * row's spanning cell has none.
   */
  cellMenu?: (ctx: CubeTableCellMenuContext<T>) => ReactNode | null;
  /** The key of the pressed `Menu.Item`, as written, and the cell it was opened on. */
  onCellMenuAction?: (action: string, ctx: CubeTableCellMenuContext<T>) => void;

  /* ── columns ──────────────────────────────────────────────────────── */
  /** @default true — a result grid is the case resizing exists for. */
  isResizable?: boolean;
  columnWidths?: Record<string, number>;
  defaultColumnWidths?: Record<string, number>;
  onColumnResize?: (
    columnKey: string,
    width: number,
    all: Record<string, number>,
  ) => void;

  /* ── column order ─────────────────────────────────────────────────── */
  /**
   * Drag column headers sideways to reorder them.
   *
   * Named for the axis: `ItemTable`'s `isReorderable` already means ROW
   * reordering, and the two are different features.
   *
   * Structural and pinned columns stay put. `pin` is already the ordering
   * authority for a pinned column, and a sticky `<th>` cannot be hit-tested
   * reliably under horizontal scroll.
   *
   * Switching it replaces the table, which loses focus and its scroll position.
   * To pause reordering, such as while an order is saved, keep it on and ignore
   * `onColumnOrderChange`, with `columnOrder` controlled.
   *
   * @default false
   */
  isColumnReorderable?: boolean;
  /**
   * Controlled order, as column keys. Works with or without dragging, so a
   * column manager elsewhere in the page can drive it on its own.
   *
   * Stale keys are ignored, and a column missing from the list lands after the
   * neighbour it had in `columns` rather than at the end.
   */
  columnOrder?: string[];
  defaultColumnOrder?: string[];
  /** The FULL key list, including hidden and pinned columns. */
  onColumnOrderChange?: (order: string[]) => void;

  /* ── column menu ──────────────────────────────────────────────────── */
  /**
   * Where a column's `header.menu` is exposed.
   *
   * - `true` — a `⋮` trigger in the header, plus right-click, touch long
   *   press, Shift+F10 and the Menu key.
   * - `'context-only'` — right-click, touch long press, Shift+F10 and the Menu key only, no
   *   trigger.
   * - `false` — suppressed entirely.
   *
   * @default true
   */
  columnContextMenu?: boolean | 'context-only';
  /**
   * The key of the pressed `Menu.Item`, as written — no `.$` prefix.
   *
   * Fires for the reserved sort keys too (`sort-asc`, `sort-desc`,
   * `clear-sort`), after the table has already applied them.
   */
  onColumnMenuAction?: (action: string, columnKey: string) => void;
  columnMenuTriggerProps?: Record<string, any>;
  columnMenuProps?: Record<string, any>;

  /* ── virtualization ───────────────────────────────────────────────── */
  isVirtualized?: boolean | 'auto';
  virtualizeThreshold?: number;
  overscan?: number;

  /* ── per-row ──────────────────────────────────────────────────────── */
  getRowProps?: (
    ctx: CubeTableRowContext<T>,
  ) => Record<string, any> | undefined;
  /**
   * Renders a body row as one cell across every column, holding the tree
   * column's content — toggle, indent and label (without a tree, the first
   * visible column's). For group rows whose label would otherwise be cut at
   * its column. The cell spans the row-number column too, and the row shows
   * no number; see Row Numbers in the DataTable docs.
   *
   * The column's `render` or `format` draws the label; its `cellStyles` and
   * `cellProps` don't apply. A text label stays on one line, cut with an
   * ellipsis and a tooltip, even in an `autoHeight` column. Style a group row
   * with `@own(full-width)` in the table-level `cellStyles` or `rowStyles`, or
   * with `styles.FullWidthLabel`.
   *
   * The label stays at the start of the scrollport under horizontal scroll.
   * The row keeps its treegrid semantics and keyboard expand/collapse, holds
   * no values for cell selection or copy, and breaks every merged-cell run.
   * Pinned rows are never asked. With row numbers on a later client page, the
   * rows of the earlier pages are asked too, to count them, and asked again
   * whenever the predicate changes identity. `ctx.isSelected` is always
   * `false`: a row's shape doesn't follow its selection.
   */
  isFullWidthRow?: (ctx: CubeTableRowContext<T>) => boolean;

  /* ── persistence ──────────────────────────────────────────────────── */
  storageKey?: string;

  /* ── styles ───────────────────────────────────────────────────────── */
  styles?: Styles;
  headerStyles?: Styles;
  headerCellStyles?: Styles;
  bodyStyles?: Styles;
  rowStyles?: Styles;
  cellStyles?: Styles;
  footerStyles?: Styles;

  ariaLabel?: string;
  qa?: string;
  mods?: Record<string, boolean>;
}
