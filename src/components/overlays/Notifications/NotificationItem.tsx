import { tasty } from '@tenphi/tasty';
import { Key, KeyboardEvent } from 'react';

import { useEvent } from '../../../_internal/hooks/use-event';

import { NotificationCard } from './NotificationCard';
import { useLiveRegion } from './use-live-region';

import type { DismissReason, InternalNotification } from './types';

// ─── Styled Wrapper ──────────────────────────────────────────────────

/**
 * Wrapper element for overlay notification items.
 *
 * `tabIndex={0}` makes the notification focusable via keyboard, allowing users
 * to Tab to it and press Escape to dismiss.
 *
 * The live region itself (role, `aria-live`, `aria-atomic` and the first-frame
 * `aria-hidden`) comes from `useLiveRegion`, per theme.
 */
const NotificationItemWrapper = tasty({
  as: 'div',
  tabIndex: 0,
  styles: {
    outline: {
      '': 'none',
    },
  },
});

// ─── NotificationItem Component ─────────────────────────────────────

export interface NotificationItemProps {
  notification: InternalNotification;
  onDismiss: (id: Key, reason: DismissReason) => void;
  onRestore?: (id: Key) => void;
}

export function NotificationItem({
  notification,
  onDismiss,
  onRestore,
}: NotificationItemProps) {
  const {
    theme,
    title,
    description,
    icon,
    actions,
    isDismissable = true,
    id,
    internalId,
  } = notification;

  const notificationId = id ?? internalId;
  const liveRegionProps = useLiveRegion(theme);

  const handleKeyDown = useEvent((e: KeyboardEvent) => {
    if (e.key === 'Escape' && isDismissable) {
      e.stopPropagation();
      onDismiss(notificationId, 'close');
    }
  });

  return (
    <NotificationItemWrapper {...liveRegionProps} onKeyDown={handleKeyDown}>
      <NotificationCard
        qa="Notification"
        theme={theme}
        title={title}
        description={description}
        icon={icon}
        actions={actions}
        isDismissable={isDismissable}
        notificationId={notificationId}
        onDismiss={onDismiss}
        onRestore={onRestore}
      />
    </NotificationItemWrapper>
  );
}
