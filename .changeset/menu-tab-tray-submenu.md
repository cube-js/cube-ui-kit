---
"@cube-dev/ui-kit": patch
---

Fix the keyboard in `Menu` and `CommandMenu`. In a menu that opens as a tray (`mobileType="tray"`), Tab keeps focus inside the tray instead of moving it behind the backdrop, so Escape always closes it. A `Menu.SubMenuTrigger` of a `Menu` in a tray opens its submenu instead of closing the whole tray. In an inline `Menu`, Tab and Shift+Tab from a submenu close the open submenus and move focus to the element after or before the menu.

In a tray, two things work differently now. The tray holds focus until it closes, so an item's action that focuses an element outside it has to do that as the element mounts or in a `setTimeout`. A Button in the header or footer of a tray that `useContextMenu` or `useAnchoredMenu` opens closes the tray when pressed, as it does in their popovers.
