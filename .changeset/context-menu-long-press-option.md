---
"@cube-dev/ui-kit": minor
---

`useContextMenu` takes a `longPress: false` option that leaves a touch long press inside the target to the browser: a text selection can start, iOS shows its callout, and no menu opens, on Android too, even inside an outer target that has its own long press. A right-click, Ctrl+click on a Mac, Shift+F10 and the Menu key still open the menu.
