---
"@cube-dev/ui-kit": patch
---

`Menu.SubMenuTrigger`: when a submenu fits on neither side of its item, as on a phone, it opens over the parent menu, flush below the item (or above it when there is no room below), instead of past the edge of the screen, where Chromium could close the whole menu. With room beside the menu nothing changes, and a `placement` or `offset` you set is kept. A menu in a popover is now never wider than the viewport.
