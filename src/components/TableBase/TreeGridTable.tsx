import { getInteractionModality } from '@react-aria/interactions';
import { useTypeSelect } from '@react-aria/selection';
import { useEffect, useEffectEvent, useRef } from 'react';
import { useCollator, useLocale, useTree } from 'react-aria';

import { mergeProps } from '../../utils/merge-props';

import { findMountedRow } from './row-reveal';
import { treeRowText } from './table-tree';

import type { Key } from '@react-types/shared';
import type {
  CSSProperties,
  FocusEvent as ReactFocusEvent,
  KeyboardEvent as ReactKeyboardEvent,
  ReactNode,
  RefCallback,
  RefObject,
} from 'react';
import type { TableTreeNode } from './table-tree';
import type { TableViewProps } from './TableView';
import type { CubeResolvedColumn } from './types';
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
  columns: readonly CubeResolvedColumn<T>[];
  tableProps: Record<string, any>;
  /** Keyboard cell navigation's part in the tree, while it is on. */
  cellNavigation?: ReturnType<typeof useCellNavigation>['treeRows'];
  /** The `<tbody>` that holds the tree's rows, once `setBodyRef` got it. */
  bodyRef: RefObject<HTMLTableSectionElement | null>;
  setBodyRef: RefCallback<HTMLTableSectionElement>;
  /** Drop handling for the `<tbody>`, from `DraggableCollection`. */
  bodyProps?: Record<string, any>;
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
  /** How many rows a page moves from `row`. */
  pageSize: (row: HTMLElement) => number;
  style?: CSSProperties;
  /** The columns, the header and the rows pinned above the body. */
  before: ReactNode;
  /** The rows pinned below the body. */
  after: ReactNode;
  /** What the `<tbody>` of the tree's rows holds. */
  children: ReactNode;
}) {
  const {
    tree,
    columns,
    tableProps,
    cellNavigation,
    bodyRef,
    setBodyRef,
    bodyProps,
    isBodyTabStop,
    revealRow,
    pageSize,
    style,
    before,
    after,
    children,
  } = props;
  const ref = useRef<HTMLTableElement>(null);
  const pendingFocusKey = useRef<Key | null>(null);
  const { gridProps: treeProps } = useTree(
    {
      ...(tree.ariaProps as any),
      keyboardNavigationBehavior: cellNavigation ? 'arrow' : 'tab',
      disallowTypeAhead: true,
    },
    tree.state,
    cellNavigation ? ref : bodyRef,
  );
  const collator = useCollator({ usage: 'search', sensitivity: 'base' });
  // React Aria's own typeahead, over the rows' current names: its collection
  // holds only their keys.
  const { typeSelectProps } = useTypeSelect({
    selectionManager: tree.state.selectionManager,
    keyboardDelegate: {
      getKeyForSearch: (search, fromKey) => {
        // React Aria asks again without a key when it found nothing. The first
        // search wraps around instead, so a miss reads each name once.
        if (fromKey === undefined) return null;

        const { entries } = tree;
        const start = entries.findIndex((entry) => entry.key === fromKey) + 1;
        const ordered = [...entries.slice(start), ...entries.slice(0, start)];
        const found = ordered.find((entry) => {
          const text = treeRowText(columns, tree.columnKey, entry);

          return (
            text !== '' &&
            collator.compare(text.slice(0, search.length), search) === 0
          );
        });

        return found?.key ?? null;
      },
    },
  });
  const gridProps = mergeProps(typeSelectProps, treeProps);
  // React Aria reads a row's keys by the locale's direction.
  const { direction: localeDirection } = useLocale();

  // The browser's own focus scroll centres a row below the edge, and leaves
  // one under the sticky header; the reveal scrolls the least distance.
  const focusRow = (key: Key, target: HTMLTableRowElement) => {
    target.focus({ preventScroll: true });
    revealRow(key);
  };

  const mountedRow = (key: Key) => findMountedRow(bodyRef.current, key);

  // React Aria scrolls to the row it focused once more, a frame later. It
  // leaves a row taller than the table at its end, with the start out of view.
  // Called from an effect after React Aria's own, this runs right after that
  // scroll and puts the row back before anything is painted.
  const revealFrame = useRef(0);
  const revealAfterReactAria = (key: Key) => {
    cancelAnimationFrame(revealFrame.current);
    revealFrame.current = requestAnimationFrame(() => {
      if (mountedRow(key)) revealRow(key);
    });
  };

  // The tree's row an event's target is in. The body also holds the error and
  // the empty state, a cell can hold a table with rows of its own, and React
  // bubbles events here from a dialog a row opened: none of them is a row of
  // this tree.
  const ownRow = (target: EventTarget) => {
    let row =
      target instanceof Element
        ? target.closest<HTMLTableRowElement>(ROW_SELECTOR)
        : null;

    while (row && row.parentElement !== bodyRef.current) {
      row = row.parentElement?.closest(ROW_SELECTOR) ?? null;
    }

    return row;
  };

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
      revealAfterReactAria(key);
    }
  });

  const handleBlurCapture = (event: ReactFocusEvent<HTMLElement>) => {
    const pendingKey = pendingFocusKey.current;
    const nextTarget = event.relatedTarget;

    if (pendingKey != null && nextTarget instanceof Element) {
      if (ownRow(nextTarget)?.dataset.key !== String(pendingKey)) {
        pendingFocusKey.current = null;
      }
    }

    (gridProps as any).onBlurCapture?.(event);
  };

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

    const body = event.currentTarget;

    if (event.target !== body && !ownRow(event.target)) return;

    // The row that last had focus left the virtual window with it, so React
    // Aria still counts itself as focused and would leave focus where Tab put
    // it: on the body, or on another row's control.
    if (
      !body.contains(event.relatedTarget) &&
      manager.focusedKey != null &&
      !mountedRow(manager.focusedKey)
    ) {
      manager.setFocused(false);
    }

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
    const row = ownRow(event.target);

    if (
      event.target !== event.currentTarget &&
      event.target !== row &&
      (cellNavigation || event.key !== 'Tab' || !row)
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
    const row = ownRow(event.target);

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
    } else if (event.key === 'PageDown') {
      // React Aria pages by the collection's own scroll, and here the table's
      // wrapper scrolls: it would go to the last row, or the first.
      handled = focusEntry(
        tree.entries[Math.min(index + pageSize(row), lastIndex)],
      );
    } else if (event.key === 'PageUp') {
      handled = focusEntry(tree.entries[Math.max(index - pageSize(row), 0)]);
    } else if (cellNavigation) {
      // Without it, Home and End are React Aria's.
      if (event.key === 'Home') handled = focusEntry(tree.entries[0]);
      else if (event.key === 'End')
        handled = focusEntry(tree.entries[lastIndex]);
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
    // and Right backwards. Up from the first row and Down from the last go
    // nowhere, rather than scroll the page.
    const isHorizontal =
      event.key === 'ArrowLeft' || event.key === 'ArrowRight';

    if (
      (pendingFocusKey.current != null && ARROW_KEYS.has(event.key)) ||
      (cellNavigation && NAVIGATION_KEYS.has(event.key)) ||
      event.key === 'ArrowUp' ||
      event.key === 'ArrowDown' ||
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
  // collection focused: when it mounts again, the row would take focus back
  // from the header, or from a control outside the table.
  const releaseFocus = useEffectEvent((event: FocusEvent) => {
    if (!bodyRef.current?.contains(event.target as Node)) {
      tree.state.selectionManager.setFocused(false);
    }
  });
  const hasCellNavigation = cellNavigation != null;

  useEffect(() => {
    if (hasCellNavigation) return;

    const handleFocusIn = (event: FocusEvent) => releaseFocus(event);

    document.addEventListener('focusin', handleFocusIn);

    return () => document.removeEventListener('focusin', handleFocusIn);
  }, [hasCellNavigation]);

  const { focusedKey } = tree.state.selectionManager;
  const handleFocusedKey = useEffectEvent((key: Key) => {
    cancelAnimationFrame(revealFrame.current);

    // A row still to mount is revealed once it takes focus.
    if (tree.state.selectionManager.isFocused && mountedRow(key))
      revealAfterReactAria(key);
  });

  useEffect(() => {
    if (!hasCellNavigation && focusedKey != null) handleFocusedKey(focusedKey);
  }, [hasCellNavigation, focusedKey]);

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
    : { onKeyDown: handleHeaderKeyDown };
  const bodyFocusProps = cellNavigation
    ? undefined
    : {
        ...collectionProps,
        // The drag's part in Alt+Enter comes first, and can end the key there.
        onKeyDownCapture: (event: ReactKeyboardEvent<HTMLElement>) => {
          bodyProps?.onKeyDownCapture?.(event);
          if (!event.isPropagationStopped()) handleKeyDownCapture(event);
        },
        tabIndex: isBodyTabStop ? 0 : -1,
      };

  return (
    <table
      {...attributes}
      {...tableFocusProps}
      ref={ref}
      role="treegrid"
      // oxlint-disable-next-line tasty/no-style-prop -- the columns' resolved total width sizes the native table
      style={style}
    >
      {before}
      <tbody
        data-element="Body"
        {...bodyProps}
        {...bodyFocusProps}
        ref={setBodyRef}
      >
        {children}
      </tbody>
      {after}
    </table>
  );
}
