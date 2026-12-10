---
"@cube-dev/ui-kit": patch
---

Popovers now fade and scale in both directions out of their trigger: popover dialogs, menus and submenus, `Picker`, `FilterPicker` and the date pickers' calendars, and the lists of `Select`, `ComboBox`, `SearchComboBox`, `TagInput` and `CommandTextArea`. One placed below a trigger's start grows down and toward the end, one centered below a trigger grows down and to both sides, and a flipped or shifted one still grows from its trigger. The lists no longer slide in. Opening and closing use a decelerating curve, so a popover looks open early and is mostly gone early on close; the durations don't change. `Tooltip` is unchanged.
