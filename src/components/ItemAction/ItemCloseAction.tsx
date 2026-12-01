import { FocusableRef } from '@react-types/shared';

import { useI18n } from '../../i18n/use-i18n';
import { CloseIcon } from '../../icons/CloseIcon';

import { CubeItemActionProps, ItemAction } from './ItemAction';

export interface CubeItemCloseActionProps extends Omit<
  CubeItemActionProps,
  'icon' | 'children'
> {
  ref?: FocusableRef<HTMLElement>;
}

/**
 * An `Item.Action` that closes what its item stands for: a close icon, named
 * and labelled "Close" unless `tooltip` or `aria-label` says otherwise. Pass
 * it to an item's `pinnedActions` so it keeps the end of the first row when
 * the item's `actions` move below.
 */
export function ItemCloseAction(props: CubeItemCloseActionProps) {
  const { t } = useI18n();
  const { ref, tooltip, 'aria-label': ariaLabel, ...rest } = props;

  // An icon-only button always needs a name. A tooltip object without a
  // string title, or an empty tooltip, names nothing, so the button names
  // itself and the tooltip shows that name.
  const tooltipTitle = typeof tooltip === 'string' ? tooltip : tooltip?.title;
  const label =
    ariaLabel ||
    (typeof tooltipTitle === 'string' && tooltipTitle) ||
    t('item.close', 'Close');

  return (
    <ItemAction
      ref={ref}
      icon={<CloseIcon />}
      aria-label={label}
      tooltip={
        typeof tooltip === 'object'
          ? { ...tooltip, title: tooltip.title ?? label }
          : tooltip || label
      }
      {...rest}
    />
  );
}
