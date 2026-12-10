---
"@cube-dev/ui-kit": minor
---

`ItemTable`: `ItemTable.RowAction` is an icon action for a row, in a column's `render` or in the new `primaryRowAction` prop, which puts one just before the row's `⋮`: the actions column grows by one action, and a row without one keeps its `⋮` in place. Under `autoHideRowActions` every `RowAction` hides and shows with the `⋮`, unless it sets `autoHide={false}`. Like the `⋮`, a `RowAction` is in the tab order only in the table's resting row, and a disabled row disables it. The actions column is now always pinned to the end, and in `ItemTable` and `DataTable` a pinned column's edge shows only while the table scrolls sideways.
