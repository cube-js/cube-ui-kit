---
"@cube-dev/ui-kit": patch
---

`ItemTable`: a draggable row (`isReorderable`, `dropOnRow` or `getRowDragData`) with a link or `onRowAction` opens on Enter again, and Alt+Enter picks it up, as in React Aria. Enter used to start a drag on every draggable row, so a row with a link or action could not be opened from the keyboard. A row without one is still picked up with Enter.
