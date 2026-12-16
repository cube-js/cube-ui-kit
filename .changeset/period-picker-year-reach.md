---
"@cube-dev/ui-kit": patch
---

`MonthPicker` and `QuarterPicker`: the year arrows, the year list and the decade arrows no longer disable a year whose first month or quarter is unavailable while later ones are not. A year, or a decade, is out of reach only when every period inside it is unavailable or outside `minValue`/`maxValue`. `YearPicker`'s decade arrows follow the same rule.
