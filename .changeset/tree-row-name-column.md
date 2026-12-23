---
"@cube-dev/ui-kit": patch
---

A tree row in `ItemTable` and `DataTable` is named by the tree column it shows now. After a change of `treeColumnKey`, of the column order or of that column's `format` or `getValue`, a screen reader, typing to find a row and a row's drag used the old text until `data` changed.
