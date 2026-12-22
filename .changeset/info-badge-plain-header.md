---
"@cube-dev/ui-kit": patch
---

A plain `InfoBadge` in a column header that isn't sortable, has no menu and can't be dragged is now a Tab stop, so its tooltip opens from the keyboard: in an `ItemTable`, and in a `DataTable` with `cellSelectionMode="none"` and no `cellMenu`. Tree tables (`getRowChildren`) don't get this yet: Tab still skips their headers. On a touch screen, a tap in such a header now opens the tooltip of an `ItemBadge` or a `TooltipProvider` too.
