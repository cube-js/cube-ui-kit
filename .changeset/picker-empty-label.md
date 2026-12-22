---
"@cube-dev/ui-kit": minor
---

`Picker` takes `emptyLabel`, the label its list shows when it has no options, as `FilterPicker` and `ComboBox` do. Without it, the list still says "No items". Use it instead of a disabled option that says there is nothing to choose, which the arrow keys stop on and screen readers read as an unavailable choice.
