---
"@cube-dev/ui-kit": patch
---

In a tree table (`getRowChildren`) whose cells take no focus (an `ItemTable`, or a `DataTable` with `cellSelectionMode="none"` and no `cellMenu`), Tab now stops on the header's controls (select-all, sortable and menu headers, resize handles, an `InfoBadge`), then on a row, then on that row's own checkbox, `RowAction`s, buttons and links. Shift+Tab goes back the same way. The row's `⋮` stays out of the Tab order: Shift+F10 or the Menu key opens it. A click on a sortable header keeps focus there instead of moving it to a row. Right on a row without children no longer walks into its controls: Tab does that. A focused row that scrolled out of a virtualized tree no longer takes focus back from another control.
