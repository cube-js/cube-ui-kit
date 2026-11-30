import { ForwardedRef, forwardRef, ReactNode } from 'react';

import { CubeItemProps, Item } from '../Item/Item';
import { ItemAction } from '../ItemAction/ItemAction';

export interface CubeItemCardProps extends Omit<
  CubeItemProps,
  'type' | 'children' | 'description'
> {
  /** Card heading, mapped to Item's `children`. */
  title?: ReactNode;
  /** Card body content, mapped to Item's `description`. */
  children?: ReactNode;
}

const _ItemCard = forwardRef(function ItemCard(
  { title, children, variant, ...props }: CubeItemCardProps,
  ref: ForwardedRef<HTMLElement>,
) {
  return (
    <Item
      ref={ref}
      {...props}
      {...(variant === undefined ? {} : { variant })}
      mods={{ 'item-card': true, ...props.mods }}
      type="card"
      description={children}
    >
      {title}
    </Item>
  );
});

const ItemCard = Object.assign(_ItemCard, {
  Action: ItemAction,
});

export { ItemCard };
