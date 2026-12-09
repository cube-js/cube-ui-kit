---
"@cube-dev/ui-kit": patch
---

Focus rings drawn with `#focus` (table cells, column resizers and color swatches) now reach 3:1 contrast against the surfaces they sit on in every scheme and for any accent color, and the focus rings of `ListBox`, `FilterListBox`, `CopySnippet`, `CopyPasteBlock` and `DateRangeSeparatedPicker` use the Items' ring color, `#primary-accent-text`, instead of `#purple-03`, which fell below 3:1 in dark mode.
