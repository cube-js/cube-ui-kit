---
"@cube-dev/ui-kit": patch
---

An `ItemTable` row that `dropOnRow.isAllowed` refuses for the dragged rows is no longer offered as the drop target: it does not highlight or report `isDropTarget`, a pointer drag falls through to reordering when that is on, and a keyboard drag skips it.
