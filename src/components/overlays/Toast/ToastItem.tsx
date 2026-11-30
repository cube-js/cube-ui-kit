import { tasty } from '@tenphi/tasty';
import { forwardRef, ReactNode, useEffect, useState } from 'react';

import { CubeItemProps, Item } from '../../content/Item/Item';
import { getAriaLive, getAriaRole } from '../Notifications/live-region';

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
      'has-actions': 'auto',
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

    // A screen reader announces content that appears in a live region, not a
    // region inserted with its content: NVDA stays silent. So, as React Aria's
    // toast does, the content stays hidden for one frame after mount.
    const [isRevealed, setIsRevealed] = useState(false);

    useEffect(() => {
      const frame = requestAnimationFrame(() => setIsRevealed(true));

      return () => cancelAnimationFrame(frame);
    }, []);

    // If only description provided (no title/children), use description as primary content
    const primaryContent = children ?? title ?? description;
    const secondaryContent = children || title ? description : undefined;

    return (
      <StyledItem
        ref={ref}
        qa={qa ?? 'Toast'}
        role={getAriaRole(theme)}
        aria-live={getAriaLive(theme)}
        aria-atomic="true"
        aria-hidden={isRevealed ? undefined : true}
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
