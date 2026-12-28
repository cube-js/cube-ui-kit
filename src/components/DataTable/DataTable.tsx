import { useCollator } from '@react-aria/i18n';
import { SelectionManager } from '@react-stately/selection';
import { useControlledState } from '@react-stately/utils';
import { CONTAINER_STYLES } from '@tenphi/tasty';
import { forwardRef, useMemo, useRef, useState } from 'react';
import { useMultipleSelectionState } from 'react-stately';

import { useCombinedRefs } from '../../hooks/use-combined-refs';
import { useEvent } from '../../hooks/use-event';
import { useWarn } from '../../hooks/use-warn';
import { useI18n } from '../../i18n/use-i18n';
import { pickBaseCustomizationProps } from '../../utils/pick-base-customization-props';
import { extractStyles, mergeStyleLayers } from '../../utils/styles';
import { DraggableCollection } from '../DraggableCollection/DraggableCollection';
import { ItemTableFooter } from '../ItemTable/ItemTableFooter';
import { clampPage, getPageInfo } from '../Pagination/use-pagination';
import { useRowSpans } from '../TableBase/row-spans';
import { RowCollection } from '../TableBase/RowCollection';
import {
  buildTableTree,
  reindexTableTree,
  sortTableTree,
} from '../TableBase/table-tree';
import { TableView } from '../TableBase/TableView';
import { selectionRowKey } from '../TableBase/types';
import { useCellSelection } from '../TableBase/use-cell-selection';
import {
  getDraggableColumnKeys,
  isColumnDraggable,
  useColumnOrder,
} from '../TableBase/use-column-order';
import { NUMERIC_CELL_STYLES } from '../TableBase/use-column-window';
import { useContainerWidth } from '../TableBase/use-container-width';
import {
  freezeColumnWidths,
  getColumnText,
  useTableColumns,
} from '../TableBase/use-table-columns';
import { ROW_NUMBER_COLUMN_KEY } from '../TableBase/use-table-selection';
import { compareByColumn } from '../TableBase/use-table-sort';
import { useTableSorts } from '../TableBase/use-table-sorts';
import { useTableStorage } from '../TableBase/use-table-storage';
import { useTableTreeState } from '../TableBase/use-table-tree-state';

import {
  getFullWidthRows,
  getRowNumberOffset,
  getRowNumbers,
} from './full-width-rows';
import { getMergedCellRuns } from './merged-cells';

import type { Key } from '@react-types/shared';
import type { Styles } from '@tenphi/tasty';
import type { ForwardedRef, ReactElement } from 'react';
import type {
  CubeTableColumnGroupHeader,
  CubeTableColumnLayout,
  CubeTableRowSection,
} from '../TableBase/types';
import type {
  CubeDataTableColumn,
  CubeDataTableColumnDefinition,
  CubeDataTableColumnGroup,
  CubeDataTableProps,
} from './types';

/** Wide enough for five digits at the dense default. */
const ROW_NUMBER_WIDTH = 56;

const EMPTY_WIDTHS: Record<string, number> = {};

interface DataTableColumnModel<T> {
  columns: CubeDataTableColumn<T>[];
  headerPaths: Map<string, readonly CubeTableColumnGroupHeader[]>;
}

function isColumnGroup<T>(
  column: CubeDataTableColumnDefinition<T>,
): column is CubeDataTableColumnGroup<T> {
  return 'children' in column;
}

/** Flattens the public column tree while retaining each leaf's header path. */
function buildColumnModel<T>(
  definitions: readonly CubeDataTableColumnDefinition<T>[],
): DataTableColumnModel<T> {
  const columns: CubeDataTableColumn<T>[] = [];
  const headerPaths = new Map<string, readonly CubeTableColumnGroupHeader[]>();

  function visit(
    entries: readonly CubeDataTableColumnDefinition<T>[],
    path: readonly CubeTableColumnGroupHeader[],
  ) {
    for (const entry of entries) {
      if (isColumnGroup(entry)) {
        visit(entry.children, [
          ...path,
          { key: entry.key, title: entry.title },
        ]);
      } else {
        columns.push(entry);
        if (path.length) headerPaths.set(entry.key, path);
      }
    }
  }

  visit(definitions, []);

  return { columns, headerPaths };
}

