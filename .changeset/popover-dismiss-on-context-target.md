---
"@cube-dev/ui-kit": patch
---

An open popover now closes on a press inside a `useContextMenu` target, such as a table with a menu per row, as an open menu already did: a popover `Dialog` (with `Picker` and `FilterPicker`), the list of a `Select`, `ComboBox`, `TagInput`, `SearchComboBox` or `CommandTextArea`, and the calendar of a `DateRangePicker`. The press still reaches the target. A popover trigger inside the target still opens its own popover in place of the open one, and a `data-popover-keep` element inside it still keeps the popover open.
