import { getInteractionModality } from '@react-aria/interactions';
import { isMac } from '@react-aria/utils';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useGlobalStyles } from '@tenphi/tasty';
import clsx from 'clsx';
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
import { useTreeItem, VisuallyHidden } from 'react-aria';
// Whether a keyboard or screen reader drag runs. The public barrel does not
// export it; react-aria-components reads it from this path too.
import { isVirtualDragging } from 'react-aria/private/dnd/DragManager';

import { useEvent } from '../../hooks/use-event';
import { useI18n } from '../../i18n/use-i18n';
import { DirectionIcon } from '../../icons/DirectionIcon';
import { MoreIcon } from '../../icons/MoreIcon';
import { useSlotProps } from '../../providers/SlotProvider';
import { getColorTheme, useColorTheme } from '../../tokens/color-theme';
import { usePaletteVersion } from '../../tokens/palette-config';
import { SIZE_NAME_TO_KEY, SIZES } from '../../tokens/sizes';
import { mergeProps } from '../../utils/merge-props';
import { pickBaseCustomizationProps } from '../../utils/pick-base-customization-props';
import { mergeStyleLayers } from '../../utils/styles';
import { rangeWithRows } from '../../utils/virtual-width';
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
import { TextItemWithNativeLink } from '../TextItem/TextItem';
import { useToast } from '../Toast/use-toast';

import { renderColumnHeaderContent, resolveColumnSort } from './column-header';
import { columnCellClassName } from './column-styles';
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
import { RowAction, RowActionContext } from './RowAction';
import {
  TableElement,
  TableHeaderItem,
  TableTreeToggle,
  TableTreeTogglePlaceholder,
} from './styled';
import { buildTableBodyItems } from './table-body-sections';
import { bodyRowContext, treeRowState } from './table-tree';
import { TableHeaderCell } from './TableHeaderCell';
import { TableRow, TableRowDropIndicator } from './TableRow';
import { TableRowLink } from './TableRowLink';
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
import {
  freezeColumnWidths,
  getColumnText,
  getColumnValue,
} from './use-table-columns';
import {
  ROW_NUMBER_COLUMN_KEY,
  SELECTION_COLUMN_KEY,
} from './use-table-selection';
import { useTableTooltipRefresh } from './use-table-tooltip-refresh';

import type { Key, Node } from '@react-types/shared';
import type { Virtualizer } from '@tanstack/react-virtual';
import type { Styles } from '@tenphi/tasty';
import type {
  AnchorHTMLAttributes,
  CSSProperties,
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  ReactNode,
  PointerEvent as ReactPointerEvent,
  RefObject,
} from 'react';
import type { DroppableCollectionState, TreeState } from 'react-stately';
import type { NavigateArg } from '../../providers/navigation.types';
import type { ColorThemeConfig } from '../../tokens/color-theme';
import type { CubeMenuTriggerProps } from '../Menu/MenuTrigger';
import type { ColumnSortState } from './column-header';
import type { SettlingOffsets } from './row-reveal';
import type { TableBodyItem, TableBodySections } from './table-body-sections';
import type { TableTreeNode } from './table-tree';
import type {
  CubeResolvedColumn,
  CubeTableCellContext,
  CubeTableCellMenuContext,
  CubeTableColumnGroupHeader,
  CubeTableColumnLayout,
  CubeTableLayoutProps,
  CubeTableLoadingIndicator,
  CubeTableRowContext,
  CubeTableRowSection,
  CubeTableRowSize,
  CubeTableSort,
  CubeTableSortDirection,
} from './types';
import type { useCellSelection } from './use-cell-selection';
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

/** A `RowAction`'s tab stop: see `RowActionContext`. */
function rowActionTabIndex(holdsTabStop: boolean, isFocusableRow: boolean) {
  if (holdsTabStop) return 0;
  return isFocusableRow ? -1 : undefined;
}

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

