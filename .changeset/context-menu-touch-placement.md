---
"@cube-dev/ui-kit": patch
---

A menu opened by a touch long press now opens clear of the finger: centred above the touch point, 24 px away, and below it when there is no room above. Before, its corner sat at the touch point, under the finger. This covers `useContextMenu`, `Tree` rows, `ItemTable` row and column menus and `DataTable` column menus; a tab's menu keeps opening toward its panel, now 24 px from the finger. A right-click still opens the menu at the pointer. A `placement` or `offset` passed to `useContextMenu` still wins on a long press too, and a `placement` passed alone keeps the 24 px gap, so drop a `placement: 'bottom start'` that only restates the default.
