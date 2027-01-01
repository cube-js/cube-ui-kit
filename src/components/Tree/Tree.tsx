import { useVirtualizer } from '@tanstack/react-virtual';
import { OUTER_STYLES } from '@tenphi/tasty';
import { forwardRef, useLayoutEffect, useMemo, useRef } from 'react';
import { useTree } from 'react-aria';
import { Item, useTreeState } from 'react-stately';

import { mergeRefs } from '../../hooks/use-combined-refs';
import { useEvent } from '../../hooks/use-event';
import { useI18n } from '../../i18n/use-i18n';
import { SIZE_NAME_TO_KEY, SIZES } from '../../tokens/sizes';
import { getDisabledBehavior } from '../../utils/disabled-behavior';
import { pickBaseCustomizationProps } from '../../utils/pick-base-customization-props';
import { extractStyles } from '../../utils/styles';
import { getLongestRows, rangeWithRows } from '../../utils/virtual-width';

import { TreeElement, TreeScrollContainer, TreeSizer } from './styled';
import {
  buildTreeIndex,
  getTreeNodeText,
  hasExpandableNode,
} from './tree-index';
import { TreeNode } from './TreeNode';
import { useCheckboxTree } from './use-checkbox-tree';
import { useLoadData } from './use-load-data';

import type { Key, Node, Selection } from '@react-types/shared';
import type { ForwardedRef, ReactElement, ReactNode } from 'react';
import type {
  CubeTreeNodeData,
  CubeTreeProps,
  TreeOnExpandInfo,
  TreeOnSelectInfo,
  TreeSelectionMode,
} from './types';

/**
 * Render an `<Item>` for React Stately's collection builder.
 *
 * The visible content is rendered by `TreeNode` via `nodesByKey`,
 * so `<Item>`'s body is only used by Stately for the collection
 * (`textValue` for keyboard nav, `childItems` for nested traversal).
 */
function renderItem(node: CubeTreeNodeData): ReactElement {
  return (
    <Item
      key={node.key}
      textValue={getTreeNodeText(node)}
      childItems={node.children as CubeTreeNodeData[] | undefined}
    >
      {node.title as ReactNode}
    </Item>
  );
}

function collectDisabledKeys(
  treeData: CubeTreeNodeData[],
  treeIsDisabled: boolean,
): string[] {
  const keys: string[] = [];
  const visit = (nodes: CubeTreeNodeData[]) => {
    for (const node of nodes) {
      if (treeIsDisabled || node.isDisabled) keys.push(node.key);
      if (node.children) visit(node.children);
    }
  };
  visit(treeData);
  return keys;
}

/** Expand the supplied keys with all of their ancestor keys. */
function expandWithParents(
  keys: string[] | undefined,
  parentOf: Map<string, string | null>,
): string[] | undefined {
  if (!keys || keys.length === 0) return keys;
  const set = new Set<string>(keys);
  for (const key of keys) {
    let parent = parentOf.get(key);
    while (parent) {
      set.add(parent);
      parent = parentOf.get(parent);
    }
  }
  return Array.from(set);
}

/**
 * Diff two key sets to find the single key that was added or removed.
 * Returns `null` when both sets are equal.
 */
function findToggledKey(
  previous: Set<Key>,
  next: Set<Key>,
): { key: Key; added: boolean } | null {
  for (const k of next) {
    if (!previous.has(k)) return { key: k, added: true };
  }
  for (const k of previous) {
    if (!next.has(k)) return { key: k, added: false };
  }
  return null;
}

function resolveSelectionMode(
  selectionMode: TreeSelectionMode | undefined,
  isSelectable: boolean | undefined,
): TreeSelectionMode {
  if (selectionMode != null) return selectionMode;
  if (isSelectable === false) return 'none';
  return 'single';
}

