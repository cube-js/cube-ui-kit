---
"@cube-dev/ui-kit": patch
---

Fix custom values in `FilterListBox` and `FilterPicker` with `allowsCustomValue`. A selected custom value is now the active option when the list opens, so Enter acts on it, as on any selected option, and no longer picks the first option instead. An empty string is not listed as a custom value. An option in a section is no longer listed a second time as a custom value when it is selected or its text is typed.
