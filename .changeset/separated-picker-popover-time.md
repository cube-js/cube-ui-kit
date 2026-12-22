---
"@cube-dev/ui-kit": patch
---

The time in a calendar popover of `DateRangeSeparatedPicker` now changes that end of the range: the field shows it, and `onChange` and the form get it. Before, it changed nothing once the field had a value, and picking a day in an empty picker with a time threw an error. A time set before the day is kept, and a read-only or disabled picker keeps its time. The calendars also open on the month of `placeholderValue`, as in the other date pickers.
