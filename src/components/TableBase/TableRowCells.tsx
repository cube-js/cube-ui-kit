import clsx from 'clsx';
import { createContext, memo, useContext } from 'react';
import { VisuallyHidden } from 'react-aria';

import { useI18n } from '../../i18n/use-i18n';
import { DirectionIcon } from '../../icons/DirectionIcon';
import { MoreIcon } from '../../icons/MoreIcon';
import { mergeProps } from '../../utils/merge-props';
import { Checkbox } from '../Checkbox/Checkbox';
import { CONTEXT_MENU_TARGET_ATTRIBUTE } from '../Menu/context-menu-target';
import { Menu } from '../Menu/Menu';
import { MenuTrigger } from '../Menu/MenuTrigger';
import { TextItemWithNativeLink } from '../TextItem/TextItem';

import { columnCellClassName } from './column-styles';
import { tintSlot } from './column-tint';
import { isMenuEmpty, ROW_MENU_COLUMN_KEY } from './row-menu';
import { coverSegments, MAX_NATIVE_COLSPAN } from './row-spans';
import { RowAction, RowActionContext } from './RowAction';
import { TableTreeToggle, TableTreeTogglePlaceholder } from './styled';
import { bodyRowContext, treeRowState } from './table-tree';
import { TableRowLink } from './TableRowLink';
import { selectionRowKey } from './types';
import { getColumnText, getColumnValue } from './use-table-columns';
import {
  ROW_NUMBER_COLUMN_KEY,
  SELECTION_CHECKBOX_STYLES,
  SELECTION_COLUMN_KEY,
} from './use-table-selection';

import type { Key } from '@react-types/shared';
import type { Styles } from '@tenphi/tasty';
import type {
  AnchorHTMLAttributes,
  CSSProperties,
  FocusEvent as ReactFocusEvent,
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  ReactNode,
  PointerEvent as ReactPointerEvent,
} from 'react';
import type { useTreeItem } from 'react-aria';
import type { NavigateArg } from '../../providers/navigation.types';
import type { ColumnTints } from './column-tint';
import type { CellSpan } from './row-spans';
import type { TableTreeNode } from './table-tree';
import type {
  CubeResolvedColumn,
  CubeTableCellContext,
  CubeTableRowContext,
  CubeTableRowRenderProps,
  CubeTableRowSection,
} from './types';
import type { ColumnWindowSegment } from './use-column-window';

type NativeLinkProps = AnchorHTMLAttributes<HTMLAnchorElement>;

/**
 * What every row of a table reads alike. One object for all of them, which
 * keeps its identity until a field changes, so a change here renders every row.
 *
 * The consumer's functions are in it as given: a new one renders the rows, as
 * it may read anything.
 */
export interface TableRowSettings<T> {
  tableId: string;
  /** Every column, and what the column window mounts of them. */
  columns: readonly CubeResolvedColumn<T>[];
  segments: readonly ColumnWindowSegment<T>[];
  tints: ColumnTints;
  isStriped: boolean;
  /** Marks a flat table's rows for React Aria's search for a drop target. */
  dragCollectionId?: string;
  /** The column that holds a tree's toggles; unset in a flat table. */
  treeColumnKey?: string;

  /* keyboard */
  /** The arrow keys move between the rows of a flat table. */
  hasFlatRowNavigation: boolean;
  /** The keys move between cells, so each cell takes focus. */
  hasCellNavigation: boolean;
  isReorderable: boolean;

  /* row selection */
  isRowSelectionEnabled: boolean;
  selectionTooltip?: string | ((row: T) => string | undefined);

  /* cell selection */
  isCellSelectionEnabled: boolean;
  isCellSelectable?: (ctx: {
    row: T;
    rowKey: Key;
    columnKey: string;
    section: CubeTableRowSection;
  }) => boolean;
  hasCellMenu: boolean;

  /* row actions */
  hasRowAction: boolean;
  /** `rowLink`, when a column can hold the link. */
  rowLink?: (row: T, index: number) => NavigateArg | undefined;
  /** `rowMenu`, when a right-click opens it. */
  rowMenu?: (row: T, ctx: CubeTableRowContext<T>) => ReactNode | null;
  hasMenuTrigger: boolean;
  rowMenuTriggerProps?: Record<string, any>;
  rowMenuTriggerStyles: Styles | undefined;
  primaryRowAction?: (row: T, ctx: CubeTableRowContext<T>) => ReactNode | null;
  getRowProps?: (
    ctx: CubeTableRowContext<T>,
  ) => CubeTableRowRenderProps | undefined;
}

