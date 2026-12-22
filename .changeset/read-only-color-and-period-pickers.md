---
"@cube-dev/ui-kit": patch
---

A read-only `ColorPicker`, `WeekPicker`, `MonthPicker`, `QuarterPicker` or `YearPicker`, by its own `isReadOnly` or a read-only `Form`'s, now takes focus with Tab, so keyboard and screen reader users reach its value. It still doesn't open, and a month, quarter or year panel that is already open no longer takes a change. `ColorPicker` shows the read-only look of `Picker` and `Select` instead of the disabled one, and with a label a screen reader now says its color too, read-only or not. So does the custom color button of a `ColorSwatchGroup` with `allowCustom`, which a read-only group keeps in the tab order while it holds the color.
