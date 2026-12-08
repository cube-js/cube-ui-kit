---
"@cube-dev/ui-kit": minor
---

`useContextMenu` takes an `elementPlacement` option: where the menu opens when it anchors to an element (Shift+F10, the Menu key, or `open()` with an element), while a right-click keeps opening at the pointer and a long press above the finger. `ItemButton` uses it, so `menuPlacement` now places only the `⋮` and keyboard menus, as documented: a right-click on a `contextMenu` row opens the menu with its corner at the pointer, and a long press opens it above the finger instead of beside it.