/**
 * The merge per consumer object, so a `cellStyles` that returns a shared
 * constant keeps one identity per cell rather than a fresh object on every
 * call — which is what `column-styles.ts` and tasty key their caches on.
 */
const NUMERIC_MERGED = new WeakMap<Styles, Styles>();

function withNumeric(own: Styles | null | undefined): Styles {
  if (!own) return NUMERIC_CELL_STYLES;

  let merged = NUMERIC_MERGED.get(own);

  if (!merged) {
    merged = { ...NUMERIC_CELL_STYLES, ...own };
    NUMERIC_MERGED.set(own, merged);
  }

  return merged;
}

/**
 * Folds the numeric default under a column's own `cellStyles`, in either form.
 * A function stays a function, called per cell with its result merged over the
 * default, so a numeric column keeps reacting to its cell context.
 */
function numericCellStyles<T>(
  cellStyles: CubeDataTableColumn<T>['cellStyles'],
): CubeDataTableColumn<T>['cellStyles'] {
  if (typeof cellStyles === 'function') {
    return (ctx) => withNumeric(cellStyles(ctx));
  }

  return withNumeric(cellStyles);
}

function defaultGetRowKey<T>(rowKey: string) {
  return (row: T, index: number): Key => {
    const value = (row as any)?.[rowKey];

    return value == null ? index : (value as Key);
  };
}

/**
 * A grid for query results.
 *
 * The same engine as `ItemTable` — one `TableView`, one column layout, one
 * value pipeline — with the defaults an analytical grid wants rather than a
 * list's: denser type, banded rows, resizable columns, multi-column sort, and
 * rows pinned for totals.
 *
 * It knows nothing about Cube. Measures, dimensions, pivots and drill-downs
 * reach it as leaf columns, presentational column groups, `render` output and
 * `column.header.menu` content, which is what keeps the ~34 kB of Cloud's
 * column-header menu in Cloud.
 */
