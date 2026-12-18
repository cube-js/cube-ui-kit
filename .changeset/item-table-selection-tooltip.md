---
'@cube-dev/ui-kit': patch
---

`ItemTable`: `selectionTooltip` now opens. It wrapped the row's checkbox, which `isRowSelectable` disables, and a disabled control takes neither hover nor focus, so the tooltip never showed. The checkbox now carries the tooltip itself: it stays hoverable and focusable, marked `aria-disabled`, and still can't be selected.
