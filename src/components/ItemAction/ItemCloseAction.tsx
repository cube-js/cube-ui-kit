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
  const { ref, tooltip, ...rest } = props;

  return (
    <ItemAction
      ref={ref}
      icon={<CloseIcon />}
      tooltip={tooltip ?? rest['aria-label'] ?? t('item.close', 'Close')}
      {...rest}
    />
  );
}
