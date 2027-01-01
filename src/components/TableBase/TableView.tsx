import { getInteractionModality } from '@react-aria/interactions';
import { isMac } from '@react-aria/utils';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useGlobalStyles } from '@tenphi/tasty';
import {
  Fragment,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { VisuallyHidden } from 'react-aria';
// Whether a keyboard or screen reader drag runs. The public barrel does not
// export it; react-aria-components reads it from this path too.
import { isVirtualDragging } from 'react-aria/private/dnd/DragManager';

import { useEvent } from '../../hooks/use-event';
import { useI18n } from '../../i18n/use-i18n';
import { useSlotProps } from '../../providers/SlotProvider';
import { getColorTheme, useColorTheme } from '../../tokens/color-theme';
import { usePaletteVersion } from '../../tokens/palette-config';
import { SIZE_NAME_TO_KEY, SIZES } from '../../tokens/sizes';
import { mergeProps } from '../../utils/merge-props';
import { pickBaseCustomizationProps } from '../../utils/pick-base-customization-props';
import { mergeStyleLayers } from '../../utils/styles';
import { rangeWithRows } from '../../utils/virtual-width';
import { watchListEnd } from '../../utils/watch-list-end';
import { Checkbox } from '../Checkbox/Checkbox';
import { isMenuKey, takeMenuKey } from '../Menu/context-menu-keys';
import {
  clearContextClickWord,
  CONTEXT_MENU_TARGET_ATTRIBUTE,
  ContextPress,
  keepsBrowserMenu,
  noteContextPress,
} from '../Menu/context-menu-target';
import { Menu } from '../Menu/Menu';
import { MenuTrigger } from '../Menu/MenuTrigger';
import { bindTouchContextMenu } from '../Menu/touch-context-menu';
import { useContextMenu } from '../Menu/use-context-menu';
import {
  Placeholder,
  PlaceholderGroupContext,
} from '../Placeholder/Placeholder';
import { Skeleton } from '../Skeleton/Skeleton';
import { useToast } from '../Toast/use-toast';

import { renderColumnHeaderContent, resolveColumnSort } from './column-header';
import { buildColumnTints, tintSlot } from './column-tint';
import { ColumnResizer } from './ColumnResizer';
import {
  isMenuEmpty,
  normalizeMenuAction,
  ROW_MENU_COLUMN_KEY,
} from './row-menu';
import {
  findMountedRow,
  isMoveUnsettled,
  moveOffsets,
  pinnedColumnsRevealOffset,
  revealAroundTable,
  rowRevealOffset,
  scrollFadeWidth,
  settlingOffsets,
} from './row-reveal';
import { TableElement, TableHeaderItem } from './styled';
import { buildTableBodyItems } from './table-body-sections';
import { TableBodyRow } from './TableBodyRow';
import { TableHeaderCell } from './TableHeaderCell';
import { TableRowDropIndicator } from './TableRow';
import {
  captionColSpans,
  isOperableRow,
  lastColumnFlag,
  pinStyle,
  renderColumnSpacer,
  resolveRowMenu,
  rowMerges,
  tablePartId,
  TableRowCells,
} from './TableRowCells';
import { TreeGridTable } from './TreeGridTable';
import { selectionRowKey } from './types';
import { useCellNavigation } from './use-cell-navigation';
import { toTsv } from './use-cell-selection';
import { useColumnMenu } from './use-column-menu';
import { getDraggableColumnKeys, isColumnDraggable } from './use-column-order';
import { canWindowColumns, useColumnWindow } from './use-column-window';
import { useContentWidths } from './use-content-widths';
import { useHeadHeightToken } from './use-head-height';
import { useReorderFocus } from './use-reorder-focus';
import { useRowMoveAnimation } from './use-row-move-animation';
import { useScrollability } from './use-scrollability';
import { useStableHandlers } from './use-stable-handlers';
import { freezeColumnWidths, getColumnText } from './use-table-columns';
import {
  ROW_NUMBER_COLUMN_KEY,
  SELECTION_CHECKBOX_STYLES,
  SELECTION_COLUMN_KEY,
} from './use-table-selection';
import { useTableTooltipRefresh } from './use-table-tooltip-refresh';

import type { Key, Node } from '@react-types/shared';
import type { Virtualizer } from '@tanstack/react-virtual';
import type { Styles } from '@tenphi/tasty';
import type {
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  ReactNode,
  PointerEvent as ReactPointerEvent,
  Ref,
  RefObject,
} from 'react';
import type { DroppableCollectionState, TreeState } from 'react-stately';
import type { NavigateArg } from '../../providers/navigation.types';
import type { ColorThemeConfig } from '../../tokens/color-theme';
import type { CubeDataTableApi } from '../DataTable/types';
import type { CubeMenuTriggerProps } from '../Menu/MenuTrigger';
import type { ColumnSortState } from './column-header';
import type { SettlingOffsets } from './row-reveal';
import type { RowSpans } from './row-spans';
import type { TableBodyItem, TableBodySections } from './table-body-sections';
import type { TableTreeNode } from './table-tree';
import type {
  TableRowHandlers,
  TableRowSettings,
  TableRowState,
} from './TableRowCells';
import type {
  CubeResolvedColumn,
  CubeTableCellContext,
  CubeTableCellMenuContext,
  CubeTableColumnGroupHeader,
  CubeTableColumnLayout,
  CubeTableLayoutProps,
  CubeTableLoadingIndicator,
  CubeTableRowContext,
  CubeTableRowRenderProps,
  CubeTableRowSize,
  CubeTableSort,
  CubeTableSortDirection,
} from './types';
import type { useCellSelection } from './use-cell-selection';
import type { TablePaging } from './use-scroll-to-cell';
import type { CubeTableSelectionState } from './use-table-selection';

// A zero-specificity layer keeps custom controls above the stretched link.
// Consumer positioning and pointer-event inheritance remain authoritative.
const CELL_CONTROL_SELECTOR =
  'a,button,input,select,textarea,label[for],label:has(button,input,select,textarea),[tabindex],[contenteditable=""],[contenteditable="true"],[contenteditable="plaintext-only"],[role="button"],[role="checkbox"],[role="switch"],[role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"],[role="radio"],[role="textbox"],[role="combobox"],[role="slider"],[role="spinbutton"],[role="link"]';
const NATIVE_CELL_CONTROL_SELECTOR = `:where([data-element=CellContent][data-native-row-content]) :where(${CELL_CONTROL_SELECTOR})`;
const NATIVE_CELL_CONTROL_STYLES: Styles = { position: 'relative', zIndex: 1 };
// The `⋮` takes the last slot of `RowActions`, so a row with no primary action
// leaves that slot empty rather than moving its `⋮` into it.
const ROW_MENU_TRIGGER_STYLES: Styles = { gridColumn: '-2' };

function isCellControl(target: Element, row: Element) {
  const control = target.closest(CELL_CONTROL_SELECTOR);
  return control != null && control !== row;
}

type FlatRowFocus = { key: Key; index: number };

function flatRowTabStop(
  restingRow: FlatRowFocus | null,
  visibleRow: FlatRowFocus | null,
  mountedRows: readonly { index: number }[] | undefined,
  range: { startIndex: number; endIndex: number } | null,
  recordIndices?: readonly number[],
) {
  if (!mountedRows || !restingRow) return restingRow;
  const restingIndex = recordIndices?.[restingRow.index] ?? restingRow.index;
  if (
    range &&
    restingIndex >= range.startIndex &&
    restingIndex <= range.endIndex
  )
    return restingRow;
  return visibleRow &&
    mountedRows.some(
      (item) =>
        item.index === (recordIndices?.[visibleRow.index] ?? visibleRow.index),
    )
    ? visibleRow
    : null;
}

function scrollerTabStop(
  hasCellSelection: boolean | undefined,
  hasRowNavigation: boolean,
  restingRow: FlatRowFocus | null,
  tabStopRow: FlatRowFocus | null,
  // Keyboard cell navigation, which parks focus on the scroller.
  hasCellNavigation: boolean,
  // The active cell is off screen: the scroller stands in for it.
  isCellTabStop: boolean,
) {
  if (isCellTabStop) return 0;
  if (hasRowNavigation && restingRow && !tabStopRow) return 0;
  return hasCellSelection || hasCellNavigation || hasRowNavigation
    ? -1
    : undefined;
}

/**
 * Row selection with several rows, or a range of cells: either way a user can
 * hold more than one selected thing at once.
 */
function isGridMultiselectable(
  rowSelectionMode: string | undefined,
  cellSelectionMode: string | undefined,
) {
  return rowSelectionMode === 'multiple' || cellSelectionMode === 'range'
    ? true
    : undefined;
}

/**
 * The body row a drop would land *on* now, if any. React Aria offers that
 * position only for a row that accepts it, and keeps the target as state in
 * `DraggableCollection`, so the table renders again whenever it moves, for a
 * pointer drag and a keyboard one alike.
 */
function dropTargetRowKey(
  isDraggable: boolean,
  dropState: DroppableCollectionState | undefined,
) {
  const target = dropState?.target;

  return isDraggable && target?.type === 'item' && target.dropPosition === 'on'
    ? target.key
    : null;
}

/**
 * Whether this body row is the drop target: the row's `data-drop-target`
 * highlight and the render context's `isDropTarget` both read it. A pinned row
 * is outside the drag collection, so never a target.
 */
function isRowDropTarget(
  isDraggable: boolean,
  dropState: DroppableCollectionState | undefined,
  rowKey: Key,
  pinnedEdge?: 'top' | 'bottom',
) {
  return (
    pinnedEdge == null && dropTargetRowKey(isDraggable, dropState) === rowKey
  );
}

/**
 * The `data-collection` that marks a flat table's rows for React Aria's search
 * for a drop target. Without it the search takes their cells too, which carry
 * their column's `data-key`. A tree's rows carry React Aria's own mark.
 */
function rowDragCollectionId(
  tableId: string,
  isDraggable: boolean,
  tree: object | undefined,
) {
  return isDraggable && !tree ? tableId : undefined;
}

/**
 * The virtualizer's index of the row a drag picked up, as the list
 * `rangeWithRows` takes. The virtual window keeps that row mounted, as React
 * Aria's own virtualizer does: once it unmounts, its part of the drag ends,
 * and React Aria then takes the drop for one from outside the table and
 * refuses it.
 */
function draggedItemIndexes(
  draggedKey: Key | null | undefined,
  rowIndexForKey: (key: Key) => number,
  recordIndices: readonly number[] | undefined,
) {
  const index = draggedKey == null ? -1 : rowIndexForKey(draggedKey);

  return index < 0 ? [] : [recordIndices?.[index] ?? index];
}

/**
 * Brings the tree row `key` names on screen once React Aria has moved focus
 * there. A mounted row comes clear of the sticky header, which React Aria's
 * own reveal leaves out, unless a pointer moved focus, as with flat row focus;
 * it never scrolls through the virtualizer, whose offset can lag behind the
 * focus scroll. An unmounted one in a virtualized body takes one immediate
 * offset, and takes focus once it mounts: `scrollToIndex` keeps re-applying
 * an offset that leaves out the sticky header.
 *
 * A row `TreeGridTable`'s own keys focused is already revealed (`revealRow`),
 * so this finds it clear and leaves it: it is the backstop for the rows React
 * Aria focuses by itself, and for a row that mounts after its key press.
 *
 * Returns the offsets to reveal it at again, while it is still to mount or rows
 * measured on the way can still move it, or `null` once it is in place.
 */
function revealTreeRow(
  key: Key,
  target: {
    entries: readonly { key: Key }[];
    virtualizer: Virtualizer<HTMLDivElement, Element> | null;
    body: HTMLElement | null;
    scroller: HTMLDivElement | null;
    isHeaderSticky: boolean;
  },
): SettlingOffsets | null {
  const { entries, virtualizer, body, scroller, isHeaderSticky } = target;
  const row = findMountedRow(body, key);

  if (row) {
    if (!scroller || getInteractionModality() === 'pointer') return null;

    revealFocusedRow(row, scroller, isHeaderSticky);

    return virtualizer && settlingOffsets(virtualizer, scroller);
  }

  const index = entries.findIndex((entry) => entry.key === key);
  const offset =
    virtualizer && index >= 0
      ? virtualizer.getOffsetForIndex(index, 'auto')?.[0]
      : null;

  if (!virtualizer || offset == null) return null;

  virtualizer.scrollToOffset(offset);

  return moveOffsets(virtualizer, scroller);
}

/**
 * Scrolls a row the table focused into the page or panel around the table,
 * then clear of the sticky header and the pinned rows, where the cell
 * navigation hook brings it too.
 */
function revealFocusedRow(
  row: HTMLTableRowElement,
  scroller: HTMLDivElement,
  isHeaderSticky: boolean,
) {
  revealAroundTable(row);

  const offset = rowRevealOffset(row, scroller, isHeaderSticky);

  // Added to the offset rather than `scrollBy`: jsdom has no `scrollBy`.
  if (offset) scroller.scrollTop += offset;
}

/**
 * Tab to a header or to a control in a body cell is the browser's move, and
 * its focus scroll stops at the scrollport, blind to the pinned columns, so it
 * can leave the target under one. This clears it of them, as the table's own
 * moves clear their rows and cells. A pointer press leaves it where it is, a
 * pinned or full-width cell never sits under a pin, and a body cell that takes
 * focus itself is cell navigation's to reveal. Only cells in this scroller
 * count: focus that bubbles in through a portal isn't in this table, and a
 * table nested in a cell clears only its own pins.
 */
function revealFocusedControl(
  target: EventTarget,
  scroller: HTMLDivElement | null,
  pinnedStartWidth: number,
  pinnedEndWidth: number,
) {
  if (
    !scroller ||
    !(target instanceof Element) ||
    getInteractionModality() === 'pointer'
  )
    return;

  const cell = target.closest(
    '[data-element="Cell"], [data-element="HeaderCell"]',
  );

  if (
    !cell ||
    cell.closest('[data-element="Scroller"]') !== scroller ||
    (cell === target && cell.getAttribute('data-element') === 'Cell') ||
    cell.hasAttribute('data-pin') ||
    cell.hasAttribute('data-full-width')
  )
    return;

  const offset = pinnedColumnsRevealOffset(
    target,
    scroller,
    pinnedStartWidth,
    pinnedEndWidth,
  );

  if (offset) scroller.scrollLeft += offset;
}

export interface TableViewProps<T = any> extends CubeTableLayoutProps {
  customizationProps?: ReturnType<typeof pickBaseCustomizationProps>;
  qa?: string;
  rows: readonly T[];
  /** Stable keys for `rows`; required when a tree was flattened for display. */
  rowKeys?: readonly Key[];
  /** Flat-list captions and their document-absolute presentation positions. */
  sectionLayout?: TableBodySections;
  /**
   * The scroller's measured content width. Bounds the sticky label of a
   * section caption or a full-width row to the visible part of the row, and
   * tells whether the columns end short of the frame (`trailing-space`), which
   * the last column's rule and the frame corner follow. Without it, the table
   * reads as filling its frame.
   */
  viewportWidth?: number | null;
  /**
   * Indices into `rows` rendered as one cell across every column, holding the
   * tree column's content. Resolved by the adapter, which also keeps them out
   * of cell selection.
   */
  fullWidthRows?: ReadonlySet<number>;
  /**
   * Visually merged cells: per column key, the index into `rows` of the first
   * row of each row's run. A cell whose run started above it continues that
   * cell; see `mergePosition`.
   */
  mergedCellRuns?: ReadonlyMap<string, readonly number[]>;
  /** The body rows' wide cells (`column.colSpan`), from `useRowSpans`. */
  rowSpans?: RowSpans;
  getRowKey: (row: T, index: number) => Key;
  layout: CubeTableColumnLayout<T>;
  /** Group path for each leaf column, from the outermost header inward. */
  columnHeaderPaths?: ReadonlyMap<
    string,
    readonly CubeTableColumnGroupHeader[]
  >;
  /**
   * Receives the scroll container once it exists. A callback rather than a ref
   * because the virtualized path does not create the element itself — Virtuoso
   * does, and hands it over after mount.
   */
  onScrollerRef: (element: HTMLDivElement | null) => void;
  /** `DataTable` only: `scrollToCell`, and the pages it can turn. */
  apiRef?: Ref<CubeDataTableApi>;
  paging?: TablePaging;
  /** Attached to the table's root frame. */
  rootRef?: RefObject<HTMLDivElement | null>;

  size?: 'xsmall' | 'small' | 'medium' | 'large' | 'xlarge';
  shape?: 'plain' | 'card';
  /**
   * Row height as a named step — 28px / 32px / 40px.
   *
   * Only the rows: the header keeps whatever `size` gives it. Unset, the height
   * falls through to `size` as before. `rowHeight` wins over both, being the
   * most specific answer.
   */
  rowSize?: CubeTableRowSize;
  rowHeight?: number;
  headerHeight?: number;
  /** Header labels wrap, and each header row grows to its tallest label. */
  isHeaderWrapped?: boolean;
  isHeaderHidden?: boolean;
  isStriped?: boolean;
  /**
   * Vertical rules between columns.
   *
   * A list reads across a row and wants nothing in the way; a grid is read down
   * a column, and the rule is what tells you which column a figure is in when
   * the header has scrolled far to the left. So `ItemTable` leaves it off and
   * `DataTable` turns it on — the same split ag-grid's `columnBorder` gives the
   * Cloud grids today.
   */
  hasColumnDividers?: boolean;
  /**
   * Slide rows to their new positions when the order changes, instead of
   * teleporting them.
   *
   * On by default, and only ever on a pure reorder — see
   * `use-row-move-animation`. Suppressed under `prefers-reduced-motion`.
   */
  isRowMoveAnimated?: boolean;
  /** @default true */
  isHeaderSticky?: boolean;
  /** @default 'auto' — on above `virtualizeThreshold` rows, needs a bounded height. */
  isVirtualized?: boolean | 'auto';
  /** @default 50 */
  virtualizeThreshold?: number;
  /** Rows rendered beyond each edge of the viewport. @default 20 */
  overscan?: number;

  /* status */
  isLoading?: boolean;
  loadingIndicator?: CubeTableLoadingIndicator;
  skeletonRowCount?: number;
  selection?: CubeTableSelectionState<T>;
  selectionTooltip?: string | ((row: T) => string | undefined);
  /** Rendered in the root frame, over the body. For the floating bulk bar. */
  overlay?: ReactNode;
  /** Already normalised by the adapter into a per-row resolver. */
  rowMenu?: (row: T, ctx: CubeTableRowContext<T>) => ReactNode | null;
  rowContextMenu?: boolean | 'context-only';
  onRowMenuAction?: (action: string, row: T, key: Key) => void;
  rowMenuTriggerProps?: Record<string, any>;
  /** Rendered before the `⋮`, in the trailing actions column. */
  primaryRowAction?: (row: T, ctx: CubeTableRowContext<T>) => ReactNode | null;
  rowLink?: (row: T, index: number) => NavigateArg | undefined;
  onRowAction?: (row: T, key: Key) => void;
  /** Infinite scroll: fires once the end of the list comes into view. */
  onLoadMore?: () => void;
  hasMore?: boolean;
  isLoadingMore?: boolean;
  /**
   * Changes with the loaded rows, those hidden by a search or a collapsed
   * parent included. A page that leaves it as it was brought nothing.
   */
  loadedRows?: string;
  /**
   * How far before the end to start fetching, in px.
   *
   * Defaults to one viewport height, so the next batch is requested a whole
   * screen before the user could reach the bottom. A fixed 200px — about five
   * rows — meant a fast scroll arrived at the end before the request did, which
   * is the stall this is meant to avoid.
   */
  loadMoreMargin?: number;
  /**
   * Rows pinned above and below the scrolling ones — totals, subtotals.
   *
   * Rendered in a `<tbody>` of their own at each edge rather than in
   * `<thead>`/`<tfoot>` so they keep the body's own row and cell styling; the
   * sub-element chains are anchored to `Body`. Stickiness comes from that
   * `<tbody>`.
   */
  pinnedTopRows?: readonly T[];
  pinnedBottomRows?: readonly T[];
  /**
   * Rectangular cell selection, from `use-cell-selection`.
   *
   * `DataTable` only. A list is acted on by row; a result grid is read by cell,
   * and the block of figures is the thing the user wants out of it.
   */
  cellSelection?: ReturnType<typeof useCellSelection<T>> | null;
  /** The consumer's veto of single cells, which `cellSelection` asks too. */
  isCellSelectable?: TableRowSettings<T>['isCellSelectable'];
  /** A body cell's menu items, or `null` for none. `DataTable` only. */
  cellMenu?: (ctx: CubeTableCellMenuContext<T>) => ReactNode | null;
  onCellMenuAction?: (action: string, ctx: CubeTableCellMenuContext<T>) => void;
  /**
   * Parallel to `rows`: the number each body row shows in the row-number
   * column. The adapter counts, so paging keeps the count continuous and a row
   * it leaves out of the count shows none.
   */
  rowNumbers?: readonly (number | undefined)[];
  /**
   * Rows of the full result that precede this page, and the size of that full
   * result.
   *
   * ARIA row indices are document-absolute by contract: `aria-rowindex` is a
   * row's position in the WHOLE grid and `aria-rowcount` the whole grid's size,
   * so a paged grid has to say "row 21 of 240" rather than restarting at 1 and
   * claiming a count of 25. Without them a screen reader hears colliding
   * indices against a larger count, which is worse than saying nothing.
   *
   * Defaults keep an unpaged table correct: no offset, and a count taken from
   * the rows actually given.
   */
  rowIndexOffset?: number;
  totalRowCount?: number;
  /** React Aria treegrid state and the model entries matching `rows`. */
  tree?: {
    state: TreeState<TableTreeNode<T>>;
    ariaProps: Record<string, any>;
    entries: TableTreeNode<T>[];
    columnKey: string;
  };
  isReorderable?: boolean;
  /** Provided by `DraggableCollection` when reordering is on. */
  dragState?: any;
  dropState?: any;
  /* column reordering — named apart from the ROW drag props above, so a table
   * can eventually run both at once. */
  isColumnReorderable?: boolean;
  columnDragState?: any;
  columnDropState?: any;
  /**
   * Drop handling for the header. Must land on the element that directly
   * contains the header cells — the `<tr>` — or drops are never received.
   */
  headCollectionProps?: Record<string, any>;
  headRowRef?: RefObject<HTMLTableRowElement | null>;
  /** Keeps React Aria's `focusedKey` current, which Alt+Arrow reorder reads. */
  onColumnFocus?: (columnKey: string | null) => void;
  /**
   * Drop handling from `useDroppableCollection`. Must land on the element that
   * directly contains the rows — the `<tbody>` — or drops are never received.
   */
  collectionProps?: Record<string, any>;
  bodyRef?: RefObject<HTMLTableSectionElement | null>;
  isResizable?: boolean;
  onColumnResize?: (columnKey: string, width: number) => void;
  onColumnResizeEnd?: (columnKey: string) => void;
  /** The measured widths of the `width: 'content'` columns, keyed by column key. */
  onContentWidthsChange: (widths: Record<string, number>) => void;
  /**
   * The adapter's source data, which the content columns are measured for. A
   * change remeasures them; client-side paging, sorting and search, expanding
   * rows and an append do not. Not the rows on screen.
   */
  contentWidthsSource: readonly unknown[];
  emptyLabel?: ReactNode;
  noResultsLabel?: ReactNode;
  error?: ReactNode;
  /** Selects `noResultsLabel` over `emptyLabel` when there is nothing to show. */
  isFiltered?: boolean;

  /* sorting */
  /** @default 'off' */
  sortMode?: 'client' | 'server' | 'off';
  sort?: CubeTableSort | null;
  /**
   * Multi-column sort. Takes precedence over `sort` when given, and the array
   * order is the precedence — `DataTable` uses it, `ItemTable` uses `sort`.
   */
  sorts?: CubeTableSort[];
  onColumnSort?: (columnKey: string) => void;
  /**
   * Set a column's direction outright, for the column menu's reserved sort keys.
   *
   * Separate from `onColumnSort`, which is a cycle: reaching `desc` by toggling
   * twice never terminates under `disallowSortRemoval` and disturbs the
   * precedence of every other sorted column.
   */
  onColumnSortChange?: (
    columnKey: string,
    direction: CubeTableSortDirection | null,
  ) => void;

  /* column menu */
  /**
   * Where a column's `header.menu` is exposed.
   *
   * - `true` — a `⋮` trigger, plus right-click, Shift+F10 and the Menu key.
   * - `'context-only'` — right-click, Shift+F10 and the Menu key, no trigger.
   * - `false` — suppressed entirely.
   *
   * Defaults to `true`, unlike `rowContextMenu`: for rows the flag also decides
   * whether there is a menu at all, whereas here `header.menu` is that gate and
   * this only picks the surfaces.
   *
   * @default true
   */
  columnContextMenu?: boolean | 'context-only';
  onColumnMenuAction?: (action: string, columnKey: string) => void;
  columnMenuTriggerProps?: Record<string, any>;
  columnMenuProps?: Record<string, any>;

  /* per-row hooks */
  getRowProps?: (
    ctx: CubeTableRowContext<T>,
  ) => CubeTableRowRenderProps | undefined;

  /**
   * Typography preset for the column header. A per-adapter default rather than
   * a table-wide constant: `ItemTable` uses the uppercase caption look (`c2`),
   * while an analytics grid wants its headers to read at body size.
   * `headerCellStyles` still wins over it.
   */
  headerPreset?: string;
  /**
   * Typography for the body. `ItemTable` reads as a list at `t3`; a result grid
   * packs more in and wants `t4`.
   */
  contentPreset?: string;

  /** Chrome rendered above the table, in the frame's first grid row. */
  toolbar?: ReactNode;
  /** Chrome rendered below the table, in the frame's last grid row. */
  footer?: ReactNode;

  ariaLabel?: string;
  styles?: Styles;
  headerStyles?: Styles;
  headerCellStyles?: Styles;
  bodyStyles?: Styles;
  rowStyles?: Styles;
  cellStyles?: Styles;
  mods?: Record<string, boolean | undefined>;
}

/**
 * The same block as an HTML table, so a spreadsheet keeps the cell boundaries.
 *
 * Pasting `text/plain` TSV works, but Excel and Sheets then re-guess the types
 * of every field; the HTML flavour is what makes a value that looks like a date
 * stay the text it was on screen.
 */
function toClipboardHtml(matrix: string[][]) {
  const rows = matrix
    .map(
      (row) =>
        `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`,
    )
    .join('');

  return `<table>${rows}</table>`;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const ARIA_SORT = { asc: 'ascending', desc: 'descending' } as const;

/**
 * Registers one column tint's tokens.
 *
 * A component per theme rather than a loop of `useColorTheme` calls: the number
 * of tinted columns is data-dependent, and hooks cannot be called in a loop. Each
 * of these has a fixed hook count, and mounting a different NUMBER of them is
 * fine. Keyed on the theme name, so remounting only happens when the set of
 * colours actually changes.
 *
 * Renders nothing — `useColorTheme` injects into a global slot keyed by the
 * theme's own hash, so two tables sharing a colour share one injection and
 * neither can evict the other's.
 */
function ColumnTintRegistrar({ config }: { config: ColorThemeConfig }) {
  useColorTheme(config);

  return null;
}

/**
 * Content height per size step, mirroring `$row-height` in `styled.ts`. Only the
 * initial estimate — every rendered row is measured, so a wrong guess costs a
 * scrollbar adjustment, not a layout bug. The `+ 1` is the row separator.
 */
/** Enough to read as "more is coming" without pretending to know how much. */
/**
 * Ceiling on the load-more placeholder burst.
 *
 * These rows are not virtualized — they sit after the window, at the end of the
 * body — so the count is real DOM. 50 rows is already taller than any viewport,
 * which is all the burst has to be.
 */
const MAX_LOAD_MORE_SKELETON_ROWS = 50;

const ESTIMATED_ROW_HEIGHT = {
  xsmall: 28,
  small: 32,
  medium: 40,
  large: 48,
  xlarge: 56,
} as const;

const ESTIMATED_HEADER_HEIGHT = {
  xsmall: 24,
  small: 28,
  medium: 32,
  large: 40,
  xlarge: 48,
} as const;

/**
 * The geometry a row as wide as the table keeps its content sticky in: section
 * captions, full-width rows and the empty or error message, and only when the
 * table has one. Reuses the adapter's measured scrollport, so they need no
 * width observer of their own.
 */
function spanningRowTokens(
  hasSpanningRow: boolean,
  viewportWidth: number | null | undefined,
  tableWidth: number | null,
) {
  if (!hasSpanningRow) return null;

  return {
    '$section-table-width': tableWidth != null ? `${tableWidth}px` : '100%',
    '$section-viewport-width':
      viewportWidth != null ? `${viewportWidth}px` : '100%',
  };
}

/**
 * How a load is presented. `line` and `overlay` keep the previous rows on
 * screen so a server page or a re-sort does not blank the table: `line` leaves
 * them as they are and sweeps a line under the header, `overlay` dims them
 * under a sweeping band. `skeleton` discards them; `none` leaves the visuals
 * entirely to the consumer and only sets `aria-busy`.
 */
function loadingView(
  isLoading: boolean,
  hasRows: boolean,
  indicator: CubeTableLoadingIndicator,
) {
  const shows = (value: CubeTableLoadingIndicator) =>
    isLoading && indicator === value;
  const isStale = shows('overlay') && hasRows;
  const showLoadingLine = shows('line');

  return {
    isStale,
    showLoadingLine,
    // Rows the user can still read while a load runs, so the status says so.
    isRefreshing: (isStale || showLoadingLine) && hasRows,
    showSkeleton: shows('skeleton') || (shows('overlay') && !hasRows),
    // Without rows there is nothing to say yet under `line` or `none`:
    // rendering the empty state would flash "No items" before the first
    // response.
    showBlank: !hasRows && (shows('none') || showLoadingLine),
  };
}

/**
 * The loading line's width: the header's visible width, so the sweep crosses
 * what is on screen, not the whole scroll width, and stops where columns that
 * end short stop. The scroller's gutter is not part of it.
 */
function loadingLineTokens(
  isShown: boolean,
  viewportWidth: number | null | undefined,
  tableWidth: number | null,
) {
  // Unmeasured, the line keeps the frame's width, the default in `styled.ts`.
  if (!isShown || viewportWidth == null) return null;

  const width =
    tableWidth == null ? viewportWidth : Math.min(viewportWidth, tableWidth);

  return { '$loading-line-width': `${width}px` };
}

/**
 * Whether the rows end above the frame or the footer, so neither closes the
 * grid under the last row: it keeps its separator and leaves the frame's
 * corners to the frame. A table with a bottom-pinned row is left as it is.
 */
function rowsEndAboveFrame(endsShortY: boolean, pinnedBottomCount: number) {
  return endsShortY && pinnedBottomCount === 0;
}

/**
 * Whether the columns end at least a pixel short of the scroller, so the last
 * one does not meet the frame: after a resize narrows a column, or when fixed
 * or capped widths add up to less than the frame. The trailing column's rule
 * and the frame corner both assume it does meet the frame.
 */
function endsShortOfViewport(
  viewportWidth: number | null | undefined,
  tableWidth: number | null,
) {
  return (
    viewportWidth != null &&
    tableWidth != null &&
    viewportWidth - tableWidth >= 1
  );
}

/**
 * The one place table DOM exists. Both `ItemTable` and `DataTable` resolve their
 * props into the shape above and hand it here, so the markup, the ARIA
 * bookkeeping and the tasty sub-element contract have a single implementation.
 */
export function TableView<T = any>(props: TableViewProps<T>) {
  const {
    qa,
    rows,
    rowKeys,
    sectionLayout,
    viewportWidth,
    fullWidthRows,
    mergedCellRuns,
    rowSpans,
    getRowKey,
    layout,
    columnHeaderPaths,
    onScrollerRef,
    apiRef,
    paging,
    rootRef,
    size = 'medium',
    shape = 'plain',
    rowSize,
    rowHeight,
    headerHeight,
    isHeaderWrapped = false,
    isHeaderHidden = false,
    isStriped = false,
    hasColumnDividers,
    isRowMoveAnimated = true,
    isHeaderSticky = true,
    isAutoHeight = false,
    isVirtualized = 'auto',
    virtualizeThreshold = 50,
    overscan = 20,
    isLoading = false,
    loadingIndicator = 'overlay',
    skeletonRowCount = 6,
    selection,
    selectionTooltip,
    overlay,
    rowMenu,
    rowContextMenu = false,
    onRowMenuAction,
    rowMenuTriggerProps,
    primaryRowAction,
    rowLink,
    onRowAction,
    onLoadMore,
    hasMore = false,
    isLoadingMore = false,
    loadedRows,
    loadMoreMargin,
    pinnedTopRows,
    pinnedBottomRows,
    cellSelection,
    isCellSelectable,
    cellMenu,
    onCellMenuAction,
    rowNumbers,
    rowIndexOffset = 0,
    totalRowCount,
    tree,
    isReorderable = false,
    dragState,
    dropState,
    collectionProps,
    isColumnReorderable = false,
    columnDragState,
    columnDropState,
    headCollectionProps,
    headRowRef,
    onColumnFocus,
    bodyRef,
    isResizable = false,
    onColumnResize,
    onColumnResizeEnd,
    onContentWidthsChange,
    contentWidthsSource,
    emptyLabel,
    noResultsLabel,
    error,
    isFiltered = false,
    sortMode = 'off',
    sort,
    sorts,
    onColumnSort,
    onColumnSortChange,
    columnContextMenu = true,
    onColumnMenuAction,
    columnMenuTriggerProps,
    columnMenuProps,
    getRowProps,
    headerPreset,
    contentPreset,
    toolbar,
    footer,
    ariaLabel,
    styles,
    headerStyles,
    headerCellStyles,
    bodyStyles,
    rowStyles,
    cellStyles,
    mods,
  } = props;

  const { columns } = layout;
  const hasTrailingSpace = endsShortOfViewport(
    viewportWidth,
    layout.totalWidth,
  );
  // Where a resize starts: each column's width as the first move freezes it,
  // the same `freezeColumnWidths` the adapters run. Started from the exact
  // width instead, the dragged column alone was rounded on its own, and a drag
  // that came back to where it started left the table a pixel off its frame.
  const resizeStartWidths = freezeColumnWidths(layout, {});
  useGlobalStyles(
    NATIVE_CELL_CONTROL_SELECTOR,
    rowLink ? NATIVE_CELL_CONTROL_STYLES : undefined,
  );
  const columnCount = columns.length;
  // Only the skeleton shows until they arrive, with no rows in it.
  const isAwaitingColumns = columnCount === 0 && isLoading;
  const headerGroupDepth = columns.reduce(
    (depth, column) =>
      Math.max(depth, columnHeaderPaths?.get(column.key)?.length ?? 0),
    0,
  );

  /**
   * `rowSize` resolved to the size scale, or `null` when it was not given.
   *
   * Both halves come from `SIZE_NAME_TO_KEY` rather than being written out
   * twice: the CSS keeps the token so it follows the scale, and the virtualizer
   * needs the number, and the two must not drift.
   */
  const rowSizeKey = rowSize ? SIZE_NAME_TO_KEY[rowSize] : null;
  // Only the trailing draggable column carries an `after` indicator; every other
  // gap is covered by the next column's `before` one.
  const lastDraggableKey = isColumnReorderable
    ? (getDraggableColumnKeys(columns, true).at(-1) ?? null)
    : null;

  // The element is held here as well as reported upwards: the virtualizer needs
  // it locally, and the adapter needs it to measure column widths.
  const { t } = useI18n();
  const toast = useToast();
  // Prefixes the ids that name header and tree cells (`tablePartId`).
  const tableId = useId();
  const dragCollectionId = rowDragCollectionId(tableId, isReorderable, tree);

  const [scrollerEl, setScrollerEl] = useState<HTMLDivElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const textSlotProps = useSlotProps({}, 'text');
  // DataTable's default t4 preset has the same single-line cell layout.
  // Consumer typography overrides need the complete intrinsic body layout.
  const {
    segments: bodyColumns,
    refreshAppearance,
    resetRange,
  } = useColumnWindow(
    layout,
    scrollerEl,
    isVirtualized !== false &&
      !isAutoHeight &&
      !bodyStyles &&
      !rowStyles &&
      !cellStyles &&
      Object.keys(textSlotProps).length === 0 &&
      (!contentPreset || contentPreset === 't4') &&
      canWindowColumns(columns, styles),
    tree?.columnKey,
  );
  // `bodyRef` is optional — only the drag-and-drop path supplies one — but the
  // move animation needs the `<tbody>` either way, so it keeps its own and both
  // are filled from one callback.
  const localBodyRef = useRef<HTMLTableSectionElement | null>(null);
  const handleBodyRef = useCallback(
    (element: HTMLTableSectionElement | null) => {
      localBodyRef.current = element;
      if (bodyRef) bodyRef.current = element;
    },
    [bodyRef],
  );
  const handleScrollerRef = useCallback(
    (element: HTMLDivElement | null) => {
      scrollerRef.current = element;
      setScrollerEl(element);
      onScrollerRef(element);
    },
    [onScrollerRef],
  );

  // Header rows count towards `aria-rowcount`, which must be document-absolute.
  const headerRowCount = isHeaderHidden ? 0 : headerGroupDepth + 1;

  /* ── the ARIA row index space ───────────────────────────────────────────
   * Four bands, in the order a screen reader walks them:
   *
   *   1                       the header row
   *   2 … 1+top               pinned top rows
   *   …                       the body, offset by the pages before this one
   *   after the whole body    pinned bottom rows
   *
   * Derived once here rather than at each of the four render sites, which is
   * how the body came to be numbered as though the pinned rows above it did
   * not exist while `aria-rowcount` counted them.
   * ─────────────────────────────────────────────────────────────────────── */
  const pinnedTopCount = pinnedTopRows?.length ?? 0;
  const pinnedBottomCount = pinnedBottomRows?.length ?? 0;
  const scrollability = useScrollability(scrollerEl);
  const hasBottomSpace = rowsEndAboveFrame(
    scrollability.endsShortY,
    pinnedBottomCount,
  );
  // The whole result, not this page. `rows.length` is the honest fallback when
  // the adapter does not know a total.
  const bodyRowCount =
    sectionLayout?.rowCount ??
    Math.max(totalRowCount ?? rows.length, rowIndexOffset + rows.length);

  /** 1-based `aria-rowindex` for the i-th body row of the current page. */
  const bodyRowIndex = (rowIndex: number) =>
    headerRowCount +
    pinnedTopCount +
    (sectionLayout?.rowIndices[rowIndex] ?? rowIndexOffset + rowIndex) +
    1;
  const bodyRowKey = (row: T, rowIndex: number) =>
    rowKeys?.[rowIndex] ?? getRowKey(row, rowIndex);
  const isDropTargetRow = (rowKey: Key, pinnedEdge?: 'top' | 'bottom') =>
    isRowDropTarget(isReorderable, dropState, rowKey, pinnedEdge);
  /** 1-based `aria-rowindex` for the i-th pinned row at `edge`. */
  const pinnedRowIndex = (index: number, edge: 'top' | 'bottom') =>
    edge === 'top'
      ? headerRowCount + index + 1
      : headerRowCount + pinnedTopCount + bodyRowCount + index + 1;

  /**
   * Per-column tints.
   *
   * The colour maths is `getColorTheme`'s, cached globally by a hash of its
   * config; `buildColumnTints` only maps columns onto `data-tint` slots and the
   * state maps that read them. `getColorTheme` rather than `useColorTheme` here
   * because the number of tinted columns is data-dependent and a hook cannot be
   * called in a loop — registration happens in `ColumnTintRegistrar` below, one
   * component per distinct theme, which is a legal fixed hook count each.
   */
  const paletteVersion = usePaletteVersion();
  const tints = useMemo(
    () => buildColumnTints(columns, { resolveTheme: getColorTheme }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-derive on a re-seed
    [columns, paletteVersion],
  );

  /**
   * Layers, later ones winning, merged as tasty merges an element's `styles`:
   * a sub-element merges key by key, so the consumer's `styles.HeaderCell`
   * survives the adapter's `headerPreset` instead of being replaced by it. The
   * adapters' default presets sit under `styles`; the dedicated props and the
   * column tints sit over it.
   */
  const mergedStyles = useMemo(
    () =>
      mergeStyleLayers(
        // A table normally fills its flex pane. `min-height: 0` lets the
        // scroller become smaller than its contents instead of forcing that
        // pane taller.
        { height: 'min 0', flexGrow: 1, flexShrink: 1 },
        // oxlint-disable-next-line tasty/no-runtime-styles-mutation -- forwards the adapter's default `contentPreset` to `Table`, under `styles`
        contentPreset ? { Table: { preset: contentPreset } } : null,
        headerPreset
          ? {
              // oxlint-disable-next-line tasty/no-runtime-styles-mutation -- forwards the adapter's default `headerPreset`, under `styles`
              HeaderCell: { preset: headerPreset },
              // oxlint-disable-next-line tasty/no-runtime-styles-mutation -- as above, for the group headers
              HeaderGroupCell: { preset: headerPreset },
            }
          : null,
        styles,
        // Auto-height is a layout mode rather than a styling suggestion: its
        // rows determine the frame even when a wrapper supplied fixed sizing.
        isAutoHeight ? { height: 'min 0', flexGrow: 0, flexShrink: 0 } : null,
        // oxlint-disable-next-line tasty/no-runtime-styles-mutation -- forwards the consumer's `headerStyles` to `HeadRow`
        headerStyles ? { HeadRow: headerStyles } : null,
        // oxlint-disable-next-line tasty/no-runtime-styles-mutation -- the column tints' state maps, derived from `columns`
        tints.headerCellStyles ? { HeaderCell: tints.headerCellStyles } : null,
        // Over the tint, so a `headerCellStyles` that sets `#cell-base`
        // outright still wins over it.
        headerCellStyles
          ? {
              // oxlint-disable-next-line tasty/no-runtime-styles-mutation -- forwards the consumer's `headerCellStyles` to `HeaderCell`
              HeaderCell: headerCellStyles,
              // oxlint-disable-next-line tasty/no-runtime-styles-mutation -- and to `HeaderGroupCell`
              HeaderGroupCell: headerCellStyles,
            }
          : null,
        // oxlint-disable-next-line tasty/no-runtime-styles-mutation -- forwards the consumer's `bodyStyles` to `Body`
        bodyStyles ? { Body: bodyStyles } : null,
        // oxlint-disable-next-line tasty/no-runtime-styles-mutation -- forwards the consumer's `rowStyles` to `Row`
        rowStyles ? { Row: rowStyles } : null,
        // oxlint-disable-next-line tasty/no-runtime-styles-mutation -- the column tints' state maps, derived from `columns`
        tints.cellStyles ? { Cell: tints.cellStyles } : null,
        // oxlint-disable-next-line tasty/no-runtime-styles-mutation -- forwards the consumer's `cellStyles` to `Cell`, over the tint
        cellStyles ? { Cell: cellStyles } : null,
        // `rowHeight` first — an exact px answer beats a named step.
        rowHeight != null
          ? // oxlint-disable-next-line tasty/no-runtime-styles-mutation -- forwards the consumer's `rowHeight`
            { '$row-height': `${rowHeight}px` }
          : rowSizeKey
            ? // oxlint-disable-next-line tasty/no-runtime-styles-mutation -- forwards the consumer's `size`
              { '$row-height': `$size-${rowSizeKey.toLowerCase()}` }
            : null,
        headerHeight != null
          ? // oxlint-disable-next-line tasty/no-runtime-styles-mutation -- forwards the consumer's `headerHeight`
            { '$header-height': `${headerHeight}px` }
          : null,
      ),
    [
      styles,
      isAutoHeight,
      headerStyles,
      headerCellStyles,
      headerPreset,
      contentPreset,
      bodyStyles,
      rowStyles,
      cellStyles,
      rowSizeKey,
      rowHeight,
      headerHeight,
      tints,
    ],
  );

  /**
   * Whether a cell is inside the current range. For events: a row takes its
   * part of the range as `selectedColumns`.
   *
   * Pinned rows take part: they sit in the range's row order at the position
   * they occupy on screen, so a selection down a column of figures reaches its
   * total instead of leaving it to be copied separately. (ag-grid excludes
   * pinned rows outright; this is a deliberate departure.)
   */
  function isCellSelected(rowKey: Key, columnKey: string) {
    if (!cellSelection?.isEnabled) return false;

    return cellSelection.isSelected(rowKey, columnKey);
  }

  // The cell a touch went down on, selected on its click unless it scrolls.
  const tapCellRef = useRef<{ rowKey: Key; columnKey: string } | null>(null);
  // The cell a click went down on while it was already the selection.
  const pressedCellRef = useRef<{ rowKey: Key; columnKey: string } | null>(
    null,
  );

  /** Whether the cell is the whole selection: one selected cell, this one. */
  function isSoleSelectedCell(rowKey: Key, columnKey: string) {
    return cellSelection?.cellCount === 1 && isCellSelected(rowKey, columnKey);
  }

  /**
   * Focus after a press. The range's keyboard affordances (the arrows, Escape
   * to clear, ⌘/Ctrl+C to copy) are handled on the scroller, so focus has to
   * land inside it: on the pressed cell when it is in the keyboard order, on
   * the scroller itself otherwise.
   *
   * The press selects, so it names the cell's own column, also where a wide cell
   * was reached through one it covers: the keys go on from there.
   */
  function focusPressedCell(cell: HTMLElement, rowKey: Key, columnKey: string) {
    if (cellNav.isEnabled) {
      cell.focus({ preventScroll: true });
      cellNav.activate(rowKey, columnKey);
    } else scrollerRef.current?.focus({ preventScroll: true });
  }

  /**
   * Press and drag for the range.
   *
   * `pointerdown` rather than `click`: the range has to start before the drag
   * does, and a click only lands after the button comes back up — by which time
   * the gesture is over. `pointerenter` grows it while the button is held, which
   * is the same shape ag-grid's `onCellMouseOver` gives the Cloud grids. A
   * touch is the exception: it selects on the tap, so a scroll that starts on
   * a cell selects nothing.
   */
  function handleCellPointerDown(
    event: ReactPointerEvent<HTMLElement>,
    rowKey: Key,
    columnKey: string,
  ) {
    if (!cellSelection) return;

    clearPressedCells();
    // A secondary click keeps whatever is selected, so a context menu can
    // act on the range the user has already built: a right-click, and
    // Ctrl+click on a Mac.
    if (event.button !== 0 || (event.ctrlKey && isMac())) return;

    // A touch selects on the tap instead, once it is known not to be a
    // scroll: a scroll cancels the touch, and no click follows.
    if (event.pointerType === 'touch') {
      tapCellRef.current = { rowKey, columnKey };

      return;
    }

    // A plain click on the cell that is already the selection opens its
    // menu once the click lands.
    if (
      !event.shiftKey &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey &&
      isSoleSelectedCell(rowKey, columnKey)
    ) {
      pressedCellRef.current = { rowKey, columnKey };
    }

    if (event.shiftKey) {
      // Otherwise the browser paints a text selection from the anchor to
      // here, on top of the cell range.
      event.preventDefault();
      cellSelection.extendTo(rowKey, columnKey);
    } else {
      cellSelection.select(rowKey, columnKey);
    }

    focusPressedCell(event.currentTarget, rowKey, columnKey);

    cellSelection.isDraggingRef.current = true;
    setIsRangeDragging(true);
  }

  function clearPressedCells() {
    tapCellRef.current = null;
    pressedCellRef.current = null;
  }

  function handleCellClick(
    event: ReactMouseEvent<HTMLElement>,
    ctx: CubeTableCellContext<T>,
    rowKey: Key,
  ) {
    const { columnKey } = ctx;
    const isThisCell = (cell: { rowKey: Key; columnKey: string } | null) =>
      cell?.rowKey === rowKey && cell.columnKey === columnKey;
    const isTap = isThisCell(tapCellRef.current);
    const isPressed = isThisCell(pressedCellRef.current);

    clearPressedCells();
    if (isPressed) {
      openCellMenuFromPointer(event, ctx, rowKey);

      return;
    }
    if (!cellSelection || !isTap) return;

    // A tap on the cell that is already the selection opens its menu, as
    // a click does.
    if (
      !event.shiftKey &&
      isSoleSelectedCell(rowKey, columnKey) &&
      openCellMenuFromPointer(event, ctx, rowKey)
    ) {
      return;
    }

    // Shift with a hardware keyboard grows the range, as on a click.
    if (event.shiftKey) cellSelection.extendTo(rowKey, columnKey);
    else cellSelection.select(rowKey, columnKey);
    focusPressedCell(event.currentTarget, rowKey, columnKey);
  }

  function handleCellPointerEnter(
    event: ReactPointerEvent<HTMLElement>,
    rowKey: Key,
    columnKey: string,
  ) {
    if (!cellSelection?.isDraggingRef.current) return;

    cellSelection.extendTo(rowKey, columnKey);
    // Focus follows the range's far corner, as on a shift-click, so
    // `Shift` and an arrow grow the range from there.
    if (cellSelection.mode === 'range')
      focusPressedCell(event.currentTarget, rowKey, columnKey);
  }

  /**
   * Which of the frame's corners the row's outer cells sit in, if any.
   *
   * Only the two bottom ones, and only when the card's rounded edge is what the
   * row actually meets — a footer below it means the row ends against a straight
   * line instead. Without this a selected cell in that row has its ring sliced
   * off at 45° by the frame's radius, which reads as a rendering fault rather
   * than as a corner.
   *
   * Decided here rather than in CSS: the renderer already knows about the
   * footer, the shape and the pinned rows, and expressing
   * `card × no-footer × visually-last-row × outer-column` as a state map is how
   * a border map turns into a combinatorial one.
   */
  function rowCorners(
    rowIndex: number,
    pinnedEdge?: 'top' | 'bottom',
  ): TableRowState<T>['corners'] {
    if (shape !== 'card' || footer != null || hasBottomSpace) return undefined;

    const isVisualLastRow =
      pinnedEdge === 'bottom'
        ? rowIndex === pinnedBottomCount - 1
        : pinnedEdge == null &&
          rowIndex === rows.length - 1 &&
          pinnedBottomCount === 0;

    if (!isVisualLastRow) return undefined;

    // Columns that end short of the frame leave the last cell inside it.
    return hasTrailingSpace ? 'start' : 'both';
  }

  /**
   * A full-span row of state content. `isBlank` hides the row from assistive
   * tech: while a load has no rows yet, a non-breaking space holds a one-line
   * empty state's room, so the table neither collapses to its header nor
   * mounts the consumer's label before it applies.
   */
  function renderStateRow(content: ReactNode, isBlank = false) {
    return (
      <tr
        data-element="Row"
        role="row"
        aria-rowindex={headerRowCount + 1}
        aria-hidden={isBlank || undefined}
      >
        <td
          data-element="StateCell"
          data-state=""
          role="gridcell"
          colSpan={Math.max(columnCount, 1)}
          aria-colindex={1}
        >
          <div data-element="StateContent">{content}</div>
        </td>
      </tr>
    );
  }

  function renderSkeletonCell(column: CubeResolvedColumn<T>) {
    return (
      <td
        key={`column-cell:${column.key}`}
        data-element="Cell"
        data-pin={column.pin}
        data-pin-edge={column.isPinEdge ? '' : undefined}
        data-align={column.align}
        role="gridcell"
        aria-colindex={column.ariaColIndex}
        // oxlint-disable-next-line tasty/no-style-prop -- a native cell styled by `TableElement`; carries its column's measured pin offset
        style={pinStyle(column)}
      >
        {/* The row is `aria-busy`, which already says it is loading. */}
        <PlaceholderGroupContext.Provider value>
          <Placeholder />
        </PlaceholderGroupContext.Provider>
      </td>
    );
  }

  function renderSkeletonRows(
    count = skeletonRowCount,
    keyPrefix = 'skeleton',
  ) {
    return Array.from({ length: count }, (_, rowIndex) => (
      <tr
        key={`${keyPrefix}-${rowIndex}`}
        data-element="Row"
        data-placeholder=""
        role="row"
        aria-rowindex={bodyRowIndex(rowIndex)}
        aria-busy="true"
      >
        {bodyColumns.map((segment) =>
          segment.column
            ? renderSkeletonCell(segment.column)
            : renderColumnSpacer(segment.key, segment.span),
        )}
      </tr>
    ));
  }

  function renderSelectionHeaderCell(
    column: CubeResolvedColumn<T>,
    rowSpan = 1,
  ) {
    return (
      <th
        key={column.key}
        data-element="HeaderCell"
        data-key={column.key}
        data-kind="selection"
        data-pin={column.pin}
        data-pin-edge={column.isPinEdge ? '' : undefined}
        data-last-column={lastColumnFlag(column, columnCount)}
        role="columnheader"
        scope="col"
        rowSpan={rowSpan > 1 ? rowSpan : undefined}
        tabIndex={-1}
        aria-colindex={column.ariaColIndex}
        // oxlint-disable-next-line tasty/no-style-prop -- a native cell styled by `TableElement`; carries its column's measured pin offset
        style={pinStyle(column)}
      >
        {selection && selection.selectionMode === 'multiple' ? (
          <div data-element="SelectionBox">
            <Checkbox
              isBare
              styles={SELECTION_CHECKBOX_STYLES}
              aria-label={
                selection.selectAllState === 'all'
                  ? t('itemTable.deselectAll', 'Deselect all')
                  : t('itemTable.selectAll', 'Select all')
              }
              isSelected={selection.selectAllState === 'all'}
              isIndeterminate={selection.selectAllState === 'some'}
              // It picks rows, so a read-only form around the table doesn't
              // lock it.
              isReadOnly={false}
              onChange={selection.toggleSelectAll}
            />
          </div>
        ) : null}
      </th>
    );
  }

  function renderHeaderCell(column: CubeResolvedColumn<T>, rowSpan = 1) {
    if (column.key === SELECTION_COLUMN_KEY) {
      return renderSelectionHeaderCell(column, rowSpan);
    }

    if (column.key === ROW_NUMBER_COLUMN_KEY) {
      // Deliberately unnamed: the numbers are a reading aid, not data, and a
      // column header would invite sorting by them.
      return (
        <th
          key={column.key}
          data-element="HeaderCell"
          data-key={column.key}
          data-kind="row-number"
          data-pin={column.pin}
          data-pin-edge={column.isPinEdge ? '' : undefined}
          data-last-column={lastColumnFlag(column, columnCount)}
          role="columnheader"
          scope="col"
          rowSpan={rowSpan > 1 ? rowSpan : undefined}
          tabIndex={-1}
          aria-colindex={column.ariaColIndex}
          // oxlint-disable-next-line tasty/no-style-prop -- a native cell styled by `TableElement`; carries its column's measured pin offset
          style={pinStyle(column)}
        />
      );
    }

    if (column.key === ROW_MENU_COLUMN_KEY) {
      // An empty header keeps the column in the ARIA geometry without
      // announcing a name for a column that holds no data.
      return (
        <th
          key={column.key}
          data-element="HeaderCell"
          data-key={column.key}
          data-kind="actions"
          data-pin={column.pin}
          data-pin-edge={column.isPinEdge ? '' : undefined}
          data-last-column={lastColumnFlag(column, columnCount)}
          role="columnheader"
          scope="col"
          rowSpan={rowSpan > 1 ? rowSpan : undefined}
          tabIndex={-1}
          aria-colindex={column.ariaColIndex}
          // oxlint-disable-next-line tasty/no-style-prop -- a native cell styled by `TableElement`; carries its column's measured pin offset
          style={pinStyle(column)}
        />
      );
    }

    return renderColumnHeaderCell(column, rowSpan);
  }

  /** A data column's header cell: its sort, menu, resize handle and drag. */
  function renderColumnHeaderCell(
    column: CubeResolvedColumn<T>,
    rowSpan: number,
  ) {
    const header = column.header;
    const sortState = resolveColumnSort(column, sortMode, sorts, sort);
    const { activeSort, isSorted, isSortable } = sortState;

    // A structural column has no content to make room for, and resizing needs
    // somewhere to write the result.
    const canResize =
      !column.isStructural &&
      (column.isResizable ?? isResizable) &&
      onColumnResize != null &&
      onColumnResizeEnd != null;

    const menuItems = columnMenu.resolveColumnMenu(column);
    const hasMenu = menuItems != null;

    // The header is named by its title alone. Named by its content, it would
    // take in the resizer ("Orders Resize column", Chrome's "Orders 150") and
    // the menu trigger, which name their column by this id instead.
    const titleId =
      header?.render || column.title != null
        ? tablePartId(tableId, 'title', column.key)
        : undefined;
    const descriptionId =
      !header?.render && header?.description != null
        ? tablePartId(tableId, 'description', column.key)
        : undefined;

    const content = renderColumnHeaderContent(
      column,
      sortState,
      columnMenu.renderColumnMenuTrigger(
        column,
        menuItems,
        sortState,
        tablePartId(tableId, 'menu', column.key),
        titleId,
      ),
      titleId,
      descriptionId,
    );

    const isDraggable = isColumnDraggable(column, isColumnReorderable);
    const isHeaderControl = isSortable || hasMenu || isDraggable;
    const navProps = cellNav.headerCellProps(column.key);

    return (
      <TableHeaderCell
        key={column.key}
        columnKey={column.key}
        // Enter belongs to the sort when there is one, so React Aria re-gates
        // its own Enter capture behind Alt.
        hasAction={isSortable}
        isLastDraggable={isDraggable && column.key === lastDraggableKey}
        dragState={isDraggable ? columnDragState : undefined}
        dropState={isDraggable ? columnDropState : undefined}
        cellProps={{
          'data-element': 'HeaderCell',
          'data-key': column.key,
          'data-pin': column.pin,
          'data-pin-edge': column.isPinEdge ? '' : undefined,
          'data-align': column.align,
          'data-sortable': isSortable ? '' : undefined,
          'data-resizable': canResize ? '' : undefined,
          'data-last-column': lastColumnFlag(column, columnCount),
          'data-sorted': isSorted ? '' : undefined,
          'data-menu-open':
            columnMenu.openMenuColumnKey === column.key ? '' : undefined,
          'data-tint': tintSlot(tints, column.key, 'header'),
          role: 'columnheader',
          scope: 'col',
          rowSpan: rowSpan > 1 ? rowSpan : undefined,
          // With cell navigation the header row joins the grid's one roving
          // tab stop. Without it, a sortable header is a control, so it takes
          // a tab stop — and so does one carrying a menu (Shift+F10 needs
          // somewhere to land) or one that can be moved with Alt+Arrow. Any
          // other header takes focus from a click only, and says so, so an
          // `InfoBadge` in it keeps its own tab stop. It keeps the `-1`: axe
          // counts it as the scroller's focusable content.
          tabIndex: navProps?.tabIndex ?? (isHeaderControl ? 0 : -1),
          'data-click-focus': navProps || isHeaderControl ? undefined : '',
          'aria-colindex': column.ariaColIndex,
          'aria-labelledby': titleId,
          'aria-describedby': descriptionId,
          'aria-sort': activeSort ? ARIA_SORT[activeSort.direction] : undefined,
          'aria-haspopup': hasMenu ? 'menu' : undefined,
          // A native header cell: TableElement styles it through sub-element
          // selectors, so its measured pin offset has no Tasty element to carry it.
          style: pinStyle(column),
          ...mergeProps(
            columnHeaderHandlers(column, sortState, hasMenu, isDraggable),
            navProps ? { onFocus: navProps.onFocus } : undefined,
          ),
        }}
      >
        {content}
        {canResize ? (
          <ColumnResizer<T>
            column={column}
            id={tablePartId(tableId, 'resizer', column.key)}
            label={t('itemTable.resizeColumn', 'Resize column')}
            labelledBy={titleId}
            startWidth={resizeStartWidths[column.key]}
            onResize={onColumnResize!}
            onResizeEnd={onColumnResizeEnd!}
            // Under cell navigation, Tab reaches the handle from its own active
            // header cell only, so the grid stays one stop in the Tab order.
            tabIndex={navProps && navProps.tabIndex !== 0 ? -1 : 0}
          />
        ) : null}
      </TableHeaderCell>
    );
  }

  /**
   * A data column's header as a control: a press or Enter/Space sorts it, a
   * right-click or Shift+F10 opens its menu, and focus feeds Alt+Arrow
   * reordering.
   */
  function columnHeaderHandlers(
    column: CubeResolvedColumn<T>,
    sortState: ColumnSortState,
    hasMenu: boolean,
    isDraggable: boolean,
  ) {
    const { isSortable } = sortState;

    return {
      // React Aria's Alt+Arrow reorder reads `focusedKey`, and nothing else
      // sets it — `useDroppableCollection` only ever reads it.
      onFocus: isColumnReorderable
        ? () => onColumnFocus?.(isDraggable ? column.key : null)
        : undefined,
      onClick: isSortable ? () => onColumnSort?.(column.key) : undefined,
      // Both `true` and `'context-only'` answer to a right-click, and
      // `false` already made `hasMenu` false in `resolveColumnMenu`.
      onContextMenu: hasMenu
        ? (event: ReactMouseEvent) =>
            columnMenu.openColumnContextMenu(column, sortState, event)
        : undefined,
      // ...and to a touch long press, through `bindTouchContextMenu`.
      [CONTEXT_MENU_TARGET_ATTRIBUTE]: hasMenu ? '' : undefined,
      onKeyDown:
        isSortable || hasMenu
          ? (event: ReactKeyboardEvent) => {
              // Shift+F10 and the Menu key are the standard keyboard route to
              // a context menu, and the only route to this one — the trigger
              // is not a tab stop.
              if (isMenuKey(event) && hasMenu) {
                takeMenuKey(event);
                columnMenu.openColumnMenuFromKeyboard(column, sortState, event);

                return;
              }

              if (!isSortable) return;
              if (event.key !== 'Enter' && event.key !== ' ') return;
              // Space would scroll the grid otherwise.
              event.preventDefault();
              onColumnSort?.(column.key);
            }
          : undefined,
    };
  }

  /**
   * A pinned row — a total or subtotal.
   *
   * Rendered in a `<tbody>` of its edge's own rather than in `<thead>`/
   * `<tfoot>` so it keeps the body's own row and cell styling: the
   * sub-element chains are anchored to `Body`, and a row in the head would
   * match none of them. The `<tbody>` sticks, so the rows of one edge stack;
   * the row's own `data-pinned` carries its paint.
   */
  function renderPinnedRow(row: T, index: number, edge: 'top' | 'bottom') {
    // The consumer's own key, not a positional one: a cell range spans pinned
    // and scrolling rows alike, so both have to answer to the same identity.
    const rowKey = getRowKey(row, index);

    return (
      <tr
        key={`pinned-${edge}-${rowKey}`}
        data-element="Row"
        data-pinned={edge}
        role="row"
        aria-rowindex={pinnedRowIndex(index, edge)}
      >
        <TableRowCells<T>
          {...rowState(row, index, rowKey, edge)}
          settings={rowSettings}
          handlers={rowHandlers}
          pinnedEdge={edge}
        />
      </tr>
    );
  }

  /** One edge's pinned rows, in the `<tbody>` that sticks to that edge. */
  function renderPinnedGroup(
    pinnedRows: readonly T[] | undefined,
    edge: 'top' | 'bottom',
  ) {
    if (!pinnedRows?.length) return null;

    return (
      <tbody data-element="Body" data-pinned={edge}>
        {pinnedRows.map((row, index) => renderPinnedRow(row, index, edge))}
      </tbody>
    );
  }

  /**
   * What a row, body or pinned, shows of the table's state: one value for each
   * question it asks. A row renders when one of them changes, and only then.
   */
  function rowState(
    row: T,
    rowIndex: number,
    rowKey: Key,
    pinnedEdge?: 'top' | 'bottom',
  ): TableRowState<T> {
    const isBody = pinnedEdge == null;
    const rangeKey = selectionRowKey(
      isBody ? 'body' : pinnedEdge === 'top' ? 'pinnedTop' : 'pinnedBottom',
      rowKey,
    );
    const treeEntry = isBody ? tree?.entries[rowIndex] : undefined;
    const activeCell = cellNav.mountedTabStop;
    const spans = isBody ? rowSpans?.at(rowIndex) : undefined;

    return {
      row,
      rowKey,
      rowIndex,
      isLastRow: isBody && rowIndex === rows.length - 1,
      isFullWidth: isBody && !!fullWidthRows?.has(rowIndex),
      rowNumber: isBody ? rowNumbers?.[rowIndex] : undefined,
      merges: isBody ? rowMerges(mergedCellRuns, rowIndex) : undefined,
      spans: spans && JSON.stringify(spans),
      corners: rowCorners(rowIndex, pinnedEdge),
      isSelected: selection?.isSelected(rowKey) ?? false,
      isIndeterminate: selection?.isIndeterminate(rowKey) ?? false,
      isDisabled: selection?.isRowDisabled(rowKey) ?? false,
      canSelect: selection?.canSelect(rowKey) ?? false,
      isDropTarget: isDropTargetRow(rowKey, pinnedEdge),
      holdsTabStop: isBody && tabStopRow?.key === rowKey,
      selectedColumns: cellSelection?.selectedColumnsOf(rangeKey),
      activeColumnKey:
        activeCell?.rowKey === rangeKey
          ? (activeCell.columnKey ?? undefined)
          : undefined,
      treeEntry,
      isExpanded: !!treeEntry && tree!.state.expandedKeys.has(treeEntry.key),
    };
  }

  function renderRow(row: T, rowIndex: number, virtualIndex?: number) {
    const rowKey = bodyRowKey(row, rowIndex);
    const activeCell = cellNav.mountedTabStop;

    return (
      <TableBodyRow<T>
        key={`record:${String(rowKey)}`}
        {...rowState(row, rowIndex, rowKey)}
        settings={rowSettings}
        handlers={rowHandlers}
        ariaRowIndex={bodyRowIndex(rowIndex)}
        virtualIndex={virtualIndex}
        measureRef={
          virtualIndex != null ? virtualizer.measureElement : undefined
        }
        isActiveTreeRow={
          activeCell?.rowKey === rowKey && activeCell.columnKey == null
        }
        dragState={isReorderable ? dragState : undefined}
        treeState={tree?.state}
        treeNode={tree?.state.collection.getItem(rowKey) ?? undefined}
      />
    );
  }

  function renderSpacerRow(
    height: number,
    position: 'top' | 'bottom' | 'gap',
    key?: string,
  ) {
    if (height <= 0) return null;

    return (
      <tr
        key={key}
        data-element="SpacerRow"
        aria-hidden="true"
        data-spacer={position}
      >
        <td
          data-element="SpacerCell"
          colSpan={Math.max(columnCount, 1)}
          // oxlint-disable-next-line tasty/no-style-prop -- a native spacer cell, with no Tasty element to carry a token; its height stands in for the rows outside the virtualizer's window
          style={{ height }}
        />
      </tr>
    );
  }

  /**
   * A row, preceded by the line showing a drop above it — and followed by one
   * for the very last row, which has nothing after it to carry a "before".
   *
   * The indicators render nothing unless a drag is in flight, so a table that
   * is merely *capable* of dragging keeps its ordinary structure.
   */
  function withDropIndicators(row: T, index: number, virtualIndex?: number) {
    const rowKey = bodyRowKey(row, index);
    const rowNode = renderRow(row, index, virtualIndex);

    if (!isReorderable || !dropState) return rowNode;

    return (
      <Fragment key={`row-${String(rowKey)}`}>
        <TableRowDropIndicator
          rowKey={rowKey}
          dropPosition="before"
          dropState={dropState}
          columnCount={columnCount}
        />
        {rowNode}
        {index === rows.length - 1 ? (
          <TableRowDropIndicator
            rowKey={rowKey}
            dropPosition="after"
            dropState={dropState}
            columnCount={columnCount}
          />
        ) : null}
      </Fragment>
    );
  }

  const hasRows = rows.length > 0;

  const { isStale, showLoadingLine, isRefreshing, showSkeleton, showBlank } =
    loadingView(isLoading, hasRows, loadingIndicator);
  // The error, the skeleton or the blank stands in for the rows. One condition
  // for the renderer and keyboard navigation, so the two cannot disagree.
  const isBodyReplaced = error != null || showSkeleton || showBlank;

  const shouldVirtualize =
    !isAutoHeight &&
    hasRows &&
    error == null &&
    (isVirtualized === true ||
      (isVirtualized === 'auto' && rows.length > virtualizeThreshold));

  // The retained key callback maps physical items to records. Rebuilding this
  // mapping during a scroll would invalidate the virtualizer's size cache.
  const bodyItems = useMemo(
    () =>
      sectionLayout
        ? buildTableBodyItems(rows.length, sectionLayout)
        : undefined,
    [rows.length, sectionLayout],
  );

  // TanStack invalidates every cached position when this callback changes.
  // Keep its wiring stable during scroll renders, including without Compiler.
  const getItemKey = useCallback(
    (index: number) => {
      const item = bodyItems?.items[index];
      if (item?.kind === 'section')
        return `section:${typeof item.section.key}:${item.section.key}`;
      const rowIndex = item?.rowIndex ?? index;
      const key = String(
        rowKeys?.[rowIndex] ?? getRowKey(rows[rowIndex], rowIndex),
      );
      return bodyItems ? `record:${key}` : key;
    },
    [rows, rowKeys, getRowKey, bodyItems],
  );

  // `getScrollElement` is read from a ref, not the state value: the virtualizer
  // consults it from a layout effect, and a closure over state can still hold
  // the `null` from the first render.
  const estimatedRowHeight =
    (rowHeight ??
      (rowSizeKey
        ? SIZES[rowSizeKey]
        : ESTIMATED_ROW_HEIGHT[size ?? 'medium'])) + 1;
  const estimatedSectionHeight =
    (headerHeight ?? ESTIMATED_HEADER_HEIGHT[size]) + 1;
  // The row a drag picked up, as of this render: React Aria clears the drag's
  // keys before it puts focus back on that row, and the focus capture reads it
  // from here.
  const draggedKey: Key | null | undefined = dragState?.draggedKey;
  const draggedItems = draggedItemIndexes(
    draggedKey,
    rowIndexForKey,
    bodyItems?.recordIndices,
  );
  const virtualizer = useVirtualizer({
    count: shouldVirtualize ? (bodyItems?.items.length ?? rows.length) : 0,
    getScrollElement: () => scrollerRef.current,
    getItemKey,
    estimateSize: (index) =>
      bodyItems?.items[index]?.kind === 'section'
        ? estimatedSectionHeight
        : estimatedRowHeight,
    measureElement: (element) => element.getBoundingClientRect().height,
    // Rows beyond each viewport edge. Higher than a list's, because a fast
    // flick outruns React's re-render and the gap shows as blank rows — and a
    // table row is one element, not one per column, so the extra ones are
    // cheap.
    overscan,
    rangeExtractor: (range) => rangeWithRows(range, draggedItems),
  });
  const virtualItems = shouldVirtualize ? virtualizer.getVirtualItems() : [];

  // Keyboard cell navigation: the grid pattern's roving tab stop, while cell
  // selection is on or a cell menu needs a keyboard path. In a tree, each body
  // row is a position before its cells, and the keys pressed on a row stay
  // `TreeGridTable`'s.
  const cellNav = useCellNavigation<T>({
    cellSelection,
    rowSpans,
    hasCellMenu: cellMenu != null,
    isTree: tree != null,
    layout,
    hasHeader: !isHeaderHidden,
    isHeaderSticky,
    pinnedTopCount,
    pinnedBottomCount,
    isBodyReplaced,
    virtualizer,
    virtualItems,
    isVirtualized: shouldVirtualize,
    recordIndices: bodyItems?.recordIndices,
    columnSegments: bodyColumns,
    resetColumnRange: resetRange,
    scrollerRef,
    bodyRef: localBodyRef,
    apiRef,
    paging,
    viewportWidth,
  });

  // Key identity no longer resets estimates on every render. Size changes do.
  useLayoutEffect(() => {
    virtualizer.measure();
    // Rebuild positions before remeasurement compares old and new row sizes.
    virtualizer.getTotalSize();
    localBodyRef.current
      ?.querySelectorAll<HTMLTableRowElement>('tr[data-index]')
      .forEach((element) => virtualizer.measureElement(element));
  }, [estimatedRowHeight, estimatedSectionHeight, virtualizer]);
  useTableTooltipRefresh(
    scrollerEl,
    virtualizer.isScrolling,
    refreshAppearance,
    resetRange,
  );
  useContentWidths({
    bodyRef: localBodyRef,
    columns,
    source: contentWidthsSource,
    pinnedTopRows,
    pinnedBottomRows,
    isHeaderWrapped,
    totalWidth: layout.totalWidth,
    showSkeleton,
    isVirtualized: shouldVirtualize,
    virtualRowCount: virtualItems.length,
    onChange: onContentWidthsChange,
  });
  const [headEl, setHeadEl] = useState<HTMLTableSectionElement | null>(null);
  // Pinned-top rows stick under the whole header, and the loading line runs
  // along its bottom edge: both need a grouped or wrapped header's height.
  const headHeightToken = useHeadHeightToken(
    headEl,
    pinnedTopCount > 0 || showLoadingLine,
    isHeaderHidden,
  );

  // A tree's row keys move React Aria's focused row, which is brought on
  // screen here unless cell navigation, which focuses tree rows itself, is
  // on. Only a new focused row is, and again until it is in place, so a render
  // for anything else, or a scroll of the user's, never pulls the table back.
  const focusedTreeKey = tree?.state.selectionManager.focusedKey ?? null;
  const isTreeNavigated = cellNav.treeRows != null;
  const revealedTreeKey = useRef<Key | null>(null);
  const settlingTreeRow = useRef<SettlingOffsets | null>(null);
  const revealTreeKey = (key: Key) =>
    revealTreeRow(key, {
      entries: tree?.entries ?? [],
      virtualizer: shouldVirtualize ? virtualizer : null,
      body: localBodyRef.current,
      scroller: scrollerRef.current,
      isHeaderSticky,
    });
  useEffect(() => {
    const isInPlace = !settlingTreeRow.current?.includes(
      virtualizer.scrollOffset,
    );

    settlingTreeRow.current = null;

    if (focusedTreeKey === revealedTreeKey.current && isInPlace) return;
    revealedTreeKey.current = focusedTreeKey;

    if (focusedTreeKey != null && !isTreeNavigated) {
      settlingTreeRow.current = revealTreeKey(focusedTreeKey);
    }
  });
  // The row that holds the tree's tab stop can be outside the virtual window.
  const isFocusedTreeRowMounted =
    focusedTreeKey != null &&
    (!shouldVirtualize ||
      virtualItems.some(
        (item) => tree?.entries[item.index]?.key === focusedTreeKey,
      ));

  /**
   * Roving tabindex over the rows, so a reorderable table can be operated from
   * the keyboard at all.
   *
   * React Aria's `dragProps` already describe "press Enter to start dragging"
   * and implement the whole keyboard drag — but a `<tr>` is not focusable, so
   * without this the description is announced for a row nobody can reach. One
   * tab stop for the grid, arrows to move within it, matching how every other
   * collection in the kit behaves.
   */
  // Not while a drag is in flight: React Aria is already moving the row under
  // the pointer, and a second transform fighting it reads as a stutter.
  useRowMoveAnimation({
    isEnabled: isRowMoveAnimated && !dragState?.draggingKeys?.size,
    rows,
    getRowKey: bodyRowKey,
    bodyRef: localBodyRef,
    scrollerRef,
  });

  /**
   * How many rows the next batch is likely to bring, measured across the last
   * fetch that actually happened.
   *
   * The placeholder burst is sized to this so the scroll height is right both
   * before and after the load: a short burst under a long batch makes the
   * content jump the moment the rows land, and leaves the user stopped at the
   * bottom of the list in the meantime with nothing left to scroll into.
   *
   * Measured across `isLoadingMore`, not from any growth in `rows`. Plenty of
   * things lengthen the list without being a fetch — clearing a client search
   * over an infinite list restores every filtered-out row at once — and reading
   * that as a batch of ninety sized the next burst at ninety.
   *
   * Measured at all, rather than taken from `pageSize`, because infinite-scroll
   * consumers often do not set it.
   */
  const lastBatchSizeRef = useRef(0);
  const rowCountBeforeFetchRef = useRef<number | null>(null);

  useEffect(() => {
    if (isLoadingMore) {
      rowCountBeforeFetchRef.current = rows.length;

      return;
    }

    const before = rowCountBeforeFetchRef.current;

    if (before != null && rows.length > before) {
      lastBatchSizeRef.current = rows.length - before;
    }

    rowCountBeforeFetchRef.current = null;
    // Deliberately keyed on the flag alone: the row count wanted is the one at
    // each edge of the fetch, not every value it passes through.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the loading flag alone, see above
  }, [isLoadingMore]);

  const loadMoreSkeletonCount = Math.min(
    // Until a fetch has been measured, the rows already loaded are the best
    // guess at what the next batch brings — that IS the first page.
    Math.max(lastBatchSizeRef.current || rows.length || skeletonRowCount, 1),
    MAX_LOAD_MORE_SKELETON_ROWS,
  );

  const isMenuEnabled = rowMenu != null && rowContextMenu !== false;
  const hasMenuColumn = isMenuEnabled && rowContextMenu !== 'context-only';
  const hasRowLinkColumn = columns.some((column) => column.isRowHeader);
  const hasFlatRowNavigation =
    !tree &&
    (isReorderable ||
      (rowLink != null && hasRowLinkColumn) ||
      onRowAction != null ||
      isMenuEnabled);
  /* ── the rows' inputs ────────────────────────────────────────────────────
   * What a row reads of the table, in three parts: `rowSettings`, the same for
   * all of them, `rowState`, a row's own, and `rowHandlers`, for its events.
   * See "A row declares what it reads" in `AGENTS.md`.
   * ──────────────────────────────────────────────────────────────────────── */
  const treeColumnKey = tree?.columnKey;
  const isRowSelectionEnabled = !!selection?.isEnabled;
  const isCellSelectionEnabled = !!cellSelection?.isEnabled;
  // Without a tab stop there is no data column or row to move between.
  const hasCellNavigation = cellNav.activeCell != null;
  const hasCellMenu = cellMenu != null;
  const hasRowAction = onRowAction != null;
  // One identity until a field changes, for every row's memo: React Compiler
  // leaves this component out, and the dependency lint keeps the list complete.
  const rowSettings = useMemo(
    (): TableRowSettings<T> => ({
      tableId,
      columns,
      segments: bodyColumns,
      tints,
      isStriped,
      dragCollectionId,
      treeColumnKey,
      hasFlatRowNavigation,
      hasCellNavigation,
      isReorderable,
      isRowSelectionEnabled,
      selectionTooltip,
      isCellSelectionEnabled,
      isCellSelectable,
      hasCellMenu,
      hasRowAction,
      rowLink: hasRowLinkColumn ? rowLink : undefined,
      rowMenu: isMenuEnabled ? rowMenu : undefined,
      hasMenuTrigger: hasMenuColumn,
      rowMenuTriggerProps,
      // Layers keep a consumer's `null` resets (coding.md, Tasty lint rules).
      rowMenuTriggerStyles: mergeStyleLayers(
        ROW_MENU_TRIGGER_STYLES,
        rowMenuTriggerProps?.styles,
      ),
      primaryRowAction,
      getRowProps,
    }),
    [
      tableId,
      columns,
      bodyColumns,
      tints,
      isStriped,
      dragCollectionId,
      treeColumnKey,
      hasFlatRowNavigation,
      hasCellNavigation,
      isReorderable,
      isRowSelectionEnabled,
      selectionTooltip,
      isCellSelectionEnabled,
      isCellSelectable,
      hasCellMenu,
      hasRowAction,
      hasRowLinkColumn,
      rowLink,
      isMenuEnabled,
      rowMenu,
      hasMenuColumn,
      rowMenuTriggerProps,
      primaryRowAction,
      getRowProps,
    ],
  );
  const [focusedRow, setFocusedRow] = useState<{
    key: Key | null;
    index: number;
  }>({ key: null, index: 0 });
  const pendingRowFocus = useRef<Key | null>(null);
  // Set while a move's row has focus but the next render can still unmount it.
  const settlingRow = useRef<SettlingOffsets | null>(null);
  const ownedRow = useRef<HTMLTableRowElement | null>(null);
  const menuOrigin = useRef<{
    key: Key;
    index: number;
    target: HTMLElement | null;
    isContextMenu: boolean;
    // A cell's menu: focus goes back to the cell, never to a row.
    isCell?: boolean;
  } | null>(null);

  // Whether flat row navigation stops on the row. A disabled row is focusable,
  // as WAI-ARIA keeps a disabled row reachable; the row action, link, menu and
  // selection guards keep it inert.
  function isFocusableRow(row: T, index: number, key: Key) {
    return (
      isOperableRow(rowSettings, row, index) ||
      !isMenuEmpty(rowMenuItems(row, index, key))
    );
  }

  function focusableRowFrom(index: number, direction: number) {
    for (; index >= 0 && index < rows.length; index += direction) {
      const key = bodyRowKey(rows[index], index);
      if (isFocusableRow(rows[index], index, key)) return { key, index };
    }
    return null;
  }

  function rowIndexForKey(key: Key) {
    return (
      selection?.collection.indexOf(key) ??
      rows.findIndex((row, index) => bodyRowKey(row, index) === key)
    );
  }

  const focusedRowIndex =
    focusedRow.key == null ? -1 : rowIndexForKey(focusedRow.key);
  const restingIndex =
    focusedRowIndex >= 0
      ? focusedRowIndex
      : Math.min(focusedRow.index, rows.length - 1);
  const restingRow = hasFlatRowNavigation
    ? (focusableRowFrom(Math.max(restingIndex, 0), 1) ??
      focusableRowFrom(restingIndex, -1))
    : null;
  // Keep logical focus through keyboard moves, but offer a mounted Tab entry
  // after pointer scrolling has moved that record outside the visible range.
  const visibleRow =
    shouldVirtualize && virtualItems.length && hasFlatRowNavigation
      ? focusableRowFrom(
          recordIndexAtItem(
            virtualizer.range?.startIndex ?? virtualItems[0].index,
          ),
          1,
        )
      : null;
  const tabStopRow = flatRowTabStop(
    restingRow,
    visibleRow,
    shouldVirtualize ? virtualItems : undefined,
    virtualizer.range,
    bodyItems?.recordIndices,
  );

  function recordIndexAtItem(index: number) {
    const item = bodyItems?.items[index];
    return item?.kind === 'section'
      ? item.section.rowIndex
      : (item?.rowIndex ?? index);
  }

  function mountedRow(key: Key) {
    return findMountedRow(localBodyRef.current, key);
  }

  function findHeaderCell(key: Key) {
    return Array.from(headRowRef?.current?.cells ?? []).find(
      (cell) => cell.dataset.key === key,
    );
  }

  /** Gives up a row move under way, leaving focus and the scroll as they are. */
  function endRowMove() {
    pendingRowFocus.current = null;
    settlingRow.current = null;
  }

  /** One immediate scroll of the virtual window to the row at `index`. */
  function scrollToRow(index: number) {
    const offset = virtualizer.getOffsetForIndex(
      bodyItems?.recordIndices[index] ?? index,
      'auto',
    )?.[0];
    if (offset != null) virtualizer.scrollToOffset(offset);
  }

  /** Makes the row the resting one, rendering nothing when it is already. */
  function restOnRow(next: FlatRowFocus) {
    setFocusedRow((current) =>
      current.key === next.key && current.index === next.index ? current : next,
    );
  }

  function focusFlatRow(next: FlatRowFocus | null) {
    if (!next) return;
    pendingRowFocus.current = next.key;
    restOnRow(next);
    selection?.selectionManager.setFocusedKey(next.key);
    if (shouldVirtualize) {
      // scrollToIndex retains asynchronous retries for each old destination.
      // Rapid row keys need one immediate offset; the pending focus retry
      // completes against the latest mounted window instead.
      scrollToRow(next.index);
    }
    const target = mountedRow(next.key);
    if (target) {
      pendingRowFocus.current = null;
      ownedRow.current = target;
      // The browser's focus scroll centres a row below the edge; the reveal
      // scrolls the least distance.
      target.focus({ preventScroll: true });
      revealFlatRow(target);
    }
  }

  function revealFlatRow(row: HTMLTableRowElement) {
    if (scrollerRef.current)
      revealFocusedRow(row, scrollerRef.current, isHeaderSticky);
    settlingRow.current = shouldVirtualize
      ? settlingOffsets(virtualizer, scrollerRef.current)
      : null;
  }

  // Complete a virtual move after the destination mounts, and repeat it while
  // the rows measured on the way can still unmount it. A removed focused
  // row uses its last DOM position to choose the closest surviving neighbor.
  // Concrete focus outside the table always wins over this delayed work.
  useLayoutEffect(() => {
    if (!hasFlatRowNavigation) return;
    const previous = ownedRow.current;
    const active = document.activeElement;
    if (
      active &&
      active !== document.body &&
      !scrollerRef.current?.contains(active)
    ) {
      endRowMove();
      return;
    }
    if (
      pendingRowFocus.current == null &&
      isMoveUnsettled(settlingRow.current, virtualizer, scrollerRef.current)
    )
      pendingRowFocus.current = focusedRow.key;
    settlingRow.current = null;
    const wasUnmounted =
      pendingRowFocus.current == null && previous && !previous.isConnected;
    if (wasUnmounted && focusedRowIndex >= 0) {
      // A virtual window can unmount a focused DOM row without removing the
      // record. Park focus without pulling a pointer scroll back to that row.
      ownedRow.current = null;
      scrollerRef.current?.focus({ preventScroll: true });
      return;
    }
    const wasRemoved = wasUnmounted && focusedRowIndex < 0;
    if (pendingRowFocus.current == null && !wasRemoved) return;

    const previousIndex = wasRemoved
      ? Number(previous.dataset.rowIndex)
      : (restingRow?.index ?? 0);
    const next = wasRemoved
      ? (focusableRowFrom(Math.min(previousIndex, rows.length - 1), 1) ??
        focusableRowFrom(Math.min(previousIndex, rows.length - 1), -1))
      : restingRow;
    // Recompute only the current pending destination as row measurements
    // settle; no asynchronous requests remain for superseded row keys.
    if (next) {
      focusFlatRow(next);
      // The row with focus unmounted before the destination mounts: wait on the
      // scroller, where keys still count from the destination.
      if (
        pendingRowFocus.current != null &&
        document.activeElement === document.body
      ) {
        scrollerRef.current?.focus({ preventScroll: true });
        pendingRowFocus.current = next.key;
      }
    } else {
      endRowMove();
      ownedRow.current = null;
      scrollerRef.current?.focus({ preventScroll: true });
    }
  });

  // A keyboard or screen reader drag puts focus on the row it would drop on, so
  // the focus ring is where Enter drops. React Aria focuses a drop target only
  // when it registers as a drop item, which these rows don't, so the table
  // moves focus itself, the way its row keys do: a virtualized row scrolled in,
  // `preventScroll`, then the reveal. Only a new target takes focus, and a
  // pointer drag leaves focus alone. Escape needs nothing here: React Aria
  // focuses the dragged row again, and the focus capture makes it the tab stop
  // and reveals it.
  const dropTargetKey = dropTargetRowKey(isReorderable, dropState);
  const focusedDropTargetKey = useRef<Key | null>(null);
  useEffect(() => {
    if (dropTargetKey === focusedDropTargetKey.current) return;
    focusedDropTargetKey.current = dropTargetKey;

    if (dropTargetKey == null || !isVirtualDragging()) return;

    if (!tree) {
      focusFlatRow({
        key: dropTargetKey,
        index: rowIndexForKey(dropTargetKey),
      });
    } else if (cellNav.treeRows) {
      cellNav.treeRows.focusRow(dropTargetKey);
    } else {
      // React Aria owns a tree's row focus; the tree reveal effect brings the
      // row on screen.
      tree.state.selectionManager.setFocusedKey(dropTargetKey);
    }
  });
  // Only flat rows have an order to change: a tree's drops land on a row.
  useReorderFocus({
    dragState,
    dropState,
    scrollerRef,
    indexOf: rowIndexForKey,
    findElement: mountedRow,
    focusItem: (key, index) => focusFlatRow({ key, index }),
    revealItem: revealFlatRow,
    scrollToItem: scrollToRow,
  });
  useReorderFocus({
    dragState: columnDragState,
    dropState: columnDropState,
    scrollerRef,
    indexOf: (key) => columns.findIndex((column) => column.key === key),
    findElement: findHeaderCell,
    focusItem: (key) => findHeaderCell(key)?.focus(),
    revealItem: (cell) =>
      revealFocusedControl(
        cell,
        scrollerRef.current,
        layout.pinnedStartWidth,
        layout.pinnedEndWidth,
      ),
  });
  // Only used to suppress text selection during the gesture; the range itself
  // lives in a ref so growing it does not re-render on every cell crossed.
  const [isRangeDragging, setIsRangeDragging] = useState(false);

  // The button can come up outside the grid — over the footer, over another
  // component, off the window entirely — so the end of the gesture is watched
  // globally rather than on the cell the drag started in.
  useEffect(() => {
    if (!isRangeDragging) return;

    const end = () => {
      if (cellSelection) cellSelection.isDraggingRef.current = false;
      setIsRangeDragging(false);
    };

    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);

    return () => {
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
    };
  }, [isRangeDragging, cellSelection]);

  function moveRowFocus(index: number, key: string) {
    const logicalIndex =
      pendingRowFocus.current == null
        ? index
        : rowIndexForKey(pendingRowFocus.current);
    const direction = key === 'ArrowUp' || key === 'End' ? -1 : 1;
    const start =
      key === 'Home'
        ? 0
        : key === 'End'
          ? rows.length - 1
          : logicalIndex + direction;
    focusFlatRow(focusableRowFrom(start, direction));
  }

  /* ── infinite scroll ────────────────────────────────────────────────────
   * An `IntersectionObserver` on a sentinel row rather than a scroll handler:
   * `rootMargin` expresses "prefetch this far before the end" directly, it
   * costs nothing per scroll tick, and it works on both render paths — under
   * virtualization the trailing spacer holds the remaining height, so the
   * sentinel after it still marks the true end of the list.
   * ──────────────────────────────────────────────────────────────────────── */
  const sentinelRef = useRef<HTMLDivElement>(null);
  const onLoadMoreEvent = useEvent(() => onLoadMore?.());
  // Not the callback itself, which is often inline, so new on each render.
  const isInfinite = onLoadMore != null;
  const isLoadShown = props.isLoadingMore !== undefined;
  const isTree = tree != null;
  // The rows were asked to continue: see `watchListEnd`.
  const isLoadMoreHeldRef = useRef(false);

  // Before the watch below, so it asks again as it is armed. `rows` too: a
  // search or an expanded row brings the user to another end.
  useEffect(() => {
    isLoadMoreHeldRef.current = false;
  }, [isInfinite, hasMore, loadedRows, rows.length]);

  useEffect(() => {
    const sentinel = sentinelRef.current;

    // Armed again whenever `isLoadingMore` flips, so a request in flight cannot
    // be fired again by the sentinel still sitting in view.
    if (!isInfinite || !hasMore || isLoadingMore || !scrollerEl || !sentinel) {
      return;
    }

    return watchListEnd({
      scroller: scrollerEl,
      sentinel,
      margin: loadMoreMargin,
      isHeldRef: isLoadMoreHeldRef,
      isLoadShown,
      onReach: onLoadMoreEvent,
    });
  }, [
    isInfinite,
    hasMore,
    isLoadingMore,
    scrollerEl,
    loadMoreMargin,
    onLoadMoreEvent,
    loadedRows,
    rows.length,
    isLoadShown,
    // The sentinel comes with the columns, and a tree has its own.
    isAwaitingColumns,
    isTree,
  ]);

  /* ── row menu ───────────────────────────────────────────────────────────
   * One instance for the whole table rather than one per row: a table can hold
   * thousands of rows, and only ever one context menu is open.
   *
   * `targetRef` is deliberately left unattached, which keeps the hook's own
   * `contextmenu` listener unbound — it would open with fixed props, and the
   * items depend on which row was right-clicked. The handler below resolves the
   * row first and then opens with that row's items; with no target, the hook
   * positions from the event's viewport coordinates, which is what a
   * pointer-anchored menu wants anyway. Its default placement opens a long
   * press's menu clear of the finger.
   * ──────────────────────────────────────────────────────────────────────── */
  const contextMenu = useContextMenu<
    HTMLDivElement,
    any,
    Omit<CubeMenuTriggerProps, 'children'>
  >(Menu);

  // What a secondary press found where it landed: the row's right-click
  // reads it, as `useContextMenu` does.
  const contextPressRef = useRef<ContextPress | null>(null);

  // iOS fires no `contextmenu` on a touch long press. This fires one on the
  // rows and header cells marked as having a menu, so the handlers below open
  // it clear of the finger; rows without a menu keep their own long press.
  useEffect(() => {
    if (!scrollerEl) return;

    const onPointerDown = (event: PointerEvent) => {
      contextPressRef.current = noteContextPress(event);
    };
    const unbindTouch = bindTouchContextMenu(scrollerEl);

    scrollerEl.addEventListener('pointerdown', onPointerDown, true);

    return () => {
      unbindTouch();
      scrollerEl.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, [scrollerEl]);

  function rememberRowMenuOrigin(
    key: Key,
    index: number,
    isContextMenu = false,
  ) {
    menuOrigin.current = {
      key,
      index,
      isContextMenu,
      target:
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null,
    };
    const element = mountedRow(key);
    if (element) ownedRow.current = element;
    setFocusedRow({ key, index });
  }

  // A row menu can retain its close callback while the records change.
  // Restore against the current rows, including a removed opening record.
  const restoreRowMenuFocus = useEvent(() => {
    const origin = menuOrigin.current;
    menuOrigin.current = null;
    if (!origin) return;
    const active = document.activeElement;
    // Menu actions can hand focus to a dialog or editor. Respect that handoff.
    if (
      active instanceof HTMLElement &&
      active !== document.body &&
      active.isConnected &&
      active !== origin.target &&
      !active.closest('[role="menu"]')
    )
      return;

    // A scroll may have closed the menu: keep the table where it was scrolled.
    // A cell's own focus handler would scroll it back into view, so a cell
    // goes back through the navigation hook.
    if (origin.target?.isConnected) {
      if (origin.isCell) cellNav.refocus(origin.target);
      else origin.target.focus({ preventScroll: true });
    } else if (origin.isCell) cellNav.restore();
    else {
      const currentIndex = rowIndexForKey(origin.key);
      const index =
        currentIndex >= 0
          ? currentIndex
          : Math.min(origin.index, rows.length - 1);
      const next = focusableRowFrom(index, 1) ?? focusableRowFrom(index, -1);
      if (next) focusFlatRow(next);
      else scrollerRef.current?.focus({ preventScroll: true });
    }
  });

  function handleRowMenuOpenChange(isOpen: boolean, key: Key, index: number) {
    if (isOpen) rememberRowMenuOrigin(key, index);
    else restoreRowMenuFocus();
  }

  useEffect(() => {
    if (contextMenu.isOpen || !menuOrigin.current?.isContextMenu) return;
    // Escape leaves the hook's anchor mounted for its exit animation. Finish
    // the row-owned close so an immediate reopen mounts and focuses a fresh
    // menu rather than reusing the still-closing instance.
    contextMenu.close();
    restoreRowMenuFocus();
  }, [contextMenu, restoreRowMenuFocus]);

  function rowMenuItems(row: T, rowIndex: number, rowKey: Key) {
    if (!isMenuEnabled) return null;

    return resolveRowMenu(rowMenu, {
      row,
      rowKey,
      rowIndex,
      isSelected: selection?.isSelected(rowKey) ?? false,
      isDropTarget: isDropTargetRow(rowKey),
    });
  }

  // The context-menu hook retains its runtime action handler while open.
  // Resolve through the current committed callback and record when it fires.
  const notifyRowMenuAction = useEvent((action: Key, row: T, rowKey: Key) => {
    const index = rowIndexForKey(rowKey);
    onRowMenuAction?.(
      normalizeMenuAction(action),
      index >= 0 ? rows[index] : row,
      rowKey,
    );
  });

  /**
   * Whether a right-click in a row belongs to the browser, as its long press
   * does (`bindTouchContextMenu`): a link a cell renders, a field, or text the
   * user selected. The row's own link is marked as a menu target, so it opens
   * the row menu.
   */
  function isBrowserRowMenu(event: ReactMouseEvent) {
    const press = contextPressRef.current;
    const origin = event.target;

    contextPressRef.current = null;

    if (!(origin instanceof Element)) return false;
    if (keepsBrowserMenu(origin, event.currentTarget as Element, press)) {
      return true;
    }

    clearContextClickWord(origin, press);

    return false;
  }

  const openContextMenuFor = useEvent(
    (
      row: T,
      rowIndex: number,
      rowKey: Key,
      event: ReactMouseEvent | ReactKeyboardEvent,
    ) => {
      const items = rowMenuItems(row, rowIndex, rowKey);

      // No items means no menu — falling through to the browser's own context
      // menu is more useful than opening an empty popover.
      if (selection?.isRowDisabled(rowKey) || isMenuEmpty(items)) return;

      const isPointer = 'clientX' in event.nativeEvent;

      if (isPointer && isBrowserRowMenu(event as ReactMouseEvent)) return;

      // A menu key's own `contextmenu` must open nothing over this menu.
      if (isPointer) event.preventDefault();
      else takeMenuKey(event);
      if (!tree) rememberRowMenuOrigin(rowKey, rowIndex, true);
      contextMenu.open(
        {
          'aria-label':
            rowMenuTriggerProps?.['aria-label'] ??
            t('itemTable.rowActions', 'Row actions'),
          children: items,
          onAction: (action: Key) => {
            notifyRowMenuAction(action, row, rowKey);

            // `useContextMenu` leaves its popover open after an action — the
            // same happens in `Tree`, so it is the hook's behaviour rather than
            // this table's. Closing here keeps the row menu correct meanwhile;
            // drop this once the hook closes on select itself.
            contextMenu.close();
          },
        },
        tree ? undefined : { shouldRestoreFocus: false },
        // The shared context-menu hook has no attached target: a keyboard
        // opening anchors to the row, and closes when it scrolls away.
        isPointer
          ? (event.nativeEvent as MouseEvent)
          : (mountedRow(rowKey) ?? (event.target as Element)),
      );
    },
  );

  /* ── cell menu ───────────────────────────────────────────────────────────
   * Shares the `contextMenu` instance as well, and opens by the table menu
   * rules: a click on the sole selected cell, a secondary click, a touch long
   * press, and Shift+F10 or the Menu key on the focused cell. A pointer opening
   * opens at the pointer, a keyboard opening at the cell.
   * ──────────────────────────────────────────────────────────────────────── */

  // The context-menu hook retains its action handler while open. Resolve
  // through the current committed callback.
  const notifyCellMenuAction = useEvent(
    (action: Key, ctx: CubeTableCellMenuContext<T>) => {
      onCellMenuAction?.(normalizeMenuAction(action), ctx);
    },
  );

  /**
   * Opens a cell's menu, or returns `false` and leaves the event alone: the
   * cell has no items, or the gesture belongs to the browser (a link, a field,
   * selected text). `prepare` runs only once the menu is certain to open.
   */
  function openCellMenu(
    ctx: CubeTableCellMenuContext<T>,
    event: ReactMouseEvent<HTMLElement> | ReactKeyboardEvent,
    cell: HTMLElement,
    prepare?: () => void,
  ) {
    const items = cellMenu?.(ctx);

    if (isMenuEmpty(items)) return false;

    const isPointer = 'clientX' in event.nativeEvent;

    if (
      event.type === 'contextmenu' &&
      isBrowserRowMenu(event as ReactMouseEvent)
    ) {
      return false;
    }

    // A menu key's own `contextmenu` must open nothing over this menu.
    if (isPointer) event.preventDefault();
    else takeMenuKey(event);
    prepare?.();
    menuOrigin.current = {
      key: ctx.rowKey,
      index: -1,
      isContextMenu: true,
      isCell: true,
      target: cellNav.isEnabled
        ? cell
        : document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null,
    };
    contextMenu.open(
      {
        'aria-label': t('itemTable.cellMenu', 'Cell menu'),
        children: items,
        onAction: (action: Key) => {
          notifyCellMenuAction(action, ctx);
          contextMenu.close();
        },
      },
      { shouldRestoreFocus: false },
      isPointer ? (event.nativeEvent as MouseEvent) : cell,
    );

    return true;
  }

  /**
   * The range a cell's menu acts on: the selection, when the cell is one of
   * several selected cells. A lone selected cell is just the cell.
   */
  function menuRange(rangeKey: Key, columnKey: string) {
    return cellSelection?.hasRange && isCellSelected(rangeKey, columnKey)
      ? (cellSelection.range ?? undefined)
      : undefined;
  }

  /**
   * Shift+F10 or the Menu key, on the cell itself so the menu gets the
   * renderer's own context. Only the logical active cell opens: the cell a
   * pending move has left can still hold focus, and must not act.
   */
  function openCellMenuFromKey(
    event: ReactKeyboardEvent<HTMLElement>,
    cellCtx: CubeTableCellContext<T>,
    rangeKey: Key,
  ) {
    const active = cellNav.activeCell;

    if (!isMenuKey(event) || event.defaultPrevented) return;
    if (event.target !== event.currentTarget) return;
    if (active?.rowKey !== rangeKey || active.columnKey !== cellCtx.columnKey)
      return;

    const range = menuRange(rangeKey, cellCtx.columnKey);

    if (openCellMenu({ ...cellCtx, range }, event, event.currentTarget)) {
      event.stopPropagation();
    }
  }

  /** A secondary click, a long press, or a click on the sole selected cell. */
  function openCellMenuFromPointer(
    event: ReactMouseEvent<HTMLElement>,
    cellCtx: CubeTableCellContext<T>,
    rangeKey: Key,
  ) {
    const cell = event.currentTarget;
    const { columnKey } = cellCtx;
    const isContextMenu = event.type === 'contextmenu';

    // A click on a control the cell renders belongs to that control.
    if (
      !isContextMenu &&
      event.target instanceof Element &&
      isCellControl(event.target, cell)
    ) {
      return false;
    }

    // A secondary click inside the range keeps it, so the menu can act on it;
    // outside, it selects the cell it landed on, as a spreadsheet does.
    const willSelect =
      isContextMenu &&
      !isCellSelected(rangeKey, columnKey) &&
      !!cellSelection?.canSelectCell(rangeKey, columnKey);
    const range = menuRange(rangeKey, columnKey);

    return openCellMenu({ ...cellCtx, range }, event, cell, () => {
      // Only a click that selects names the cell's own column: one that keeps
      // the range keeps the column of its corner too.
      if (willSelect) {
        cellSelection!.select(rangeKey, columnKey);
        cellNav.activate(rangeKey, columnKey);
      }
      if (cellNav.isEnabled) cell.focus({ preventScroll: true });
    });
  }

  /* ── column menu ─────────────────────────────────────────────────────────
   * Shares the `contextMenu` instance above. A header right-click is the same
   * pointer-anchored popover with different children, and attaching the hook's
   * `targetRef` to a `<th>` would bind its listener with fixed props — the same
   * reason the row menu leaves it unattached.
   * ──────────────────────────────────────────────────────────────────────── */
  const columnMenu = useColumnMenu<T>({
    contextMenu,
    columnContextMenu,
    columnMenuProps,
    columnMenuTriggerProps,
    onColumnSortChange,
    onColumnMenuAction,
  });

  /** Resolves the row a pointer or keyboard event landed in. */
  function rowFromEvent(target: EventTarget | null) {
    const element = (target as HTMLElement | null)?.closest?.(
      'tr[data-element="Row"][data-key]',
    );

    if (!element || element.parentElement !== localBodyRef.current) return null;

    const index = Number(element.getAttribute('data-row-index'));

    if (!Number.isInteger(index)) return null;

    const row = rows[index];

    return row === undefined
      ? null
      : { row, index, key: bodyRowKey(row, index), element };
  }

  function handleFlatRowNavigation(
    event: ReactKeyboardEvent<HTMLDivElement>,
    found: ReturnType<typeof rowFromEvent>,
  ) {
    if (
      !hasFlatRowNavigation ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      dragState?.draggingKeys?.size
    )
      return false;
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key))
      return false;

    const target = event.target as HTMLElement;
    if (target === event.currentTarget && pendingRowFocus.current != null) {
      moveRowFocus(restingRow?.index ?? 0, event.key);
    } else if (target === event.currentTarget) {
      switch (event.key) {
        case 'Home':
          focusFlatRow(focusableRowFrom(0, 1));
          break;
        case 'End':
          focusFlatRow(focusableRowFrom(rows.length - 1, -1));
          break;
        default:
          focusFlatRow(tabStopRow ?? restingRow);
      }
    } else if (found && target === found.element) {
      moveRowFocus(found.index, event.key);
    } else if (
      event.key === 'ArrowDown' &&
      target.matches('th[data-element="HeaderCell"]')
    ) {
      focusFlatRow(tabStopRow ?? restingRow);
    } else return false;
    event.preventDefault();
    return true;
  }

  /** Space on a row itself selects it; Shift+Space extends the selection. */
  function handleRowSelectionKey(
    event: ReactKeyboardEvent<HTMLDivElement>,
    found: ReturnType<typeof rowFromEvent>,
  ) {
    if (
      event.key !== ' ' ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.target !== found?.element ||
      // Space keeps scrolling a flat table that doesn't select. A tree's rows
      // never let it through.
      !(selection?.isEnabled || tree)
    )
      return false;

    event.preventDefault();

    // Until a virtual destination mounts, the row the move left still gets the
    // keys. It must never be selected in the destination's place.
    const focusedKey = tree
      ? tree.state.selectionManager.focusedKey
      : (pendingRowFocus.current ?? found.key);

    // Holding the key toggles once, as a press does.
    if (!event.repeat && focusedKey === found.key) {
      selection?.captureShift(event);
      selection?.toggleRow(found.key);
    }
    return true;
  }

  const rowHandlers = useStableHandlers<TableRowHandlers<T>>({
    toggleRow: (rowKey) => selection?.toggleRow(rowKey),
    captureShift: (event) => selection?.captureShift(event),
    onRowClick: (event, row, rowKey) => {
      // A click that landed on a control inside the cell belongs to
      // that control — the row must not also act on it.
      if (
        selection?.isRowDisabled(rowKey) ||
        isCellControl(event.target as Element, event.currentTarget)
      ) {
        return;
      }

      onRowAction?.(row, rowKey);
    },
    onRowContextMenu: (event, row, rowIndex, rowKey) =>
      openContextMenuFor(row, rowIndex, rowKey, event),
    onRowMenuOpenChange: handleRowMenuOpenChange,
    onRowMenuAction: notifyRowMenuAction,
    focusTreeRow: (rowKey) => cellNav.treeRows?.focusRow(rowKey),
    onTreeRowFocus: cellNav.handleRowFocus,
    onFullWidthCellFocus: cellNav.handleFullWidthCellFocus,
    onCellFocus: cellNav.handleCellFocus,
    onCellPointerDown: handleCellPointerDown,
    onCellPointerCancel: clearPressedCells,
    onCellPointerEnter: handleCellPointerEnter,
    onCellClick: handleCellClick,
    onCellContextMenu: openCellMenuFromPointer,
    onCellMenuKey: openCellMenuFromKey,
  });

  const paddingTop = virtualItems.length ? virtualItems[0].start : 0;
  const paddingBottom = virtualItems.length
    ? virtualizer.getTotalSize() - virtualItems[virtualItems.length - 1].end
    : 0;

  const colGroup = (
    <colgroup>
      {columns.map((column) => (
        <col
          key={column.key}
          // oxlint-disable-next-line tasty/no-style-prop -- a column's resolved width sizes its native `<col>`
          style={column.width != null ? { width: column.width } : undefined}
        />
      ))}
    </colgroup>
  );

  function pathsSharePrefix(
    left: readonly CubeTableColumnGroupHeader[],
    right: readonly CubeTableColumnGroupHeader[],
    depth: number,
  ) {
    for (let index = 0; index <= depth; index++) {
      if (left[index]?.key !== right[index]?.key) return false;
    }

    return true;
  }

  function renderHeaderGroupCell(
    group: CubeTableColumnGroupHeader,
    segment: readonly CubeResolvedColumn<T>[],
    depth: number,
  ) {
    const first = segment[0];
    const last = segment[segment.length - 1];
    const pin = segment.every((column) => column.pin === first.pin)
      ? first.pin
      : undefined;
    const pinOffset =
      pin === 'start' ? first.pinOffset : pin === 'end' ? last.pinOffset : null;

    return (
      <th
        key={`${depth}:${first.key}:${group.key}`}
        data-element="HeaderGroupCell"
        data-key={group.key}
        data-pin={pin}
        data-pin-edge={
          segment.some((column) => column.isPinEdge) ? '' : undefined
        }
        data-last-column={last.index === columnCount - 1 ? '' : undefined}
        data-align="center"
        role="columnheader"
        scope="colgroup"
        tabIndex={-1}
        data-click-focus={cellNav.isEnabled ? undefined : ''}
        aria-colindex={first.ariaColIndex}
        colSpan={segment.length}
        // oxlint-disable-next-line tasty/no-style-prop -- a native cell styled by `TableElement`; carries its columns' measured pin offset
        style={
          pinOffset == null
            ? undefined
            : { ['--pin-offset' as any]: `${pinOffset}px` }
        }
      >
        <TableHeaderItem>{group.title}</TableHeaderItem>
      </th>
    );
  }

  function renderHeaderRowCells(depth: number) {
    const cells: ReactNode[] = [];

    for (let columnIndex = 0; columnIndex < columns.length;) {
      const column = columns[columnIndex];
      const path = columnHeaderPaths?.get(column.key) ?? [];

      // This column's leaf header began on an earlier row and spans this one.
      if (path.length < depth) {
        columnIndex++;
        continue;
      }

      if (path.length === depth) {
        cells.push(renderHeaderCell(column, headerRowCount - depth));
        columnIndex++;
        continue;
      }

      let segmentEnd = columnIndex + 1;

      while (segmentEnd < columns.length) {
        const nextPath = columnHeaderPaths?.get(columns[segmentEnd].key) ?? [];

        if (
          nextPath.length <= depth ||
          columns[segmentEnd].pin !== column.pin ||
          !pathsSharePrefix(path, nextPath, depth)
        ) {
          break;
        }

        segmentEnd++;
      }

      cells.push(
        renderHeaderGroupCell(
          path[depth],
          columns.slice(columnIndex, segmentEnd),
          depth,
        ),
      );
      columnIndex = segmentEnd;
    }

    return cells;
  }

  const headerRows = isHeaderHidden
    ? null
    : Array.from({ length: headerRowCount }, (_, depth) => {
        const isLeafRow = depth === headerRowCount - 1;

        return (
          <tr
            key={depth}
            data-element="HeadRow"
            role="row"
            aria-rowindex={depth + 1}
            ref={isLeafRow ? headRowRef : undefined}
            {...(isLeafRow ? headCollectionProps : undefined)}
            onKeyDownCapture={
              isLeafRow
                ? (event) => {
                    // `DraggableCollection`'s Alt+Arrow reorder sits on this
                    // row and fires in capture, so it would beat the resize
                    // handle's own Alt+Arrow bubble handler.
                    if (
                      (event.target as HTMLElement)?.closest?.(
                        '[data-element="Resizer"]',
                      )
                    ) {
                      return;
                    }

                    (headCollectionProps as any)?.onKeyDownCapture?.(event);
                  }
                : undefined
            }
          >
            {renderHeaderRowCells(depth)}
          </tr>
        );
      });

  const tableProps = {
    'data-element': 'Table',
    role: tree ? 'treegrid' : 'grid',
    'aria-label': ariaLabel,
    'aria-busy': isLoading || undefined,
    'aria-rowcount':
      headerRowCount + pinnedTopCount + bodyRowCount + pinnedBottomCount,
    'aria-colcount': columnCount,
    'aria-multiselectable': isGridMultiselectable(
      selection?.selectionMode,
      cellSelection?.mode,
    ),
  } as const;

  const tableStyle =
    layout.totalWidth != null ? { width: layout.totalWidth } : undefined;

  /**
   * What `<tbody>` holds between the pinned rows: the error, the loading
   * skeleton, the empty state (blank while a load shows no rows), or the rows
   * — in that order of precedence.
   */
  function renderBodyContent(): ReactNode {
    if (error != null) return renderStateRow(error);
    if (showSkeleton) return renderSkeletonRows();
    if (showBlank) return renderStateRow('\u00a0', true);
    if (!hasRows) {
      return renderStateRow(isFiltered ? noResultsLabel : emptyLabel);
    }

    if (shouldVirtualize) {
      return (
        <>
          {renderSpacerRow(paddingTop, 'top')}
          {virtualItems.flatMap((v, i) => {
            const item = renderBodyItem(
              bodyItems?.items[v.index],
              v.index,
              true,
            );
            // A dragged row the window keeps stands apart from the rest.
            const gap = i ? v.start - virtualItems[i - 1].end : 0;

            return gap > 0
              ? [renderSpacerRow(gap, 'gap', `gap:${v.key}`), item]
              : [item];
          })}
          {renderSpacerRow(paddingBottom, 'bottom')}
        </>
      );
    }

    return bodyItems
      ? bodyItems.items.map((item, index) => renderBodyItem(item, index))
      : rows.map((row, index) => withDropIndicators(row, index));
  }

  function renderBodyItem(
    item: TableBodyItem | undefined,
    index: number,
    isVirtual = false,
  ) {
    if (item?.kind !== 'section') {
      const rowIndex = item?.rowIndex ?? index;
      return withDropIndicators(
        rows[rowIndex],
        rowIndex,
        isVirtual ? index : undefined,
      );
    }
    const { section } = item;
    return (
      <tr
        key={`section:${typeof section.key}:${section.key}`}
        data-element="SectionRow"
        data-section-key={String(section.key)}
        role="row"
        aria-rowindex={headerRowCount + pinnedTopCount + section.index + 1}
        data-index={isVirtual ? index : undefined}
        ref={isVirtual ? virtualizer.measureElement : undefined}
      >
        {captionColSpans(Math.max(columnCount, 1)).map((span, index) => (
          <td
            key={index}
            data-element="SectionCell"
            role={index === 0 ? 'gridcell' : 'presentation'}
            aria-hidden={index > 0 || undefined}
            colSpan={span}
            aria-colindex={index === 0 ? 1 : undefined}
            aria-colspan={index === 0 ? Math.max(columnCount, 1) : undefined}
          >
            {index === 0 ? (
              <div data-element="SectionContent">
                <div data-element="SectionLabel">{section.title}</div>
              </div>
            ) : null}
          </td>
        ))}
      </tr>
    );
  }

  const bodyContent = renderBodyContent();
  const hasSpanningRows = !!(sectionLayout ?? fullWidthRows?.size);
  // A section caption's or a full-width row's label holds still while the
  // columns scroll, so a fade over it would keep it covered.
  const hasScrollFade =
    !hasSpanningRows &&
    scrollFadeWidth(
      (viewportWidth ?? Infinity) -
        layout.pinnedStartWidth -
        layout.pinnedEndWidth,
    ) > 0;

  const beforeBody = (
    <>
      {colGroup}
      {isHeaderHidden ? null : (
        <thead data-element="Head" ref={setHeadEl}>
          {headerRows}
        </thead>
      )}
      {renderPinnedGroup(pinnedTopRows, 'top')}
    </>
  );
  const bodyRows = (
    <>
      {bodyContent}
      {isLoadingMore
        ? renderSkeletonRows(loadMoreSkeletonCount, 'load-more')
        : null}
      {onLoadMore && hasRows ? (
        <tr data-element="SentinelRow" data-sentinel="" aria-hidden="true">
          <td data-element="SentinelCell" colSpan={Math.max(columnCount, 1)}>
            <div ref={sentinelRef} data-element="Sentinel" />
          </td>
        </tr>
      ) : null}
    </>
  );
  const afterBody = renderPinnedGroup(pinnedBottomRows, 'bottom');

  // Before the first measure there are no columns to lay out yet — show the
  // generic table skeleton rather than an empty frame.
  //
  // Returned HERE, below every hook, not at the point in the render where the
  // condition is known. Returning early skipped sixteen hooks — the virtualizer,
  // the scrollability observer, the move animation, the context menu, two
  // `useState`s — so the first render with columns called more hooks than the
  // last one without them, and React threw "Rendered more hooks than during the
  // previous render". A consumer that mounts with `columns={[]}` while loading
  // and fills them in from a response is the ordinary case, not an exotic one.
  if (isAwaitingColumns) {
    return (
      <TableElement
        {...props.customizationProps}
        ref={rootRef}
        qa={qa || 'Table'}
        styles={mergedStyles}
        mods={{ size, shape, ...mods }}
      >
        {toolbar}
        <div data-element="Scroller" ref={handleScrollerRef}>
          <Skeleton layout="table" />
        </div>
      </TableElement>
    );
  }

  return (
    <TableElement
      {...props.customizationProps}
      ref={rootRef}
      qa={qa || 'Table'}
      styles={mergedStyles}
      tokens={{
        ...spanningRowTokens(
          hasSpanningRows || !hasRows || error != null,
          viewportWidth,
          layout.totalWidth,
        ),
        ...headHeightToken,
        ...loadingLineTokens(showLoadingLine, viewportWidth, layout.totalWidth),
        '$pinned-start-width': `${layout.pinnedStartWidth}px`,
        '$pinned-end-width': `${layout.pinnedEndWidth}px`,
        ...props.customizationProps?.tokens,
      }}
      mods={{
        size,
        shape,
        'sticky-header': isHeaderSticky,
        'header-wrapped': isHeaderWrapped,
        'column-dividers': hasColumnDividers,
        'range-dragging': isRangeDragging,
        // The footer's top border is the closing edge, so the last row must not
        // draw one as well.
        'has-footer': footer != null,
        'trailing-space': hasTrailingSpace,
        'bottom-space': hasBottomSpace,
        'scroll-x': scrollability.x,
        'scroll-fade': hasScrollFade,
        'scroll-y': scrollability.y,
        stale: isStale,
        ...mods,
      }}
    >
      {toolbar}
      <div
        data-element="Scroller"
        ref={handleScrollerRef}
        // Focusable programmatically, so the range's shortcuts land and focus
        // can park here when a window unmounts the focused cell or row. Under
        // cell navigation it is also the tab stop while it stands in for an
        // unmounted active cell, and `FocusRing` draws its ring.
        tabIndex={scrollerTabStop(
          cellSelection?.isEnabled,
          hasFlatRowNavigation,
          restingRow,
          tabStopRow,
          cellNav.isEnabled,
          cellNav.isScrollerTabStop,
        )}
        {...cellNav.scrollerProps}
        onFocusCapture={(event) => {
          revealFocusedControl(
            event.target,
            scrollerRef.current,
            layout.pinnedStartWidth,
            layout.pinnedEndWidth,
          );
          if (!hasFlatRowNavigation) return;
          // Any focus ends a move still settling. The move's own starts it anew.
          settlingRow.current = null;
          const found = rowFromEvent(event.target);
          if (!found || focusableRowFrom(found.index, 1)?.key !== found.key) {
            pendingRowFocus.current = null;
            ownedRow.current = null;
            return;
          }
          // A cancelled keyboard drag puts focus back on the dragged row, and
          // its end lets the window unmount the row before the virtualizer
          // sees the scroll to it. Pending, the row takes focus again once it
          // mounts, rather than focus parking on the scroller.
          if (found.key === draggedKey) pendingRowFocus.current = found.key;
          else if (pendingRowFocus.current !== found.key)
            pendingRowFocus.current = null;
          ownedRow.current = found.element as HTMLTableRowElement;
          restOnRow({ key: found.key, index: found.index });
          selection?.selectionManager.setFocusedKey(found.key);
          // Tab must clear the sticky header too. Pointer focus keeps its
          // pressed link stationary until the native click completes.
          if (
            event.target === found.element &&
            getInteractionModality() !== 'pointer' &&
            scrollerRef.current
          )
            revealFocusedRow(
              found.element as HTMLTableRowElement,
              scrollerRef.current,
              isHeaderSticky,
            );
        }}
        onBlurCapture={(event) => {
          const target = event.relatedTarget;
          if (
            target instanceof Element &&
            !event.currentTarget.contains(target)
          ) {
            endRowMove();
            // A row menu lives in a portal, but still owns the row's focus.
            if (!target.closest('[role="menu"]')) ownedRow.current = null;
            return;
          }

          // Focus left for no element, the page's body say, while the owned
          // row is still mounted: give it up, so a window unmounting the row
          // later does not pull focus back. Checked after the blur settles,
          // because a row the window removes can blur on its way out, and
          // that one must still park.
          const owned = ownedRow.current;

          // Focus waiting on the scroller for a move's row left with it.
          if (!target && event.target === event.currentTarget) endRowMove();
          if (target || !owned?.contains(event.target)) return;

          queueMicrotask(() => {
            if (
              ownedRow.current === owned &&
              owned.isConnected &&
              !scrollerRef.current?.contains(document.activeElement)
            ) {
              endRowMove();
              ownedRow.current = null;
            }
          });
        }}
        // Escape is the standard way out of a selection, and it must work from
        // wherever focus happens to be inside the table.
        onKeyDown={(event) => {
          const found = rowFromEvent(event.target);
          const target = event.target as HTMLElement;
          if (
            pendingRowFocus.current != null &&
            found &&
            pendingRowFocus.current !== found.key &&
            (event.key === 'Enter' || isMenuKey(event))
          ) {
            // The old DOM row can still receive keys before a virtual
            // destination mounts. It must never act for that stale record.
            event.preventDefault();
            event.stopPropagation();
            return;
          }
          if (handleFlatRowNavigation(event, found)) return;
          if (cellNav.handleKeyDown(event)) return;
          if (handleRowSelectionKey(event, found)) return;
          // Shift+F10 and the Menu key are the standard way to reach a context
          // menu from the keyboard, and the only way when there is no `⋮`
          // trigger.
          if (isMenuKey(event) && isMenuEnabled) {
            if (found) {
              event.stopPropagation();
              openContextMenuFor(found.row, found.index, found.key, event);
            }

            return;
          }

          if (event.key === 'Enter' && found) {
            // Enter on a control inside the cell belongs to that control.
            if (
              !selection?.isRowDisabled(found.key) &&
              !isCellControl(target, found.element)
            ) {
              // A draggable row's own drag keys never get here: React Aria
              // stops them (`hasAction` leaves it Alt+Enter on a row this
              // opens).
              const link = found.element.querySelector<HTMLElement>(
                '[data-element="RowLink"]',
              );
              if (link) {
                event.preventDefault();
                link.dispatchEvent(
                  new MouseEvent('click', {
                    bubbles: true,
                    cancelable: true,
                    button: 0,
                    altKey: event.altKey,
                    ctrlKey: event.ctrlKey,
                    metaKey: event.metaKey,
                    shiftKey: event.shiftKey,
                  }),
                );
              } else if (onRowAction) {
                event.preventDefault();
                onRowAction(found.row, found.key);
              }
            }

            return;
          }

          if (event.key === 'Escape') {
            if (cellSelection?.range) {
              event.stopPropagation();
              cellSelection.clear();

              return;
            }

            if (selection?.isEnabled && selection.selectedCount > 0) {
              event.stopPropagation();
              selection.clearSelection();
            }
          }
        }}
        // `onCopy` rather than a ⌘/Ctrl+C keydown: it is the event the browser
        // already fires for the shortcut AND for Edit ▸ Copy, and writing
        // through `clipboardData` needs no permission prompt. Both `text/plain`
        // and `text/html` go on, so Excel and Sheets paste a grid rather than
        // one run of text.
        onCopy={(event) => {
          // Also nothing to copy where a wide cell covers the whole range.
          if (!cellSelection?.cellCount) return;

          const matrix = cellSelection.getSelectionMatrix(
            (column, row, rowIndex) =>
              column.isStructural
                ? ''
                : (getColumnText(column, row, rowIndex) ?? ''),
          );

          if (!matrix.length) return;

          // Both formats from the same matrix. Building the HTML by re-parsing
          // the TSV tore any cell whose value contained a tab or a newline —
          // exactly the values the TSV had to quote in the first place.
          event.preventDefault();
          event.clipboardData.setData('text/plain', toTsv(matrix));
          event.clipboardData.setData('text/html', toClipboardHtml(matrix));

          // A copy that writes to the clipboard leaves nothing on screen to say
          // it worked — the range looks the same before and after. The count is
          // what confirms the right block went, which matters most when the
          // selection runs past the bottom of the viewport.
          toast.success({
            title: t('itemTable.copiedToClipboard', 'Copied to clipboard'),
            description: t('itemTable.copiedCells', '{{count}} cells copied', {
              count: cellSelection.cellCount,
            }),
          });
        }}
      >
        {tree ? (
          <TreeGridTable
            tree={tree}
            columns={columns}
            tableProps={tableProps}
            cellNavigation={cellNav.treeRows}
            before={beforeBody}
            after={afterBody}
            bodyRef={localBodyRef}
            setBodyRef={handleBodyRef}
            bodyProps={collectionProps}
            isBodyTabStop={
              hasRows && !isBodyReplaced && !isFocusedTreeRowMounted
            }
            revealRow={revealTreeKey}
            pageSize={cellNav.pageSize}
            // oxlint-disable-next-line tasty/no-style-prop -- the columns' resolved total width sizes the native table
            style={tableStyle}
          >
            {bodyRows}
          </TreeGridTable>
        ) : (
          <table
            {...tableProps}
            // oxlint-disable-next-line tasty/no-style-prop -- the columns' resolved total width sizes the native table
            style={tableStyle}
          >
            {beforeBody}
            <tbody
              data-element="Body"
              data-collection={dragCollectionId}
              {...collectionProps}
              ref={handleBodyRef}
            >
              {bodyRows}
            </tbody>
            {afterBody}
          </table>
        )}
      </div>
      {/* The ring of focus parked on the scroller, drawn over it. */}
      {cellNav.isEnabled ? (
        <div data-element="FocusRing" aria-hidden="true" />
      ) : null}
      {/*
        Mounted per load, so each one starts its sweep, and its delay, afresh.
        `aria-busy` and the status below say it to a screen reader.
      */}
      {showLoadingLine ? (
        <div data-element="LoadingLine" aria-hidden="true" />
      ) : null}
      {/*
        A refresh is shown by sweeping the table itself, not by parking a
        spinner over it — the rows stay readable, which is the whole point of
        keeping the previous result on screen. This is what announces it.

        Always mounted, with the TEXT appearing and disappearing: a live region
        announces changes to its CONTENT, so an empty node that merely carries
        an `aria-label` says nothing, and one that is inserted already-populated
        is unreliable across screen readers. The region has to be there first
        and then fill.
      */}
      <VisuallyHidden>
        <span role="status">
          {isRefreshing ? t('itemTable.refreshing', 'Refreshing') : ''}
        </span>
      </VisuallyHidden>
      {overlay}
      {contextMenu.rendered}
      {tints.configs.map((config, index) => (
        // Keyed positionally on purpose: `configs` is deduped and stable for a
        // given set of column colours, and the theme name is not on the config.
        // Remounting one of these is harmless anyway — the tokens it registers
        // live in a permanent global slot.
        <ColumnTintRegistrar key={index} config={config} />
      ))}
      {footer}
    </TableElement>
  );
}
