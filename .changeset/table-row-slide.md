---
"@cube-dev/ui-kit": patch
---

**ItemTable, DataTable**: rows slide to their new places on a sort again, and now in virtualized tables too. The published package had stopped showing the slide. It takes 200ms instead of 120ms, and only the rows in view move: one that comes from outside the window slides in over the edge it was beyond, and one that goes there slides out and fades, as a copy that can't be focused or read by a screen reader. `isRowMoveAnimated={false}` and `prefers-reduced-motion` still turn it off.
