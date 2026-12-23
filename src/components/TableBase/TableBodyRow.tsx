import { memo } from 'react';

import { CONTEXT_MENU_TARGET_ATTRIBUTE } from '../Menu/context-menu-target';

import { isMenuEmpty } from './row-menu';
import { treeRowText } from './table-tree';
import { TableRow } from './TableRow';
import { resolveRowMenu, rowContext, TableRowCells } from './TableRowCells';

import type { Node } from '@react-types/shared';
import type {
  FocusEvent as ReactFocusEvent,
  MouseEvent as ReactMouseEvent,
  ReactNode,
  Ref,
} from 'react';
import type { DraggableCollectionState, TreeState } from 'react-stately';
import type { TableTreeNode } from './table-tree';
import type {
  TableRowHandlers,
  TableRowSettings,
  TableRowState,
} from './TableRowCells';

interface TableBodyRowProps<T> extends TableRowState<T> {
  settings: TableRowSettings<T>;
  handlers: TableRowHandlers<T>;
  /** 1-based and document-absolute. */
  ariaRowIndex: number;
  /** The virtualizer's index of the row, while it windows the body. */
  virtualIndex?: number;
  /** Set with `virtualIndex`, so the virtualizer can measure the row. */
  measureRef?: Ref<HTMLTableRowElement>;
  /** Cell navigation's tab stop is the tree row itself. */
  isActiveTreeRow: boolean;
  /** React Aria's, new on each of their renders: only the `<tr>` reads them. */
  dragState?: DraggableCollectionState;
  treeState?: TreeState<TableTreeNode<T>>;
  treeNode?: Node<TableTreeNode<T>>;
}

/** The `<tr>`'s own attributes and handlers, before React Aria's. */
function rowElementProps<T>(props: TableBodyRowProps<T>): Record<string, any> {
  const {
    settings,
    handlers,
    row,
    rowKey,
    rowIndex,
    isSelected,
    isDisabled,
    treeEntry,
  } = props;
  const extra = settings.getRowProps?.(rowContext(props));
  const isClickable =
    !isDisabled &&
    (settings.hasRowAction || settings.rowLink?.(row, rowIndex) !== undefined);

  return {
    'data-element': 'Row',
    'data-key': String(rowKey),
    'data-collection': settings.dragCollectionId,
    // Lets a pointer or keyboard event resolve back to its row without a
    // closure per row.
    'data-row-index': rowIndex,
    'data-qa': extra?.qa,
    'data-odd': settings.isStriped && rowIndex % 2 === 1 ? '' : undefined,
    'data-full-width': props.isFullWidth ? '' : undefined,
    'data-dimmed': extra?.isDimmed ? '' : undefined,
    'data-selected': isSelected ? '' : undefined,
    'data-disabled': isDisabled ? '' : undefined,
    'data-drop-target': props.isDropTarget ? '' : undefined,
    role: 'row',
    // Only the resting row takes a tab stop; the rest are reached with the
    // arrow keys, a disabled one included. Off entirely when nothing on the
    // row is operable.
    tabIndex: settings.hasFlatRowNavigation
      ? props.holdsTabStop
        ? 0
        : -1
      : undefined,
    // Under cell navigation, a tree row is the position before its cells,
    // with a tab stop of its own while focus rests on it.
    ...(treeEntry && settings.hasCellNavigation
      ? {
          tabIndex: props.isActiveTreeRow ? 0 : -1,
          onFocus: (event: ReactFocusEvent<HTMLElement>) =>
            handlers.onTreeRowFocus(event, rowKey),
        }
      : undefined),
    // Only meaningful in a selectable grid; announcing "not selected" on
    // every row of a plain table is noise.
    'aria-selected': settings.isRowSelectionEnabled ? isSelected : undefined,
    'aria-disabled': isDisabled || undefined,
    'aria-rowindex': props.ariaRowIndex,
    title: extra?.tooltip,
    height: extra?.height,
    // A click or Enter opens the row. `TableRow` reads it too: a draggable
    // row that opens keeps Enter and its click, and drags on Alt+Enter.
    'data-clickable': isClickable ? '' : undefined,
    onClick: settings.hasRowAction
      ? (event: ReactMouseEvent) => handlers.onRowClick(event, row, rowKey)
      : undefined,
    onContextMenu:
      settings.rowMenu && !isDisabled
        ? (event: ReactMouseEvent) =>
            handlers.onRowContextMenu(event, row, rowIndex, rowKey)
        : undefined,
    // A touch long press opens it too, through `bindTouchContextMenu`. Only
    // where a menu opens: a row whose resolver gives none keeps its own long
    // press (text selection, link callout).
    [CONTEXT_MENU_TARGET_ATTRIBUTE]:
      !isDisabled && !isMenuEmpty(resolveRowMenu(settings.rowMenu, props))
        ? ''
        : undefined,
    ...Object.fromEntries(
      Object.entries(extra?.mods ?? {})
        .filter(([, active]) => active)
        .map(([name]) => [`data-${name}`, '']),
    ),
  };
}

/**
 * A body row. Everything it shows comes in as a prop: one that needs to know
 * something new gets a prop for it, in `TableRowState` when it differs from row
 * to row and in `TableRowSettings` when it is the table's. One that only the
 * `<tr>` reads goes in `TableBodyRowProps` and stops here, so it renders no cell.
 */
export const TableBodyRow = memo(function TableBodyRow<T>(
  props: TableBodyRowProps<T>,
) {
  const {
    ariaRowIndex: _ariaRowIndex,
    virtualIndex,
    measureRef,
    isActiveTreeRow: _isActiveTreeRow,
    dragState,
    treeState,
    treeNode,
    ...cellsProps
  } = props;
  const { settings, handlers, rowKey, treeEntry } = props;
  const { height, ...rowProps } = rowElementProps(props);
  // Apart from the rest, which every render of the `<tr>` works out: this one
  // runs a consumer's `format`, and React Compiler keeps it for the same input.
  const name =
    treeEntry &&
    treeRowText(settings.columns, settings.treeColumnKey, treeEntry);

  return (
    <TableRow<T>
      rowKey={rowKey}
      rowProps={rowProps}
      height={height}
      index={virtualIndex}
      measureRef={measureRef}
      dragState={dragState}
      tree={
        treeState && treeNode && treeEntry
          ? {
              state: treeState,
              node: treeNode,
              entry: treeEntry,
              name: name!,
              isVirtualized: virtualIndex != null,
              focusRow: settings.hasCellNavigation
                ? handlers.focusTreeRow
                : undefined,
            }
          : undefined
      }
    >
      <TableRowCells {...cellsProps} />
    </TableRow>
  );
}) as <T>(props: TableBodyRowProps<T>) => ReactNode;
