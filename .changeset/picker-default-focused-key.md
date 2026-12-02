---
"@cube-dev/ui-kit": minor
---

`Picker` and `ListBox` take `defaultFocusedKey`, as `FilterPicker` and `FilterListBox` do: the option focused first instead of the first selected one, such as an action row so that Enter right after opening runs it rather than unchecking a selected option. `Picker` focuses it each time its popover opens; `ListBox` when it autofocuses and when `Tab` or `Shift+Tab` enters it before any option has had focus. While the named option is disabled or missing, the list focuses the first selected option, as before.
