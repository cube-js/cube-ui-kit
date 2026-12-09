---
"@cube-dev/ui-kit": patch
---

A menu opened from `MenuTrigger`, `useContextMenu` or `useAnchoredMenu` closes when focus leaves it, with its submenus. Before, Tab and Shift+Tab moved focus past the trigger and left the menu open over the page, and Escape no longer closed it. Tab from a submenu now also moves past the trigger and closes every level, as from the menu. Focus moving into a submenu, or to a control in the menu's header or footer, keeps the menu open, and a click outside closes it as before.
