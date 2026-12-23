---
"@cube-dev/ui-kit": patch
---

In an `ItemTable` with checkboxes whose rows open, have a menu or drag, Tab always lands on a row, also on a second pass or after a click on a lower row. The row's checkbox comes right after it, as its `ItemTable.RowAction` and `⋮` do, and then Tab leaves the table. Space on a focused row selects it and Shift+Space extends the selection, in a tree table too, and the arrow keys stop on every row of a table that selects.
