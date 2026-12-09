---
"@cube-dev/ui-kit": patch
---

`DataTable` and `ItemTable`: several pinned rows on one edge now stack in order instead of covering each other, pinned-top rows stick to the top edge when the header is hidden, and the row numbers, the checkbox and the `⋮` row menu column stay pinned with the pinned columns on their side. Each edge's pinned rows are now a `Body` of their own, so `styles.Body` also matches them.
