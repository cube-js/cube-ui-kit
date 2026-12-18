---
'@cube-dev/ui-kit': minor
---

`ItemTable` and `DataTable`: `loadingIndicator` takes `'line'`, which keeps the rows as they are while a highlight sweeps along the header's bottom border, starting after 200ms so a quick load shows nothing. With no rows yet the body stays blank, without skeleton rows or a flash of the empty label; with the header hidden the line runs along the table's top edge, and under reduced motion it holds still. `line` is now `ItemTable`'s default, in place of `overlay`: pass `loadingIndicator="overlay"` to keep the faded rows and their skeleton rows before the first response, or `loadingIndicator="skeleton"` for placeholders. `DataTable` keeps `overlay` as its default.
