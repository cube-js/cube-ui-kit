---
"@cube-dev/ui-kit": patch
---

`ItemTable`: a draggable row (`isReorderable`, `dropOnRow` or `getRowDragData`) in a flat table with a link or `onRowAction` now opens on Enter, and Alt+Enter picks it up, as in React Aria; a screen reader hears Alt+Enter in its description. Enter used to start a drag on every draggable row, so such a row could not be opened from the keyboard. Any other draggable row, a tree row included, is still picked up with Enter.
