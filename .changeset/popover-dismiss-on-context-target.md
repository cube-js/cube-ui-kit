---
"@cube-dev/ui-kit": patch
---

An open popover `Dialog`, picker, `Select`, `ComboBox` or `DateRangePicker` calendar now closes on a press inside a `useContextMenu` target, such as a table with a menu per row, as an open menu already did. The press still reaches the target. A popover trigger inside the target still opens its own popover in place of the open one.
