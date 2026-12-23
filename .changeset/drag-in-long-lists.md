---
"@cube-dev/ui-kit": patch
---

Dragging with the pointer now works in long and scrolled lists. In a windowed `ItemTable`, `dropOnRow` and `isReorderable` find the row under the pointer. In any flat `ItemTable`, a row whose id equals a column's key takes a drop too. In Safari, a drag in scrolled `Tabs`, `ListBox`, `ItemTable` rows or `DataTable` columns no longer runs the list to its end. In every browser, the drop follows the list when it scrolls under a still pointer.
