---
"@cube-dev/ui-kit": patch
---

`ItemTable` and `DataTable` now keep their empty, no-results and error message in the middle of the visible part when the table is wider than its box, such as on a phone. It used to sit in the middle of the whole table, often off screen.
