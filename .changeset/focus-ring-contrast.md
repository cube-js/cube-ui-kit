---
"@cube-dev/ui-kit": patch
---

Focus rings drawn with `#focus` (table cells, column resizers and color swatches) now reach 3:1 contrast in every scheme against the table's row fills (`#surface`, `#surface-2`, `#surface-3`) and a selected cell on each, and the focus rings of `ListBox`, `FilterListBox`, `CopySnippet`, `CopyPasteBlock` and `DateRangeSeparatedPicker` use the Items' ring color, `#primary-accent-text`, instead of `#purple-03`, which fell below 3:1 in dark mode.
