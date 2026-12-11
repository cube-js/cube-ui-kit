import { ReactElement } from 'react';
import { Item, ItemProps } from 'react-stately';
import { ListCollection } from 'react-stately/private/list/ListCollection';

import { CubeItemProps } from '../Item/Item';
import { ITEM_LINK } from '../Item/item-link';
import { ItemAction } from '../ItemAction/ItemAction';
import { ItemBadge } from '../ItemBadge/ItemBadge';

import type { LinkDOMProps, Node } from '@react-types/shared';
import type { ListState } from 'react-stately';

// Menu defers link clicks; selection controls restore them when removing links.
export const COLLECTION_ITEM_CLICK = Symbol('CollectionItem deferred click');

export interface CubeCollectionItemBaseProps<T>
  extends
    Omit<ItemProps<T>, keyof LinkDOMProps>,
    Omit<CubeItemProps, 'children' | keyof LinkDOMProps> {
  onAction?: () => void;
  wrapper?: (item: ReactElement) => ReactElement;
}

/**
 * Options of a control that holds a value cannot navigate. Menu, CommandMenu
 * and SearchComboBox, which hold none, own navigation items.
 */
export interface CubeCollectionItemProps<
  T,
> extends CubeCollectionItemBaseProps<T> {
  href?: never;
  to?: never;
  navigationOptions?: never;
  routerOptions?: never;
  hrefLang?: never;
  target?: never;
  rel?: never;
  download?: never;
  ping?: never;
  referrerPolicy?: never;
  [key: string]: any;
}

/**
 * Service props that are used by react-stately or parent components
 * and should not be passed to the Item component.
 */
const SERVICE_PROPS = new Set([
  // React Stately props
  'textValue',
  'hasChildItems',
  'childItems',
  'title',
  // Custom service props
  'onAction',
  'wrapper',
  'keywords', // CommandMenu-specific
  'forceMount', // CommandMenu-specific
]);

const NAVIGATION_PROPS = [
  'href',
  'to',
  'navigationOptions',
  'routerOptions',
  'hrefLang',
  'target',
  'rel',
  'download',
  'ping',
  'referrerPolicy',
  'data-href',
  'data-target',
  'data-rel',
  'data-download',
  'data-ping',
  'data-referrer-policy',
];

/**
 * Keeps options as value selections even when a different item factory is used.
 * With `keepItemLink`, a `SearchComboBox.Item`'s destination stays for its row.
 */
export function filterSelectionItemProps(
  itemProps: Record<PropertyKey, any> | undefined,
  keepItemLink = false,
): Record<PropertyKey, any> {
  const filtered = { ...itemProps };

  for (const key of NAVIGATION_PROPS) {
    delete filtered[key];
  }

  if (!keepItemLink) delete filtered[ITEM_LINK];

  if (filtered[COLLECTION_ITEM_CLICK] !== undefined) {
    filtered.onClick = filtered[COLLECTION_ITEM_CLICK];
  }
  delete filtered[COLLECTION_ITEM_CLICK];

  return filtered;
}

function hasNavigationItem<T>(
  nodes: Iterable<Node<T>>,
  keepItemLink: boolean,
): boolean {
  for (const node of nodes) {
    if (
      node.props?.href != null ||
      node.props?.to != null ||
      node.props?.['data-href'] != null ||
      (!keepItemLink && node.props?.[ITEM_LINK] != null) ||
      (node.type === 'section' &&
        hasNavigationItem(node.childNodes, keepItemLink))
    ) {
      return true;
    }
  }

  return false;
}

function selectionNodes<T>(
  nodes: Iterable<Node<T>>,
  keepItemLink: boolean,
): Node<T>[] {
  return Array.from(nodes, (node) => ({
    ...node,
    props: filterSelectionItemProps(node.props, keepItemLink),
    childNodes: selectionNodes(node.childNodes, keepItemLink),
  }));
}

/**
 * Bound selection semantics at the control, including foreign item factories.
 * `allowsItemLinks` keeps `SearchComboBox.Item` destinations, for the search
 * field that owns them; every other destination still goes.
 */
export function getValueSelectionState<S extends ListState<any>>(
  state: S,
  allowsItemLinks = false,
): S {
  if (!hasNavigationItem(state.collection, allowsItemLinks)) {
    return state;
  }

  // ListCollection owns its nodes, so give it copies instead of changing the input.
  const collection = new ListCollection(
    selectionNodes(state.collection, allowsItemLinks),
  );

  return {
    ...state,
    collection,
    selectionManager: state.selectionManager.withCollection(collection),
  };
}

/**
 * Filters out service props from collection item props, returning only
 * props that should be passed to the Item component.
 *
 * This eliminates the need to manually extract and pass Item props
 * in components like MenuItem, ListBox Option, and Select Option.
 *
 * @param itemProps - The props from a collection item (node.props)
 * @returns Filtered props safe to spread onto Item component
 *
 * @example
 * ```tsx
 * const itemProps = filterCollectionItemProps(item.props);
 * return <Item {...itemProps} />;
 * ```
 */
export function filterCollectionItemProps(
  itemProps: Record<string, any> | undefined,
): Record<string, any> {
  if (!itemProps) {
    return {};
  }

  const filtered: Record<string, any> = {};

  for (const key in itemProps) {
    if (
      Object.prototype.hasOwnProperty.call(itemProps, key) &&
      !SERVICE_PROPS.has(key)
    ) {
      filtered[key] = itemProps[key];
    }
  }

  return filtered;
}

function CollectionItem<T>(
  _props: CubeCollectionItemProps<T>,
): ReactElement | null {
  return null;
}

const _CollectionItem: typeof CollectionItem & {
  Action: typeof ItemAction;
  Badge: typeof ItemBadge;
} = Object.assign(CollectionItem, {
  Action: ItemAction,
  Badge: ItemBadge,
  getCollectionNode<T>(props: CubeCollectionItemProps<T>, context: unknown) {
    // Strip destinations before Aria builds selection state, including JS callers.
    return (Item as any).getCollectionNode(
      filterSelectionItemProps(props),
      context,
    );
  },
});

export { _CollectionItem as CollectionItem };
