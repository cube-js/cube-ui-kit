---
"@cube-dev/ui-kit": patch
---

Upgrade `react-aria` to 3.54.0, `react-stately` to 3.52.0 and `@react-types/shared` to 3.37.1. On macOS, React Aria now stops Enter's native activation itself, so Enter on a `Select` option still selects it once and closes the list without reopening it or pressing a button that focus moves to, while Control+Enter still opens a context menu. `Select` drops its own handling for this.

Other changes that come with the upgrade: typing the same letter again in a list (`Select`, `ListBox`, `Menu` and the pickers) moves to the next item that starts with it, as native selects do. An `onKeyDown` on `DateInput`, `TimeInput`, `DatePicker`, `DateRangePicker`, `DateRangeSeparatedPicker` or the period pickers now keeps the key from bubbling unless it calls `continuePropagation()`, as on text fields, while `Escape` and `Tab` still reach a surrounding dialog or popover. `Select` no longer accepts `excludeFromTabOrder`, which React Aria removed from its select props: it never took the trigger out of the tab order.