/**
 * The table's part in a row's events. The object and its functions keep their
 * identity and always run the table's latest code, so a row that didn't render
 * for a while never acts on an old selection. For events only: what a row
 * shows comes in its props.
 */
export interface TableRowHandlers<T> {
  toggleRow: (rowKey: Key) => void;
  captureShift: (event: { shiftKey: boolean }) => void;
  onRowClick: (event: ReactMouseEvent, row: T, rowKey: Key) => void;
  onRowContextMenu: (
    event: ReactMouseEvent,
    row: T,
    rowIndex: number,
    rowKey: Key,
  ) => void;
  onRowMenuOpenChange: (isOpen: boolean, rowKey: Key, rowIndex: number) => void;
  onRowMenuAction: (action: Key, row: T, rowKey: Key) => void;
  /** Moves focus to a tree row through cell navigation. */
  focusTreeRow: (rowKey: Key) => void;
  onTreeRowFocus: (event: ReactFocusEvent<HTMLElement>, rowKey: Key) => void;
  onFullWidthCellFocus: (
    event: ReactFocusEvent<HTMLElement>,
    rowKey: Key,
  ) => void;
  /* A data cell's, by its range identity (`selectionRowKey`). */
  onCellFocus: (
    event: ReactFocusEvent<HTMLElement>,
    rangeKey: Key,
    columnKey: string,
  ) => void;
  onCellPointerDown: (
    event: ReactPointerEvent<HTMLElement>,
    rangeKey: Key,
    columnKey: string,
  ) => void;
  onCellPointerCancel: () => void;
  onCellPointerEnter: (
    event: ReactPointerEvent<HTMLElement>,
    rangeKey: Key,
    columnKey: string,
  ) => void;
  onCellClick: (
    event: ReactMouseEvent<HTMLElement>,
    ctx: CubeTableCellContext<T>,
    rangeKey: Key,
  ) => void;
  onCellContextMenu: (
    event: ReactMouseEvent<HTMLElement>,
    ctx: CubeTableCellContext<T>,
    rangeKey: Key,
  ) => void;
  onCellMenuKey: (
    event: ReactKeyboardEvent<HTMLElement>,
    ctx: CubeTableCellContext<T>,
    rangeKey: Key,
  ) => void;
}

/** What one row shows of its own: a value per question, never a shared object. */
export interface TableRowState<T> {
  row: T;
  rowKey: Key;
  /** The row's index in the page's rows, or among its edge's pinned rows. */
  rowIndex: number;
  isLastRow: boolean;
  /** Its one cell spans every column. */
  isFullWidth: boolean;
  /** What the row-number column shows. */
  rowNumber?: number;
  /** Its places in merged runs, from `rowMerges`. */
  merges?: string;
  /** Its wide cells, from `RowSpans`, as JSON. */
  spans?: string;
  /** The frame's rounded corners its outer cells sit in. */
  corners?: 'start' | 'both';
  isSelected: boolean;
  isIndeterminate: boolean;
  isDisabled: boolean;
  canSelect: boolean;
  /** A dragged row would drop onto this one now. */
  isDropTarget: boolean;
  /** The row holds the flat table's one tab stop. */
  holdsTabStop: boolean;
  /** The columns of the cell range in this row, from `selectedColumnsOf`. */
  selectedColumns?: string;
  /** The column whose cell holds the grid's one tab stop. */
  activeColumnKey?: string;
  /** Set on a tree's row. */
  treeEntry?: TableTreeNode<T>;
  isExpanded: boolean;
}

interface TableRowCellsProps<T> extends TableRowState<T> {
  settings: TableRowSettings<T>;
  handlers: TableRowHandlers<T>;
  /**
   * The row's pinned edge, mirrored onto its cells. Cells are what draw the
   * borders and the fill, and a sub-element cannot ask about its DOM parent's
   * mods: state keys inside `Cell` resolve against the table root.
   */
  pinnedEdge?: 'top' | 'bottom';
}

