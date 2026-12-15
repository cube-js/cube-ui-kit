---
"@cube-dev/ui-kit": patch
---

`DataTable` and `ItemTable`: a card table, or one with a footer, whose rows end above the bottom of its frame (a short last page, a short result in a fixed-height table) now draws the separator under its last row, so the grid's bottom edge stays closed, and its last row's outer cells no longer take the frame's rounded corners. A table whose rows reach the frame or scroll keeps leaving that edge to the frame or the footer.
