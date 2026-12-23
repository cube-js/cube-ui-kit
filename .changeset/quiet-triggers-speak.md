---
"@cube-dev/ui-kit": patch
---

Screen readers now read what the triggers of `FilterPicker`, `Picker` and `Select` show. A `FilterPicker` trigger is described by its value (the selection, the `renderSummary` output or the placeholder) and has `aria-haspopup="dialog"`, as `Picker` does. `triggerDescription` is part of the accessible description of all three. `Picker` and `FilterPicker` leave the value out when it is exactly the trigger's name, so it isn't read twice. Accessible names don't change, but a test that checks a trigger's exact description may need an update.
