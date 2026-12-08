---
"@cube-dev/ui-kit": minor
---

DataTable: with cell selection on, the grid is one stop in the tab order and the keyboard moves the active cell. The arrow keys, `Home` / `End`, `⌘/Ctrl+Home` / `End` and `Page Up` / `Page Down` move it across body and header cells, the selection follows, `Shift` grows the range, and moves past the rendered rows or columns scroll them in. A new `cellMenu` prop gives every body cell a menu, with `onCellMenuAction(action, ctx)` reporting the pressed key: a click on the selected cell, a right-click, a long press, `Shift`+`F10` or the Menu key opens it, and `ctx.range` carries the selected range when the cell is inside it. The `CubeTableCellMenuContext` and `CubeTableCellRange` types are exported.
