---
"@cube-dev/ui-kit": patch
---

`Layout.Panel` without `isResizable` gets its `size` or `defaultSize` back when its Layout has room for it again. It used to stay as narrow as it was once squeezed, even after it was closed and opened. Such a panel no longer calls `onSizeChange` or writes to `sizeStorageKey` when it shrinks. Two of them on opposite sides that don't fit together share the room in proportion to their sizes, and a resizable panel opposite one gives way first, down to its `minSize`. The content no longer runs under a panel held at a `minSize` in pixels or percent, such as `"200px"` or `"25%"`.
