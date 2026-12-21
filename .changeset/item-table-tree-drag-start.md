---
"@cube-dev/ui-kit": patch
---

`ItemTable`: in a tree (`getRowChildren`), a keyboard or screen reader drag onto a row (`dropOnRow`) now starts at the first drop target after the row picked up, as in a flat table, instead of at the top of the table. A pointer drop onto a tree row now moves focus to that row, as a keyboard drop does: one that moved the dragged row into a collapsed folder used to leave no row in the Tab order.