function DataTable<T = any>(
  props: CubeDataTableProps<T>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const {
    data,
    columns,
    rowKey = 'id',
    getRowKey,
    getRowChildren,
    treeColumnKey,
    expandedKeys,
    defaultExpandedKeys,
    onExpand,
    pinnedTopRows,
    pinnedBottomRows,
    isLoading = false,
    loadingIndicator = 'overlay',
    skeletonRowCount,
    error,
    emptyLabel,
    noResultsLabel,
    isFiltered,
    shape = 'plain',
    // Denser than `ItemTable`'s `medium`: a result grid is read as a block, and
    // more rows on screen is the point of it.
    size = 'small',
    rowSize,
    rowHeight,
    headerHeight,
    isHeaderWrapped = false,
    isStriped = true,
    isHeaderHidden,
    isHeaderSticky,
    isAutoHeight = false,
    showRowNumbers = false,
    sortMode,
    sorts: sortsProp,
    defaultSorts,
    onSortsChange,
    paginationMode = 'client',
    page: pageProp,
    defaultPage,
    onPageChange,
    pageSize: pageSizeProp,
    defaultPageSize = 100,
    onPageSizeChange,
    pageSizeOptions,
    total: totalProp,
    totalPages,
    hasNextPage,
    summary = true,
    autoHidePagination = true,
    footerStart,
    footerCenter,
    footerEnd,
    cellSelectionMode = 'range',
    isCellSelectable,
    selectedCellRange,
    defaultSelectedCellRange,
    onCellRangeChange,
    isRowMoveAnimated,
    isResizable = true,
    columnWidths: columnWidthsProp,
    defaultColumnWidths,
    onColumnResize,
    isColumnReorderable = false,
    columnOrder,
    defaultColumnOrder,
    onColumnOrderChange,
    columnContextMenu,
    onColumnMenuAction,
    columnMenuTriggerProps,
    columnMenuProps,
    isVirtualized,
    virtualizeThreshold,
    overscan,
    getRowProps,
    isFullWidthRow,
    storageKey,
    apiRef,
    styles,
    headerStyles,
    headerCellStyles,
    bodyStyles,
    rowStyles,
    cellStyles,
    footerStyles,
    ariaLabel,
    qa,
    mods,
    ...rest
  } = props;

  const localRef = useRef<HTMLDivElement>(null);
  const rootRef = useCombinedRefs(ref, localRef);
  const [scrollerEl, setScrollerEl] = useState<HTMLElement | null>(null);
  const containerWidth = useContainerWidth(scrollerEl);

  const resolvedGetRowKey = useMemo(
    () => getRowKey ?? defaultGetRowKey<T>(rowKey),
    [getRowKey, rowKey],
  );

  const treeModel = useMemo(
    () =>
      getRowChildren
        ? buildTableTree(data, getRowChildren, resolvedGetRowKey)
        : null,
    [data, getRowChildren, resolvedGetRowKey],
  );

  useWarn(treeModel != null && treeModel.duplicateKeys.length > 0, {
    key: ['data-table-tree-duplicate-keys'],
    args: [
      'DataTable:',
      'Tree row keys must be unique across the complete hierarchy. Duplicate rows were ignored.',
    ],
  });
  useWarn(treeModel != null && treeModel.cyclicKeys.length > 0, {
    key: ['data-table-tree-cyclic-keys'],
    args: [
      'DataTable:',
      'Tree data contains a cycle. Cyclic descendants were ignored.',
    ],
  });

  const storage = useTableStorage(storageKey);

  const columnModel = useMemo(() => buildColumnModel(columns), [columns]);
  const hasColumnGroups = columnModel.headerPaths.size > 0;

  /**
   * `dataType` is presentational, so it is folded into the column here rather
   * than reaching the renderer: `number` right-aligns and takes tabular figures
   * so digits line up down the column.
   */
  const resolvedColumns = useMemo(
    () =>
      columnModel.columns.map((column) => {
        const isNumeric = column.dataType === 'number';

        return {
          ...column,
          align: column.align ?? (isNumeric ? 'end' : 'start'),
          cellStyles: isNumeric
            ? numericCellStyles(column.cellStyles)
            : column.cellStyles,
        } as CubeDataTableColumn<T>;
      }),
    [columnModel.columns],
  );

  // Applied to the SOURCE columns, before `useTableColumns`, so hidden-column
  // filtering, structural injection and pinned hoisting all still happen
  // downstream and `columnOrder` can never fight `pin`.
  const columnOrderState = useColumnOrder<T>({
    columns: resolvedColumns,
    columnOrder,
    defaultColumnOrder,
    onColumnOrderChange,
    storage,
  });
  const orderedColumns = columnOrderState.columns;

  const resolvedTreeColumnKey = useMemo(() => {
    if (!treeModel) return undefined;
    const visibleColumns = orderedColumns.filter((column) => !column.isHidden);
    return visibleColumns.some((column) => column.key === treeColumnKey)
      ? treeColumnKey
      : visibleColumns[0]?.key;
  }, [treeModel, orderedColumns, treeColumnKey]);

  useWarn(
    treeModel != null &&
      treeColumnKey != null &&
      resolvedTreeColumnKey !== treeColumnKey,
    {
      key: ['data-table-tree-column-invalid', treeColumnKey],
      args: [
        'DataTable:',
        '`treeColumnKey` must identify a visible data column. Falling back to the first visible column.',
      ],
    },
  );

  const {
    sorts,
    sortedRows,
    toggleSort,
    setColumnSort,
    mode: resolvedSortMode,
  } = useTableSorts<T>({
    columns: orderedColumns,
    rows: treeModel ? treeModel.roots.map((node) => node.row) : data,
    mode: treeModel ? 'server' : sortMode,
    sorts: sortsProp,
    defaultSorts,
    onSortsChange,
  });

  const collator = useCollator({ numeric: true, sensitivity: 'base' });
  const treeSortMode = treeModel
    ? (sortMode ??
      (orderedColumns.some((column) => column.isSortable) ? 'client' : 'off'))
    : resolvedSortMode;
  const processedTreeRoots = useMemo(() => {
    const roots = treeModel?.roots ?? [];
    if (treeSortMode !== 'client' || !sorts.length) return roots;

    const active = sorts
      .map((sort) => ({
        sort,
        column: orderedColumns.find((column) => column.key === sort.columnKey),
      }))
      .filter((entry) => entry.column != null);

    return sortTableTree(roots, (a, b) => {
      for (const { sort, column } of active) {
        const result = compareByColumn(
          column!,
          collator,
          a.row,
          a.sourceIndex,
          b.row,
          b.sourceIndex,
        );
        if (result !== 0) {
          return result * (sort.direction === 'asc' ? 1 : -1);
        }
      }
      return a.siblingIndex - b.siblingIndex;
    });
  }, [treeModel, treeSortMode, sorts, orderedColumns, collator]);

  const [pageSize, setPageSizeState] = useControlledState<number>(
    pageSizeProp as number,
    (pageSizeProp === undefined && storage.has('pageSize')
      ? (storage.initial.pageSize ?? defaultPageSize)
      : defaultPageSize) as number,
    onPageSizeChange as (value: number) => void,
  );
  const [page, setPageState] = useControlledState<number>(
    pageProp as number,
    defaultPage ?? 1,
    onPageChange as (value: number) => void,
  );

  const isPaginated = paginationMode !== 'off';
  const isServerPaginated = paginationMode === 'server';
  const total = isServerPaginated
    ? (totalProp ?? 0)
    : treeModel
      ? processedTreeRoots.length
      : sortedRows.length;

  const pageInfo = getPageInfo({
    page,
    pageSize,
    total,
    totalPages: isServerPaginated ? totalPages : undefined,
  });

  const setPage = useEvent((next: number) =>
    setPageState(clampPage(next, pageInfo.totalPages)),
  );
  const setPageSize = useEvent((next: number) => {
    setPageSizeState(next);
    setPageState(1);

    if (pageSizeProp === undefined) storage.write({ pageSize: next });
  });

  // Kept stable: TableView's `getItemKey` follows `rows`, and TanStack drops
  // every cached row position when that callback changes.
  const flatVisibleRows = useMemo(
    () =>
      paginationMode === 'client'
        ? sortedRows.slice(
            (pageInfo.page - 1) * pageSize,
            pageInfo.page * pageSize,
          )
        : sortedRows,
    [sortedRows, paginationMode, pageInfo.page, pageSize],
  );

  const pageTreeRoots = useMemo(
    () =>
      reindexTableTree(
        paginationMode === 'client'
          ? processedTreeRoots.slice(
              (pageInfo.page - 1) * pageSize,
              pageInfo.page * pageSize,
            )
          : processedTreeRoots,
      ),
    [processedTreeRoots, paginationMode, pageInfo.page, pageSize],
  );

  const treeState = useTableTreeState<T>({
    roots: pageTreeRoots,
    allNodesByKey: treeModel?.byKey ?? new Map(),
    expandedKeys,
    defaultExpandedKeys,
    onExpand,
    ariaLabel,
  });

  /** The client page that shows a row. Searched only in a `scrollToCell`. */
  function pageOfRow(key: Key) {
    if (paginationMode !== 'client') return null;

    let index: number;

    if (treeModel) {
      let node = treeModel.byKey.get(key);

      // Pages hold whole roots, and a collapsed parent shows the row on none.
      while (node?.parentKey != null) {
        if (!treeState.expandedKeys.has(node.parentKey)) return null;
        node = treeModel.byKey.get(node.parentKey);
      }

      const rootKey = node?.key;

      index = processedTreeRoots.findIndex((root) => root.key === rootKey);
    } else {
      // `getRowKey` gets a row's index on its page, as when the row renders.
      index = sortedRows.findIndex(
        (row, rowIndex) => resolvedGetRowKey(row, rowIndex % pageSize) === key,
      );
    }

    return index < 0
      ? null
      : clampPage(Math.floor(index / pageSize) + 1, pageInfo.totalPages);
  }

  const visibleTreeEntries = treeModel ? treeState.visibleEntries : undefined;
  const visibleRows = treeModel ? treeState.visibleRows : flatVisibleRows;
  const visibleRowKeys = treeModel ? treeState.visibleRowKeys : undefined;
  const visibleExpandedKeys = treeModel ? treeState.expandedKeys : undefined;

  // Asked in one place, so the rendering, the row numbers, the cell-range skip
  // and the merged runs all agree on which rows span the table.
  //
  // Both ask the consumer about every row of the page, so they are kept until
  // the rows, the columns or the predicate change. An arrow key and a range
  // step change none of them, even where the consumer writes them inline: the
  // step is the table's own state, and doesn't render the consumer.
  const fullWidthRows = useMemo(
    () =>
      getFullWidthRows({
        rows: visibleRows,
        nodes: visibleTreeEntries,
        expandedKeys: visibleExpandedKeys,
        getRowKey: resolvedGetRowKey,
        isFullWidthRow,
      }),
    [
      visibleRows,
      visibleTreeEntries,
      visibleExpandedKeys,
      resolvedGetRowKey,
      isFullWidthRow,
    ],
  );
  const leadingColumns = useMemo(
    () =>
      showRowNumbers
        ? [{ key: ROW_NUMBER_COLUMN_KEY, width: ROW_NUMBER_WIDTH }]
        : undefined,
    [showRowNumbers],
  );
  const rowSpans = useRowSpans<T>({
    columns: orderedColumns,
    leadingColumns,
    rows: visibleRows,
    rowKeys: visibleRowKeys,
    getRowKey: resolvedGetRowKey,
    nodes: visibleTreeEntries,
    expandedKeys: visibleExpandedKeys,
    fullWidthRows,
  });
  const mergedCellRuns = useMemo(
    () =>
      getMergedCellRuns(orderedColumns, visibleRows, fullWidthRows, rowSpans),
    [orderedColumns, visibleRows, fullWidthRows, rowSpans],
  );

  // Data rows are numbered and full-width rows are not, as Cube Cloud's tables
  // do. See `getRowNumberOffset` for where a page's count starts.
  //
  // Memoized so a flat client table doesn't re-ask earlier pages every render,
  // while `isFullWidthRow`, the row-key resolver and the sorted rows keep their
  // identity; a tree reruns it whenever its expanded keys change identity.
  const offsetRows = treeModel ? undefined : sortedRows;
  const offsetRoots = treeModel ? processedTreeRoots : undefined;
  const rowNumberOffset = useMemo(
    () =>
      showRowNumbers
        ? getRowNumberOffset({
            paginationMode,
            page: pageInfo.page,
            pageSize,
            rows: offsetRows,
            treeRoots: offsetRoots,
            expandedKeys: visibleExpandedKeys,
            getRowKey: resolvedGetRowKey,
            isFullWidthRow,
          })
        : 0,
    [
      showRowNumbers,
      paginationMode,
      pageInfo.page,
      pageSize,
      offsetRows,
      offsetRoots,
      visibleExpandedKeys,
      resolvedGetRowKey,
      isFullWidthRow,
    ],
  );
  const rowNumbers = showRowNumbers
    ? getRowNumbers(rowNumberOffset, visibleRows.length, fullWidthRows)
    : undefined;

  const [ownColumnWidths, setOwnColumnWidths] = useState<
    Record<string, number>
  >(
    () =>
      (columnWidthsProp === undefined && storage.has('columnWidths')
        ? (storage.initial.columnWidths ?? defaultColumnWidths)
        : defaultColumnWidths) ?? EMPTY_WIDTHS,
  );
  const [draftColumnWidths, setDraftColumnWidths] = useState<Record<
    string,
    number
  > | null>(null);
  const draftRef = useRef<Record<string, number> | null>(null);

  const baseColumnWidths = columnWidthsProp ?? ownColumnWidths;
  const columnWidths = draftColumnWidths ?? baseColumnWidths;

  /**
   * The resolved widths, for the freeze below. A ref because `layout` is
   * computed *after* this handler is defined, and `useEvent` only reads it when
   * the drag actually runs.
   */
  const layoutRef = useRef<CubeTableColumnLayout<T> | null>(null);

  const handleColumnResize = useEvent((key: string, width: number) => {
    // First move of a drag freezes the columns up to this one, so none to its
    // left moves, and the flexible ones after it give way. See
    // `freezeColumnWidths`.
    const base =
      draftRef.current ??
      freezeColumnWidths(layoutRef.current, baseColumnWidths, key);

    draftRef.current = { ...base, [key]: Math.round(width) };
    setDraftColumnWidths(draftRef.current);
  });

  const handleColumnResizeEnd = useEvent((key: string) => {
    const next = draftRef.current ?? baseColumnWidths;

    if (columnWidthsProp === undefined) {
      setOwnColumnWidths(next);
      storage.write({ columnWidths: next });
    }

    onColumnResize?.(key, next[key], next);
    draftRef.current = null;
    setDraftColumnWidths(null);
  });

  // What `TableView` measured for the `width: 'content'` columns.
  const [contentWidths, setContentWidths] = useState<Record<string, number>>();

  const layout = useTableColumns<T>({
    columns: orderedColumns,
    containerWidth,
    columnWidths,
    contentWidths,
    leadingColumns,
  });

  layoutRef.current = layout;

  const { t } = useI18n();

  // Every row a range can reach, in the order they appear on screen. Pinned rows
  // are in it: a total is a figure like any other, and having to copy it
  // separately from the column it sums is the wrong trade.
  //
  // The keys are built here rather than inside the hook so they cannot disagree
  // with the ones the renderer stamps — a pinned row is keyed by its own index
  // within its group, exactly as `renderPinnedRow` keys it. Each row also keeps
  // the index it renders with, so a copy formats it as it shows.
  //
  // A full-width row holds no values, so a range steps over it. It stays in the
  // order, marked by its position, because keyboard focus still stops on it.
  const {
    rows: selectionRows,
    keys: selectionRowKeys,
    indices: selectionRowIndices,
    fullWidth: selectionFullWidthRows,
  } = useMemo(() => {
    const order = {
      rows: [] as T[],
      keys: [] as Key[],
      indices: [] as number[],
      fullWidth: new Set<number>(),
    };
    const add = (row: T, key: Key, index: number) => {
      order.rows.push(row);
      order.keys.push(key);
      order.indices.push(index);
    };

    // Section-qualified, matching what the renderer stamps: the same record is
    // routinely pinned at both edges, and one flat key space collapsed the two
    // into whichever came first.
    pinnedTopRows?.forEach((row, index) =>
      add(
        row,
        selectionRowKey('pinnedTop', resolvedGetRowKey(row, index)),
        index,
      ),
    );
    visibleRows.forEach((row, index) => {
      if (fullWidthRows?.has(index)) order.fullWidth.add(order.rows.length);

      add(row, visibleRowKeys?.[index] ?? resolvedGetRowKey(row, index), index);
    });
    pinnedBottomRows?.forEach((row, index) =>
      add(
        row,
        selectionRowKey('pinnedBottom', resolvedGetRowKey(row, index)),
        index,
      ),
    );

    return order;
  }, [
    pinnedTopRows,
    visibleRows,
    visibleRowKeys,
    fullWidthRows,
    pinnedBottomRows,
    resolvedGetRowKey,
  ]);

  // The hook works in one flat row order; the section a row belongs to is a
  // property of where it sits in that order, so it is resolved here rather than
  // asking the consumer to track it.
  const resolveCellSelectable = useEvent(
    (row: T, rowKey: Key, columnKey: string) => {
      if (!isCellSelectable) return true;

      const index = selectionRowKeys.indexOf(rowKey);
      const topCount = pinnedTopRows?.length ?? 0;
      const bottomStart =
        selectionRowKeys.length - (pinnedBottomRows?.length ?? 0);
      const section: CubeTableRowSection =
        index < topCount
          ? 'pinnedTop'
          : index < bottomStart
            ? 'body'
            : 'pinnedBottom';

      return isCellSelectable({ row, rowKey, columnKey, section });
    },
  );

  const cellSelection = useCellSelection<T>({
    mode: cellSelectionMode,
    columns: layout.columns,
    rows: selectionRows,
    rowKeys: selectionRowKeys,
    rowIndices: selectionRowIndices,
    fullWidthRows: selectionFullWidthRows,
    rowSpans,
    pinnedTopCount: pinnedTopRows?.length,
    pinnedBottomCount: pinnedBottomRows?.length,
    isCellSelectable: isCellSelectable ? resolveCellSelectable : undefined,
    range: selectedCellRange,
    defaultRange: defaultSelectedCellRange,
    onRangeChange: onCellRangeChange,
  });

  const rootStyles = mergeStyleLayers(
    extractStyles(props, CONTAINER_STYLES),
    styles,
  );

  const smallestPageSize = pageSizeOptions?.length
    ? Math.min(...pageSizeOptions)
    : pageSize;

  const showPagination =
    isPaginated &&
    !(
      autoHidePagination &&
      !hasNextPage &&
      pageInfo.totalPages <= 1 &&
      total <= smallestPageSize
    );

  const hasFooter =
    showPagination ||
    footerStart != null ||
    footerCenter != null ||
    footerEnd != null;

  /* ── column reordering ────────────────────────────────────────────────── */

  useWarn(isColumnReorderable && hasColumnGroups, {
    key: ['data-table-grouped-column-reorder'],
    args: [
      'DataTable:',
      '`isColumnReorderable` is ignored when columns contain header groups.',
    ],
  });

  const canReorderColumns = isColumnReorderable && !hasColumnGroups;

  const headRowRef = useRef<HTMLTableRowElement>(null);
  const draggableColumnKeys = useMemo(
    () => getDraggableColumnKeys(layout.columns, canReorderColumns),
    [layout.columns, canReorderColumns],
  );
  const columnCollection = useMemo(
    () =>
      new RowCollection(
        layout.columns.filter((column) =>
          isColumnDraggable(column, canReorderColumns),
        ),
        (column) => column.key,
        new Set(),
        // The drag announcements read this — otherwise a screen reader hears
        // "Insert between  and ".
        (column) =>
          typeof column.title === 'string' ? column.title : column.key,
      ),
    [layout.columns, canReorderColumns],
  );
  /**
   * `'single'`, not `'none'`.
   *
   * `useDraggableItem` only deletes its own `onClick` — the one that would
   * hijack a screen-reader click away from the sort — when the selection mode is
   * not `'none'`, and only then does it attach the keyboard drag description.
   * Nothing is ever actually selected here.
   */
  const columnSelectionState = useMultipleSelectionState({
    selectionMode: 'single',
    disabledBehavior: 'all',
  });
  const columnSelectionManager = useMemo(
    () => new SelectionManager(columnCollection, columnSelectionState),
    [columnCollection, columnSelectionState],
  );
  const handleColumnFocus = useEvent((columnKey: string | null) => {
    columnSelectionManager.setFocusedKey(columnKey);
  });

  // One draggable column cannot be reordered, so the machinery stays unmounted
  // and the header keeps its exact DOM.
  const isColumnDragEnabled =
    canReorderColumns && draggableColumnKeys.length > 1;

  const renderTable = (
    columnDragState?: any,
    columnDropState?: any,
    headCollectionProps?: Record<string, any>,
  ) => (
    <TableView<T>
      {...rest}
      rootRef={rootRef}
      customizationProps={pickBaseCustomizationProps(props)}
      qa={qa || 'DataTable'}
      rows={visibleRows}
      rowKeys={visibleRowKeys}
      viewportWidth={containerWidth}
      fullWidthRows={fullWidthRows}
      mergedCellRuns={mergedCellRuns}
      rowSpans={rowSpans}
      pinnedTopRows={pinnedTopRows}
      pinnedBottomRows={pinnedBottomRows}
      rowNumbers={rowNumbers}
      // `aria-rowindex` counts every row, full-width ones included: it is
      // document-absolute by contract — a screen reader on page 3 should hear
      // "row 51 of 240", not "row 1 of 25".
      rowIndexOffset={
        treeModel
          ? 0
          : paginationMode === 'off'
            ? 0
            : (pageInfo.page - 1) * pageSize
      }
      totalRowCount={treeModel ? visibleRows.length : total}
      layout={layout}
      columnHeaderPaths={columnModel.headerPaths}
      // Always on, unlike `ItemTable`. A result grid is read down a column, and
      // once the values are wide and right-aligned the rule is what keeps a
      // figure attached to its column — which is why Cloud's ag-grid theme sets
      // `columnBorder` for `DataTable` and not for the list grids.
      hasColumnDividers
      cellSelection={cellSelection}
      isCellSelectable={isCellSelectable}
      getRowKey={resolvedGetRowKey}
      onScrollerRef={setScrollerEl}
      apiRef={apiRef}
      paging={{ page: pageInfo.page, pageOf: pageOfRow, setPage }}
      isLoading={isLoading}
      loadingIndicator={loadingIndicator}
      skeletonRowCount={skeletonRowCount}
      error={error}
      // Same localized fallbacks as `ItemTable`: a grid that has finished
      // loading and shows an unexplained blank rectangle reads as broken.
      emptyLabel={emptyLabel ?? t('itemTable.noItems', 'No items')}
      noResultsLabel={
        noResultsLabel ?? t('itemTable.noResults', 'No results found')
      }
      isFiltered={isFiltered}
      shape={shape}
      size={size}
      rowSize={rowSize}
      rowHeight={rowHeight}
      headerHeight={headerHeight}
      isHeaderWrapped={isHeaderWrapped}
      isStriped={isStriped}
      isRowMoveAnimated={isRowMoveAnimated}
      isHeaderHidden={isHeaderHidden}
      isHeaderSticky={isHeaderSticky}
      isAutoHeight={isAutoHeight}
      // The header shows the column name at body size — a result grid has no
      // room for the uppercase caption a list header uses.
      // `t4` throughout: a result grid is read as a block, and one step down
      // from the list preset fits noticeably more on screen without losing
      // legibility. The header takes the medium weight of the same step.
      contentPreset="t4"
      headerPreset="t4m"
      sortMode={treeSortMode}
      sorts={sorts}
      onColumnSort={toggleSort}
      onColumnSortChange={setColumnSort}
      columnContextMenu={columnContextMenu}
      onColumnMenuAction={onColumnMenuAction}
      columnMenuTriggerProps={columnMenuTriggerProps}
      columnMenuProps={columnMenuProps}
      isVirtualized={isVirtualized}
      virtualizeThreshold={virtualizeThreshold}
      overscan={overscan}
      isResizable={isResizable}
      onColumnResize={handleColumnResize}
      onColumnResizeEnd={handleColumnResizeEnd}
      onContentWidthsChange={setContentWidths}
      contentWidthsSource={data}
      getRowProps={getRowProps}
      ariaLabel={ariaLabel}
      styles={rootStyles}
      headerStyles={headerStyles}
      headerCellStyles={headerCellStyles}
      bodyStyles={bodyStyles}
      rowStyles={rowStyles}
      cellStyles={cellStyles}
      mods={mods}
      isColumnReorderable={isColumnDragEnabled}
      columnDragState={columnDragState}
      columnDropState={columnDropState}
      headCollectionProps={headCollectionProps}
      headRowRef={headRowRef}
      onColumnFocus={handleColumnFocus}
      tree={
        treeModel
          ? {
              state: treeState.state,
              ariaProps: treeState.ariaProps,
              entries: treeState.visibleEntries,
              columnKey: resolvedTreeColumnKey!,
            }
          : undefined
      }
      footer={
        hasFooter ? (
          <ItemTableFooter
            start={footerStart}
            center={footerCenter}
            end={footerEnd}
            styles={footerStyles}
            pagination={
              showPagination
                ? {
                    page: pageInfo.page,
                    pageSize,
                    total,
                    totalPages: pageInfo.totalPages,
                    pageSizeOptions,
                    summary,
                    hasNextPage,
                    onPageChange: setPage,
                    onPageSizeChange: setPageSize,
                  }
                : undefined
            }
          />
        ) : null
      }
    />
  );

  return isColumnDragEnabled ? (
    <DraggableCollection
      state={{
        collection: columnCollection as any,
        selectionManager: columnSelectionManager as any,
        disabledKeys: new Set(),
      }}
      // The element that DIRECTLY contains the header cells. React Aria's
      // `ListDropTargetDelegate` resolves a drop by measuring `[data-key]`
      // descendants of this element, so pointing it anywhere else leaves every
      // drop unresolvable — the column lifts but never lands.
      listRef={headRowRef}
      orderedKeys={draggableColumnKeys}
      orientation="horizontal"
      onReorder={columnOrderState.reorder}
    >
      {(dragState, dropState, collectionProps) =>
        renderTable(dragState, dropState, collectionProps)
      }
    </DraggableCollection>
  ) : (
    renderTable()
  );
}

const _DataTable = forwardRef(DataTable) as unknown as (<T = any>(
  props: CubeDataTableProps<T> & { ref?: ForwardedRef<HTMLDivElement> },
) => ReactElement) & { displayName?: string };

_DataTable.displayName = 'DataTable';

export { _DataTable as DataTable };
