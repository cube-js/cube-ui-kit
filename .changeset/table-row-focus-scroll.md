---
"@cube-dev/ui-kit": patch
---

`DataTable` and `ItemTable`: moving between rows with the arrow keys scrolls one row at a time instead of jumping, and keeps the row clear of the sticky header and pinned rows. In a table without a height, the page or panel around it scrolls to the focused row or cell. A table also no longer pulls focus back after the user clicks elsewhere on the page.
