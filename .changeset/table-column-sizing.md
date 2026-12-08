---
"@cube-dev/ui-kit": minor
---

`ItemTable` and `DataTable` columns take `width: 'content'`: the column is as wide as its header and its widest rendered cell, within `minWidth` (0 by default for such a column) and `maxWidth`. It is measured when the data or the columns change, from the rows rendered then, and not again while scrolling; with `isVirtualized={false}` every row is measured. A double-click on a column's resize handle fits that column the same way and reports the width through `onColumnResize`, as a drag does. A column resized wider can now be made narrower again: its floor is its declared `minWidth` (or width), no longer the width it was last resized to.

`DataTable` gets `isHeaderWrapped`: header labels wrap at word boundaries, each header row (group rows included) grows to its tallest label with `headerHeight` as the minimum, and the sticky header and pinned-top rows follow the grown height. A label that is still cut keeps its tooltip. Pinned-top rows also stick under the whole header of a grouped table now, instead of under its first row.
