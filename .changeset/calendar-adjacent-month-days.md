---
"@cube-dev/ui-kit": patch
---

`DatePicker`, `DateRangePicker`, `DateRangeSeparatedPicker`, `PeriodPicker`: the days of the previous and next month that fill the calendar's first and last weeks can now be picked, with a hover like any other day, when they are within `minValue` / `maxValue` and available. Picking one selects it and shows its month. Their look is otherwise unchanged. In a `DateRangePicker` with `isDateUnavailable`, the previous month's days stay disabled.
