---
"@cube-dev/ui-kit": patch
---

`DataTable`: several pinned rows on one edge now stack in order instead of covering each other, pinned-top rows stick to the top edge when the header is hidden, and the row numbers stay pinned with start-pinned columns. Each edge's pinned rows are now a `Body` of their own, so `styles.Body` also matches them. `ItemTable`: the checkbox column stays pinned with start-pinned columns, and the `⋮` row menu column with end-pinned ones.
