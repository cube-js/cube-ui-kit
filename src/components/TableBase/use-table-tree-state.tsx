import { useControlledState } from '@react-stately/utils';
import { Item, useTreeState } from 'react-stately';

import { useEvent } from '../../hooks/use-event';
import { useI18n } from '../../i18n/use-i18n';

import type { Key, Node } from '@react-types/shared';
import type { ReactElement } from 'react';
import type { TreeState } from 'react-stately';
import type { TableTreeNode } from './table-tree';
import type { CubeTableRowExpandInfo } from './types';

export interface UseTableTreeStateOptions<T> {
  roots: TableTreeNode<T>[];
  allNodesByKey: Map<Key, TableTreeNode<T>>;
  expandedKeys?: Key[];
  defaultExpandedKeys?: Key[];
  forcedExpandedKeys?: ReadonlySet<Key>;
  disabledKeys?: Key[];
  getTextValue: (node: TableTreeNode<T>) => string;
  onExpand?: (keys: Key[], info: CubeTableRowExpandInfo<T>) => void;
  ariaLabel?: string;
}

export interface TableTreeStateResult<T> {
  state: TreeState<TableTreeNode<T>>;
  /** Props consumed by `useTree` on the actual `<table>`. */
  ariaProps: Record<string, any>;
  visibleNodes: Node<TableTreeNode<T>>[];
  visibleEntries: TableTreeNode<T>[];
  expandedKeys: Set<Key>;
}

/**
 * Current React Stately's legacy TreeCollection omits `getChildren`, while
 * `useTreeItem` needs it for level/set-size/expanded metadata.
 */
function withGetChildren<T>(state: TreeState<T>): TreeState<T> {
  const collection = state.collection;
  if (typeof (collection as any).getChildren === 'function') return state;

  const patched = Object.create(collection);
  patched.getChildren = (key: Key) => {
    const node = collection.getItem(key);
    return node ? Array.from(node.childNodes) : [];
  };

  return { ...state, collection: patched };
}

export function useTableTreeState<T>(
  options: UseTableTreeStateOptions<T>,
): TableTreeStateResult<T> {
  const {
    roots,
    allNodesByKey,
    expandedKeys: controlledExpandedKeys,
    defaultExpandedKeys,
    forcedExpandedKeys,
    disabledKeys,
    getTextValue,
    onExpand,
    ariaLabel,
  } = options;
  const { t } = useI18n();

  const controlledSet =
    controlledExpandedKeys === undefined
      ? undefined
      : new Set<Key>(controlledExpandedKeys);
  const defaultSet = new Set<Key>(defaultExpandedKeys ?? []);
  const [baseExpandedKeys, setBaseExpandedKeys] = useControlledState<Set<Key>>(
    controlledSet as Set<Key>,
    defaultSet,
  );

  const effectiveExpandedKeys = new Set(baseExpandedKeys);
  forcedExpandedKeys?.forEach((key) => effectiveExpandedKeys.add(key));

  const handleExpandedChange = useEvent((next: Set<Key>) => {
    let toggledKey: Key | null = null;
    let expanded = false;

    for (const key of next) {
      if (!effectiveExpandedKeys.has(key)) {
        toggledKey = key;
        expanded = true;
        break;
      }
    }

    if (toggledKey == null) {
      for (const key of effectiveExpandedKeys) {
        if (!next.has(key)) {
          toggledKey = key;
          expanded = false;
          break;
        }
      }
    }

    if (toggledKey == null) return;

    // Search-owned expansions are derived and cannot be collapsed until the
    // search clears. Crucially, they never leak into the consumer's state.
    if (!expanded && forcedExpandedKeys?.has(toggledKey)) return;

    const nextBase = new Set(baseExpandedKeys);
    if (expanded) nextBase.add(toggledKey);
    else nextBase.delete(toggledKey);
    setBaseExpandedKeys(nextBase);

    const node = allNodesByKey.get(toggledKey);
    if (!node) return;

    onExpand?.([...nextBase], {
      row: node.row,
      rowKey: node.key,
      level: node.level,
      parentKey: node.parentKey,
      expanded,
    });
  });

  // No `key` on the `Item`: React turns an element key into a string, and
  // React Stately takes it before the node's own, so a numeric row key would
  // be `'1'` in the collection while the expanded, disabled and focused keys
  // stay `1`. Without one, React Stately keys each node by `node.key`, the
  // row's key as given.
  const renderItem = useEvent((node: TableTreeNode<T>): ReactElement => (
    <Item textValue={getTextValue(node)} childItems={node.children}>
      {getTextValue(node)}
    </Item>
  ));

  const ariaProps = {
    items: roots,
    children: renderItem as any,
    selectionMode: 'none' as const,
    expandedKeys: effectiveExpandedKeys,
    onExpandedChange: handleExpandedChange,
    disabledKeys,
    // A disabled row stays focusable, as WAI-ARIA keeps a disabled row
    // reachable; the table keeps it inert. Under `'all'` React Aria gave it no
    // tab stop, so the arrow keys focused the treegrid in its place.
    disabledBehavior: 'selection' as const,
    // Prevent `useTreeItem` from treating a row press as an implicit toggle.
    // Tables keep row activation and expansion as separate interactions.
    onAction: () => {},
    'aria-label': ariaLabel ?? t('itemTable.table', 'Table'),
  };

  const baseState = useTreeState<TableTreeNode<T>>(ariaProps);
  const state = {
    ...withGetChildren(baseState),
    // The chevron and the arrow keys toggle a row through here. A disabled
    // row stays focusable, so this is where it stays inert.
    toggleKey: (key: Key) => {
      if (!baseState.disabledKeys.has(key)) baseState.toggleKey(key);
    },
  };

  const visibleNodes = Array.from(state.collection.getKeys(), (key) =>
    state.collection.getItem(key),
  ).filter((node): node is Node<TableTreeNode<T>> => node?.type === 'item');

  const visibleEntries = visibleNodes
    .map((node) => node.value)
    .filter((node): node is TableTreeNode<T> => node != null);

  return {
    state,
    ariaProps,
    visibleNodes,
    visibleEntries,
    expandedKeys: effectiveExpandedKeys,
  };
}
