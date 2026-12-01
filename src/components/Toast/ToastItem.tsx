import { tasty } from '@tenphi/tasty';
import { forwardRef, ReactNode } from 'react';

import { CubeItemProps, Item } from '../Item/Item';

import { getThemeIcon } from './use-toast';

import type { ToastType } from './types';

export interface ToastItemProps extends Partial<
  Omit<CubeItemProps, 'type' | 'icon'>
> {
  /** Primary content (→ Item children). Also supports description-only for migration. */
  title?: ReactNode;
  /** Secondary content (or primary if no title/children) */
  description?: ReactNode;
  /** Visual theme */
  theme?: ToastType;
  /** Whether the toast is in loading state */
  isLoading?: boolean;
  /** Icon to display (resolved ReactNode, not a dynamic icon function) */
  icon?: ReactNode;
}

const StyledItem = tasty(Item, {
  styles: {
    shadow: '$shadow',
    transition: 'theme, inset',
    pointerEvents: {
      '': 'none',
      'has-actions | has-pinned-actions': 'auto',
    },

    // A long message wraps at the wrapper's cap instead of running past it,
    // and a word wider than the cap, such as a URL, breaks too.
    Label: {
      whiteSpace: 'normal',
      overflowWrap: 'anywhere',
    },

    Description: {
      preset: 't4',
      overflowWrap: 'anywhere',
    },
  },
});

export const ToastItem = forwardRef<HTMLElement, ToastItemProps>(
  function ToastItem(props, ref) {
    const {
      title,
      description,
      theme,
      isLoading,
      icon: providedIcon,
      children,
      qa,
      ...itemProps
    } = props;

    const icon = getThemeIcon(theme, providedIcon, isLoading);

    // If only description provided (no title/children), use description as primary content
    const primaryContent = children ?? title ?? description;
    const secondaryContent = children || title ? description : undefined;

    return (
      <StyledItem
        ref={ref}
        qa={qa ?? 'Toast'}
        type="card"
        theme={theme}
        icon={icon}
        isLoading={isLoading}
        isDisabled={false}
        description={secondaryContent}
        {...itemProps}
      >
        {primaryContent}
      </StyledItem>
    );
  },
);
