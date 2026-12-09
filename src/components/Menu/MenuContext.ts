import { FocusStrategy } from '@react-types/shared';
import React, { HTMLAttributes, RefObject, useContext } from 'react';

export interface MenuContextValue extends Omit<
  HTMLAttributes<HTMLElement>,
  'autoFocus'
> {
  onClose?: () => void;
  closeOnSelect?: boolean;
  shouldFocusWrap?: boolean;
  autoFocus?: boolean | FocusStrategy;
  ref?: RefObject<HTMLUListElement | null>;
  mods?: {
    popover?: boolean;
    tray?: boolean;
  };
  isClosing?: boolean;
  /**
   * @internal Set by `SubMenuTrigger` for the menu it opens. A sub-menu's
   * focus scope is nested in its menu's, so nothing in it is a Tab stop.
   */
  isSubmenu?: boolean;
}

export const MenuContext = React.createContext<MenuContextValue>({});

export function useMenuContext(): MenuContextValue {
  return useContext(MenuContext);
}
