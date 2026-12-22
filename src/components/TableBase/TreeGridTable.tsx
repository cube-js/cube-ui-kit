import { getInteractionModality } from '@react-aria/interactions';
import { createContext, useContext, useEffect, useRef } from 'react';
import { useLocale, useTree } from 'react-aria';

import { mergeProps } from '../../utils/merge-props';

import type { Key } from '@react-types/shared';
import type {
  CSSProperties,
  FocusEvent as ReactFocusEvent,
  KeyboardEvent as ReactKeyboardEvent,
  ReactNode,
  Ref,
  RefObject,
} from 'react';
import type { TableTreeNode } from './table-tree';
import type { TableViewProps } from './TableView';
import type { useCellNavigation } from './use-cell-navigation';

const ROW_SELECTOR = 'tbody tr[data-element="Row"][data-key]';

const ARROW_KEYS = new Set(['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft']);

/** The keys that move between rows, or into and out of them. */
const NAVIGATION_KEYS = new Set([
  ...ARROW_KEYS,
  'Home',
  'End',
  'PageUp',
  'PageDown',
]);

/** What `TreeGridTable` puts on the `<tbody>` of the tree's rows. */
const TreeBodyContext = createContext<Record<string, any> | undefined>(
  undefined,
);

/**
 * The `<tbody>` of the table's rows. In a tree without cell navigation it is
 * React Aria's collection.
 */
export function TableBody(props: {
  /** Drop handling, from `DraggableCollection`. */
  collectionProps?: Record<string, any>;
  bodyRef: Ref<HTMLTableSectionElement>;
  children: ReactNode;
}) {
  const { collectionProps, bodyRef, children } = props;
  const treeBodyProps = useContext(TreeBodyContext);

  return (
    <tbody
      data-element="Body"
      {...mergeProps(collectionProps, treeBodyProps)}
      ref={bodyRef}
    >
      {children}
    </tbody>
  );
}

/**
 * Hook boundary for the native table. Flat tables deliberately avoid this
 * component so their DOM and keyboard behaviour remain exactly as before.
 *
 * The keys pressed on a row are decided here, and only here, with expand and
 * collapse following the reading direction. Under keyboard cell navigation
 * the row is one position before its cells: Right (Left in RTL) on an expanded
 * row or a leaf enters its first cell, and the navigation hook moves focus,
 * onto rows as onto cells. React Aria's collection then never counts as
 * focused, so it neither restores focus to a row nor answers a cell's keys.
 *
 * Without cell navigation, React Aria's collection is the `<tbody>` of the
 * rows, not the whole table: the header and the pinned rows are not in the
 * collection, so their focus, keys and tab stops stay the browser's, as in a
 * flat table. Tab from a row goes through the row's own controls, then out.
 */
