---
"@cube-dev/ui-kit": patch
---

A `FilterPicker` trigger is now described to screen readers by its value (the selection, the `renderSummary` output or the placeholder) and has `aria-haspopup="dialog"`, as `Picker` does. `triggerDescription` is now part of the accessible description of the `Select`, `Picker` and `FilterPicker` triggers. `Picker` and `FilterPicker` leave out a value that is exactly the trigger's label, so it isn't read twice. Accessible names don't change, but a test that checks a trigger's exact description may need an update.
