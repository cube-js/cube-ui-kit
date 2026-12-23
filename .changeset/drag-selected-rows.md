---
"@cube-dev/ui-kit": patch
---

Dragging a selected row of an `ItemTable` now drags every selected row on the page, with the pointer or the keyboard. `dropOnRow`, `getRowDragData`, the drag preview and `isReorderable` all get the same rows, in the table's order. If your `onDrop` adds the rest of the selection itself, remove that code. `isReorderable` also reorders on a drag when the row keys are numbers.
