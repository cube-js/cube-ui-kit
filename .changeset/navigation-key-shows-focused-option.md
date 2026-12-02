---
'@cube-dev/ui-kit': patch
---

`Home`, `End`, `PageUp` and `PageDown` now scroll the option they focus into view even when it already had focus. After the list was scrolled with the mouse wheel, such a key left the focused option out of view. This applies to `ListBox`, `Picker`, `FilterListBox` and `FilterPicker`, and to `Home` and `End` in `ComboBox`, `SearchComboBox`, `TagInput` and `CommandTextArea`. In `ListBox` and `Picker`, an arrow key at the first or last option now also scrolls it into view.
