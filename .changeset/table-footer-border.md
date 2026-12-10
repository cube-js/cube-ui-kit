---
"@cube-dev/ui-kit": patch
---

`DataTable` and `ItemTable`: in Safari on high-density (Retina) screens, the footer's top border is visible again. The table's rows had covered it. A table is now a stacking context of its own (`isolation: isolate`), so the z-indexes inside it no longer compete with elements outside it.
