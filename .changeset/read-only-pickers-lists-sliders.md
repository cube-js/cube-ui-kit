---
"@cube-dev/ui-kit": patch
---

`Slider`, `RangeSlider`, `HueSlider`, `ListBox`, `FilterListBox`, `FileInput`, `Picker` and `FilterPicker` now honor `isReadOnly`, their own or a read-only `Form`'s: the user can focus and read them, but no key, press, drag or dropped file changes the value, and `value` and form commands still do. They set `aria-readonly` where the role takes it, and show the read-only look other inputs have, as does `Select`. Inside a read-only `Form`, `Pagination`'s page selects work, and a `ColorPicker` with `isReadOnly={false}` can be edited in full.
