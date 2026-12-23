---
"@cube-dev/ui-kit": patch
---

`ItemTable` and `DataTable` keep focus on the row or column that moved after a keyboard reorder, instead of losing it to the page. In a virtualized table, Home, End, Page Up and Page Down in a keyboard drag scroll to the place the row would land.
