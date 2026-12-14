---
"@cube-dev/ui-kit": patch
---

`DataTable`: a card table whose columns end short of its frame, after a resize narrows a column or when fixed or `maxWidth`-capped widths add up to less than the frame, now draws the column rule after its last column, so the grid's right edge stays closed. Its last cell no longer takes the frame's rounded bottom-right corner there, in `ItemTable` too.

`DataTable` and `ItemTable`: the first resize of a table that fills its frame no longer leaves it a pixel or two short of the frame or scrolling a pixel sideways. The flexible columns it fixes in place now keep their total width.
