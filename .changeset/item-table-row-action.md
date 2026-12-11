---
"@cube-dev/ui-kit": minor
---

`ItemTable`: `ItemTable.RowAction` is an icon action for a row, in a column's `render` or in the new `primaryRowAction` prop, which puts one just before the row's `⋮`: the actions column grows by one action, and a row without one keeps its `⋮` in place. Under `autoHideRowActions` every `RowAction` hides and shows with the `⋮`, unless it sets `autoHide={false}`. In a row the arrow keys stop on, a `RowAction` is in the tab order only while that row holds the table's tab stop, as the `⋮` is; elsewhere it keeps the natural tab order. A disabled row disables it. The actions column is now always pinned to the end. In `ItemTable` and `DataTable` a pinned column's edge shows only while the table scrolls sideways, and Tab to a header or a control under a pinned column scrolls it clear.
