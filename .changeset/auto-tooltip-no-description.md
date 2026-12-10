---
"@cube-dev/ui-kit": patch
---

The automatic overflow tooltip of `Button`, `Item` and the other components that show one no longer sets `aria-describedby` on its trigger, so a screen reader reads a cut-off label once instead of twice. A tooltip with a title you set still describes its trigger.
