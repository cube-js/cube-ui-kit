---
"@cube-dev/ui-kit": minor
---

`DataTable` takes `isFullWidthRow` to render a body row as one cell across every column, holding the tree column's toggle, indent and label: a group label is no longer cut at its column and stays at the start of the scrollport under horizontal scroll, while the row keeps its treegrid semantics and keyboard expand and collapse, and cell ranges, copy and keyboard cell navigation step over it. The row spans the row-number column too and shows no number: row numbers count data rows only, continuous across pages. A column's new `isMergedWithPrevious` option draws its cell across consecutive rows of one group, compared in display order after sorting: a continuing cell hides its value on screen (screen readers still read it), drops the separator above it and takes its run's band, while selection, copy and sorting keep using each row's own value. In cell ranges, a copied value that reads the row index now matches what the cell shows, pinned rows included.
