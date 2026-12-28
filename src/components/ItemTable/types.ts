import type { Key } from '@react-types/shared';
import type { ContainerStyleProps, Styles } from '@tenphi/tasty';
import type { ReactElement, ReactNode } from 'react';
import type { NavigateArg } from '../../providers/navigation.types';
import type { SizeName } from '../../tokens';
import type { ComponentBaseProps } from '../../utils/component-base-props';
import type { CubeItemActionProps } from '../ItemAction/ItemAction';
import type { CubeTablePageInfo } from '../Pagination';
import type {
  CubeTableColumn,
  CubeTableLayoutProps,
  CubeTableLoadingIndicator,
  CubeTableRowContext,
  CubeTableRowRenderProps,
  CubeTableSelectAllMode,
  CubeTableSelectionMode,
  CubeTableSort,
  CubeTableTreeProps,
} from '../TableBase/types';
import type { CubeTablePersistKey } from '../TableBase/use-table-storage';

export type CubeItemTableColumn<T = any> = CubeTableColumn<T>;

export interface CubeItemTableSection {
  key: Key;
  title: ReactNode;
}

export interface CubeItemTableProps<T = any>
  extends
    ComponentBaseProps,
    ContainerStyleProps,
    CubeTableLayoutProps,
    CubeTableTreeProps<T> {
  /* ── data ─────────────────────────────────────────────────────────── */
  data: readonly T[];
  columns: CubeItemTableColumn<T>[];
  /** Property used as the row key. @default 'id' */
  rowKey?: string;
  /** Wins over `rowKey`. */
  getRowKey?: (row: T, index: number) => Key;
  /**
   * Ordered, full-width captions for flat records. Empty sections are omitted;
   * records sort within each section and captions do not consume page slots.
   * Requires `getSectionKey`. Ignored for trees, row drag/drop and server paging.
   */
  sections?: readonly CubeItemTableSection[];
  /** Every displayed record must return a declared section key. */
  getSectionKey?: (row: T) => Key;

  /* ── status ───────────────────────────────────────────────────────── */
  isLoading?: boolean;
  /**
   * How a load is presented: a line sweeping along the header's bottom edge
   * over the rows on screen, the rows dimmed (`overlay`), skeleton rows, or
   * nothing but `aria-busy`.
   * @default 'line'
   */
  loadingIndicator?: CubeTableLoadingIndicator;
  /**
   * Skeleton rows shown while loading under `skeleton`, and under `overlay`
   * with no data yet. @default 6
   */
  skeletonRowCount?: number;
  /** Nothing to show at all. @default localized "No items" */
  emptyLabel?: ReactNode;
  /**
   * Shown instead of `emptyLabel` when a search or filter is narrowing the
   * data. @default localized "No results found"
   */
  noResultsLabel?: ReactNode;
  /** Takes precedence over both labels. */
  error?: ReactNode;
  /**
   * Selects `noResultsLabel` over `emptyLabel` when there is nothing to show.
   * Set automatically by the built-in search; pass it explicitly when you filter
   * `data` yourself, so an empty result still reads as "no matches" rather than
   * "nothing exists".
   */
  isFiltered?: boolean;

  /* ── shape / sizing ───────────────────────────────────────────────── */
  /**
   * `plain` has no frame: the toolbar, the footer and the room beside or below
   * the columns and rows show whatever the table sits on, and no line runs
   * under the toolbar. `card` frames the table with a border, a card radius
   * and its own surface.
   *
   * @default 'plain'
   */
  shape?: 'plain' | 'card';
  /** @default 'medium' */
  size?: SizeName;
  /** Row height in px. Defaults to the height implied by `size`. */
  rowHeight?: number;
  /** Header height in px. Defaults to `rowHeight`. */
  headerHeight?: number;
  /** Alternating row background. @default false */
  /**
   * Slide rows to their new positions when the sort changes, instead of
   * teleporting them. @default true
   */
  isRowMoveAnimated?: boolean;
  isStriped?: boolean;
  /** @default false */
  isHeaderHidden?: boolean;
  /** Keep the column header pinned while the body scrolls. @default true */
  isHeaderSticky?: boolean;
  /** @default 'auto' — on above `virtualizeThreshold` rows; needs a bounded height. */
  isVirtualized?: boolean | 'auto';
  /** @default 50 */
  virtualizeThreshold?: number;
  /**
   * Rows rendered beyond each edge of the viewport while virtualized. Raise it
   * if a fast scroll shows blank rows; lower it to mount fewer at once.
   * @default 20
   */
  overscan?: number;

  /* ── sorting ──────────────────────────────────────────────────────── */
  /**
   * `'client'` reorders `data` using each column's `compare` (or a locale-aware
   * default). `'server'` never reorders — it only reflects `sort` and fires
   * `onSortChange`. `'off'` removes the sort affordance entirely.
   * @default 'client' when any column is sortable, else 'off'
   */
  sortMode?: 'client' | 'server' | 'off';
  sort?: CubeTableSort | null;
  defaultSort?: CubeTableSort | null;
  onSortChange?: (sort: CubeTableSort | null) => void;

  /* ── toolbar ──────────────────────────────────────────────────────── */
  /**
   * Replaces the entire toolbar row. Compose it from `ItemTable.Search` and
   * friends, which read the table's state from context.
   */
  toolbar?: ReactNode;
  /** Render the built-in search input in the toolbar. @default false */
  isSearchable?: boolean;
  /**
   * `'client'` filters `data` with the built-in matcher. `'server'` never
   * filters — it only reports the term through `onSearchChange`.
   * @default 'client'
   */
  searchMode?: 'client' | 'server';
  searchPlaceholder?: string;
  /**
   * Controlled term. Works with `isSearchable={false}` too, so a page can render
   * its own input anywhere and still drive the table's matcher.
   */
  searchValue?: string;
  defaultSearchValue?: string;
  onSearchChange?: (value: string) => void;
  /** Debounces the filter and the callback in BOTH modes. @default 500 */
  searchDelay?: number;
  /**
   * Replaces the default client matcher, which tests each searchable column's
   * display text (`format?.(value) ?? String(getValue(row))`).
   */
  searchFilter?: (row: T, query: string) => boolean;
  /** Left group, after the search input. */
  filters?: ReactNode;
  /** Right group. Arbitrary JSX — Buttons, ButtonGroups, anything. */
  actions?: ReactNode;
  onRefresh?: () => void;
  /**
   * The size of the toolbar's own controls: the search, the refresh button
   * and, with `bulkBarPlacement="toolbar"`, the bulk bar's buttons. Match it to
   * the `filters` and `actions` beside them. `ItemTable.Search`,
   * `ItemTable.Toolbar` and `ItemTable.BulkBar placement="toolbar"` in a
   * custom `toolbar` follow it too.
   * @default 'small'
   */
  toolbarSize?: 'small' | 'medium';

  /* ── pagination / footer ──────────────────────────────────────────── */
  /**
   * `'client'` slices `data` itself. `'server'` never slices — it reflects
   * `page` and reports changes. `'off'` renders no pagination.
   * @default 'client'
   */
  paginationMode?: 'client' | 'server' | 'infinite' | 'off';
  pageSize?: number;
  defaultPageSize?: number;
  onPageSizeChange?: (pageSize: number) => void;
  /** @default [10, 20, 50, 100, 500] */
  pageSizeOptions?: number[];
  /** Controlled page, 1-based. */
  page?: number;
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  /**
   * `paginationMode="infinite"` replaces the page control with load-on-scroll.
   * The table never slices in that mode — `data` is the accumulated list.
   *
   * A page that adds no rows while `hasMore` stays true counts as a failed
   * one: it is asked for again only when the user scrolls towards the end, or
   * when the loaded rows or `hasMore` change.
   */
  onLoadMore?: () => void;
  hasMore?: boolean;
  isLoadingMore?: boolean;
  /**
   * How far before the end to prefetch, in px. Defaults to the scroller's
   * height, at least 200.
   */
  loadMoreMargin?: number;

  /** Server mode: total rows across all pages. Preferred over `totalPages`. */
  total?: number;
  totalPages?: number;
  /** Server mode with an unknown total. */
  hasNextPage?: boolean;
  /** Footer summary. `true` → localized "1–50 of 1,204". @default true */
  summary?: boolean | ((info: CubeTablePageInfo) => ReactNode);
  /** Replaces the entire footer row. */
  footer?: ReactNode;
  /**
   * First-class footer slots. These are what a "load all results" button or a
   * row-count label go into — no DOM injection required.
   */
  footerStart?: ReactNode;
  footerCenter?: ReactNode;
  footerEnd?: ReactNode;

  /* ── selection ────────────────────────────────────────────────────── */
  /** @default 'none' */
  selectionMode?: CubeTableSelectionMode;
  /** Controlled selection. `'all'` is a sentinel the consumer interprets. */
  selectedKeys?: Key[] | 'all';
  defaultSelectedKeys?: Key[] | 'all';
  /**
   * `rows` holds only the rows the client has loaded — with the `'all'`
   * sentinel that is necessarily fewer than the selection denotes.
   */
  onSelectionChange?: (keys: Key[] | 'all', rows: T[]) => void;
  /**
   * What the header checkbox acts on.
   * @default 'page'
   */
  selectAllMode?: CubeTableSelectAllMode;
  /** The row stays focusable and clickable; only its checkbox goes inert. */
  isRowSelectable?: (row: T) => boolean;
  /** Explains why a row cannot be selected, on its disabled checkbox. */
  selectionTooltip?: string | ((row: T) => string | undefined);
  /** Rows that cannot be interacted with at all. */
  disabledKeys?: Key[];
  /**
   * Multiple-selection behavior in tree mode. `cascade` selects eligible
   * descendants and derives indeterminate ancestors. @default 'cascade'
   */
  treeSelectionBehavior?: 'cascade' | 'independent';

  /* ── bulk actions ─────────────────────────────────────────────────── */
  /**
   * Actions offered while rows are selected. Supplying any implies
   * `selectionMode="multiple"` — a bulk action with no way to select is a
   * contradiction, not a configuration.
   */
  bulkActions?: CubeTableBulkAction<T>[];
  /**
   * `floating` centres the bar over the body without changing the table's
   * height; `toolbar` replaces the `actions` group while a selection exists.
   * @default 'floating'
   */
  bulkBarPlacement?: 'floating' | 'toolbar';
  bulkBarStyles?: Styles;

  /* ── row interaction ──────────────────────────────────────────────── */
  /**
   * Turns the row-header cell into a stretched link covering the whole row, so
   * ⌘-click, middle-click and "Open in new tab" work natively. Return
   * `undefined` for a row that should not navigate.
   */
  rowLink?: (row: T, index: number) => NavigateArg | undefined;
  /**
   * Non-navigational activation: Enter, or a click when there is no `rowLink`.
   * A click on an interactive cell control never reaches it.
   */
  onRowAction?: (row: T, key: Key) => void;

  /* ── row menu (mirrors Tree) ──────────────────────────────────────── */
  /** `Menu.Item` children. Return `null` to give a row no menu. */
  rowMenu?:
    ReactNode | ((row: T, ctx: CubeTableRowContext<T>) => ReactNode | null);
  /**
   * Where the menu is exposed, matching `Tree#contextMenu`:
   * - `false` — no menu, even when `rowMenu` is set.
   * - `true` — a `⋮` trigger column **and** right-click / touch long press /
   *   Shift+F10 / the Menu key.
   * - `'context-only'` — right-click / touch long press / Shift+F10 / the
   *   Menu key only, no trigger column.
   * @default false
   */
  rowContextMenu?: boolean | 'context-only';
  onRowMenuAction?: (action: string, row: T, key: Key) => void;
  rowMenuTriggerProps?: Partial<CubeItemActionProps>;
  /**
   * The row's main action, as an `ItemTable.RowAction`, just before its `⋮` in
   * the actions column, which is one action wider for it. Return `null` to give
   * a row none: its slot stays empty, so every `⋮` keeps its place. With no `⋮`
   * column, the action takes the `⋮`'s place. More actions go in `rowMenu`, or
   * in a cell, as `ItemTable.RowAction`s in a column's `render`.
   */
  primaryRowAction?: (row: T, ctx: CubeTableRowContext<T>) => ReactNode | null;
  /**
   * Hides each row's actions until the row is hovered or holds focus: its `⋮`
   * trigger and every `ItemTable.RowAction` in it, except one with
   * `autoHide={false}`. An action stays while it is pressed, and the `⋮` and
   * the row's `primaryRowAction` while the `⋮`'s menu is open. A device
   * without hover always shows them. A hidden action keeps its place, its tab
   * stop and its accessible name.
   * @default false
   */
  autoHideRowActions?: boolean;

  /* ── per-row ──────────────────────────────────────────────────────── */
  /**
   * Per-row visuals. Note the deliberate three-way split: `disabledKeys` makes
   * a row non-interactive, `isRowSelectable` leaves it interactive but its
   * checkbox inert, and `isDimmed` here is purely visual.
   */
  getRowProps?: (
    ctx: CubeTableRowContext<T>,
  ) => CubeTableRowRenderProps | undefined;

  /* ── styles ───────────────────────────────────────────────────────── */
  /** The root. Sub-elements reach every internal part of the table. */
  styles?: Styles;
  /** The column header ROW. The top chrome is `toolbarStyles`. */
  headerStyles?: Styles;
  headerCellStyles?: Styles;
  /**
   * Typography preset for the column header. Defaults to `'c3'` — the small
   * uppercase caption the Cloud list tables use. Pass `'t3m'` for body-sized
   * headers, or override anything else through `headerCellStyles`.
   */
  headerPreset?: string;
  toolbarStyles?: Styles;
  searchStyles?: Styles;
  footerStyles?: Styles;

  /* ── drag & drop ──────────────────────────────────────────────────── */
  /**
   * Lets rows be dragged into a new order.
   *
   * Turning the last of this, `dropOnRow` and `getRowDragData` off, or the first
   * on, replaces the table, which loses focus and its scroll position. To pause
   * dragging, such as while an order is saved, keep them on and refuse every row
   * with `isRowDraggable`.
   */
  isReorderable?: boolean;
  /**
   * The new order, and the rows in it. Called with every row key, not just the
   * moved one, so the consumer can persist the order directly.
   */
  onReorder?: (keys: Key[], rows: T[]) => void;

  /**
   * Dropping rows *onto* a row — a workbook into a folder.
   *
   * Independent of `isReorderable`, and composable with it: `isTarget` decides
   * per row whether a drop lands *on* it, and anything that says no falls
   * through to reordering. Cloud has to treat the two as mutually exclusive
   * because ag-grid cannot express both; that limitation does not carry over.
   *
   * Replaces Cloud's `isDropOnRowEnabled`, `isDropTarget`, `isDropOnRowAllowed`
   * and `onDropOnRow`, plus the two ag-grid workarounds beside them
   * (`dropTargetRowKeyRef`, `dropTargetRefreshColumnKey`) that exist only
   * because ag-grid cannot re-render one cell from React state.
   */
  dropOnRow?: {
    /**
     * Which rows can receive a drop. Runs on every pointer move and keyboard
     * step of a drag, like `isAllowed`: keep it cheap.
     */
    isTarget: (row: T) => boolean;
    /**
     * Pair-specific guard, e.g. a folder cannot be dropped into itself. A row
     * it refuses is not offered as the drop target.
     */
    isAllowed?: (dragged: T[], target: T) => boolean;
    onDrop: (dragged: T[], target: T) => void | Promise<void>;
  };

  /**
   * What the cursor drags. One row shows its icon and label; several show a
   * count, which is the only honest thing a single chip can say about them.
   *
   * Without it the browser drags a screenshot of the row, and a full-width
   * table row makes a page-wide slab. Replaces Cloud's `getItemDragInfo`, which
   * had to re-inject its icon into ag-grid's ghost element on every drag tick
   * because ag-grid overwrites the ghost whenever the pointer leaves the grid.
   */
  getItemDragInfo?: (row: T) => { label: ReactNode; icon?: ReactNode };

  /**
   * What a dragged row carries for a drop target OUTSIDE the table: drag
   * types, keyed by MIME type, added beside the row's `text/plain` text (a
   * `text/plain` entry replaces it). A React Aria `useDrop` or `DropZone` reads
   * them from its drop items to learn which rows it got, where two rows can
   * share a name. Turns dragging on by itself, for rows that are only ever
   * dragged out.
   */
  getRowDragData?: (row: T) => Record<string, string>;

  /**
   * Whether a row can be dragged, by the pointer or the keyboard. Narrows
   * `isReorderable`, `dropOnRow` and `getRowDragData`, and turns none of them
   * on. A row it refuses has no grab cursor and no drag hint, and a drag of a
   * selection leaves it behind. It still opens, selects and takes drops.
   *
   * Runs for each row that renders, and for the selected rows, which a drag
   * would take together: keep it cheap.
   */
  isRowDraggable?: (row: T) => boolean;

  /* ── column resize ────────────────────────────────────────────────── */
  /** Default for every column; a column overrides with `isResizable`. */
  isResizable?: boolean;
  /** Controlled widths, keyed by column key. */
  columnWidths?: Record<string, number>;
  defaultColumnWidths?: Record<string, number>;
  /** Fires once the drag or key press finishes, not on every pixel. */
  onColumnResize?: (
    columnKey: string,
    width: number,
    all: Record<string, number>,
  ) => void;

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

  /* ── persistence ──────────────────────────────────────────────────── */
  /**
   * Persists the table's own state under `cube-ui-kit:table:${storageKey}`.
   * Controlled state is never stored — it belongs to the page.
   */
  storageKey?: string;
  /**
   * Hides the pagination control when it cannot do anything: a single page
   * whose total even the smallest `pageSizeOptions` entry would not split.
   * A narrow table shows no page size picker, so there the page size decides.
   * The footer itself still renders if any slot has content.
   * @default true
   */
  autoHidePagination?: boolean;

  /** @default ['pageSize', 'columnWidths'] */
  persist?: CubeTablePersistKey[];
  bodyStyles?: Styles;
  rowStyles?: Styles;
  cellStyles?: Styles;

  /* ── misc ─────────────────────────────────────────────────────────── */
  ariaLabel?: string;
  qa?: string;
  mods?: Record<string, boolean | undefined>;
}

