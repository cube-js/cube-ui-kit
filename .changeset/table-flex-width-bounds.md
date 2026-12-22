---
"@cube-dev/ui-kit": patch
---

Fix how `DataTable` and `ItemTable` size flexible columns at their limits. When some stop at `minWidth` and others at `maxWidth`, the table no longer comes out wider or narrower than its box, and the rest share the space by `flex`. A column with a `maxWidth` under 150px no longer grows past it when the table scrolls.
