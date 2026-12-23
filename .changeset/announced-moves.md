---
"@cube-dev/ui-kit": patch
---

A screen reader now hears where an item went when `Alt` and an arrow key move it in `Tabs`, `ListBox`, `ItemTable` or `DataTable`: "Moved Alpha after Beta". A reorderable tab is described by those keys, instead of by `Enter`, which selects a tab and never dragged it. An icon-only tab goes by its `aria-label` there and in the tab picker's search, not by its key.
