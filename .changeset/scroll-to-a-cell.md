---
"@cube-dev/ui-kit": minor
---

`DataTable` can bring a cell into view from code: `apiRef.current.scrollToCell(rowKey, columnKey)` turns to the row's client page, scrolls the cell clear of the sticky header and everything pinned, and resolves to whether it is in view. Focus and the selection stay as they are.
