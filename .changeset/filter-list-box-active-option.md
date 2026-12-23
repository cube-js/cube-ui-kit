---
"@cube-dev/ui-kit": patch
---

`FilterListBox` and `FilterPicker` with `allowsCustomValue`: the arrow keys and End now reach the typed custom value while other options match, and Enter picks it. With options passed as `items` and a render function, focus jumped back to the first match. The search input also names the option Enter picks (`aria-activedescendant`) after a click, a hover, a change of `disabledKeys` or `isDisabled`, and loading that hides options. `ListBox` gets `onFocusedKeyChange`, called when its focused option changes.