export function TreeGridTable<T>(props: {
  tree: NonNullable<TableViewProps<T>['tree']>;
  tableProps: Record<string, any>;
  /** Keyboard cell navigation's part in the tree, while it is on. */
  cellNavigation?: ReturnType<typeof useCellNavigation>['treeRows'];
  /** The `<tbody>` that holds the tree's rows. */
  bodyRef: RefObject<HTMLTableSectionElement | null>;
  /**
   * The body stands in for the rows' tab stop: no row had focus yet, or the
   * last one that did is outside the virtual window.
   */
  isBodyTabStop: boolean;
  /**
   * Brings a row the keys focused clear of the sticky header and edges, or
   * scrolls to it when it is outside the virtual window.
   */
  revealRow: (key: Key) => void;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const {
    tree,
    tableProps,
    cellNavigation,
    bodyRef,
    isBodyTabStop,
    revealRow,
    style,
    children,
  } = props;
  const ref = useRef<HTMLTableElement>(null);
  const pendingFocusKey = useRef<Key | null>(null);
  const { gridProps } = useTree(
    {
      ...(tree.ariaProps as any),
      keyboardNavigationBehavior: cellNavigation ? 'arrow' : 'tab',
    },
    tree.state,
    cellNavigation ? ref : bodyRef,
  );
  // React Aria reads a row's keys by the locale's direction.
  const { direction: localeDirection } = useLocale();

  // The browser's own focus scroll centres a row below the edge, and leaves
  // one under the sticky header; the reveal scrolls the least distance.
  const focusRow = (key: Key, target: HTMLTableRowElement) => {
    target.focus({ preventScroll: true });
    revealRow(key);
  };

  const mountedRow = (key: Key) =>
    Array.from(
      bodyRef.current?.querySelectorAll<HTMLTableRowElement>(ROW_SELECTOR) ??
        [],
    ).find((element) => element.dataset.key === String(key));

  // A virtualized destination may not exist until the focused key makes the
  // parent virtualizer scroll and render another window. Retry after each
  // render until that row mounts, then complete the keyboard focus move.
  useEffect(() => {
    const key = pendingFocusKey.current;
    if (key == null) return;

    // A real focus move wins over the delayed virtual-row focus. Losing the
    // old row to virtualization leaves focus on <body>, whereas tabbing or
    // clicking elsewhere leaves a concrete active element we must respect.
    const activeElement = document.activeElement;
    if (
      activeElement &&
      activeElement !== document.body &&
      !bodyRef.current?.contains(activeElement)
    ) {
      pendingFocusKey.current = null;
      return;
    }

    const target = mountedRow(key);

    if (target) {
      pendingFocusKey.current = null;
      focusRow(key, target);
    }
  });

  const handleBlurCapture = (event: ReactFocusEvent<HTMLElement>) => {
    const pendingKey = pendingFocusKey.current;
    const nextTarget = event.relatedTarget;

    if (pendingKey != null && nextTarget instanceof Element) {
      const nextRow = nextTarget.closest<HTMLTableRowElement>(ROW_SELECTOR);

      if (nextRow?.dataset.key !== String(pendingKey)) {
        pendingFocusKey.current = null;
      }
    }

    (gridProps as any).onBlurCapture?.(event);
  };

  // The body also holds the error and the empty state, and React bubbles
  // events here from a menu or dialog a row opened: neither is in a row.
  const isInRow = (target: EventTarget) =>
    target instanceof Element && !!target.closest(ROW_SELECTOR);

  /** Whether an event's target is a body row itself, or the collection. */
  const isRowOrCollection = (target: EventTarget, collection: Element) =>
    target === collection ||
    (target instanceof Element && target.matches(ROW_SELECTOR));

  // Under cell navigation, focus is the navigation hook's. A focused
  // collection would move focus from a cell to the row it last focused, have
  // a row that remounts take focus back, and focus the treegrid itself when
  // its focused row is removed.
  const handleFocus = (event: ReactFocusEvent<HTMLElement>) => {
    const manager = tree.state.selectionManager;

    if (cellNavigation) {
      manager.setFocused(false);
      return;
    }

    if (event.target !== event.currentTarget && !isInRow(event.target)) return;

    const isEntry = !manager.isFocused;

    (gridProps as any).onFocus?.(event);

    // React Aria moves focus that enters the body to the row that had it last,
    // when that row is mounted. One outside the virtual window is scrolled to,
    // and takes focus once it mounts.
    if (
      isEntry &&
      manager.focusedKey != null &&
      getInteractionModality() === 'keyboard'
    ) {
      if (!mountedRow(manager.focusedKey)) {
        pendingFocusKey.current = manager.focusedKey;
      }
      revealRow(manager.focusedKey);
    }
  };

  // React Aria's row keys answer any key inside the collection. A cell's keys
  // are cell navigation's, and without it a row's control keeps its own, all
  // but Tab, which leaves the collection.
  const handleKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (
      !isRowOrCollection(event.target, event.currentTarget) &&
      (cellNavigation || event.key !== 'Tab' || !isInRow(event.target))
    )
      return;

    const typedFrom = tree.state.selectionManager.focusedKey;

    (gridProps as any).onKeyDown?.(event);

    // Typeahead moves React Aria's focused row. Its collection never counts
    // as focused under cell navigation, so focus follows through the hook.
    const typedTo = tree.state.selectionManager.focusedKey;

    if (cellNavigation && typedTo != null && typedTo !== typedFrom) {
      cellNavigation.focusRow(typedTo);
    }
  };

  const handleKeyDownCapture = (event: ReactKeyboardEvent<HTMLElement>) => {
    const row = (event.target as HTMLElement).closest<HTMLTableRowElement>(
      ROW_SELECTOR,
    );

    // Inputs, links and menus embedded in a row retain their own shortcuts, as
    // do the cells under cell navigation, and typing on one jumps to no row.
    if (!row || event.target !== row) return;

    // Under cell navigation, a move into a cell that is still mounting has
    // left focus on its row; the keys wait for it rather than acting on the
    // row.
    const restingKey = cellNavigation?.activeRowKey;

    if (cellNavigation && restingKey == null) {
      if (NAVIGATION_KEYS.has(event.key)) {
        event.preventDefault();
        event.stopPropagation();
      }
      return;
    }

    // While a virtual destination is still mounting, subsequent key presses
    // continue from that logical key rather than repeatedly targeting the old
    // DOM row that still owns focus: the row navigation rests on, or the
    // pending one.
    const currentKey = restingKey ?? pendingFocusKey.current ?? row.dataset.key;
    const index = tree.entries.findIndex(
      (entry) => String(entry.key) === String(currentKey),
    );
    const entry = tree.entries[index];
    if (!entry) return;

    const focusEntry = (next: TableTreeNode<T> | undefined) => {
      if (!next) return false;
      tree.state.selectionManager.setFocusedKey(next.key);
      if (cellNavigation) {
        cellNavigation.focusRow(next.key);
        return true;
      }
      const target = mountedRow(next.key);
      if (target) {
        pendingFocusKey.current = null;
        focusRow(next.key, target);
      } else pendingFocusKey.current = next.key;
      return true;
    };

    const hasChildren = entry.children.length > 0;
    const isExpanded = tree.state.expandedKeys.has(entry.key);
    const lastIndex = tree.entries.length - 1;
    // Expand and collapse follow the reading direction, read as the cell
    // keys read it, so the key into a row's first cell is the one back out.
    const isRtl = getComputedStyle(row).direction === 'rtl';
    let handled = false;

    if (event.key === (isRtl ? 'ArrowLeft' : 'ArrowRight')) {
      if (hasChildren && !isExpanded) {
        tree.state.toggleKey(entry.key);
        handled = true;
      } else if (cellNavigation) {
        // An expanded row or a leaf: into the row's first cell. Its first
        // child is the next row, a Down away.
        cellNavigation.enterRow(entry.key);
        handled = true;
      } else if (hasChildren) {
        handled = focusEntry(entry.children[0]);
      }
    } else if (event.key === (isRtl ? 'ArrowRight' : 'ArrowLeft')) {
      if (hasChildren && isExpanded) {
        tree.state.toggleKey(entry.key);
        handled = true;
      } else if (entry.parentKey != null) {
        handled = focusEntry(
          tree.entries.find((candidate) => candidate.key === entry.parentKey),
        );
      }
    } else if (event.key === 'ArrowDown') {
      handled = focusEntry(tree.entries[index + 1]);
    } else if (event.key === 'ArrowUp') {
      handled = focusEntry(tree.entries[index - 1]);
    } else if (cellNavigation) {
      // React Aria's own Home, End and page keys stop at the rows it can
      // measure, and a virtualized tree has not mounted the rest.
      const page = () => cellNavigation.pageSize(row);

      if (event.key === 'Home') handled = focusEntry(tree.entries[0]);
      else if (event.key === 'End')
        handled = focusEntry(tree.entries[lastIndex]);
      else if (event.key === 'PageDown')
        handled = focusEntry(tree.entries[Math.min(index + page(), lastIndex)]);
      else if (event.key === 'PageUp')
        handled = focusEntry(tree.entries[Math.max(index - page(), 0)]);
    }

    if (handled) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    // React Aria still sees the DOM row that owned focus before the virtual
    // destination mounted. If a logical navigation key has no action there
    // (a boundary, leaf, or collapsed root), consuming it avoids falling
    // through and applying that key to the stale row instead. Under cell
    // navigation, React Aria's row keys would walk into the row's cells, and
    // where the locale's direction is not the row's, they would read Left
    // and Right backwards.
    const isHorizontal =
      event.key === 'ArrowLeft' || event.key === 'ArrowRight';

    if (
      (pendingFocusKey.current != null && ARROW_KEYS.has(event.key)) ||
      (cellNavigation && NAVIGATION_KEYS.has(event.key)) ||
      (isHorizontal && isRtl !== (localeDirection === 'rtl'))
    ) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    (gridProps as any).onKeyDownCapture?.(event);
  };

  // Down from a column header goes to the rows' tab stop, as in a flat table:
  // the body takes focus and hands it to the row, as when Tab enters it.
  const handleHeaderKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (
      event.key !== 'ArrowDown' ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      !(event.target as HTMLElement).matches('th[data-element="HeaderCell"]') ||
      // An error or the loading skeleton can stand in for the rows.
      !bodyRef.current?.querySelector(ROW_SELECTOR)
    )
      return;

    event.preventDefault();
    bodyRef.current.focus({ preventScroll: true });
  };

  // A row can leave the virtual window without a blur, which leaves React Aria's
  // collection focused: the row would take focus back from the header when it
  // mounts again.
  const handleFocusOutsideBody = (event: ReactFocusEvent<HTMLElement>) => {
    if (!bodyRef.current?.contains(event.target)) {
      tree.state.selectionManager.setFocused(false);
    }
  };

  // The name and role belong to the treegrid, wherever its rows' focus and keys
  // are handled.
  const {
    id,
    role,
    'aria-label': ariaLabel,
    ...ownCollectionProps
  } = gridProps;
  const collectionProps = {
    ...ownCollectionProps,
    onBlurCapture: handleBlurCapture,
    onFocus: handleFocus,
    onKeyDown: handleKeyDown,
    onKeyDownCapture: handleKeyDownCapture,
  };
  const attributes = mergeProps({ id, 'aria-label': ariaLabel }, tableProps);
  // Under cell navigation a row or a cell always holds the tab stop, so React
  // Aria's stand-in on the treegrid takes none.
  const tableFocusProps = cellNavigation
    ? { ...collectionProps, tabIndex: -1 }
    : { onFocus: handleFocusOutsideBody, onKeyDown: handleHeaderKeyDown };

  return (
    <table
      {...attributes}
      {...tableFocusProps}
      ref={ref}
      role="treegrid"
      // oxlint-disable-next-line tasty/no-style-prop -- the columns' resolved total width sizes the native table
      style={style}
    >
      <TreeBodyContext.Provider
        value={
          cellNavigation
            ? undefined
            : { ...collectionProps, tabIndex: isBodyTabStop ? 0 : -1 }
        }
      >
        {children}
      </TreeBodyContext.Provider>
    </table>
  );
}
