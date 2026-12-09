---
"@cube-dev/ui-kit": patch
---

A menu that `MenuTrigger`, `useContextMenu` or `useAnchoredMenu` opens in a popover closes on Tab and Shift+Tab, with its submenus. Before, they moved focus past the trigger and left the menu open over the page, where Escape no longer closed it. Tab from a submenu, or from the item that opened it, now also moves past the trigger, as from the menu. A control in the menu's header or footer is still a Tab stop inside the menu, and a click outside closes the menu as before.
