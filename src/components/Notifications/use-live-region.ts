import { useEffect, useState } from 'react';

import type { NotificationType } from './types';

/**
 * The live-region props of a toast or a notification the overlay shows. Danger
 * and warning interrupt the screen reader; the other themes wait for a pause.
 */
export function useLiveRegion(theme?: NotificationType) {
  // A screen reader announces content that appears in a live region; NVDA stays
  // silent for a region inserted with its content. React Aria's toast reveals in
  // a layout effect; a synchronous setState there fails `diagnostics:hooks`, so
  // this one waits for the next animation frame.
  const [isRevealed, setIsRevealed] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setIsRevealed(true));

    return () => cancelAnimationFrame(frame);
  }, []);

  const isUrgent = theme === 'danger' || theme === 'warning';

  return {
    role: isUrgent ? 'alert' : 'status',
    'aria-live': isUrgent ? 'assertive' : 'polite',
    'aria-atomic': 'true',
    'aria-hidden': isRevealed ? undefined : true,
  } as const;
}
