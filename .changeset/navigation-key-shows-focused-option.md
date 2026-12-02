---
'@cube-dev/ui-kit': patch
---

`Home`, `End`, `PageUp`, `PageDown` and the arrow keys now scroll the option they focus into view even when it already had focus. After the list was scrolled with the mouse wheel, such a key used to leave the focused option out of view. This applies to `ListBox` and `Picker`, and to the lists moved from an input: `FilterListBox`, `FilterPicker`, `ComboBox`, `SearchComboBox`, `TagInput` and `CommandTextArea`.
