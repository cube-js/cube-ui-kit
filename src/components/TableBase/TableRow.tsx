import { useRef } from 'react';
import { useDraggableItem, useDropIndicator, useTreeItem } from 'react-aria';

import { mergeRefs } from '../../hooks/use-combined-refs';
import { mergeProps } from '../../utils/merge-props';
import { isItemLifted } from '../DraggableCollection/is-item-lifted';

import { TreeToggleContext } from './TableRowCells';

import type { Key, Node } from '@react-types/shared';
import type { ReactNode, Ref } from 'react';
import type {
  DraggableCollectionState,
  DroppableCollectionState,
  TreeState,
} from 'react-stately';
import type { TableTreeNode } from './table-tree';

export interface TableRowTreeProps<T = any> {
  state: TreeState<TableTreeNode<T>>;
  node: Node<TableTreeNode<T>>;
  entry: TableTreeNode<T>;
  /** The row's name, from `treeRowText`. */
  name: string;
  isVirtualized: boolean;
  /**
   * Set while keyboard cell navigation is on, which focuses rows and cells
   * alike: the keys pressed within the row belong to its cells, so React
   * Aria's row answers only its own, and a pointer toggle focuses its row
   * through navigation.
   */
  focusRow?: (key: Key) => void;
}

const OWN_EVENT_HANDLERS = ['onKeyDown', 'onKeyDownCapture'];

/**
 * React Aria's row key handlers, limited to keys pressed on the row itself.
 * Left alone under cell navigation, they move a cell's focus across the row
 * with the arrow keys, re-dispatch Up and Down to the row, and press the row
 * on Enter and Space. Without it, they stop every key a row's control doesn't
 * take, so the table would miss Escape and the menu keys there; Tab stays
 * theirs (`keepsTab`), as they walk it through the row's controls.
 */
function ownEventsOnly(props: Record<string, any>, keepsTab: boolean) {
  const next = { ...props };

  for (const name of OWN_EVENT_HANDLERS) {
    const handler = props[name];

    if (handler) {
      next[name] = (event: {
        key: string;
        target: EventTarget;
        currentTarget: EventTarget;
      }) => {
        if (
          event.target === event.currentTarget ||
          (keepsTab && event.key === 'Tab')
        )
          handler(event);
      };
    }
  }

  return next;
}

const PRESS_KEY_HANDLERS = ['onKeyDown', 'onKeyUp'];

/**
 * React Aria's row key handlers, with Enter and Space left to the table. React
 * Aria's press takes both for the tree item's action and stops them, but the
 * table opens a row's link or runs `onRowAction` on Enter and selects the row
 * on Space, as it does a flat row.
 */
function withoutPressKeys(props: Record<string, any>) {
  const next = { ...props };

  for (const name of PRESS_KEY_HANDLERS) {
    const handler = props[name];

    if (handler) {
      next[name] = (event: { key: string }) => {
        if (event.key !== 'Enter' && event.key !== ' ') handler(event);
      };
    }
  }

  return next;
}

/**
 * React Aria's toggle, focusing its row through keyboard cell navigation.
 * React Aria's press marks its collection focused so that it focuses the row
 * itself; under navigation the collection never counts as focused, or a row
 * that remounts takes focus back. Focus on the toggled row also keeps the rows
 * a collapse removes from handing it on to another row.
 */
function withNavigatedToggle<T>(
  treeItemAria: ReturnType<typeof useTreeItem>,
  state: TableRowTreeProps<T>['state'],
  focusRow: () => void,
): ReturnType<typeof useTreeItem> {
  const { expandButtonProps } = treeItemAria;

  return {
    ...treeItemAria,
    expandButtonProps: {
      ...expandButtonProps,
      onPress: (event) => {
        expandButtonProps.onPress?.(event);
        state.selectionManager.setFocused(false);
        focusRow();
      },
    },
  };
}

export interface TableRowProps<T = any> {
  rowKey: Key;
  /** Everything the renderer already computed: mods, ARIA, handlers. */
  rowProps: Record<string, any>;
  height?: number;
  /** Set on the virtualized path so the virtualizer can measure the row. */
  measureRef?: Ref<HTMLTableRowElement>;
  /** Internal React Aria row ref in tree mode. */
  rowRef?: Ref<HTMLTableRowElement>;
  index?: number;
  dragState?: DraggableCollectionState;
  tree?: TableRowTreeProps<T>;
  children: ReactNode;
}

function Row(
  props: TableRowProps & {
    extra?: Record<string, any>;
    rowRef?: Ref<HTMLTableRowElement>;
  },
) {
  const { rowProps, height, measureRef, rowRef, index, extra, children } =
    props;

  return (
    <tr
      {...rowProps}
      {...extra}
      ref={mergeRefs(measureRef, rowRef)}
      data-index={index}
      // oxlint-disable-next-line tasty/no-style-prop -- a native row styled by `TableElement`; carries the virtualizer's measured height
      style={height != null ? { height } : undefined}
    >
      {children}
    </tr>
  );
}

/**
 * The drag state of a row with an action, in a table that may not select.
 *
 * React Aria finishes `hasAction` only in a collection that selects: there it
 * names Alt+Enter in the row's description and drops `useDrag`'s `onClick`,
 * which turns a screen reader's click, and the click the table sends a row
 * link on Enter, into a drag. So the selection mode reads `'single'` here, as
 * in `DataTable`'s column drag. Nothing is selected through it.
 */
