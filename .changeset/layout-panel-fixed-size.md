---
"@cube-dev/ui-kit": patch
---

`Layout.Panel` without `isResizable` gets its `size` or `defaultSize` back when its Layout has room for it again. It used to stay as narrow as it was once squeezed, even after it was closed and opened. Two such panels on opposite sides that don't fit together share the room in proportion to their sizes, and shrinking one no longer calls `onSizeChange` or writes to `sizeStorageKey`.