/** Visual/behavioural overrides a table adapter may attach to a single row. */
export interface CubeTableRowRenderProps {
  isDimmed?: boolean;
  mods?: Record<string, boolean | undefined>;
  styles?: Styles;
  height?: number;
  qa?: string;
  tooltip?: string;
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
    nodes: Node<TableTreeNode<T>>[];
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

/**
 * Floor on the prefetch distance, for a table too short to measure usefully —
 * an unbounded one reports a viewport of nearly zero before it has any rows.
 */
const MIN_LOAD_MORE_MARGIN = 200;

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

function pinStyle(column: CubeResolvedColumn): CSSProperties | undefined {
  if (column.pinOffset == null) return undefined;

  return { ['--pin-offset' as any]: `${column.pinOffset}px` };
}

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

/** Browsers clamp a native `colspan` to this many columns. */
const MAX_NATIVE_COLSPAN = 1000;

/**
 * The native spans that cover a row-spanning caption's `span` columns, in
 * order: one cell per 1000 columns. A section caption and a full-width row
 * each fill the extra cells with their own element.
 */
function captionColSpans(span: number) {
  const spans: number[] = [];

  for (let start = 0; start < span; start += MAX_NATIVE_COLSPAN) {
    spans.push(Math.min(span - start, MAX_NATIVE_COLSPAN));
  }

  return spans;
}

/**
 * Where a cell sits in its merged run: `first` continues below, `middle` both
 * ways, `last` only above. A run of one is not merged at all.
 */
function mergePosition(
  runStarts: readonly number[] | undefined,
  rowIndex: number,
): 'first' | 'middle' | 'last' | undefined {
  const start = runStarts?.[rowIndex];

  if (start == null) return undefined;

  const continuesBelow = runStarts![rowIndex + 1] === start;

  if (start !== rowIndex) return continuesBelow ? 'middle' : 'last';

  return continuesBelow ? 'first' : undefined;
}

/** Default text keeps its tooltip tree while the virtual window moves. */
function TableCellContent<T>({
  column,
  row,
  rowIndex,
  nativeLinkProps,
}: {
  column: CubeResolvedColumn<T>;
  row: T;
  rowIndex: number;
  nativeLinkProps?: AnchorHTMLAttributes<HTMLAnchorElement>;
}): ReactNode {
  const text = getColumnText(column, row, rowIndex);
  return column.autoHeight || text == null ? (
    text
  ) : (
    <TextItemWithNativeLink nativeLinkProps={nativeLinkProps}>
      {text}
    </TextItemWithNativeLink>
  );
}

function renderCellValue(
  rendered: ReactNode,
  autoHeight?: boolean,
  nativeLinkProps?: AnchorHTMLAttributes<HTMLAnchorElement>,
): ReactNode {
  const isText =
    typeof rendered === 'string' ||
    typeof rendered === 'number' ||
    typeof rendered === 'bigint';

  // TextItem supplies truncation and its tooltip without Item's hotkey hooks.
  // Wrapping columns render the text directly instead.
  return isText && !autoHeight ? (
    <TextItemWithNativeLink nativeLinkProps={nativeLinkProps}>
      {String(rendered)}
    </TextItemWithNativeLink>
  ) : isText ? (
    String(rendered)
  ) : rendered != null && typeof rendered !== 'boolean' ? (
    <div
      data-element="CellContent"
      data-native-row-content={nativeLinkProps ? '' : undefined}
    >
      {rendered}
    </div>
  ) : (
    rendered
  );
}

function renderCellContent<T>(
  column: CubeResolvedColumn<T>,
  row: T,
  rowIndex: number,
  ctx: CubeTableCellContext<T>,
  nativeLinkProps?: AnchorHTMLAttributes<HTMLAnchorElement>,
): ReactNode {
  if (!column.render) {
    return column.isStructural ? null : (
      <TableCellContent
        column={column}
        row={row}
        rowIndex={rowIndex}
        nativeLinkProps={nativeLinkProps}
      />
    );
  }

  return renderCellValue(
    column.render(
      column.isStructural ? undefined : getColumnValue(column, row, rowIndex),
      row,
      rowIndex,
      ctx,
    ),
    column.autoHeight,
    nativeLinkProps,
  );
}

/**
 * The id of one of a table's parts, such as a column's title or a tree cell's
 * value, from the table's own id and the keys the part belongs to. Keys rather
 * than a `useId` per cell, so a row or column the virtual window unmounts
 * comes back with the same id. Keys are URI-encoded: a space would split an
 * `aria-labelledby` list, and no encoded key contains the `:` between them.
 */
function tablePartId(tableId: string, part: string, ...keys: Key[]) {
  return [
    tableId,
    part,
    ...keys.map((key) => encodeURIComponent(String(key))),
  ].join(':');
}

/**
 * A tree column's cell content: indented to the row's level, with the expand
 * toggle — or a placeholder holding its place on a leaf — before the value.
 * The value carries `valueId`, which names the cell.
 */
function renderTreeCellContent<T>(
  entry: TableTreeNode<T>,
  isExpanded: boolean,
  expandButtonProps:
    ReturnType<typeof useTreeItem>['expandButtonProps'] | undefined,
  content: ReactNode,
  valueId: string,
) {
  return (
    <div
      data-element="TreeContent"
      // oxlint-disable-next-line tasty/no-style-prop -- a native table part styled by `TableElement`; carries the row's tree depth
      style={
        {
          '--tree-level': String(entry.level),
        } as CSSProperties
      }
    >
      {entry.children.length > 0 ? (
        <TableTreeToggle
          {...expandButtonProps}
          data-element="TreeToggle"
          tabIndex={-1}
        >
          <DirectionIcon to={isExpanded ? 'bottom' : 'right'} />
        </TableTreeToggle>
      ) : (
        <TableTreeTogglePlaceholder
          data-element="TreeToggle"
          aria-hidden="true"
        />
      )}
      <div data-element="TreeValue" id={valueId}>
        {content}
      </div>
    </div>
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
    getRowKey,
    layout,
    columnHeaderPaths,
    onScrollerRef,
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
    loadMoreMargin,
    pinnedTopRows,
    pinnedBottomRows,
    cellSelection,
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
  const rowTreeState = (rowIndex: number) => {
    const node = tree?.entries[rowIndex];

    return node ? treeRowState(node, tree.state.expandedKeys) : undefined;
  };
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
   * Whether a cell is inside the current range.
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
   */
  function focusPressedCell(cell: HTMLElement) {
    if (cellNav.isEnabled) cell.focus({ preventScroll: true });
    else scrollerRef.current?.focus({ preventScroll: true });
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
  function cellSelectionProps(
    rowKey: Key,
    columnKey: string,
    // `canSelectCell`, asked once by the renderer for this and `aria-selected`.
    isSelectable: boolean,
    pinnedEdge?: 'top' | 'bottom',
    // Opens the cell's menu on a click; returns whether it opened.
    onSelectedCellClick?: (event: ReactMouseEvent<HTMLElement>) => boolean,
  ) {
    // A vetoed cell gets no handlers at all, so it is inert rather than merely
    // unpainted: pressing it neither starts a range nor disturbs the standing
    // one, which is how ag-grid treats a press on its row-number column.
    if (!cellSelection || !isSelectable) return undefined;

    const isThisCell = (cell: { rowKey: Key; columnKey: string } | null) =>
      cell?.rowKey === rowKey && cell.columnKey === columnKey;

    return {
      onPointerDown: (event: ReactPointerEvent<HTMLTableCellElement>) => {
        tapCellRef.current = null;
        pressedCellRef.current = null;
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

        focusPressedCell(event.currentTarget);

        cellSelection.isDraggingRef.current = true;
        setIsRangeDragging(true);
      },
      onPointerCancel: () => {
        tapCellRef.current = null;
        pressedCellRef.current = null;
      },
      onClick: (event: ReactMouseEvent<HTMLTableCellElement>) => {
        const tap = tapCellRef.current;
        const pressed = pressedCellRef.current;

        tapCellRef.current = null;
        pressedCellRef.current = null;
        if (isThisCell(pressed)) {
          onSelectedCellClick?.(event);

          return;
        }
        if (!isThisCell(tap)) return;

        // A tap on the cell that is already the selection opens its menu, as
        // a click does.
        if (
          !event.shiftKey &&
          isSoleSelectedCell(rowKey, columnKey) &&
          onSelectedCellClick?.(event)
        ) {
          return;
        }

        // Shift with a hardware keyboard grows the range, as on a click.
        if (event.shiftKey) cellSelection.extendTo(rowKey, columnKey);
        else cellSelection.select(rowKey, columnKey);
        focusPressedCell(event.currentTarget);
      },
      onPointerEnter: (event: ReactPointerEvent<HTMLTableCellElement>) => {
        if (!cellSelection.isDraggingRef.current) return;

        // Reachable by press and by shift-click, but never by dragging THROUGH.
        // A pinned row sits over the scrolling ones, so a downward drag brushes
        // it long before reaching the end of the data — and being last in the
        // row order, that would snap the range to the whole rest of the grid.
        if (pinnedEdge) return;

        cellSelection.extendTo(rowKey, columnKey);
        // Focus follows the range's far corner, as on a shift-click, so
        // `Shift` and an arrow grow the range from there.
        if (cellSelection.mode === 'range') {
          focusPressedCell(event.currentTarget);
        }
      },
    };
  }

  /** The pinned edge a row was rendered at, as the documented section name. */
  function sectionOf(pinnedEdge?: 'top' | 'bottom'): CubeTableRowSection {
    if (pinnedEdge === 'top') return 'pinnedTop';
    if (pinnedEdge === 'bottom') return 'pinnedBottom';

    return 'body';
  }

  /**
   * Marks the trailing column.
   *
   * Two things hang off it. Its resize handle tucks fully inside rather than
   * straddling a boundary that is not there — left hanging it puts half its
   * width past the table, and the scroller gains a few pixels of horizontal
   * scroll onto blank space. And it draws no vertical rule: that rule would
   * land flush against the frame and read as a doubled edge. A card table
   * whose columns end short of the frame (`trailing-space`) draws it, since
   * there the rule is what closes the grid.
   */
  function lastColumnFlag(column: CubeResolvedColumn<T>) {
    return column.index === columns.length - 1 ? '' : undefined;
  }

  /**
   * Which frame corner, if any, this cell sits in.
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
  function bottomCornerFlag(
    column: CubeResolvedColumn<T>,
    rowIndex: number,
    isLastRow: boolean,
    pinnedEdge?: 'top' | 'bottom',
  ) {
    if (shape !== 'card' || footer != null || hasBottomSpace) return undefined;

    const pinnedBottomCount = pinnedBottomRows?.length ?? 0;
    const isVisualLastRow =
      pinnedEdge === 'bottom'
        ? rowIndex === pinnedBottomCount - 1
        : pinnedEdge == null && isLastRow && pinnedBottomCount === 0;

    if (!isVisualLastRow) return undefined;
    if (column.index === 0) return 'start';
    // Columns that end short of the frame leave this cell inside it.
    if (column.index === columns.length - 1 && !hasTrailingSpace) return 'end';

    return undefined;
  }

  /**
   * The row band, mirrored from the `<tr>` onto its cells.
   *
   * `Row` already carries `data-odd` and publishes `#row-base` from it, which is
   * all an untinted cell needs. A TINTED cell has to pick its own band, and a
   * sub-element's state keys resolve against the table root rather than its DOM
   * parent — so the flag has to be on the cell itself. Same reason `data-pinned`
   * is mirrored.
   *
   * Pinned rows are exempt: they carry no `data-odd` on the `<tr>` either, and
   * banding a totals row would be wrong.
   */
  function cellBandFlag(rowIndex: number, pinnedEdge?: 'top' | 'bottom') {
    return pinnedEdge == null && isStriped && rowIndex % 2 === 1
      ? ''
      : undefined;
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

  function renderColumnSpacer(
    key: string,
    span: number,
    pinnedEdge?: 'top' | 'bottom',
    isLastRow = false,
  ) {
    return (
      <td
        key={key}
        data-element="ColumnSpacer"
        data-pinned={pinnedEdge}
        data-last-row={isLastRow ? '' : undefined}
        colSpan={span}
        aria-hidden="true"
        role="presentation"
      />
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
        data-last-column={lastColumnFlag(column)}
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

  function renderSelectionCell(
    column: CubeResolvedColumn<T>,
    row: T,
    rowIndex: number,
    rowKey: Key,
    isLastRow: boolean,
    pinnedEdge?: 'top' | 'bottom',
  ) {
    const canSelect = selection!.canSelect(rowKey);
    const tooltip =
      typeof selectionTooltip === 'function'
        ? selectionTooltip(row)
        : selectionTooltip;

    const checkbox = (
      <Checkbox
        isBare
        aria-label={t('itemTable.selectRow', 'Select row')}
        isSelected={selection!.isSelected(rowKey)}
        isIndeterminate={selection!.isIndeterminate(rowKey)}
        isDisabled={!canSelect}
        isReadOnly={false}
        // The checkbox's own tooltip: a `TooltipProvider` around a disabled
        // control never opens, as it takes neither hover nor focus.
        tooltip={canSelect ? undefined : tooltip}
        // Its tab stop follows the row's, as a `RowAction`'s does: a stop in
        // each row above would come before the row Tab should land on.
        excludeFromTabOrder={hasFlatRowNavigation && tabStopRow?.key !== rowKey}
        onChange={() => selection!.toggleRow(rowKey)}
      />
    );

    return (
      <td
        key={`column-cell:${column.key}`}
        data-element="Cell"
        data-key={column.key}
        data-kind="selection"
        data-pin={column.pin}
        data-pin-edge={column.isPinEdge ? '' : undefined}
        data-last-row={isLastRow ? '' : undefined}
        data-pinned={pinnedEdge}
        data-odd={cellBandFlag(rowIndex, pinnedEdge)}
        data-last-column={lastColumnFlag(column)}
        data-corner={bottomCornerFlag(column, rowIndex, isLastRow, pinnedEdge)}
        role="gridcell"
        aria-colindex={column.ariaColIndex}
        // oxlint-disable-next-line tasty/no-style-prop -- a native cell styled by `TableElement`; carries its column's measured pin offset
        style={pinStyle(column)}
        // `Checkbox` reports only the next value, so the modifier that decides
        // toggle-vs-extend is read off the event that produced it.
        //
        // `click` rather than `pointerdown`: capture on the cell still runs
        // before the checkbox's own `change` handler, and unlike pointer events
        // it carries the modifier state in every environment — including
        // keyboard activation and jsdom.
        onClickCapture={selection!.captureShift}
        onKeyDownCapture={selection!.captureShift}
      >
        <div data-element="SelectionBox">{checkbox}</div>
      </td>
    );
  }

  function renderRowMenuCell(
    column: CubeResolvedColumn<T>,
    row: T,
    rowIndex: number,
    rowKey: Key,
    isLastRow: boolean,
    pinnedEdge?: 'top' | 'bottom',
  ) {
    // The column also holds a `primaryRowAction`, so it can exist without the
    // `⋮`: with `rowContextMenu="context-only"`, or with no `rowMenu`.
    const items = hasMenuColumn ? resolveRowMenu(row, rowIndex, rowKey) : null;
    const primaryAction = primaryRowAction?.(
      row,
      bodyRowContext(
        row,
        rowKey,
        rowIndex,
        !!selection?.isSelected(rowKey),
        pinnedEdge == null ? rowTreeState(rowIndex) : undefined,
        isDropTargetRow(rowKey, pinnedEdge),
      ),
    );
    const hasPrimaryAction = primaryAction != null && primaryAction !== false;
    const menu = isMenuEmpty(items) ? null : (
      <MenuTrigger
        isDisabled={selection?.isRowDisabled(rowKey)}
        shouldRestoreFocus={tree ? undefined : false}
        onOpenChange={
          tree
            ? undefined
            : (isOpen) => handleRowMenuOpenChange(isOpen, rowKey, rowIndex)
        }
      >
        {/* Its tab stop comes from the row (`rowActionContext`). A tree row
            reaches its menu with Shift+F10 or the Menu key instead. */}
        <RowAction
          icon={<MoreIcon />}
          aria-label={t('itemTable.rowActions', 'Row actions')}
          tabIndex={tree ? -1 : undefined}
          {...rowMenuTriggerProps}
          styles={rowMenuTriggerStyles}
          isDisabled={
            selection?.isRowDisabled(rowKey) || rowMenuTriggerProps?.isDisabled
          }
        />
        <Menu onAction={menuActionHandler(row, rowKey, false)}>{items}</Menu>
      </MenuTrigger>
    );

    return (
      <td
        key={`column-cell:${column.key}`}
        data-element="Cell"
        data-key={column.key}
        data-kind="actions"
        data-pin={column.pin}
        data-pin-edge={column.isPinEdge ? '' : undefined}
        data-last-row={isLastRow ? '' : undefined}
        data-pinned={pinnedEdge}
        data-odd={cellBandFlag(rowIndex, pinnedEdge)}
        data-last-column={lastColumnFlag(column)}
        data-corner={bottomCornerFlag(column, rowIndex, isLastRow, pinnedEdge)}
        role="gridcell"
        aria-colindex={column.ariaColIndex}
        // oxlint-disable-next-line tasty/no-style-prop -- a native cell styled by `TableElement`; carries its column's measured pin offset
        style={pinStyle(column)}
      >
        {menu || hasPrimaryAction ? (
          <div data-element="RowActions">
            {primaryAction}
            {menu}
          </div>
        ) : null}
      </td>
    );
  }

  /**
   * What every `RowAction` in a body row takes from it, the `⋮` included. A
   * row flat navigation stops on puts its actions in the tab order only while
   * it holds the row tab stop, so Tab from a focused row reaches its own
   * actions; any other row, and a tree's, leaves them in the natural tab order.
   * A disabled row disables them.
   */
  function rowActionContext(row: T, rowIndex: number, rowKey: Key) {
    return {
      tabIndex: rowActionTabIndex(
        tabStopRow?.key === rowKey,
        hasFlatRowNavigation && isFocusableRow(row, rowIndex, rowKey),
      ),
      isDisabled: !!selection?.isRowDisabled(rowKey),
    };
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
          data-last-column={lastColumnFlag(column)}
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
          data-last-column={lastColumnFlag(column)}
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
    const navProps = cellNav.cellProps(null, column.key);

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
          'data-last-column': lastColumnFlag(column),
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

  function renderCell(
    column: CubeResolvedColumn<T>,
    row: T,
    rowIndex: number,
    rowKey: Key,
    isLastRow: boolean,
    // The row's pinned edge, mirrored onto its cells. Cells are what draw the
    // borders and the fill, and a sub-element cannot ask about its DOM parent's
    // mods — state keys inside `Cell` resolve against the table root.
    pinnedEdge?: 'top' | 'bottom',
    treeItemAria?: ReturnType<typeof useTreeItem>,
    nativeLinkProps?: AnchorHTMLAttributes<HTMLAnchorElement>,
  ) {
    // Section-qualified, because the same record is routinely pinned at both
    // edges. `rowKey` below stays the consumer's own — this identity is the
    // range's alone.
    const rangeKey = selectionRowKey(sectionOf(pinnedEdge), rowKey);
    if (column.key === SELECTION_COLUMN_KEY) {
      return renderSelectionCell(
        column,
        row,
        rowIndex,
        rowKey,
        isLastRow,
        pinnedEdge,
      );
    }

    if (column.key === ROW_NUMBER_COLUMN_KEY) {
      return (
        <td
          key={`column-cell:${column.key}`}
          data-element="Cell"
          data-key={column.key}
          data-kind="row-number"
          data-pin={column.pin}
          data-pin-edge={column.isPinEdge ? '' : undefined}
          data-last-row={isLastRow ? '' : undefined}
          data-pinned={pinnedEdge}
          data-odd={cellBandFlag(rowIndex, pinnedEdge)}
          data-last-column={lastColumnFlag(column)}
          data-corner={bottomCornerFlag(
            column,
            rowIndex,
            isLastRow,
            pinnedEdge,
          )}
          role="gridcell"
          aria-colindex={column.ariaColIndex}
          // oxlint-disable-next-line tasty/no-style-prop -- a native cell styled by `TableElement`; carries its column's measured pin offset
          style={pinStyle(column)}
        >
          {/*
            A pinned row is not numbered. It sits outside the sequence — a
            total is not row 1 — and numbering it would repeat a number the
            scrolling rows already own.
          */}
          {pinnedEdge ? null : rowNumbers?.[rowIndex]}
        </td>
      );
    }

    if (column.key === ROW_MENU_COLUMN_KEY) {
      return renderRowMenuCell(
        column,
        row,
        rowIndex,
        rowKey,
        isLastRow,
        pinnedEdge,
      );
    }

    const ctx: CubeTableCellContext<T> = {
      row,
      rowKey,
      rowIndex,
      columnKey: column.key,
      columnIndex: column.index,
      section: sectionOf(pinnedEdge),
      // The ROW's selection, matching the field's siblings (`isRowFocused`).
      // Cell-range membership is a different question and has its own answer in
      // `data-cell-selected`.
      isSelected: selection?.isSelected(rowKey) ?? false,
      isDropTarget: isDropTargetRow(rowKey, pinnedEdge),
      tree: pinnedEdge == null ? rowTreeState(rowIndex) : undefined,
    };

    // A merged run is drawn, not spanned: every row keeps its own cell, and
    // the ones that continue the cell above hide their value and take the
    // run's band. Pinned rows never merge.
    const runStarts =
      pinnedEdge == null ? mergedCellRuns?.get(column.key) : undefined;
    const merge = mergePosition(runStarts, rowIndex);
    const isMergeContinuation = merge === 'middle' || merge === 'last';

    const content = isMergeContinuation ? (
      // Off screen, not gone: a row read on its own still names its group.
      <VisuallyHidden>{getColumnText(column, row, rowIndex)}</VisuallyHidden>
    ) : (
      renderCellContent(column, row, rowIndex, ctx, nativeLinkProps)
    );

    const treeEntry = pinnedEdge == null ? tree?.entries[rowIndex] : undefined;
    const treeValueId =
      treeEntry && column.key === tree?.columnKey
        ? tablePartId(tableId, 'value', rowKey, column.key)
        : undefined;
    const displayContent =
      treeEntry && column.key === tree?.columnKey
        ? renderTreeCellContent(
            treeEntry,
            tree.state.expandedKeys.has(treeEntry.key),
            treeItemAria?.expandButtonProps,
            content,
            treeValueId!,
          )
        : content;

    // Resolved through tasty, not spread into `style`: the type is `Styles`, and
    // an inline style takes none of its tokens, units or state maps — a
    // `#surface-text-soft-2` there is an invalid value the browser drops.
    const columnClassName = columnCellClassName(
      typeof column.cellStyles === 'function'
        ? column.cellStyles(ctx)
        : column.cellStyles,
    );
    const extraCellProps = column.cellProps?.(ctx);
    // A tree cell is named by its value, not by the toggle beside it too
    // ("Collapse EMEA EMEA"). A name from `cellProps` wins: `aria-labelledby`
    // would outrank its `aria-label`.
    const treeLabelledBy =
      extraCellProps?.['aria-label'] == null &&
      extraCellProps?.['aria-labelledby'] == null
        ? treeValueId
        : undefined;
    // Asked once: with `isCellSelectable`, each answer looks the row up.
    const isSelectable = !!cellSelection?.canSelectCell(rangeKey, column.key);

    const CellTag = column.isRowHeader ? 'th' : 'td';

    // The link lives in the row-header cell but stretches over the whole row:
    // a `<tr>` cannot be wrapped in an `<a>`, and this is the one cell whose
    // text is the row's accessible name. ⌘-click, middle-click and "Open in
    // new tab" then work natively, which an onClick handler can never give.
    const isLinkedHeader = column.isRowHeader && nativeLinkProps !== undefined;

    return (
      <CellTag
        key={`column-cell:${column.key}`}
        data-element="Cell"
        data-key={column.key}
        data-pin={column.pin}
        data-pin-edge={column.isPinEdge ? '' : undefined}
        data-align={column.align}
        data-wrap={column.autoHeight ? '' : undefined}
        data-link={isLinkedHeader ? '' : undefined}
        data-last-row={isLastRow ? '' : undefined}
        data-pinned={pinnedEdge}
        // A merged cell bands with its run's first row, so the run reads as
        // one cell; a tint keys its band on this flag too.
        data-odd={cellBandFlag(runStarts?.[rowIndex] ?? rowIndex, pinnedEdge)}
        data-merge={merge}
        data-tint={tintSlot(
          tints,
          column.key,
          pinnedEdge == null ? 'body' : 'totals',
        )}
        data-last-column={lastColumnFlag(column)}
        data-corner={bottomCornerFlag(column, rowIndex, isLastRow, pinnedEdge)}
        data-cell-selected={
          isCellSelected(rangeKey, column.key) ? '' : undefined
        }
        // Spoken as well as painted. Only a cell a range can reach says
        // whether it is selected, so none does with cell selection off.
        aria-selected={
          isSelectable ? isCellSelected(rangeKey, column.key) : undefined
        }
        {...(column.isRowHeader
          ? { scope: 'row' as const }
          : { role: 'gridcell' as const })}
        aria-colindex={column.ariaColIndex}
        aria-labelledby={treeLabelledBy}
        // The anchor the column class's rule is built on (`column-styles.ts`).
        data-column-styles={columnClassName ? '' : undefined}
        // oxlint-disable-next-line tasty/no-style-prop -- a native cell styled by `TableElement`; carries its column's measured pin offset
        style={pinStyle(column)}
        // Chained, so a cell's own handlers don't replace the selection's.
        {...mergeProps(
          cellSelectionProps(
            rangeKey,
            column.key,
            isSelectable,
            pinnedEdge,
            cellMenu
              ? (event) => openCellMenuFromPointer(event, ctx, rangeKey)
              : undefined,
          ),
          cellNav.cellProps(rangeKey, column.key),
          cellMenu
            ? {
                // A touch long press, through `bindTouchContextMenu`. Every
                // cell is marked, where a row is only when its menu has items:
                // resolving `cellMenu` per mounted cell on every render would
                // cost rows × columns calls.
                [CONTEXT_MENU_TARGET_ATTRIBUTE]: '',
                onContextMenu: (event: ReactMouseEvent<HTMLElement>) =>
                  openCellMenuFromPointer(event, ctx, rangeKey),
                onKeyDown: (event: ReactKeyboardEvent<HTMLElement>) =>
                  openCellMenuFromKey(event, ctx, rangeKey),
              }
            : undefined,
          extraCellProps,
        )}
        // Joined rather than replaced, so a `className` from `cellProps` does
        // not silently drop the column's styles.
        className={
          clsx(columnClassName, extraCellProps?.className) || undefined
        }
      >
        {displayContent}
        {isLinkedHeader ? (
          <a
            {...nativeLinkProps}
            data-element="RowLink"
            // The row is the tab stop; the link is reached through it.
            tabIndex={-1}
            aria-label={getColumnText(column, row, rowIndex) ?? undefined}
          />
        ) : null}
      </CellTag>
    );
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

    const render = (
      nativeLinkProps?: AnchorHTMLAttributes<HTMLAnchorElement>,
    ) => (
      <tr
        key={`pinned-${edge}-${rowKey}`}
        data-element="Row"
        data-pinned={edge}
        role="row"
        aria-rowindex={pinnedRowIndex(index, edge)}
      >
        {bodyColumns.map((segment) =>
          segment.column
            ? renderCell(
                segment.column,
                row,
                index,
                rowKey,
                false,
                edge,
                undefined,
                nativeLinkProps,
              )
            : renderColumnSpacer(segment.key, segment.span, edge),
        )}
      </tr>
    );
    const link =
      !hasRowLinkColumn || selection?.isRowDisabled(rowKey)
        ? undefined
        : rowLink?.(row, index);
    return (
      <TableRowLink key={`pinned-${edge}-${rowKey}`} to={link}>
        {render}
      </TableRowLink>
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

  /** The cells of one body row. Shared by both render paths. */
  function renderRowCells(
    row: T,
    rowIndex: number,
    treeItemAria?: ReturnType<typeof useTreeItem>,
    nativeLinkProps?: AnchorHTMLAttributes<HTMLAnchorElement>,
  ) {
    const rowKey = bodyRowKey(row, rowIndex);

    return (
      <RowActionContext.Provider
        value={rowActionContext(row, rowIndex, rowKey)}
      >
        {bodyColumns.map((segment) =>
          segment.column
            ? renderCell(
                segment.column,
                row,
                rowIndex,
                rowKey,
                rowIndex === rows.length - 1,
                undefined,
                treeItemAria,
                nativeLinkProps,
              )
            : renderColumnSpacer(
                segment.key,
                segment.span,
                undefined,
                rowIndex === rows.length - 1,
              ),
        )}
      </RowActionContext.Provider>
    );
  }

  /**
   * A full-width row's one cell: the tree column's content (or, without a
   * tree, the first data column's) across every column, the row number and
   * pinned ones included. Its label stays at the start of the scrollport, in
   * the section caption's sticky layout. Native spans stop at 1000 columns, so
   * hidden spacers cover the rest and the label's containing block is widened
   * across them.
   *
   * Not windowed and never selectable: it is one cell, and it holds no values.
   */
  function renderFullWidthCells(
    row: T,
    rowIndex: number,
    treeItemAria?: ReturnType<typeof useTreeItem>,
  ) {
    const rowKey = bodyRowKey(row, rowIndex);
    const isLastRow = rowIndex === rows.length - 1;
    const span = Math.max(columnCount, 1);
    const column =
      columns.find((entry) => entry.key === tree?.columnKey) ??
      columns.find((entry) => !entry.isStructural);
    const treeEntry = tree?.entries[rowIndex];
    let content: ReactNode = null;
    // Names the cell by its value, as a tree cell is.
    let valueId: string | undefined;

    if (column) {
      // The row is one line tall whatever the column does, so the label
      // truncates with an ellipsis and a tooltip rather than wrapping. The
      // column itself passes through otherwise, so its text can be retained.
      content = renderCellContent(
        column.autoHeight ? { ...column, autoHeight: false } : column,
        row,
        rowIndex,
        {
          row,
          rowKey,
          rowIndex,
          columnKey: column.key,
          columnIndex: column.index,
          section: 'body',
          isSelected: selection?.isSelected(rowKey) ?? false,
          isDropTarget: isDropTargetRow(rowKey),
          tree: rowTreeState(rowIndex),
        },
      );

      if (treeEntry) {
        valueId = tablePartId(tableId, 'value', rowKey, column.key);
        content = renderTreeCellContent(
          treeEntry,
          tree!.state.expandedKeys.has(treeEntry.key),
          treeItemAria?.expandButtonProps,
          content,
          valueId,
        );
      }
    }

    const [firstSpan, ...gapSpans] = captionColSpans(span);

    return [
      <td
        key="full-width"
        data-element="Cell"
        data-full-width=""
        // It ends at the table's edge, so it takes the last column's rule: none,
        // unless a card table ends short of its frame.
        data-last-column=""
        data-last-row={isLastRow ? '' : undefined}
        data-odd={cellBandFlag(rowIndex)}
        role="gridcell"
        colSpan={firstSpan}
        aria-colindex={1}
        aria-colspan={span}
        aria-labelledby={valueId}
        // Focusable under cell navigation, so its label is read on the way
        // past; the range, the copy and the cell menu leave it out.
        {...cellNav.fullWidthCellProps(rowKey)}
      >
        <div data-element="FullWidthContent">
          <div data-element="FullWidthLabel">{content}</div>
        </div>
      </td>,
      ...gapSpans.map((gapSpan, index) =>
        renderColumnSpacer(
          `full-width-gap:${(index + 1) * MAX_NATIVE_COLSPAN}`,
          gapSpan,
          undefined,
          isLastRow,
        ),
      ),
    ];
  }

  /**
   * The `<tr>` shell. Virtuoso owns the element in the virtualized path (it
   * needs its own `style` and measurement attributes), so this returns the
   * props rather than the element.
   */
  function getRowElementProps(row: T, rowIndex: number) {
    const rowKey = bodyRowKey(row, rowIndex);
    const isSelected = selection?.isSelected(rowKey) ?? false;
    const isDisabled = selection?.isRowDisabled(rowKey) ?? false;
    const isDropTarget = isDropTargetRow(rowKey);
    const isClickable =
      !isDisabled &&
      (onRowAction != null ||
        (hasRowLinkColumn && rowLink?.(row, rowIndex) !== undefined));
    const extra = getRowProps?.(
      bodyRowContext(
        row,
        rowKey,
        rowIndex,
        isSelected,
        rowTreeState(rowIndex),
        isDropTarget,
      ),
    );

    return {
      'data-element': 'Row',
      'data-key': String(rowKey),
      'data-collection': dragCollectionId,
      // Lets a pointer or keyboard event resolve back to its row without a
      // closure per row.
      'data-row-index': rowIndex,
      'data-qa': extra?.qa,
      'data-odd': isStriped && rowIndex % 2 === 1 ? '' : undefined,
      'data-full-width': fullWidthRows?.has(rowIndex) ? '' : undefined,
      'data-dimmed': extra?.isDimmed ? '' : undefined,
      'data-selected': isSelected ? '' : undefined,
      'data-disabled': isDisabled ? '' : undefined,
      'data-drop-target': isDropTarget ? '' : undefined,
      role: 'row',
      // Only the resting row takes a tab stop; the rest are reached with the
      // arrow keys, a disabled one included. Off entirely when nothing on the
      // row is operable.
      tabIndex: hasFlatRowNavigation
        ? rowKey === tabStopRow?.key
          ? 0
          : -1
        : undefined,
      // Under cell navigation, a tree row is the position before its cells,
      // with a tab stop of its own while focus rests on it.
      ...cellNav.rowProps(rowKey),
      // Only meaningful in a selectable grid; announcing "not selected" on
      // every row of a plain table is noise.
      'aria-selected': selection?.isEnabled ? isSelected : undefined,
      'aria-disabled': isDisabled || undefined,
      'aria-rowindex': bodyRowIndex(rowIndex),
      title: extra?.tooltip,
      height: extra?.height,
      // A click or Enter opens the row. `TableRow` reads it too: a draggable
      // row that opens keeps Enter and its click, and drags on Alt+Enter.
      'data-clickable': isClickable ? '' : undefined,
      onClick:
        onRowAction != null
          ? (event: ReactMouseEvent) => {
              // A click that landed on a control inside the cell belongs to
              // that control — the row must not also act on it.
              if (
                isDisabled ||
                isCellControl(event.target as Element, event.currentTarget)
              ) {
                return;
              }

              onRowAction(row, rowKey);
            }
          : undefined,
      onContextMenu:
        isMenuEnabled && !isDisabled
          ? (event: ReactMouseEvent) =>
              openContextMenuFor(row, rowIndex, rowKey, event)
          : undefined,
      // A touch long press opens it too, through `bindTouchContextMenu`. Only
      // where a menu opens: a row whose resolver gives none keeps its own long
      // press (text selection, link callout).
      [CONTEXT_MENU_TARGET_ATTRIBUTE]:
        !isDisabled && hasRowMenu(row, rowIndex, rowKey) ? '' : undefined,
      ...Object.fromEntries(
        Object.entries(extra?.mods ?? {})
          .filter(([, active]) => active)
          .map(([name]) => [`data-${name}`, '']),
      ),
    } as Record<string, any>;
  }

  function renderRow(
    row: T,
    rowIndex: number,
    isVirtual = false,
    virtualIndex = rowIndex,
  ) {
    const { height, ...rowProps } = getRowElementProps(row, rowIndex);
    const rowKey = bodyRowKey(row, rowIndex);
    const treeNode = tree?.nodes[rowIndex];
    const treeEntry = tree?.entries[rowIndex];

    const render = (
      nativeLinkProps?: AnchorHTMLAttributes<HTMLAnchorElement>,
    ) => (
      <TableRow
        key={rowProps['data-key']}
        rowKey={rowKey}
        rowProps={rowProps}
        height={height}
        index={isVirtual ? virtualIndex : undefined}
        measureRef={isVirtual ? virtualizer.measureElement : undefined}
        dragState={isReorderable ? dragState : undefined}
        tree={
          treeNode && treeEntry
            ? {
                state: tree.state,
                node: treeNode,
                entry: treeEntry,
                isVirtualized: isVirtual,
                focusRow: cellNav.treeRows?.focusRow,
              }
            : undefined
        }
      >
        {(treeItemAria) =>
          fullWidthRows?.has(rowIndex)
            ? renderFullWidthCells(row, rowIndex, treeItemAria)
            : renderRowCells(
                row,
                rowIndex,
                treeItemAria,
                // A row with a menu marks its own link as a menu target, so a long
                // press there opens the row menu; a link a cell renders keeps the
                // browser's (`isNativeMenuTarget`).
                nativeLinkProps &&
                  rowProps[CONTEXT_MENU_TARGET_ATTRIBUTE] !== undefined
                  ? ({
                      ...nativeLinkProps,
                      [CONTEXT_MENU_TARGET_ATTRIBUTE]: '',
                    } as AnchorHTMLAttributes<HTMLAnchorElement>)
                  : nativeLinkProps,
              )
        }
      </TableRow>
    );
    const link =
      !hasRowLinkColumn || selection?.isRowDisabled(rowKey)
        ? undefined
        : rowLink?.(row, rowIndex);
    return (
      <TableRowLink key={`record:${rowProps['data-key']}`} to={link}>
        {render}
      </TableRowLink>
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
  function withDropIndicators(
    row: T,
    index: number,
    isVirtual = false,
    virtualIndex = index,
  ) {
    const rowKey = bodyRowKey(row, index);
    const rowNode = renderRow(row, index, isVirtual, virtualIndex);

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
  // Once per render for every row's `⋮`; layers keep a consumer's `null`
  // resets (coding.md, Tasty lint rules).
  const rowMenuTriggerStyles = mergeStyleLayers(
    ROW_MENU_TRIGGER_STYLES,
    rowMenuTriggerProps?.styles,
  );
  const hasRowLinkColumn = columns.some((column) => column.isRowHeader);
  const hasFlatRowNavigation =
    !tree &&
    (isReorderable ||
      (rowLink != null && hasRowLinkColumn) ||
      onRowAction != null ||
      isMenuEnabled);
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

  // Whether flat row navigation stops on the row: every row of a table that
  // selects, or the keys could not reach a row's checkbox. A disabled row is
  // focusable, as WAI-ARIA keeps a disabled row reachable; the row action,
  // link, menu and selection guards keep it inert.
  function isFocusableRow(row: T, index: number, key: Key) {
    return (
      selection?.isEnabled ||
      isReorderable ||
      onRowAction != null ||
      (hasRowLinkColumn && rowLink?.(row, index) !== undefined) ||
      hasRowMenu(row, index, key)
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

  useEffect(() => {
    const sentinel = sentinelRef.current;

    // Re-armed whenever `isLoadingMore` flips, so a request in flight cannot be
    // fired again by the sentinel still sitting in view.
    if (!onLoadMore || !hasMore || isLoadingMore || !scrollerEl || !sentinel) {
      return;
    }

    // jsdom, where consumers run tests, has no observer: the table then loads
    // nothing rather than throw. ListBox does the same.
    if (typeof IntersectionObserver === 'undefined') return;

    // One screen ahead by default: the request goes out while the user still
    // has a viewport of rows left to read, so the batch is usually there before
    // they arrive. Read at arm time rather than tracked — a resize mid-scroll
    // leaves the margin slightly stale, which costs nothing.
    const margin =
      loadMoreMargin ?? Math.max(scrollerEl.clientHeight, MIN_LOAD_MORE_MARGIN);

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) onLoadMoreEvent();
      },
      { root: scrollerEl, rootMargin: `0px 0px ${margin}px 0px` },
    );

    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [
    onLoadMore,
    hasMore,
    isLoadingMore,
    scrollerEl,
    loadMoreMargin,
    onLoadMoreEvent,
    rows.length,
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

  function resolveRowMenu(row: T, rowIndex: number, rowKey: Key) {
    if (!rowMenu) return null;

    return rowMenu(row, {
      row,
      rowKey,
      rowIndex,
      section: 'body',
      isSelected: selection?.isSelected(rowKey) ?? false,
      isFocused: false,
      isDropTarget: isDropTargetRow(rowKey),
    });
  }

  /** Whether a right-click or a touch long press on the row opens a menu. */
  function hasRowMenu(row: T, rowIndex: number, rowKey: Key) {
    return isMenuEnabled && !isMenuEmpty(resolveRowMenu(row, rowIndex, rowKey));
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

  function menuActionHandler(row: T, rowKey: Key, closeAfter: boolean) {
    return (action: Key) => {
      notifyRowMenuAction(action, row, rowKey);

      // `useContextMenu` leaves its popover open after an action — the same
      // happens in `Tree`, so it is the hook's behaviour rather than this
      // table's. Closing here keeps the row menu correct meanwhile; drop this
      // once the hook closes on select itself.
      if (closeAfter) contextMenu.close();
    };
  }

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
      const items = resolveRowMenu(row, rowIndex, rowKey);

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
        { children: items, onAction: menuActionHandler(row, rowKey, true) },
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
      if (willSelect) cellSelection!.select(rangeKey, columnKey);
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
      return withDropIndicators(rows[rowIndex], rowIndex, isVirtual, index);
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
  if (columnCount === 0 && isLoading) {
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
          if (!cellSelection?.range) return;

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
