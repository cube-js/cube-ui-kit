import { CONTAINER_STYLES } from '@tenphi/tasty';
import { forwardRef, useMemo, useRef, useState } from 'react';

import { useCombinedRefs } from '../../hooks/use-combined-refs';
import { useWarn } from '../../hooks/use-warn';
import { useI18n } from '../../i18n/use-i18n';
import { pickBaseCustomizationProps } from '../../utils/pick-base-customization-props';
import { extractStyles, mergeStyleLayers } from '../../utils/styles';
import { DraggableCollection } from '../DraggableCollection/DraggableCollection';
import {
  ROW_ACTION_SLOT_WIDTH,
  ROW_MENU_COLUMN_KEY,
  ROW_MENU_COLUMN_WIDTH,
} from '../TableBase/row-menu';
import { useRowSpans } from '../TableBase/row-spans';
import { RowAction } from '../TableBase/RowAction';
import { filterTableTree, treeRowText } from '../TableBase/table-tree';
import { TableView } from '../TableBase/TableView';
import { useContainerWidth } from '../TableBase/use-container-width';
import { getColumnText } from '../TableBase/use-table-columns';
import {
  matchesTableSearch,
  useTableSearch,
} from '../TableBase/use-table-search';
import {
  SELECTION_COLUMN_KEY,
  SELECTION_COLUMN_WIDTH,
} from '../TableBase/use-table-selection';
import { useTableStorage } from '../TableBase/use-table-storage';
import { useTableTreeState } from '../TableBase/use-table-tree-state';

import {
  buildItemTableSections,
  sectionPageLayout,
} from './item-table-sections';
import { ItemTableBulkBar } from './ItemTableBulkBar';
import { ItemTableFooter } from './ItemTableFooter';
import {
  hasContent,
  ItemTableChromeProvider,
  ItemTableSearch,
  ItemTableToolbar,
} from './ItemTableToolbar';
import { useItemTableColumnWidths } from './use-item-table-column-widths';
import { useItemTableDragDrop } from './use-item-table-drag-drop';
import { useItemTablePagination } from './use-item-table-pagination';
import { useItemTableSelection } from './use-item-table-selection';
import { useItemTableSort } from './use-item-table-sort';
import { useItemTableTreeModel } from './use-item-table-tree-model';

import type { FocusStrategy, Key } from '@react-types/shared';
import type { ForwardedRef, ReactElement, ReactNode } from 'react';
import type { MultipleSelectionManager } from 'react-stately';
import type { CubeTableRowContext } from '../TableBase/types';
import type { CubeItemTableProps } from './types';

/**
 * Below this table width the toolbar, the bulk bar and the footer switch to
 * their narrow layouts. The widest part sets it: the full pagination footer
 * takes about 570px for a five-digit total, and overlaps when squeezed. It is
 * the scroller's inner width, so a reserved scrollbar gutter does not count.
 */
const NARROW_TABLE_WIDTH = 600;

function defaultGetRowKey<T>(rowKey: string) {
  return (row: T, index: number): Key => {
    const value = (row as any)?.[rowKey];

    return value == null ? index : (value as Key);
  };
}

/**
 * The table's selection manager, with the focused row read from and moved in
 * the tree's own manager, where a tree's row focus lives. React Aria starts a
 * keyboard drag after the focused row, and moves focus after a drop, through
 * it. Whether the collection counts as focused stays the table's: a drag's
 * start clears it, and the tree's must stay set for a row to take focus as the
 * drop target moves.
 *
 * Both overrides are configurable: `DraggableCollection` reads the manager
 * through a Proxy that binds each method, and a Proxy may not report another
 * value for a read-only, non-configurable property.
 */
function withTreeRowFocus(
  selectionManager: MultipleSelectionManager,
  treeSelectionManager: MultipleSelectionManager,
): MultipleSelectionManager {
  return Object.create(selectionManager, {
    focusedKey: {
      get: () => treeSelectionManager.focusedKey,
      configurable: true,
    },
    setFocusedKey: {
      value: (key: Key | null, childFocusStrategy?: FocusStrategy) =>
        treeSelectionManager.setFocusedKey(key, childFocusStrategy),
      configurable: true,
      writable: true,
    },
  });
}

