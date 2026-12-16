---
"@cube-dev/ui-kit": minor
---

`ItemTable` and `DataTable`: a column header now follows `column.align`, so its title lines up with the values below it, centred or at the end, where it used to stay at the start. A `DataTable` `number` column's title moves to the end with its numbers. The sort arrow now sits beside the title instead of at the cell's far end: after the title, or before it in an end-aligned column (`↑ Orders`), so that title stays flush with the numbers. The header's `actions` and column menu `⋮` keep the cell's far side: its end, or its start in an end-aligned column. `header.suffix` and `header.rightIcon` now follow the title, the suffix before the arrow and the icon after it. `header.styles` now styles the title only, not the actions: use `autoHideActions` to show or hide them. **Breaking:** `header.align` is removed: delete it, as `column.align` now aligns the header and the values together.
