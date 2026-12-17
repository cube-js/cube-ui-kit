---
"@cube-dev/ui-kit": patch
---

`ItemTable`: `isDropTarget` in a cell's and a row's render context is now set, as the docs promise for `dropOnRow`. It is `true` in `column.render`, `cellStyles`, `cellProps`, `getRowProps` and `rowMenu` for the row a drop would land on, under the pointer or a keyboard drag, and only for a row `dropOnRow.isTarget` accepts; `false` otherwise. It used to be missing, so a folder could not show itself open while a drag hovered it.
