---
"@cube-dev/ui-kit": patch
---

`DataTable` now windows `dataType: 'number'` columns, as it does text columns, so a wide table of numbers mounts only the cells near the visible part. A number column with `cellStyles` of its own stays mounted.
