---
"@cube-dev/ui-kit": patch
---

`ItemTable`: a draggable row (`isReorderable`, `dropOnRow` or `getRowDragData`) with a link or `onRowAction`, in a flat table or a tree, now opens on Enter, and Alt+Enter picks it up, as in React Aria; a screen reader hears Alt+Enter in its description. Enter used to start a drag on every draggable row, so such a row could not be opened from the keyboard. A screen reader's click on such a row now only opens it; it used to start a drag as well. Any other draggable row is still picked up with Enter.
