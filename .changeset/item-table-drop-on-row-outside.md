---
"@cube-dev/ui-kit": patch
---

An `ItemTable` row with `dropOnRow` takes a drop only from a drag of the table's own rows. A drag from elsewhere (another list, text, a file) no longer highlights the row or calls `onDrop` with the rows of the table's previous drag.
