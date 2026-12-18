---
'@cube-dev/ui-kit': minor
---

`ItemTable` and `DataTable`: `loadingIndicator` takes `'line'`, which keeps the rows as they are while a highlight sweeps along the header's bottom border, starting after 200ms so a quick load shows nothing. With the header hidden the line runs along the table's top edge; under reduced motion, and in forced colors, it holds still. `line` is now `ItemTable`'s default, in place of `overlay`: pass `loadingIndicator="overlay"` to keep the faded rows and their skeleton rows before the first response, or `loadingIndicator="skeleton"` for placeholders. `DataTable` keeps `overlay` as its default.

With no rows yet, `line` and `none` leave the body blank at the height of a one-line empty state, in a row hidden from screen readers, so the table no longer collapses to its header while the first response loads. The `emptyLabel` still mounts only once the load ends with no rows.
