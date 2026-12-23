---
"@cube-dev/ui-kit": patch
---

`Picker` with no options, and `ListBox` with `autoFocus` and no options, no longer hold keyboard focus: Tab and Shift+Tab reach the controls around the list, such as a button in `footer`. In `ListBox`, `FilterListBox`, `FilterPicker` and `Picker`, a control in `emptyLabel` comes after the list in the Tab order, and screen readers read it as a control.
