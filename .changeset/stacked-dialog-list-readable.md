---
"@cube-dev/ui-kit": patch
---

`Dialog` and `Modal`: a list, menu or popover opened in a dialog that sits over another open dialog stays readable to screen readers. Before, the dialog underneath hid it with `aria-hidden`, so its options were silent and couldn't be reached by role.
