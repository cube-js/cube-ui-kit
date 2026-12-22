---
"@cube-dev/ui-kit": patch
---

`DataTable` and `ItemTable` keep filling their box after a column is resized. The resized column and the columns before it get fixed widths, and the flexible columns after it give way, down to their `minWidth`, and keep following the table's width. `onColumnResize` and storage get only the fixed widths.
