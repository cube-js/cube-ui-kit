---
"@cube-dev/ui-kit": patch
---

`Slider`, `RangeSlider`, `HueSlider`, `ListBox`, `FilterListBox`, `FileInput`, `Picker` and `FilterPicker` now honor `isReadOnly`, their own or a read-only `Form`'s: the user can focus and read them, but no key, press, drag or dropped file changes the value, and `value` and form commands still do. They set `aria-readonly` where the role takes it, and show the read-only look other inputs have, as does `Select`. "Remove mapping" in a read-only or disabled `TextInputMapper` no longer removes a row. Inside a read-only `Form`, the selects of `Pagination` and the selection checkboxes of tables and trees work, and a `ColorPicker` or `TextInputMapper` with `isReadOnly={false}` can be edited in full.
