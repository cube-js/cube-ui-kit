---
"@cube-dev/ui-kit": minor
---

`DatePicker`, `DateRangePicker`, `DateRangeSeparatedPicker`, `PeriodPicker`: the days of the previous and next month that fill the calendar's first and last weeks can now be picked, with a hover like any other day, when they are within `minValue` / `maxValue` and available. Picking one selects it, or starts or ends a range, and shows its month. They show the selection like any other day, including a range being picked up to the one under the pointer. Pickable ones are a shade darker than before, and darker still on hover, so their text meets WCAG AA contrast, and so are the adjacent decade's years in the year list; days that can't be picked keep their faint look. In a `DateRangePicker` with `isDateUnavailable`, the previous month's days stay disabled.
