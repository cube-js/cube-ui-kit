import { useLiveRegion } from '../Notifications/use-live-region';

import { ToastItem, ToastItemProps } from './ToastItem';

/**
 * A toast as the overlay shows it: a live region, so a screen reader announces
 * it. `ToastItem` stays presentational, so a static one, such as a story,
 * announces nothing.
 */
export function AnnouncedToastItem(props: ToastItemProps) {
  const liveRegionProps = useLiveRegion(props.theme);

  return <ToastItem {...liveRegionProps} {...props} />;
}
