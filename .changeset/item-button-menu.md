---
"@cube-dev/ui-kit": minor
---

`ItemButton` takes `menu`, `menuProps`, `menuTriggerProps` and `contextMenu`, as `Tabs` does, so a row's `⋮` menu and its right-click menu are one list. `menu` adds a `⋮` action after the row's other `actions`; `contextMenu` opens the same items on a right-click, a touch long press and Shift+F10 on the row too, and `contextMenu="context-only"` drops the `⋮`. Shift+F10 and the Menu key open the `⋮` menu when the row has one. `menuPlacement` (default `"right top"`) opens the menu beside the row, so it doesn't cover the rows under it. A disabled row opens no menu.
