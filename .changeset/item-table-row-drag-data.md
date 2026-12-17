---
"@cube-dev/ui-kit": minor
---

`ItemTable`: new `getRowDragData` prop lets a row be dropped on a target outside the table, such as a folder in the page's header path, and tells that target which row it got. It returns drag types keyed by MIME type, `(row) => ({ 'application/x-item-id': row.id })`, which a dragged row carries beside its `text/plain`. Any React Aria drop target (`useDrop`, `DropZone`) reads them, for pointer and keyboard drags. It turns dragging on by itself, and composes with `dropOnRow` and `isReorderable`.