function ItemTable<T = any>(
  props: CubeItemTableProps<T>,
  ref: ForwardedRef<HTMLDivElement>,
): ReactElement {
  const {
    data,
    columns,
    rowKey = 'id',
    getRowKey,
    sections,
    getSectionKey,
    getRowChildren,
    treeColumnKey,
    expandedKeys,
    defaultExpandedKeys,
    onExpand,
    isLoading = false,
    loadingIndicator = 'line',
    selectionMode,
    bulkActions,
    rowLink,
    onRowAction,
    rowMenu,
    rowContextMenu = false,
    onRowMenuAction,
    rowMenuTriggerProps,
    primaryRowAction,
    autoHideRowActions = false,
    bulkBarPlacement = 'floating',
    bulkBarStyles,
    selectedKeys: selectedKeysProp,
    defaultSelectedKeys,
    onSelectionChange,
    selectAllMode = 'page',
    isRowSelectable,
    selectionTooltip,
    disabledKeys,
    treeSelectionBehavior = 'cascade',
    skeletonRowCount = 6,
    emptyLabel,
    noResultsLabel,
    error,
    isFiltered,
    toolbar,
    isSearchable = false,
    searchMode = 'client',
    searchPlaceholder,
    searchValue: searchValueProp,
    defaultSearchValue,
    onSearchChange,
    searchDelay = 500,
    searchFilter,
    filters,
    actions,
    onRefresh,
    toolbarSize = 'small',
    paginationMode = 'client',
    pageSize: pageSizeProp,
    defaultPageSize = 50,
    autoHidePagination = true,
    onLoadMore,
    hasMore,
    isLoadingMore,
    loadMoreMargin,
    storageKey,
    persist,
    isReorderable = false,
    onReorder,
    dropOnRow,
    getItemDragInfo,
    getRowDragData,
    isRowDraggable,
    isResizable = false,
    columnWidths: columnWidthsProp,
    defaultColumnWidths,
    onColumnResize,
    columnContextMenu,
    onColumnMenuAction,
    columnMenuTriggerProps,
    columnMenuProps,
    onPageSizeChange,
    pageSizeOptions = [10, 20, 50, 100, 500],
    page: pageProp,
    defaultPage,
    onPageChange,
    total: totalProp,
    totalPages,
    hasNextPage,
    summary = true,
    footer,
    footerStart,
    footerCenter,
    footerEnd,
    sortMode,
    sort: sortProp,
    defaultSort,
    onSortChange,
    shape = 'plain',
    size = 'medium',
    rowHeight,
    headerHeight,
    isStriped = false,
    isHeaderHidden = false,
    isHeaderSticky = true,
    isAutoHeight = false,
    isVirtualized = 'auto',
    virtualizeThreshold = 50,
    overscan = 20,
    getRowProps,
    ariaLabel,
    qa,
    mods,
    styles,
    headerStyles,
    headerCellStyles,
    headerPreset = 'c3',
    toolbarStyles,
    searchStyles,
    footerStyles,
    bodyStyles,
    rowStyles,
    cellStyles,
    isRowMoveAnimated,
  } = props;

  const { t } = useI18n();

  const localRef = useRef<HTMLDivElement>(null);
  const rootRef = useCombinedRefs(ref, localRef);

  // Held in state, not a ref: the virtualized path's scroller is created by
  // Virtuoso and arrives through a callback, and the column layout has to
  // re-derive once it does.
  const [scrollerEl, setScrollerEl] = useState<HTMLDivElement | null>(null);
  const containerWidth = useContainerWidth(scrollerEl);
  // The table's own width, not the window's, so a table in a narrow side panel
  // gets the narrow chrome too. 0 is a hidden table (or jsdom), not a narrow one.
  const isNarrow = !!containerWidth && containerWidth < NARROW_TABLE_WIDTH;

  // Style props (`height`, `maxHeight`, `margin`, …) land on the root frame.
  // `height` matters most: there is no page-scroll mode, so bounding the table
  // is what turns the body into a scroller and pins the header.
  const rootStyles = mergeStyleLayers(
    extractStyles(props, CONTAINER_STYLES),
    styles,
  );

  const resolvedGetRowKey = useMemo(
    () => getRowKey ?? defaultGetRowKey<T>(rowKey),
    [getRowKey, rowKey],
  );

  const { treeModel, treeColumnKey: resolvedTreeColumnKey } =
    useItemTableTreeModel<T>({
      data,
      columns,
      getRowKey: resolvedGetRowKey,
      getRowChildren,
      treeColumnKey,
      isReorderable,
    });

  const {
    searchValue,
    setSearchValue,
    searchedRows,
    query,
    isFiltered: isSearching,
  } = useTableSearch<T>({
    columns,
    rows: data,
    // Tree filtering needs to preserve ancestors and descendants, so the flat
    // hook owns only the controlled/debounced value in this mode.
    mode: treeModel ? 'server' : searchMode,
    value: searchValueProp,
    defaultValue: defaultSearchValue,
    onChange: onSearchChange,
    delay: searchDelay,
    filter: searchFilter,
  });

  const searchedTree = useMemo(() => {
    if (!treeModel) return null;
    if (searchMode !== 'client' || !query) {
      return { roots: treeModel.roots, forcedExpandedKeys: new Set<Key>() };
    }

    return filterTableTree(treeModel.roots, (node) =>
      searchFilter
        ? searchFilter(node.row, query)
        : matchesTableSearch(columns, node.row, node.sourceIndex, query),
    );
  }, [treeModel, searchMode, query, searchFilter, columns]);

  const storage = useTableStorage(storageKey, persist);

  const {
    sort,
    sortedRows,
    sortedTreeRoots,
    mode: resolvedSortMode,
    toggleSort,
    setColumnSort,
  } = useItemTableSort<T>({
    columns,
    rows: searchedRows,
    tree: searchedTree,
    mode: sortMode,
    sort: sortProp,
    defaultSort,
    onSortChange,
    storage,
  });

  const hasSectionProps = sections != null || getSectionKey != null;
  const canSection =
    !treeModel &&
    !isReorderable &&
    !dropOnRow &&
    !getRowDragData &&
    paginationMode !== 'server';
  // These keys and positions feed the virtualizer's retained getItemKey
  // callback. Keep that wiring stable in uncompiled consumers too.
  const sectionModel = useMemo(
    () =>
      sections && getSectionKey && canSection
        ? buildItemTableSections(
            data,
            sortedRows,
            sections,
            getSectionKey,
            resolvedGetRowKey,
          )
        : null,
    [data, sortedRows, sections, getSectionKey, canSection, resolvedGetRowKey],
  );
  useWarn(hasSectionProps && !canSection, {
    key: ['item-table-sections-unsupported'],
    args: [
      'ItemTable:',
      'Sections are ignored for tree rows, row drag/drop and server pagination.',
    ],
  });
  useWarn(hasSectionProps && canSection && sectionModel == null, {
    key: ['item-table-sections-invalid'],
    args: [
      'ItemTable:',
      'Sections require unique section keys and getSectionKey returning a declared key for every displayed record. Falling back to the ordinary flat list.',
    ],
  });
  const orderedRows = sectionModel?.rows ?? sortedRows;

  // Search → sort → section → paginate. Captions never consume record slots.
  const pagination = useItemTablePagination<T>({
    mode: paginationMode,
    rows: orderedRows,
    treeRoots: sortedTreeRoots,
    isTree: treeModel != null,
    pageSize: pageSizeProp,
    defaultPageSize,
    onPageSizeChange,
    // A narrow footer has no room for the page size picker. Without one, a
    // single page has nothing left to page, so the footer hides with it.
    pageSizeOptions: isNarrow ? undefined : pageSizeOptions,
    page: pageProp,
    defaultPage,
    onPageChange,
    total: totalProp,
    totalPages,
    hasNextPage,
    summary,
    autoHide: autoHidePagination,
    storage,
  });

  // A flat row's name, for drag and drop announcements: the text of its
  // row-header column (the first visible one when none is marked).
  const getFlatRowText = (row: T, index: number): string | null => {
    const column =
      columns.find((entry) => !entry.isHidden && entry.isRowHeader) ??
      columns.find((entry) => !entry.isHidden && entry.isRowHeader !== false);

    return column ? getColumnText(column, row, index) : null;
  };

  const treeState = useTableTreeState<T>({
    roots: pagination.pageTreeRoots,
    allNodesByKey: treeModel?.byKey ?? new Map(),
    expandedKeys,
    defaultExpandedKeys,
    forcedExpandedKeys: searchedTree?.forcedExpandedKeys,
    disabledKeys,
    onExpand,
    ariaLabel,
  });

  const visibleTreeEntries = treeState.visibleEntries;
  const pageStart =
    paginationMode === 'client'
      ? (pagination.page - 1) * pagination.pageSize
      : 0;
  const visibleRows = treeModel ? treeState.visibleRows : pagination.pageRows;
  const visibleRowCount = visibleRows.length;
  const sectionPage = useMemo(
    () =>
      sectionModel
        ? {
            layout: sectionPageLayout(sectionModel, pageStart, visibleRowCount),
            keys: sectionModel.keys.slice(
              pageStart,
              pageStart + visibleRowCount,
            ),
          }
        : undefined,
    [sectionModel, pageStart, visibleRowCount],
  );
  const visibleRowKeys = treeModel
    ? treeState.visibleRowKeys
    : sectionPage?.keys;

  const selection = useItemTableSelection<T>({
    rows: visibleRows,
    rowKeys: visibleRowKeys,
    sortedRows: orderedRows,
    sortedRowKeys: sectionModel?.keys,
    isTree: treeModel != null,
    sortedTreeRoots,
    pageTreeRoots: pagination.pageTreeRoots,
    paginationMode,
    getRowKey: resolvedGetRowKey,
    selectionMode,
    bulkActions,
    selectedKeys: selectedKeysProp,
    defaultSelectedKeys,
    onSelectionChange,
    selectAllMode,
    isRowSelectable,
    disabledKeys,
    treeSelectionBehavior,
  });

  // The rows a drag works with, named by the current columns. The selection's own
  // collection has no names, so that new columns don't rebuild its state.
  const namedRows = selection.collection.withText((row, index) =>
    treeModel
      ? treeRowText(columns, resolvedTreeColumnKey, visibleTreeEntries[index])
      : (getFlatRowText(row, index) ?? String(resolvedGetRowKey(row, index))),
  );

  // A `ReactNode` menu applies to every row; a function decides per row. The
  // renderer only ever sees the function form.
  const resolveRowMenu = useMemo(
    () =>
      rowMenu == null
        ? undefined
        : typeof rowMenu === 'function'
          ? (rowMenu as (
              row: T,
              ctx: CubeTableRowContext<T>,
            ) => ReactNode | null)
          : () => rowMenu as ReactNode,
    [rowMenu],
  );

  // The row's actions column: the `⋮`, a primary action before it, or both.
  // `use-table-columns.ts` pins it to the end; its edge shows only while the
  // table scrolls sideways (`styled.ts`).
  const hasMenuColumn = resolveRowMenu != null && rowContextMenu === true;
  const hasPrimaryRowAction = primaryRowAction != null;
  const trailingColumns = useMemo(
    () =>
      hasMenuColumn || hasPrimaryRowAction
        ? [
            {
              key: ROW_MENU_COLUMN_KEY,
              width:
                (ROW_MENU_COLUMN_WIDTH[size] ?? ROW_MENU_COLUMN_WIDTH.medium) +
                (hasMenuColumn && hasPrimaryRowAction
                  ? ROW_ACTION_SLOT_WIDTH
                  : 0),
              align: 'center' as const,
            },
          ]
        : undefined,
    [hasMenuColumn, hasPrimaryRowAction, size],
  );

  const leadingColumns = useMemo(
    () =>
      selection.isEnabled
        ? [
            {
              key: SELECTION_COLUMN_KEY,
              width: SELECTION_COLUMN_WIDTH,
              align: 'center' as const,
            },
          ]
        : undefined,
    [selection.isEnabled],
  );

  const rowSpans = useRowSpans<T>({
    columns,
    leadingColumns,
    rows: visibleRows,
    rowKeys: visibleRowKeys,
    getRowKey: resolvedGetRowKey,
    nodes: treeModel ? visibleTreeEntries : undefined,
    expandedKeys: treeModel ? treeState.expandedKeys : undefined,
  });

  const {
    layout,
    handleColumnResize,
    handleColumnResizeEnd,
    handleContentWidthsChange,
  } = useItemTableColumnWidths<T>({
    columns,
    containerWidth,
    leadingColumns,
    trailingColumns,
    columnWidths: columnWidthsProp,
    defaultColumnWidths,
    onColumnResize,
    storage,
  });

  // The layout has already removed hidden columns and identified structural
  // ones. Resolve the header here so body windowing also retains its anchor.
  const implicitRowHeader =
    rowLink && !layout.columns.some((column) => column.isRowHeader)
      ? layout.columns.find(
          (column) => !column.isStructural && column.isRowHeader !== false,
        )?.key
      : undefined;
  const tableLayout =
    implicitRowHeader === undefined
      ? layout
      : {
          ...layout,
          columns: layout.columns.map((column) =>
            column.key === implicitRowHeader
              ? { ...column, isRowHeader: true }
              : column,
          ),
        };

  const hasBulkSelection =
    bulkActions != null &&
    bulkActions.length > 0 &&
    selection.selectedCount > 0;

  const bulkBar = hasBulkSelection ? (
    <ItemTableBulkBar<T>
      actions={bulkActions!}
      placement={bulkBarPlacement}
      styles={bulkBarStyles}
    />
  ) : null;

  const isBulkBarInToolbar = bulkBar != null && bulkBarPlacement === 'toolbar';

  const hasToolbar =
    toolbar !== undefined ||
    isSearchable ||
    hasContent(filters) ||
    hasContent(actions) ||
    onRefresh != null ||
    isBulkBarInToolbar;

  const toolbarNode = hasToolbar
    ? (toolbar ?? (
        <ItemTableToolbar
          isSearchable={isSearchable}
          filters={filters}
          // The bar takes the actions group rather than sitting beside it: the
          // two compete for the same space, and while rows are selected the
          // bulk actions are what the user is reaching for.
          actions={isBulkBarInToolbar ? bulkBar : actions}
          isLoading={isLoading}
          styles={toolbarStyles}
          searchStyles={searchStyles}
          onRefresh={onRefresh}
        />
      ))
    : null;

  const hasFooter =
    footer !== undefined ||
    pagination.control != null ||
    footerStart != null ||
    footerCenter != null ||
    footerEnd != null;

  const footerNode = hasFooter
    ? (footer ?? (
        <ItemTableFooter
          start={footerStart}
          center={footerCenter}
          end={footerEnd}
          styles={footerStyles}
          pagination={pagination.control}
          isCompact={isNarrow}
        />
      ))
    : null;

  // A page can land where no row shows: behind a search, or in a collapsed
  // parent, which leaves `data` as long as it was.
  const loadedRows = data.length
    ? `${treeModel?.byKey.size ?? data.length}:${resolvedGetRowKey(data[data.length - 1], data.length - 1)}`
    : '';

  const bodyRef = useRef<HTMLTableSectionElement>(null);

  const drag = useItemTableDragDrop<T>({
    rows: visibleRows,
    rowKeys: visibleRowKeys,
    getRowKey: resolvedGetRowKey,
    treeModel,
    isReorderable,
    selection,
    isRowSelectable,
    hasHiddenBranchRows:
      treeSelectionBehavior === 'cascade' &&
      selection.selectionMode === 'multiple' &&
      searchedTree?.roots !== treeModel?.roots,
    onReorder,
    dropOnRow,
    getItemDragInfo,
    getRowDragData,
    isRowDraggable,
  });

  /**
   * `DraggableCollection` owns the React Aria drag/drop hooks and hands the two
   * states down. It is only mounted when reordering is on, so a plain table
   * pays nothing for it.
   *
   * `RowCollection` and the `SelectionManager` from `useTableSelection` satisfy
   * its structural `state` contract — both exist even when selection itself is
   * off. In a tree the manager's focused row is the tree's (`withTreeRowFocus`).
   */
  const renderTable = (
    dragState?: any,
    dropState?: any,
    collectionProps?: Record<string, any>,
  ) => (
    <TableView<T>
      rootRef={rootRef}
      dragState={dragState}
      dropState={dropState}
      collectionProps={collectionProps}
      bodyRef={bodyRef}
      customizationProps={pickBaseCustomizationProps(props)}
      qa={qa || 'ItemTable'}
      rows={visibleRows}
      rowKeys={visibleRowKeys}
      sectionLayout={sectionPage?.layout}
      viewportWidth={containerWidth}
      // `aria-rowindex` is document-absolute by contract: on page 3 a screen
      // reader should hear "row 51 of 240", not "row 1 of 25". Infinite scroll
      // never offsets — every loaded row is already in `visibleRows`.
      // `isPaginated` already excludes infinite scroll, where every loaded row
      // is in `visibleRows` and there is no page to offset by.
      rowIndexOffset={
        treeModel
          ? 0
          : pagination.isPaginated
            ? (pagination.page - 1) * pagination.pageSize
            : 0
      }
      totalRowCount={treeModel ? visibleRows.length : pagination.total}
      getRowKey={resolvedGetRowKey}
      rowSpans={rowSpans}
      layout={tableLayout}
      onScrollerRef={setScrollerEl}
      size={size}
      shape={shape}
      rowHeight={rowHeight}
      headerHeight={headerHeight}
      isHeaderHidden={isHeaderHidden}
      isHeaderSticky={isHeaderSticky}
      isAutoHeight={isAutoHeight}
      isVirtualized={isVirtualized}
      virtualizeThreshold={virtualizeThreshold}
      overscan={overscan}
      isStriped={isStriped}
      isRowMoveAnimated={isRowMoveAnimated}
      isLoading={isLoading}
      loadingIndicator={loadingIndicator}
      selection={selection}
      selectionTooltip={selectionTooltip}
      rowLink={rowLink}
      onRowAction={onRowAction}
      onLoadMore={pagination.isInfinite ? onLoadMore : undefined}
      hasMore={hasMore}
      isLoadingMore={isLoadingMore}
      loadedRows={loadedRows}
      loadMoreMargin={loadMoreMargin}
      isReorderable={drag.isEnabled}
      isResizable={isResizable}
      onColumnResize={handleColumnResize}
      onColumnResizeEnd={handleColumnResizeEnd}
      onContentWidthsChange={handleContentWidthsChange}
      contentWidthsSource={data}
      rowMenu={resolveRowMenu}
      rowContextMenu={rowContextMenu}
      onRowMenuAction={onRowMenuAction}
      rowMenuTriggerProps={rowMenuTriggerProps}
      primaryRowAction={primaryRowAction}
      skeletonRowCount={skeletonRowCount}
      emptyLabel={emptyLabel ?? t('itemTable.noItems', 'No items')}
      noResultsLabel={
        noResultsLabel ?? t('itemTable.noResults', 'No results found')
      }
      error={error}
      toolbar={toolbarNode}
      footer={footerNode}
      isFiltered={isFiltered ?? isSearching}
      sortMode={resolvedSortMode}
      sort={sort}
      onColumnSort={toggleSort}
      onColumnSortChange={setColumnSort}
      columnContextMenu={columnContextMenu}
      onColumnMenuAction={onColumnMenuAction}
      columnMenuTriggerProps={columnMenuTriggerProps}
      columnMenuProps={columnMenuProps}
      getRowProps={getRowProps}
      ariaLabel={ariaLabel}
      styles={rootStyles}
      headerStyles={headerStyles}
      headerCellStyles={headerCellStyles}
      headerPreset={headerPreset}
      bodyStyles={bodyStyles}
      rowStyles={rowStyles}
      cellStyles={cellStyles}
      mods={{
        'auto-hide-row-actions': autoHideRowActions,
        // Checkboxes for bulk actions show on hover or focus until a row is
        // selected, then all of them, as Cloud's tables do. A table that only
        // selects, with no bulk actions, keeps them in view.
        'auto-hide-selection':
          selection.isEnabled &&
          !!bulkActions?.length &&
          selection.selectedCount === 0,
        // Two action slots, the primary one before the `⋮`, as the column's
        // width above (`RowActions` in `styled.ts`).
        'primary-row-action': hasMenuColumn && hasPrimaryRowAction,
        ...mods,
      }}
      overlay={bulkBarPlacement === 'floating' ? bulkBar : null}
      tree={
        treeModel
          ? {
              state: treeState.state,
              ariaProps: treeState.ariaProps,
              entries: visibleTreeEntries,
              columnKey: resolvedTreeColumnKey!,
            }
          : undefined
      }
    />
  );

  const table = drag.isEnabled ? (
    <DraggableCollection
      state={{
        collection: namedRows,
        selectionManager: treeModel
          ? withTreeRowFocus(
              selection.selectionManager as any,
              treeState.state.selectionManager,
            )
          : (selection.selectionManager as any),
        disabledKeys: new Set(disabledKeys ?? []),
      }}
      // The element that directly contains the rows. React Aria's
      // `ListDropTargetDelegate` measures the drop position from this element's
      // children, so pointing it at the table root would leave every drop
      // unresolvable — the row lifts but never lands.
      listRef={bodyRef}
      orderedKeys={drag.orderedKeys}
      orientation="vertical"
      onReorder={drag.onReorder}
      onItemDrop={drag.onItemDrop}
      shouldAcceptItemDrop={drag.shouldAcceptItemDrop}
      dragSelection={drag.dragSelection}
      isItemDraggable={drag.isItemDraggable}
      renderPreview={drag.renderPreview}
      getItemData={drag.getItemData}
    >
      {(dragState, dropState, collectionProps) =>
        renderTable(dragState, dropState, collectionProps)
      }
    </DraggableCollection>
  ) : (
    renderTable()
  );

  // The provider always wraps, so `ItemTable.Search` works from a custom
  // `toolbar` as well as from the built-in one.
  return (
    <ItemTableChromeProvider
      value={{
        searchValue,
        setSearchValue,
        searchPlaceholder,
        isLoading,
        onRefresh,
        selectedKeys: selection.selectedKeys,
        selectedRows: selection.selectedRows,
        selectedCount: selection.selectedCount,
        clearSelection: selection.clearSelection,
        isNarrow,
        toolbarSize,
        rootRef: localRef,
      }}
    >
      {table}
    </ItemTableChromeProvider>
  );
}

