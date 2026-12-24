import { useIsMobileDevice } from '@react-spectrum/utils';

import type { CubeMenuTriggerProps } from './MenuTrigger';

/**
 * Whether a menu with this `mobileType` opens as a tray on this screen. Opt-in,
 * as on `DialogTrigger`, so that environments like jsdom (where
 * `window.screen.width === 0` makes `useIsMobileDevice()` true) don't swap in
 * the tray by accident.
 */
export function useIsMenuTray(mobileType: CubeMenuTriggerProps['mobileType']) {
  const isMobileDevice = useIsMobileDevice();

  return mobileType === 'tray' && isMobileDevice;
}
