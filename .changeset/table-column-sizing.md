---
"@cube-dev/ui-kit": minor
---

`ItemTable` and `DataTable` columns take `width: 'content'`: the column is as wide as its header and its widest rendered cell, within `minWidth` and `maxWidth`. It is measured from the rows rendered at the time, when `data` or the columns change; scrolling, expanding rows, client-side paging, sorting and search, and infinite loading keep the width, and a longer value that comes into view later is cut, with its tooltip. A new server page, sort or search is new `data`, measured again from the rows rendered then. With `isVirtualized={false}` every row is measured. A double-click on a column's resize handle, or Enter on it, fits that column to its content and reports the width through `onColumnResize`, as a drag does.

Resizing has one floor: a drag, the arrow keys, Home and a fit all stop at a column's declared `minWidth`, else 40px, and the handle reports that floor as its minimum. Auto layout still keeps a column without a width at 150px. A column resized wider can now always be made narrower again; before, its floor followed the width it was last resized to.

`DataTable` gets `isHeaderWrapped`: header labels wrap at word boundaries, each header row (group rows included) grows to its tallest label with `headerHeight` as the minimum, and the sticky header and pinned-top rows follow the grown height. A label that is still cut keeps its tooltip. Pinned-top rows also stick under the whole header of a grouped table now, instead of under its first row, and at the top edge when the header is not sticky.