type ExpandButtonProps = ReturnType<typeof useTreeItem>['expandButtonProps'];

/**
 * React Aria's props for the toggle of the tree row around it. They are new on
 * every render of the row, so they reach the toggle past its memoized cells.
 */
export const TreeToggleContext = createContext<ExpandButtonProps | undefined>(
  undefined,
);

/**
 * The native spans that cover a row-spanning caption's `span` columns, in
 * order: one cell per 1000 columns. A section caption and a full-width row
 * each fill the extra cells with their own element.
 */
export function captionColSpans(span: number) {
  const spans: number[] = [];

  for (let start = 0; start < span; start += MAX_NATIVE_COLSPAN) {
    spans.push(Math.min(span - start, MAX_NATIVE_COLSPAN));
  }

  return spans;
}

export function pinStyle(
  column: CubeResolvedColumn,
): CSSProperties | undefined {
  if (column.pinOffset == null) return undefined;

  return { ['--pin-offset' as any]: `${column.pinOffset}px` };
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
export function lastColumnFlag(
  column: CubeResolvedColumn,
  columnCount: number,
) {
  return column.index === columnCount - 1 ? '' : undefined;
}

/**
 * The id of one of a table's parts, such as a column's title or a tree cell's
 * value, from the table's own id and the keys the part belongs to. Keys rather
 * than a `useId` per cell, so a row or column the virtual window unmounts
 * comes back with the same id. Keys are URI-encoded: a space would split an
 * `aria-labelledby` list, and no encoded key contains the `:` between them.
 */
export function tablePartId(tableId: string, part: string, ...keys: Key[]) {
  return [
    tableId,
    part,
    ...keys.map((key) => encodeURIComponent(String(key))),
  ].join(':');
}

export function renderColumnSpacer(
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

type MergePosition = 'first' | 'middle' | 'last';

/** A cell's position in its merged run, and the run's first row. */
type RowMerge = [position: MergePosition | undefined, runStart: number];

/**
 * Where a cell sits in its merged run: `first` continues below, `middle` both
 * ways, `last` only above. A run of one is not merged at all.
 */
function mergePosition(
  runStarts: readonly number[],
  rowIndex: number,
): MergePosition | undefined {
  const start = runStarts[rowIndex];
  const continuesBelow = runStarts[rowIndex + 1] === start;

  if (start !== rowIndex) return continuesBelow ? 'middle' : 'last';

  return continuesBelow ? 'first' : undefined;
}

/**
 * A row's places in the table's merged runs, by column: its position in the
 * run and the run's first row. As text, so a row can tell whether it changed.
 */
export function rowMerges(
  runs: ReadonlyMap<string, readonly number[]> | undefined,
  rowIndex: number,
): string | undefined {
  // Entries, not an object by column key: a key can be `constructor`.
  const merges: [columnKey: string, merge: RowMerge][] = [];

  runs?.forEach((runStarts, columnKey) => {
    const position = mergePosition(runStarts, rowIndex);

    if (position) merges.push([columnKey, [position, runStarts[rowIndex]]]);
  });

  return merges.length ? JSON.stringify(merges) : undefined;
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
  nativeLinkProps?: NativeLinkProps;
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
  nativeLinkProps?: NativeLinkProps,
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
  nativeLinkProps?: NativeLinkProps,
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

function TreeToggle({ isExpanded }: { isExpanded: boolean }) {
  const expandButtonProps = useContext(TreeToggleContext);

  return (
    <TableTreeToggle
      {...expandButtonProps}
      data-element="TreeToggle"
      tabIndex={-1}
    >
      <DirectionIcon to={isExpanded ? 'bottom' : 'right'} />
    </TableTreeToggle>
  );
}

/**
 * A tree column's cell content: indented to the row's level, with the expand
 * toggle — or a placeholder holding its place on a leaf — before the value.
 * The value carries `valueId`, which names the cell.
 */
function renderTreeCellContent<T>(
  entry: TableTreeNode<T>,
  isExpanded: boolean,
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
        <TreeToggle isExpanded={isExpanded} />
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

/** The pinned edge a row was rendered at, as the documented section name. */
function sectionOf(pinnedEdge?: 'top' | 'bottom'): CubeTableRowSection {
  if (pinnedEdge === 'top') return 'pinnedTop';
  if (pinnedEdge === 'bottom') return 'pinnedBottom';

  return 'body';
}

/** The context the row's own callbacks receive, such as `getRowProps`. */
export function rowContext<T>(props: TableRowState<T>) {
  return bodyRowContext(
    props.row,
    props.rowKey,
    props.rowIndex,
    props.isSelected,
    props.treeEntry && treeRowState(props.treeEntry, props.isExpanded),
    props.isDropTarget,
  );
}

/** The row's menu items, whether the `⋮` or a right-click opens them. */
export function resolveRowMenu<T>(
  rowMenu: TableRowSettings<T>['rowMenu'],
  {
    row,
    rowKey,
    rowIndex,
    isSelected,
    isDropTarget,
  }: Pick<
    TableRowState<T>,
    'row' | 'rowKey' | 'rowIndex' | 'isSelected' | 'isDropTarget'
  >,
): ReactNode {
  return rowMenu?.(row, {
    row,
    rowKey,
    rowIndex,
    section: 'body',
    isSelected,
    isFocused: false,
    isDropTarget,
  });
}

/**
 * Whether flat row navigation stops on the row for a reason other than its
 * menu: every row of a table that selects, or the keys could not reach a row's
 * checkbox.
 */
export function isOperableRow<T>(
  settings: TableRowSettings<T>,
  row: T,
  rowIndex: number,
) {
  return (
    settings.isRowSelectionEnabled ||
    settings.isReorderable ||
    settings.hasRowAction ||
    settings.rowLink?.(row, rowIndex) !== undefined
  );
}

/** A `RowAction`'s tab stop: see `RowActionContext`. */
function rowActionTabIndex(holdsTabStop: boolean, isFocusableRow: boolean) {
  if (holdsTabStop) return 0;
  return isFocusableRow ? -1 : undefined;
}

/** What a row works out once for all its cells. */
interface RowParts {
  menu: ReactNode;
  merges: ReadonlyMap<string, RowMerge>;
  selectLabel: string;
  menuLabel: string;
}

/**
 * The cells of one row, body or pinned: one per mounted column, or a
 * full-width row's single one. Memoized apart from the row's `<tr>`, which
 * renders with React Aria's drag and tree state.
 */
export const TableRowCells = memo(function TableRowCells<T>(
  props: TableRowCellsProps<T>,
) {
  const {
    settings,
    row,
    rowKey,
    rowIndex,
    pinnedEdge,
    isFullWidth,
    isDisabled,
    holdsTabStop,
  } = props;
  const { t } = useI18n();

  if (isFullWidth) return renderFullWidthCells(props);

  const link = isDisabled ? undefined : settings.rowLink?.(row, rowIndex);
  const menu = resolveRowMenu(settings.rowMenu, props);
  const hasMenu = !isMenuEmpty(menu);
  const parts: RowParts = {
    menu,
    merges: new Map(props.merges ? JSON.parse(props.merges) : undefined),
    selectLabel: t('itemTable.selectRow', 'Select row'),
    menuLabel: t('itemTable.rowActions', 'Row actions'),
  };

  const segments = props.spans
    ? coverSegments(
        settings.segments,
        settings.columns,
        JSON.parse(props.spans) as CellSpan[],
      )
    : settings.segments;

  const cells = (
    <TableRowLink to={link}>
      {(linkProps) => {
        // A row with a menu marks its own link as a menu target, so a long
        // press there opens the row menu; a link a cell renders keeps the
        // browser's (`isNativeMenuTarget`).
        const nativeLinkProps =
          linkProps && hasMenu && pinnedEdge == null
            ? ({
                ...linkProps,
                [CONTEXT_MENU_TARGET_ATTRIBUTE]: '',
              } as NativeLinkProps)
            : linkProps;

        return segments.map((segment) =>
          segment.column
            ? renderCell(
                props,
                segment.column,
                parts,
                nativeLinkProps,
                segment.last,
              )
            : renderColumnSpacer(
                segment.key,
                segment.span,
                pinnedEdge,
                props.isLastRow,
              ),
        );
      }}
    </TableRowLink>
  );

  if (pinnedEdge) return cells;

  const isFocusableRow =
    settings.hasFlatRowNavigation &&
    (isOperableRow(settings, row, rowIndex) || hasMenu);

  return (
    // What every `RowAction` in a body row takes from it, the `⋮` included. A
    // row flat navigation stops on puts its actions in the tab order only while
    // it holds the row tab stop, so Tab from a focused row reaches its own
    // actions; any other row, and a tree's, leaves them in the natural tab
    // order. A disabled row disables them.
    <RowActionContext.Provider
      value={{
        tabIndex: rowActionTabIndex(holdsTabStop, isFocusableRow),
        isDisabled,
      }}
    >
      {cells}
    </RowActionContext.Provider>
  );
}) as <T>(props: TableRowCellsProps<T>) => ReactNode;

function renderCell<T>(
  props: TableRowCellsProps<T>,
  column: CubeResolvedColumn<T>,
  parts: RowParts,
  nativeLinkProps?: NativeLinkProps,
  // The last column a wide cell covers.
  last?: CubeResolvedColumn<T>,
) {
  switch (column.key) {
    case SELECTION_COLUMN_KEY:
      return renderSelectionCell(props, column, parts.selectLabel);
    case ROW_NUMBER_COLUMN_KEY:
      return (
        <td
          key={`column-cell:${column.key}`}
          {...structuralCellProps(props, column, 'row-number')}
        >
          {/*
            A pinned row is not numbered. It sits outside the sequence — a
            total is not row 1 — and numbering it would repeat a number the
            scrolling rows already own.
          */}
          {props.pinnedEdge ? null : props.rowNumber}
        </td>
      );
    case ROW_MENU_COLUMN_KEY:
      return renderRowMenuCell(props, column, parts);
    default:
      return renderDataCell(
        props,
        column,
        parts.merges.get(column.key),
        nativeLinkProps,
        last,
      );
  }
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
function cellBandFlag<T>(
  { settings, pinnedEdge }: TableRowCellsProps<T>,
  rowIndex: number,
) {
  return pinnedEdge == null && settings.isStriped && rowIndex % 2 === 1
    ? ''
    : undefined;
}

/** Which of the frame's bottom corners, if any, this cell sits in. */
function cornerFlag<T>(
  { corners, settings }: TableRowCellsProps<T>,
  column: CubeResolvedColumn<T>,
  last: CubeResolvedColumn<T>,
) {
  if (!corners) return undefined;

  const isAtEnd =
    corners === 'both' && last.index === settings.columns.length - 1;

  if (column.index === 0) return isAtEnd ? 'both' : 'start';

  return isAtEnd ? 'end' : undefined;
}

/**
 * What every cell of a column carries, whatever it holds. A wide cell's far
 * edge is that of `last`, the last column it covers: so is the offset of one
 * pinned to the end, which is counted from there. The pinned part's own edge
 * is on the cell's far side at the start, and on its near side at the end.
 */
function cellFrameProps<T>(
  props: TableRowCellsProps<T>,
  column: CubeResolvedColumn<T>,
  last = column,
) {
  return {
    'data-element': 'Cell',
    'data-key': column.key,
    'data-pin': column.pin,
    'data-pin-edge': column.isPinEdge || last.isPinEdge ? '' : undefined,
    'data-last-row': props.isLastRow ? '' : undefined,
    'data-pinned': props.pinnedEdge,
    'data-last-column': lastColumnFlag(last, props.settings.columns.length),
    'data-corner': cornerFlag(props, column, last),
    'aria-colindex': column.ariaColIndex,
    style: pinStyle(column.pin === 'end' ? last : column),
  };
}

/** A structural column's cell: the checkbox, the row number, the actions. */
function structuralCellProps<T>(
  props: TableRowCellsProps<T>,
  column: CubeResolvedColumn<T>,
  kind: string,
) {
  return {
    ...cellFrameProps(props, column),
    'data-kind': kind,
    'data-odd': cellBandFlag(props, props.rowIndex),
    role: 'gridcell',
  };
}

function renderSelectionCell<T>(
  props: TableRowCellsProps<T>,
  column: CubeResolvedColumn<T>,
  label: string,
) {
  const { settings, handlers, row, rowKey, canSelect } = props;
  const { selectionTooltip } = settings;
  const tooltip =
    typeof selectionTooltip === 'function'
      ? selectionTooltip(row)
      : selectionTooltip;

  return (
    <td
      key={`column-cell:${column.key}`}
      {...structuralCellProps(props, column, 'selection')}
      // `Checkbox` reports only the next value, so the modifier that decides
      // toggle-vs-extend is read off the event that produced it.
      //
      // `click` rather than `pointerdown`: capture on the cell still runs
      // before the checkbox's own `change` handler, and unlike pointer events
      // it carries the modifier state in every environment — including
      // keyboard activation and jsdom.
      onClickCapture={handlers.captureShift}
      onKeyDownCapture={handlers.captureShift}
    >
      <div data-element="SelectionBox">
        <Checkbox
          isBare
          styles={SELECTION_CHECKBOX_STYLES}
          aria-label={label}
          isSelected={props.isSelected}
          isIndeterminate={props.isIndeterminate}
          isDisabled={!canSelect}
          isReadOnly={false}
          // The checkbox's own tooltip: a `TooltipProvider` around a disabled
          // control never opens, as it takes neither hover nor focus.
          tooltip={canSelect ? undefined : tooltip}
          // Its tab stop follows the row's, as a `RowAction`'s does: a stop in
          // each row above would come before the row Tab should land on.
          excludeFromTabOrder={
            settings.hasFlatRowNavigation && !props.holdsTabStop
          }
          onChange={() => handlers.toggleRow(rowKey)}
        />
      </div>
    </td>
  );
}

function renderRowMenuCell<T>(
  props: TableRowCellsProps<T>,
  column: CubeResolvedColumn<T>,
  { menu, menuLabel }: RowParts,
) {
  const { settings, handlers, row, rowKey, rowIndex, isDisabled } = props;
  const { rowMenuTriggerProps } = settings;
  const isTree = settings.treeColumnKey != null;
  const primaryAction = settings.primaryRowAction?.(row, rowContext(props));
  const hasPrimaryAction = primaryAction != null && primaryAction !== false;
  // The column also holds a `primaryRowAction`, so it can exist without the
  // `⋮`: with `rowContextMenu="context-only"`, or with no `rowMenu`.
  const trigger =
    !settings.hasMenuTrigger || isMenuEmpty(menu) ? null : (
      <MenuTrigger
        isDisabled={isDisabled}
        shouldRestoreFocus={isTree ? undefined : false}
        onOpenChange={
          isTree
            ? undefined
            : (isOpen) => handlers.onRowMenuOpenChange(isOpen, rowKey, rowIndex)
        }
      >
        {/* Its tab stop comes from the row (`RowActionContext`). A tree row
            reaches its menu with Shift+F10 or the Menu key instead. */}
        <RowAction
          icon={<MoreIcon />}
          aria-label={menuLabel}
          tabIndex={isTree ? -1 : undefined}
          {...rowMenuTriggerProps}
          styles={settings.rowMenuTriggerStyles}
          isDisabled={isDisabled || rowMenuTriggerProps?.isDisabled}
        />
        <Menu
          onAction={(action) => handlers.onRowMenuAction(action, row, rowKey)}
        >
          {menu as any}
        </Menu>
      </MenuTrigger>
    );

  return (
    <td
      key={`column-cell:${column.key}`}
      {...structuralCellProps(props, column, 'actions')}
    >
      {trigger || hasPrimaryAction ? (
        <div data-element="RowActions">
          {primaryAction}
          {trigger}
        </div>
      ) : null}
    </td>
  );
}

/**
 * The pointer handlers of a cell a range can reach. A vetoed cell gets none at
 * all, so it is inert rather than merely unpainted: pressing it neither starts
 * a range nor disturbs the standing one, which is how ag-grid treats a press on
 * its row-number column.
 */
function cellSelectionHandlers<T>(
  handlers: TableRowHandlers<T>,
  ctx: CubeTableCellContext<T>,
  rangeKey: Key,
) {
  const { columnKey } = ctx;

  return {
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) =>
      handlers.onCellPointerDown(event, rangeKey, columnKey),
    onPointerCancel: handlers.onCellPointerCancel,
    onClick: (event: ReactMouseEvent<HTMLElement>) =>
      handlers.onCellClick(event, ctx, rangeKey),
    // Reachable by press and by shift-click, but never by dragging THROUGH.
    // A pinned row sits over the scrolling ones, so a downward drag brushes
    // it long before reaching the end of the data — and being last in the
    // row order, that would snap the range to the whole rest of the grid.
    onPointerEnter:
      ctx.section === 'body'
        ? (event: ReactPointerEvent<HTMLElement>) =>
            handlers.onCellPointerEnter(event, rangeKey, columnKey)
        : undefined,
  };
}

function cellMenuHandlers<T>(
  handlers: TableRowHandlers<T>,
  ctx: CubeTableCellContext<T>,
  rangeKey: Key,
) {
  return {
    // A touch long press, through `bindTouchContextMenu`. Every cell is
    // marked, where a row is only when its menu has items: resolving
    // `cellMenu` per mounted cell on every render would cost rows × columns
    // calls.
    [CONTEXT_MENU_TARGET_ATTRIBUTE]: '',
    onContextMenu: (event: ReactMouseEvent<HTMLElement>) =>
      handlers.onCellContextMenu(event, ctx, rangeKey),
    onKeyDown: (event: ReactKeyboardEvent<HTMLElement>) =>
      handlers.onCellMenuKey(event, ctx, rangeKey),
  };
}

function renderDataCell<T>(
  props: TableRowCellsProps<T>,
  column: CubeResolvedColumn<T>,
  // Its place in a merged run and the run's first row, if any.
  [merge, runStart]: RowMerge = [undefined, props.rowIndex],
  nativeLinkProps?: NativeLinkProps,
  // The last column a wide cell covers.
  last?: CubeResolvedColumn<T>,
) {
  const { settings, handlers, row, rowKey, rowIndex, pinnedEdge, treeEntry } =
    props;
  const columnKey = column.key;
  const section = sectionOf(pinnedEdge);
  // Section-qualified, because the same record is routinely pinned at both
  // edges. `rowKey` stays the consumer's own — this identity is the range's
  // alone.
  const rangeKey = selectionRowKey(section, rowKey);

  const ctx: CubeTableCellContext<T> = {
    row,
    rowKey,
    rowIndex,
    columnKey,
    columnIndex: column.index,
    section,
    // The ROW's selection, matching the field's siblings (`isRowFocused`).
    // Cell-range membership is a different question and has its own answer in
    // `data-cell-selected`.
    isSelected: props.isSelected,
    isDropTarget: props.isDropTarget,
    tree: treeEntry && treeRowState(treeEntry, props.isExpanded),
  };

  // A merged run is drawn, not spanned: every row keeps its own cell, and
  // the ones that continue the cell above hide their value and take the
  // run's band. Pinned rows never merge.
  const isMergeContinuation = merge === 'middle' || merge === 'last';

  const content = isMergeContinuation ? (
    // Off screen, not gone: a row read on its own still names its group.
    <VisuallyHidden>{getColumnText(column, row, rowIndex)}</VisuallyHidden>
  ) : (
    renderCellContent(column, row, rowIndex, ctx, nativeLinkProps)
  );

  const treeValueId =
    treeEntry && columnKey === settings.treeColumnKey
      ? tablePartId(settings.tableId, 'value', rowKey, columnKey)
      : undefined;
  const displayContent = treeValueId
    ? renderTreeCellContent(treeEntry!, props.isExpanded, content, treeValueId)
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
  const isSelectable =
    settings.isCellSelectionEnabled &&
    !column.isStructural &&
    (!settings.isCellSelectable ||
      !!settings.isCellSelectable({
        row,
        rowKey: rangeKey,
        columnKey,
        section,
      }));
  const isCellSelected = !!props.selectedColumns?.includes(`,${column.index},`);

  const CellTag = column.isRowHeader ? 'th' : 'td';

  // The link lives in the row-header cell but stretches over the whole row:
  // a `<tr>` cannot be wrapped in an `<a>`, and this is the one cell whose
  // text is the row's accessible name. ⌘-click, middle-click and "Open in
  // new tab" then work natively, which an onClick handler can never give.
  const isLinkedHeader = column.isRowHeader && nativeLinkProps !== undefined;

  return (
    <CellTag
      key={`column-cell:${columnKey}`}
      {...cellFrameProps(props, column, last)}
      colSpan={last && last.index - column.index + 1}
      data-align={column.align}
      data-wrap={column.autoHeight ? '' : undefined}
      data-link={isLinkedHeader ? '' : undefined}
      // A merged cell bands with its run's first row, so the run reads as
      // one cell; a tint keys its band on this flag too.
      data-odd={cellBandFlag(props, runStart)}
      data-merge={merge}
      data-tint={tintSlot(
        settings.tints,
        columnKey,
        pinnedEdge == null ? 'body' : 'totals',
      )}
      data-cell-selected={isCellSelected ? '' : undefined}
      // Spoken as well as painted. Only a cell a range can reach says
      // whether it is selected, so none does with cell selection off.
      aria-selected={isSelectable ? isCellSelected : undefined}
      {...(column.isRowHeader
        ? { scope: 'row' as const }
        : { role: 'gridcell' as const })}
      aria-labelledby={treeLabelledBy}
      // The anchor the column class's rule is built on (`column-styles.ts`).
      data-column-styles={columnClassName ? '' : undefined}
      // Chained, so a cell's own handlers don't replace the selection's.
      {...mergeProps(
        isSelectable
          ? cellSelectionHandlers(handlers, ctx, rangeKey)
          : undefined,
        settings.hasCellNavigation
          ? {
              tabIndex: props.activeColumnKey === columnKey ? 0 : -1,
              onFocus: (event: ReactFocusEvent<HTMLElement>) =>
                handlers.onCellFocus(event, rangeKey, columnKey),
            }
          : undefined,
        settings.hasCellMenu
          ? cellMenuHandlers(handlers, ctx, rangeKey)
          : undefined,
        extraCellProps,
      )}
      // Joined rather than replaced, so a `className` from `cellProps` does
      // not silently drop the column's styles.
      className={clsx(columnClassName, extraCellProps?.className) || undefined}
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
 * A full-width row's one cell: the tree column's content (or, without a
 * tree, the first data column's) across every column, the row number and
 * pinned ones included. Its label stays at the start of the scrollport, in
 * the section caption's sticky layout. Native spans stop at 1000 columns, so
 * hidden spacers cover the rest and the label's containing block is widened
 * across them.
 *
 * Not windowed and never selectable: it is one cell, and it holds no values.
 */
function renderFullWidthCells<T>(props: TableRowCellsProps<T>) {
  const { settings, handlers, row, rowKey, rowIndex, isLastRow, treeEntry } =
    props;
  const { columns, treeColumnKey } = settings;
  const span = Math.max(columns.length, 1);
  const column =
    columns.find((entry) => entry.key === treeColumnKey) ??
    columns.find((entry) => !entry.isStructural);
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
        isSelected: props.isSelected,
        isDropTarget: props.isDropTarget,
        tree: treeEntry && treeRowState(treeEntry, props.isExpanded),
      },
    );

    if (treeEntry) {
      valueId = tablePartId(settings.tableId, 'value', rowKey, column.key);
      content = renderTreeCellContent(
        treeEntry,
        props.isExpanded,
        content,
        valueId,
      );
    }
  }

  const [firstSpan, ...gapSpans] = captionColSpans(span);

  return (
    <>
      <td
        data-element="Cell"
        data-full-width=""
        // It ends at the table's edge, so it takes the last column's rule: none,
        // unless a card table ends short of its frame.
        data-last-column=""
        data-last-row={isLastRow ? '' : undefined}
        data-odd={cellBandFlag(props, rowIndex)}
        role="gridcell"
        colSpan={firstSpan}
        aria-colindex={1}
        aria-colspan={span}
        aria-labelledby={valueId}
        // Focusable under cell navigation, so its label is read on the way
        // past; the range, the copy and the cell menu leave it out.
        {...(settings.hasCellNavigation
          ? {
              tabIndex: props.activeColumnKey != null ? 0 : -1,
              onFocus: (event: ReactFocusEvent<HTMLElement>) =>
                handlers.onFullWidthCellFocus(event, rowKey),
            }
          : undefined)}
      >
        <div data-element="FullWidthContent">
          <div data-element="FullWidthLabel">{content}</div>
        </div>
      </td>
      {gapSpans.map((gapSpan, index) =>
        renderColumnSpacer(
          `full-width-gap:${(index + 1) * MAX_NATIVE_COLSPAN}`,
          gapSpan,
          undefined,
          isLastRow,
        ),
      )}
    </>
  );
}
