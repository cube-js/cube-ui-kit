import { useEffect, useState } from 'react';

import { getAriaLive, getAriaRole } from '../Notifications/live-region';

import { ToastItem, ToastItemProps } from './ToastItem';

/**
 * A toast as the overlay shows it: a live region, so a screen reader announces
 * it. `ToastItem` stays presentational, so a static one, such as a story,
 * announces nothing.
 */
export function AnnouncedToastItem(props: ToastItemProps) {
  // A screen reader announces content that appears in a live region; NVDA stays
  // silent for a region inserted with its content. React Aria's toast reveals in
  // a layout effect; a synchronous setState there fails `diagnostics:hooks`, so
  // this one waits for the next animation frame.
  const [isRevealed, setIsRevealed] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setIsRevealed(true));

    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <ToastItem
      role={getAriaRole(props.theme)}
      aria-live={getAriaLive(props.theme)}
      aria-atomic="true"
      aria-hidden={isRevealed ? undefined : true}
      {...props}
    />
  );
}
