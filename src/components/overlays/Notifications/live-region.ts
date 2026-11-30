import type { NotificationType } from './types';

// The live-region role of a toast or a notification: danger and warning
// interrupt the screen reader, the other themes wait for a pause.

export function getAriaRole(theme?: NotificationType): 'alert' | 'status' {
  if (theme === 'danger' || theme === 'warning') {
    return 'alert';
  }

  return 'status';
}

export function getAriaLive(theme?: NotificationType): 'assertive' | 'polite' {
  if (theme === 'danger' || theme === 'warning') {
    return 'assertive';
  }

  return 'polite';
}
