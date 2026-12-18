---
'@cube-dev/ui-kit': patch
---

`ItemTable`: with `bulkActions`, the checkboxes hide until a row is hovered or holds focus (the header's, until any part of the header is), and all of them show once a row is selected. A device without hover always shows them, and so does a table with `selectionMode="multiple"` and no `bulkActions`. A hidden checkbox keeps its place, its tab stop and its accessible name. The table's root carries the `auto-hide-selection` modifier while they hide.
