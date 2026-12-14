---
"@cube-dev/ui-kit": patch
---

Upgrade `react-aria` to 3.54.0 and `react-stately` to 3.52.0. On macOS, React Aria now stops Enter's native activation itself, so Enter on a `Select` option still selects it once and closes the list without reopening it or pressing a button that focus moves to, while Control+Enter still opens a context menu. `Select` drops its own handling for this.
