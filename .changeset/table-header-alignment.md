---
"@cube-dev/ui-kit": minor
---

`ItemTable` and `DataTable`: a column header now follows `column.align`, so its title lines up with the values below it, centred or at the end, where it used to stay at the start. A `DataTable` `number` column's title moves to the end with its numbers. The sort arrow now sits beside the title instead of at the cell's far end: after the title, or before it in an end-aligned column (`↑ Orders`), so that title stays flush with the numbers. A `header.suffix` stays next to the title, before the arrow. **Breaking:** `header.align` is removed; `column.align` aligns the header and the values together.
