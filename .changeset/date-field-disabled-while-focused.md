---
"@cube-dev/ui-kit": patch
---

`DateInput`, `TimeInput`, `DatePicker`, `DateRangePicker` and `DateRangeSeparatedPicker` keep showing their value when they are disabled while focused, as when a form disables its fields while it saves. Before, a field that had been edited went back to showing its old value once focus left it, though `onChange` and the form had the new one.
