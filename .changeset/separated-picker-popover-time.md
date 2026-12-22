---
"@cube-dev/ui-kit": patch
---

The time in a calendar popover of `DateRangeSeparatedPicker` now changes that end of the range: the field shows it, and `onChange` and the form get it. Before, it changed nothing once the field had a value, and picking a day for an end with no date yet threw an error in a picker with a time. A time set before the day is kept, and a day picked on the other end's day takes that end's time when the times would be out of order. The calendars also open on the month of `placeholderValue`, as in the other date pickers. A read-only `DateRangeSeparatedPicker` keeps its time, and so does a `DatePicker`, `DateRangePicker` or `DateRangeSeparatedPicker` disabled while its popover is open.