/** `forwardRef` loses the row type, so the table is cast back to a generic. */
interface ItemTableRoot {
  <T = any>(
    props: CubeItemTableProps<T> & { ref?: ForwardedRef<HTMLDivElement> },
  ): ReactElement;
  displayName?: string;
}

export interface ItemTableComponent extends ItemTableRoot {
  /** The table's search input, bound to the table's own state. */
  Search: typeof ItemTableSearch;
  /** The default toolbar row, for rebuilding it around extra content. */
  Toolbar: typeof ItemTableToolbar;
  /** The selection action bar, for placing it outside the default chrome. */
  BulkBar: typeof ItemTableBulkBar;
  /**
   * A row's icon action, in a cell's `render` or in `primaryRowAction`. Hides
   * and shows with the row's `⋮` under `autoHideRowActions`, unless
   * `autoHide={false}`.
   */
  RowAction: typeof RowAction;
}

const _ItemTable: ItemTableComponent = Object.assign(
  forwardRef(ItemTable) as unknown as ItemTableRoot,
  {
    Search: ItemTableSearch,
    Toolbar: ItemTableToolbar,
    BulkBar: ItemTableBulkBar,
    RowAction,
  },
);

_ItemTable.displayName = 'ItemTable';

export { _ItemTable as ItemTable };
