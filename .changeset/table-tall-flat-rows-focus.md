---
"@cube-dev/ui-kit": patch
---

`ItemTable` keeps focus on the row a key moved to, such as the last one after End, when a virtualized table's rows are much taller than one line. Arrow keys pressed right after it now count from that row. In a tree table without cell navigation, `DataTable` included, a row reached with End or by typing its name no longer ends partly hidden.
