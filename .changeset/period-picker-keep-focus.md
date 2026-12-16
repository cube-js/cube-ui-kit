---
"@cube-dev/ui-kit": patch
---

`MonthPicker`, `QuarterPicker` and `YearPicker`, and the month and year lists in the calendars of `DatePicker`, `DateRangePicker`, `DateRangeSeparatedPicker` and `WeekPicker`, keep keyboard focus inside the picker, so Escape still closes it. A year or decade arrow that turns disabled while it holds focus hands focus to the period list, as React Aria's calendar does for days. Paging, an arrow key or opening the picker past `minValue`/`maxValue` lands on the first or last allowed period instead. A period that can't be picked is now `aria-disabled` and stays focusable, as an unavailable day is, instead of natively `disabled`: a jest-dom or Vitest `toBeDisabled()` check on one should check `aria-disabled` instead (Playwright's `toBeDisabled()` counts both).
