---
'@cube-dev/ui-kit': patch
---

`InfoBadge`: a plain badge now drops its Tab stop when the row, cell or header around it starts taking focus after mount, and takes it back when that stops. It used to decide once, on mount, so an `ItemTable` row whose `onRowAction` turned on later had two Tab stops.