interface CubeTableBulkActionBase<T> {
  key: string;
  label: ReactNode;
  icon?: ReactNode;
  isDisabled?: (rows: T[]) => boolean;
  disabledTooltip?: string;
  type?: 'primary' | 'outline' | 'clear';
  theme?: 'default' | 'danger';
}

/** A bulk action that runs something over the selected rows. */
interface CubeTableBulkRunAction<T> extends CubeTableBulkActionBase<T> {
  /**
   * `rows` holds the loaded rows for the selection. `setLoading` drives this
   * action's own spinner, so one slow request does not freeze the others.
   * On a narrow table the actions fold into one menu, whose trigger spins
   * and holds the others while any of them runs.
   */
  onAction: (
    rows: T[],
    ctx: { setLoading: (isLoading: boolean) => void },
  ) => void | Promise<void>;
  /**
   * Clears the selection once the action resolves. On by default — the rows an
   * action just deleted or moved are usually gone.
   * @default true
   */
  deselectAfter?: boolean;
  menu?: never;
  closeOnSelect?: never;
}

/** A bulk action that opens a menu over the selected rows. */
interface CubeTableBulkMenuAction<T> extends CubeTableBulkActionBase<T> {
  /**
   * Returns the `Menu` or `CommandMenu` the action opens, which handles its own
   * picks. `rows` holds the loaded rows for the selection. The bar never clears
   * the selection for it: a pick that should does so through `selectedKeys`.
   * On a narrow table it is a sub-menu of the folded actions, so a component of
   * your own must pass the props and the ref it gets on to its menu.
   */
  menu: (rows: T[]) => ReactElement;
  /**
   * Whether a pick closes the menu. Pass `false` to keep it open while the user
   * ticks several items.
   * @default true
   */
  closeOnSelect?: boolean;
  onAction?: never;
  deselectAfter?: never;
}

export type CubeTableBulkAction<T = any> =
  CubeTableBulkRunAction<T> | CubeTableBulkMenuAction<T>;
