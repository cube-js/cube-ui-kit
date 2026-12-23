---
"@cube-dev/ui-kit": patch
---

A tree row in `ItemTable` and `DataTable` is named by the tree column it shows now. After a change of `treeColumnKey`, of the column order or of that column's `format` or `getValue`, a screen reader and typing to find a row used the old text until `data` changed. A dragged `ItemTable` tree row carries the same name.
