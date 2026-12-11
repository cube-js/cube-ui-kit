import { ReactElement } from 'react';
import { Item } from 'react-stately';

import {
  CollectionItem,
  CubeCollectionItemBaseProps,
  filterSelectionItemProps,
} from '../CollectionItem/CollectionItem';
import {
  ITEM_LINK,
  ItemLinkData,
  normalizeItemLink,
  resolveItemLink,
} from '../Item/item-link';

import type { LinkDOMProps } from '@react-types/shared';
import type { NavigateOptions, To } from '../../providers/navigation.types';

export interface CubeSearchComboBoxItemProps<T>
  extends CubeCollectionItemBaseProps<T>, Omit<LinkDOMProps, 'routerOptions'> {
  /**
   * Where the suggestion leads, through the app's navigation adapter. Takes
   * precedence over `href`. A `!` prefix opens a new tab, `@` a native route.
   */
  to?: To;
  navigationOptions?: NavigateOptions;
  [key: string]: any;
}

function SearchComboBoxItem<T>(
  _props: CubeSearchComboBoxItemProps<T>,
): ReactElement | null {
  return null;
}

const _SearchComboBoxItem: typeof SearchComboBoxItem &
  Pick<typeof CollectionItem, 'Action' | 'Badge'> = Object.assign(
  SearchComboBoxItem,
  {
    Action: CollectionItem.Action,
    Badge: CollectionItem.Badge,
    getCollectionNode<T>(
      props: CubeSearchComboBoxItemProps<T>,
      context: unknown,
    ) {
      const { to, href, isCurrentDocument, isLink, target, rel } =
        normalizeItemLink(props);
      const link: ItemLinkData | undefined = isLink
        ? {
            ...resolveItemLink(to, href, isCurrentDocument),
            navigationOptions: props.navigationOptions,
            target,
            rel,
            download: props.download,
            ping: props.ping,
            referrerPolicy: props.referrerPolicy,
            hrefLang: props.hrefLang,
          }
        : undefined;

      // The destination goes under a private key: an `href` Aria reads would
      // make the suggestion a link it can't select, and the field selects it.
      return (Item as any).getCollectionNode(
        { ...filterSelectionItemProps(props), [ITEM_LINK]: link },
        context,
      );
    },
  },
);

export { _SearchComboBoxItem as SearchComboBoxItem };
