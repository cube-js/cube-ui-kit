---
"@cube-dev/ui-kit": patch
---

A list, menu, popover or tooltip opened in a modal, fullscreen or tray `Dialog` that sits over another one now stays readable to screen readers. Before, the dialog underneath hid it with `aria-hidden`, so a screen reader couldn't reach its options and role queries in tests didn't find them.
