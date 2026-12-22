---
"@cube-dev/ui-kit": patch
---

`DateInput`, `TimeInput`, `DatePicker`, `DateRangePicker` and `DateRangeSeparatedPicker` keep the edited date or time when they are disabled while focused, as when a form disables its fields while it saves. Before, the field went back to showing its old value once focus left it, though `onChange` and the form had the new one, and focusing and leaving the field again once it was enabled put the old value back.
