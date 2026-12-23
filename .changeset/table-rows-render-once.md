---
"@cube-dev/ui-kit": patch
---

`ItemTable` and `DataTable` render only the rows that changed, instead of every mounted row on each scroll step, selection, arrow key and drag step. In a list of 500 rows a scroll frame takes about a fifth of the time and a ticked checkbox shows more than three times sooner. A new `columns`, `rowMenu` or other function still renders every row, so keep them at module level or memoized, and give a `render` that reads an outside value new `columns` when that value changes. A changed record needs a new object, not a mutated one.
