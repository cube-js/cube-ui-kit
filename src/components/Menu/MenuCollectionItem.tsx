import { ReactElement } from 'react';
import { Item } from 'react-stately';

import { NavigateOptions, To } from '../../providers/navigation.types';
import {
  COLLECTION_ITEM_CLICK,
  CollectionItem,
  CubeCollectionItemBaseProps,
} from '../CollectionItem/CollectionItem';
import { normalizeItemLink } from '../Item/item-link';

import type { Key, LinkDOMProps } from '@react-types/shared';

export interface CubeMenuItemProps<T>
  extends CubeCollectionItemBaseProps<T>, LinkDOMProps {
  /** Application destination. Takes precedence over href. */
  to?: To;
  navigationOptions?: NavigateOptions;
  /**
   * A control pinned inside a menu row is one no key reaches, so a menu
   * item takes none.
   */
  pinnedActions?: never;
  [key: string]: any;
}

// Aria recognizes links by a truthy collection href; preserve the native empty URL.
export const CURRENT_DOCUMENT_LINK = Symbol('Menu.Item current document');

export function getMenuItemReactKey(key: Key): string {
  return `${typeof key}:${String(key)}`;
}

function MenuCollectionItem<T>(
  _props: CubeMenuItemProps<T>,
): ReactElement | null {
  return null;
}

const _MenuCollectionItem: typeof MenuCollectionItem &
  Pick<typeof CollectionItem, 'Action' | 'Badge'> = Object.assign(
  MenuCollectionItem,
  {
    Action: CollectionItem.Action,
    Badge: CollectionItem.Badge,
    getCollectionNode<T>(props: CubeMenuItemProps<T>, context: unknown) {
      const { to, href, isCurrentDocument, isLink, target, rel } =
        normalizeItemLink(props);

      // A private href marks links for Aria; the row resolves the actual `to`.
      return (Item as any).getCollectionNode(
        {
          ...props,
          isDisabled: props.isDisabled ?? (props.isLoading ? true : undefined),
          href:
            to === ''
              ? undefined
              : to != null || isCurrentDocument
                ? '.'
                : href,
          [CURRENT_DOCUMENT_LINK]: isCurrentDocument,
          // Selectable items also consume collection onClick; let Menu own it once.
          onClick: isLink ? undefined : props.onClick,
          [COLLECTION_ITEM_CLICK]: isLink ? props.onClick : undefined,
          target,
          rel,
        },
        context,
      );
    },
  },
);

export { _MenuCollectionItem as MenuCollectionItem };
