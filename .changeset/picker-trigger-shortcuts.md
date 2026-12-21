---
'@cube-dev/ui-kit': patch
---

`Picker` and `FilterPicker`: Ctrl and ⌘ key combinations now travel on from a closed trigger with keyboard focus, as from a plain button, so page-wide shortcuts such as undo work there. The trigger used to hold every key but `Escape` and `Tab`. Ctrl or ⌘ with an arrow still opens the popover.
