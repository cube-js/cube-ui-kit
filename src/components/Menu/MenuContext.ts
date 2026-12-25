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
   * focus scope is nested in its menu's, so its list and items are no Tab
   * stops. A control in its header or footer still is.
   */
  isSubmenu?: boolean;
  /**
   * @internal Whether Tab out of the menu closes it, as `MenuTrigger` closes a
   * popover menu with its sub-menus. An inline menu and one in a tray stay, so
   * their sub-menus close themselves.
   */
  closesOnTab?: boolean;
}

export const MenuContext = React.createContext<MenuContextValue>({});

export function useMenuContext(): MenuContextValue {
  return useContext(MenuContext);
}
