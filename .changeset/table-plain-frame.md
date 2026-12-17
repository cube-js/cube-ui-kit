---
'@cube-dev/ui-kit': patch
---

`ItemTable` and `DataTable`: a `plain` table (the default shape) no longer paints a frame. Its toolbar, footer, scrollbar gutter and any room below the last row show whatever the table sits on, and the toolbar has no line under it, so a toolbar on a `#surface-2` page no longer sits on a white band. A `card` table keeps its surface and the toolbar's line. To keep the old look in `plain` shape, pass `fill="#surface"` and `toolbarStyles={{ border: '1bw #border bottom' }}`.