function TreeBase(props: CubeTreeProps, ref: ForwardedRef<HTMLDivElement>) {
  const {
    treeData,
    isCheckable = false,
    isSelectable,
    selectionMode: selectionModeProp,
    size = 'medium',
    shape = 'default',
    containerPadding = 4,
    isDisabled = false,
    defaultExpandedKeys,
    expandedKeys,
    autoExpandParent = false,
    defaultCheckedKeys,
    checkedKeys,
    defaultSelectedKeys,
    selectedKeys,
    height,
    loadData,
    onExpand,
    onCheck,
    onSelect,
    itemProps,
    rowStyles,
    ariaLabel,
    qa,
    menu: treeMenu,
    contextMenu: treeContextMenu,
    onAction: treeOnAction,
    menuTriggerProps,
    menuProps,
    id,
    _activeKey: activeKey,
    _selectedKey: outsideSelectedKey,
    _onRowAction: onRowAction,
    _hasToggles: outsideHasToggles,
    ...otherProps
  } = props;

  const baseStyles = extractStyles(otherProps, OUTER_STYLES);

  const treeRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const treeIndex = useMemo(() => buildTreeIndex(treeData), [treeData]);
  const nodesByKey = treeIndex.byKey;
  const parentOf = treeIndex.parentOf;
  const hasToggles = outsideHasToggles ?? hasExpandableNode(treeIndex);

  const disabledKeys = useMemo(
    () => collectDisabledKeys(treeData, isDisabled),
    [treeData, isDisabled],
  );

  const selectionMode = resolveSelectionMode(selectionModeProp, isSelectable);

  const effectiveExpandedKeys = useMemo(
    () =>
      autoExpandParent
        ? expandWithParents(expandedKeys, parentOf)
        : expandedKeys,
    [autoExpandParent, expandedKeys, parentOf],
  );

  const effectiveDefaultExpandedKeys = useMemo(
    () =>
      autoExpandParent
        ? expandWithParents(defaultExpandedKeys, parentOf)
        : defaultExpandedKeys,
    [autoExpandParent, defaultExpandedKeys, parentOf],
  );

  const checkbox = useCheckboxTree({
    treeData,
    index: treeIndex,
    isCheckable,
    defaultCheckedKeys,
    checkedKeys,
    onCheck,
  });

  const loadDataController = useLoadData({
    nodesByKey,
    loadData,
    initialExpandedKeys: effectiveExpandedKeys ?? effectiveDefaultExpandedKeys,
  });

  /**
   * In controlled mode, `previous` is read from `effectiveExpandedKeys`;
   * in uncontrolled mode this ref is the only source. Initialized from
   * the *effective* (ancestor-expanded) keys so the first toggle diffs
   * correctly.
   */
  const previousExpandedRef = useRef<Set<Key>>(
    new Set<Key>(effectiveExpandedKeys ?? effectiveDefaultExpandedKeys ?? []),
  );

  const handleExpandedChange = useEvent((nextSet: Set<Key>) => {
    loadDataController.onExpandedChanged(nextSet);

    const previous =
      expandedKeys !== undefined
        ? new Set<Key>(effectiveExpandedKeys ?? [])
        : previousExpandedRef.current;
    previousExpandedRef.current = new Set<Key>(nextSet);

    if (!onExpand) return;

    const toggled = findToggledKey(previous, nextSet);
    if (!toggled) return;

    const node = nodesByKey.get(String(toggled.key));
    if (!node) return;

    const info: TreeOnExpandInfo = {
      expanded: toggled.added,
      node,
    };
    onExpand(Array.from(nextSet), info);
  });

  /**
   * Same pattern as `previousExpandedRef`: in controlled mode we read
   * from `selectedKeys`; in uncontrolled mode this ref tracks state.
   */
  const previousSelectionRef = useRef<Set<Key>>(
    new Set<Key>(selectedKeys ?? defaultSelectedKeys ?? []),
  );

  /**
   * `useEvent` captures the closure lazily, so `state` (declared below
   * `ariaProps` / `useTreeState`) is safely accessible at call time.
   */
  const handleSelectionChange = useEvent((selection: Selection) => {
    if (!onSelect) return;
    let arr: Key[];
    if (selection === 'all') {
      // `nodesByKey` contains the full tree; use the collection's visible
      // keys so we don't leak keys under collapsed parents.
      arr = [];
      for (const key of state.collection.getKeys()) {
        const node = state.collection.getItem(key);
        if (node && node.type === 'item') arr.push(key);
      }
    } else {
      arr = Array.from(selection);
    }

    const nextSet = new Set<Key>(arr);
    const previous =
      selectedKeys !== undefined
        ? new Set<Key>(selectedKeys ?? [])
        : previousSelectionRef.current;
    previousSelectionRef.current = nextSet;

    const toggled = findToggledKey(previous, nextSet);
    if (!toggled) return;

    const node = nodesByKey.get(String(toggled.key));
    if (!node) return;

    const selectedNodes = arr
      .map((k) => nodesByKey.get(String(k)))
      .filter((n): n is CubeTreeNodeData => !!n);

    const info: TreeOnSelectInfo = {
      selected: toggled.added,
      node,
      selectedNodes,
    };

    onSelect(arr, info);
  });

  const hasOnSelect = onSelect != null;
  const { t } = useI18n();
  const treeLabel = ariaLabel ?? t('tree.ariaLabel', 'Tree');
  // Here rather than in each row, which then needs no translation of its own.
  const menuLabel =
    menuTriggerProps?.['aria-label'] ?? t('tree.actions', 'Actions');

  const ariaProps = useMemo(
    () => ({
      selectionMode,
      selectedKeys,
      defaultSelectedKeys,
      onSelectionChange:
        hasOnSelect && selectionMode !== 'none'
          ? handleSelectionChange
          : undefined,
      expandedKeys: effectiveExpandedKeys,
      defaultExpandedKeys: effectiveDefaultExpandedKeys,
      onExpandedChange: handleExpandedChange,
      disabledKeys,
      // `TreeNode` keeps a disabled row inert.
      disabledBehavior: getDisabledBehavior(isDisabled),
      items: treeData,
      children: renderItem as any,
      'aria-label': treeLabel,
      // Row ids derive from it (`<id>-<key>`), which is what lets a control
      // outside the tree point at a row with `aria-activedescendant`.
      id,
      onAction: onRowAction
        ? (key: Key) => {
            if (!disabledKeys.includes(String(key))) onRowAction(String(key));
          }
        : undefined,
    }),
    [
      selectionMode,
      selectedKeys,
      defaultSelectedKeys,
      hasOnSelect,
      handleSelectionChange,
      effectiveExpandedKeys,
      effectiveDefaultExpandedKeys,
      handleExpandedChange,
      disabledKeys,
      isDisabled,
      treeData,
      treeLabel,
      id,
      onRowAction,
    ],
  );

  const baseState = useTreeState<CubeTreeNodeData>(ariaProps);

  const state = useMemo(() => {
    // React Aria toggles a row from its expand keys, its chevron and, with no
    // row action or selection, a press. A disabled row stays focusable
    // (`disabledBehavior: 'selection'`), so this is where it stays inert.
    const toggleKey = (key: Key) => {
      if (!baseState.disabledKeys.has(key)) baseState.toggleKey(key);
    };
    const collection = baseState.collection;
    if (typeof (collection as any).getChildren === 'function') {
      return { ...baseState, toggleKey };
    }
    // The legacy `TreeCollection` from `useTreeState` lacks `getChildren`,
    // but `useTree` calls it for nested rows.
    // TODO: Remove this patch when upgrading to a react-stately version
    // that ships `getChildren` on TreeCollection natively.
    const patched = Object.create(collection);
    patched.getChildren = (key: Key): Iterable<Node<CubeTreeNodeData>> => {
      const node = collection.getItem(key);
      return node ? Array.from(node.childNodes) : [];
    };
    return { ...baseState, collection: patched, toggleKey };
  }, [baseState]);

  const { gridProps } = useTree(ariaProps, state, treeRef);

  const visibleNodes: Node<CubeTreeNodeData>[] = useMemo(() => {
    const out: Node<CubeTreeNodeData>[] = [];
    for (const key of state.collection.getKeys()) {
      const node = state.collection.getItem(key);
      if (node && node.type === 'item') out.push(node);
    }
    return out;
  }, [state.collection]);

  const visibleNodesRef = useRef(visibleNodes);
  visibleNodesRef.current = visibleNodes;

  // The rows likeliest to be the widest, kept rendered so they size the tree
  // wherever it is scrolled (see `utils/virtual-width.ts`). A level's indent,
  // `1.5x`, is about two characters.
  const longestRows = useMemo(
    () =>
      getLongestRows(visibleNodes.length, (index) => {
        const node = visibleNodes[index];

        return (node.textValue?.length ?? 0) + 2 * (node.level ?? 0);
      }),
    [visibleNodes],
  );

  // ----- Virtualization -----
  const rowVirtualizer = useVirtualizer({
    count: visibleNodes.length,
    getScrollElement: () => scrollRef.current,
    getItemKey: (index: number) => {
      const node = visibleNodesRef.current[index];
      return node?.key ?? index;
    },
    estimateSize: () => SIZES[SIZE_NAME_TO_KEY[size]],
    gap: 1,
    overscan: 10,
    rangeExtractor: (range) => rangeWithRows(range, longestRows),
    paddingStart: containerPadding,
    paddingEnd: containerPadding,
  });

  const treeTokens = useMemo(
    () => ({
      '$tree-height': height == null ? undefined : `${height}px`,
      '$tree-padding': `${containerPadding}px`,
    }),
    [height, containerPadding],
  );

  const totalSize = rowVirtualizer.getTotalSize();

  /**
   * Each scroll effect tracks its own "last scrolled" target instead
   * of sharing one ref. A shared ref creates a feedback loop: keyboard
   * nav updates the focused-key ref to the new row, and any subsequent
   * `visibleNodes` change OR `selectedKeys` array-identity change
   * (very common — `selectedKeys={[value]}` allocates a fresh array
   * every parent render) re-runs the selectedKeys effect, which sees
   * the ref no longer matches `selectedKeys[0]` and yanks the viewport
   * back to the selected row. Two refs let each effect dedupe against
   * its own intent only; the cost is at most one duplicate
   * `scrollToIndex` call when click updates focus and selection in the
   * same render (idempotent — both target the same index).
   */
  const lastFocusedScrollRef = useRef<Key | null>(null);
  const lastSelectedScrollRef = useRef<string | null>(null);

  /**
   * Keep the focused row visible during keyboard navigation.
   *
   * Uses `rowVirtualizer.scrollToIndex` (instead of
   * `querySelector + scrollIntoView`) so the scroll lands even when the
   * target row is outside the virtualizer's currently rendered window.
   * `align: 'auto'` only scrolls when needed, matching the prior
   * `scrollIntoView({ block: 'nearest' })` behavior.
   */
  useLayoutEffect(() => {
    const focusedKey = state.selectionManager.focusedKey;
    if (focusedKey == null) return;
    if (lastFocusedScrollRef.current === focusedKey) return;

    const index = visibleNodesRef.current.findIndex(
      (n) => n.key === focusedKey,
    );
    if (index < 0) return;

    rowVirtualizer.scrollToIndex(index, { align: 'auto' });
    lastFocusedScrollRef.current = focusedKey;
  }, [state.selectionManager.focusedKey, rowVirtualizer]);

  /**
   * Same for the row an outside control points at (`_activeKey`): that
   * control keeps DOM focus, so `focusedKey` never moves.
   */
  const lastActiveScrollRef = useRef<string | null>(null);

  useLayoutEffect(() => {
    if (activeKey == null) {
      lastActiveScrollRef.current = null;
      return;
    }
    if (lastActiveScrollRef.current === activeKey) return;

    const index = visibleNodes.findIndex((n) => String(n.key) === activeKey);
    if (index < 0) return;

    rowVirtualizer.scrollToIndex(index, { align: 'auto' });
    lastActiveScrollRef.current = activeKey;
  }, [activeKey, visibleNodes, rowVirtualizer]);

  /**
   * Scroll into view when controlled `selectedKeys` changes externally.
   *
   * Selection-manager `focusedKey` only updates on explicit user
   * interaction (click / keyboard) — it does NOT track controlled
   * `selectedKeys` prop changes. So when a parent updates the prop
   * (e.g. opening a file from elsewhere), we need a separate effect
   * to bring the row into view.
   *
   * Re-runs on `visibleNodes` so we retry once parents are expanded
   * (the row is invisible to the virtualizer until then).
   */
  useLayoutEffect(() => {
    if (selectedKeys == null) return;
    const target = selectedKeys[0];
    if (target == null) return;
    if (lastSelectedScrollRef.current === target) return;

    const index = visibleNodes.findIndex((n) => String(n.key) === target);
    if (index < 0) return;

    rowVirtualizer.scrollToIndex(index, { align: 'auto' });
    lastSelectedScrollRef.current = target;
  }, [selectedKeys, visibleNodes, rowVirtualizer]);

  const mods = useMemo(
    () => ({
      'has-height': height != null,
      shape,
    }),
    [height, shape],
  );

  // The forwarded ref points at the inner scroll container so
  // consumers can drive `scrollTop` directly. `treeRef` (used by
  // `useTree` for keyboard handling and as the role="treegrid"
  // anchor) stays internal on `TreeElement`.
  const mergedScrollRef = useMemo(
    () => mergeRefs(ref, scrollRef),
    [ref, scrollRef],
  );

  return (
    <TreeElement
      {...pickBaseCustomizationProps(props)}
      {...gridProps}
      // Driven from outside (`_activeKey`), the tree is no tab stop: the
      // control that points at its rows keeps focus.
      tabIndex={activeKey === undefined ? gridProps.tabIndex : -1}
      ref={treeRef}
      qa={qa ?? 'Tree'}
      mods={{ ...mods, ...props.mods }}
      styles={baseStyles}
      tokens={{ ...treeTokens, ...props.tokens }}
    >
      <TreeScrollContainer ref={mergedScrollRef}>
        <TreeSizer
          role="presentation"
          tokens={{ '$tree-content-height': `${totalSize}px` }}
        >
          {rowVirtualizer.getVirtualItems().map((virtualItem) => {
            const node = visibleNodes[virtualItem.index];
            if (!node) return null;
            const keyStr = String(node.key);
            const data = nodesByKey.get(keyStr);
            if (!data) return null;
            return (
              <TreeNode
                key={node.key}
                node={node}
                data={data}
                state={state}
                isCheckable={isCheckable}
                hasToggles={hasToggles}
                isExpanded={state.expandedKeys.has(node.key)}
                isChecked={checkbox.checkedSet.has(keyStr)}
                isIndeterminate={checkbox.halfCheckedSet.has(keyStr)}
                isLoading={loadDataController.loadingKeys.has(keyStr)}
                isActive={
                  activeKey === undefined ? undefined : activeKey === keyStr
                }
                isOutsideSelected={
                  outsideSelectedKey === undefined
                    ? undefined
                    : outsideSelectedKey === keyStr
                }
                size={size}
                itemProps={itemProps}
                rowStyles={rowStyles}
                virtualOffset={virtualItem.start}
                virtualRef={rowVirtualizer.measureElement}
                virtualIndex={virtualItem.index}
                menu={treeMenu}
                contextMenu={treeContextMenu}
                menuLabel={menuLabel}
                menuTriggerProps={menuTriggerProps}
                menuProps={menuProps}
                onToggleChecked={checkbox.toggle}
                onAction={treeOnAction}
              />
            );
          })}
        </TreeSizer>
      </TreeScrollContainer>
    </TreeElement>
  );
}

const _Tree = forwardRef(TreeBase);
_Tree.displayName = 'Tree';

/**
 * Hierarchical data display with optional checkboxes, single/multi
 * selection, async lazy loading, and keyboard navigation.
 *
 * Built on `useTree` / `useTreeState` (React Aria + React Stately) and
 * styled with Tasty.
 *
 * @example
 * ```tsx
 * <Tree
 *   treeData={data}
 *   isCheckable
 *   selectionMode="none"
 *   defaultExpandedKeys={['root']}
 *   onCheck={(keys) => console.log(keys)}
 * />
 * ```
 */
export const Tree = _Tree;
