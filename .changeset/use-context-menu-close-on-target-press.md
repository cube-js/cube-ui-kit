---
"@cube-dev/ui-kit": minor
---

`useContextMenu` takes a `closeOnTargetPress` option for a list, grid or table that is one target with a menu per item: a primary press inside the target closes the open menu, as a press outside does, and the element pressed still gets the press. A press inside the menu never closes it, a right-click, Ctrl+click on a Mac, a long press and the menu keys still move it as without the option, and a control marked `data-popover-keep`, such as a `⋯` that opens the menu itself, keeps it open.
