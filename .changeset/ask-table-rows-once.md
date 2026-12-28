---
"@cube-dev/ui-kit": patch
---

`DataTable` no longer asks `isFullWidthRow` and `isMergedWithPrevious` about every row of the page on each arrow key, range step and resize: only when the rows, the columns or the predicate change.
