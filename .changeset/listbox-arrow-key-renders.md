---
"@cube-dev/ui-kit": patch
---

An arrow key in a `ListBox` now renders only the two options it changes instead of every option, so focus keeps up with a held key in long lists with sections and in reorderable lists. `Picker`, `ComboBox` and `SearchComboBox` get the same, and so do `FilterListBox` and `FilterPicker` with options passed as elements, except a multiple `FilterListBox` in a form field with no value yet.
