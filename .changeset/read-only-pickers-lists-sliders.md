---
"@cube-dev/ui-kit": patch
---

`Slider`, `RangeSlider`, `HueSlider`, `ListBox`, `FilterListBox`, `FileInput`, `Picker`, `FilterPicker` and `TextInputMapper` now honor `isReadOnly`, their own or a read-only `Form`'s: the user can focus and read them, but no key, press, drag or dropped file changes the value, and `value` and form commands still do. They set `aria-readonly` where the role takes it, and show the read-only look other inputs have, as does `Select`. The time in the popover of a read-only `DatePicker` or `DateRangePicker` can't be changed either, and "Remove mapping" in a disabled `TextInputMapper` no longer removes a row. Inside a read-only `Form`, the selects of `Pagination` and the selection checkboxes of tables and trees work, and a `ColorInput`, `ColorPicker`, `DatePicker`, `DateRangePicker` or `TextInputMapper` with `isReadOnly={false}` can be edited in full.
