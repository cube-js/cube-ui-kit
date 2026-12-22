---
"@cube-dev/ui-kit": patch
---

Tab now reaches everything in a tree table (`getRowChildren`) that it reaches in a flat one: in an `ItemTable`, and in a `DataTable` with `cellSelectionMode="none"` and no `cellMenu`. It stops on the header's controls (select-all, sortable and menu headers, resize handles, an `InfoBadge`), then on a row, then on that row's own checkbox, `RowAction`s and buttons, and Shift+Tab goes back the same way. A click on a sortable header keeps focus there instead of moving it to a row. Right on a row without children no longer walks into its controls: Tab does that.