function selectingDragState(
  state: DraggableCollectionState,
): DraggableCollectionState {
  if (state.selectionManager.selectionMode !== 'none') return state;

  const selectionManager = new Proxy(state.selectionManager, {
    get: (target, prop) =>
      prop === 'selectionMode' ? 'single' : Reflect.get(target, prop),
  });

  // A proxy, not a copy: `draggingKeys` and `draggedKey` are live getters.
  return new Proxy(state, {
    get: (target, prop) =>
      prop === 'selectionManager'
        ? selectionManager
        : Reflect.get(target, prop),
  });
}

/**
 * A row inside a collection that accepts drags.
 *
 * Split from the plain row so the drag hooks can be called unconditionally —
 * they are hooks, and whether a table is draggable is a prop.
 */
function DraggableRow(props: TableRowProps) {
  const { rowKey, dragState } = props;
  // `TableBodyRow` marks a row that a click or Enter opens: its link or action.
  // It keeps both, and Alt+Enter picks it up.
  const hasAction = props.rowProps['data-clickable'] != null;

  const { dragProps } = useDraggableItem(
    { key: rowKey, hasAction },
    hasAction ? selectingDragState(dragState!) : dragState!,
  );

  // Whether a drop lands *on* this row comes in `rowProps` as
  // `data-drop-target`: the table works it out once, for this attribute and
  // for the render context's `isDropTarget` alike. A keyboard drag focuses the
  // target, where Enter drops, so it loses the description that Enter starts
  // a drag.
  const isDropTarget = props.rowProps['data-drop-target'] != null;

  return (
    <Row
      {...props}
      extra={{
        ...mergeProps(props.rowProps, dragProps),
        ...(isDropTarget && {
          'aria-describedby': props.rowProps['aria-describedby'],
        }),
        // React Aria gives a row that doesn't drag no drag props.
        'data-draggable': dragProps.draggable ? '' : undefined,
        'data-dragging': dragState!.isDragging(rowKey) ? '' : undefined,
        'data-lifted': isItemLifted(dragState!, rowKey) ? '' : undefined,
      }}
    />
  );
}

function TreeRow<T>(props: TableRowProps<T>) {
  const { tree } = props;
  const rowRef = useRef<HTMLTableRowElement>(null);
  const treeItemOptions = {
    node: tree!.node,
    hasChildItems: tree!.entry.children.length > 0,
    isVirtualized: tree!.isVirtualized,
  };
  const ownTreeItemAria = useTreeItem(treeItemOptions, tree!.state, rowRef);
  const { focusRow } = tree!;
  const treeItemAria = focusRow
    ? withNavigatedToggle(ownTreeItemAria, tree!.state, () =>
        focusRow(props.rowKey),
      )
    : ownTreeItemAria;

  const rowProps = mergeProps(
    withoutPressKeys(ownEventsOnly(treeItemAria.rowProps, !focusRow)),
    props.rowProps,
  );

  // Table geometry and ItemTable selection are separate from React Aria's
  // internal focus-only selection manager, so the renderer's values win.
  if (props.rowProps['aria-rowindex'] !== undefined) {
    rowProps['aria-rowindex'] = props.rowProps['aria-rowindex'];
  }
  if (props.rowProps['aria-selected'] !== undefined) {
    rowProps['aria-selected'] = props.rowProps['aria-selected'];
  }
  rowProps['aria-label'] = tree!.name || undefined;
  rowProps['aria-level'] = tree!.entry.level + 1;
  rowProps['aria-posinset'] = tree!.entry.siblingIndex + 1;
  rowProps['aria-setsize'] = tree!.entry.siblingCount;

  const children = (
    <TreeToggleContext.Provider value={treeItemAria.expandButtonProps}>
      {props.children}
    </TreeToggleContext.Provider>
  );
  const next = { ...props, rowProps, rowRef, children };

  return props.dragState ? <DraggableRow {...next} /> : <Row {...next} />;
}

export function TableRow<T>(props: TableRowProps<T>) {
  if (props.tree) return <TreeRow {...props} />;

  return props.dragState ? <DraggableRow {...props} /> : <Row {...props} />;
}

export interface TableRowDropIndicatorProps {
  rowKey: Key;
  dropPosition: 'before' | 'after';
  dropState: DroppableCollectionState;
  columnCount: number;
}

/**
 * The line showing where a dragged row would land.
 *
 * Its own `<tr>`, because a native table cannot hold an arbitrary element
 * between two rows — the same shape `ListBox` uses with `<li>`. It renders
 * nothing at all unless a drag is in flight, so the table's normal structure is
 * untouched the rest of the time.
 *
 * A keyboard drag renders one at every position, for a screen reader to reach.
 * Only the one with `data-drop-target` shows.
 */
export function TableRowDropIndicator(props: TableRowDropIndicatorProps) {
  const { rowKey, dropPosition, dropState, columnCount } = props;
  const ref = useRef<HTMLDivElement>(null);
  const { dropIndicatorProps, isHidden, isDropTarget } = useDropIndicator(
    { target: { type: 'item', key: rowKey, dropPosition } },
    dropState,
    ref,
  );

  if (isHidden) return null;

  return (
    <tr data-element="DropIndicatorRow">
      <td data-element="DropIndicatorCell" colSpan={Math.max(columnCount, 1)}>
        <div
          {...dropIndicatorProps}
          ref={ref}
          data-element="DropIndicator"
          data-drop-target={isDropTarget ? '' : undefined}
        />
      </td>
    </tr>
  );
}
