---
"@cube-dev/ui-kit": minor
---

`ItemTable` and `DataTable` columns take `width: 'content'`: the column is as wide as its header and its widest rendered cell, within `minWidth` and `maxWidth`. It is measured from the rows rendered at the time, when `data` or the columns change; scrolling, paging, sorting, search and expanding rows keep the width, and a longer value that comes into view later is cut, with its tooltip. With `isVirtualized={false}` every row is measured. A double-click on a column's resize handle, or Enter on it, fits that column to its content, down to a declared `minWidth`, and reports the width through `onColumnResize`, as a drag does. A column resized wider can now be made narrower again: its floor is its declared `minWidth` (or width), no longer the width it was last resized to, and a resize handle reports that floor as its minimum.

`DataTable` gets `isHeaderWrapped`: header labels wrap at word boundaries, each header row (group rows included) grows to its tallest label with `headerHeight` as the minimum, and the sticky header and pinned-top rows follow the grown height. A label that is still cut keeps its tooltip. Pinned-top rows also stick under the whole header of a grouped table now, instead of under its first row, and at the top edge when the header is not sticky.
