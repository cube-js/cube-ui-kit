---
"@cube-dev/ui-kit": patch
---

FilterListBox names its list by its `label` when the label is not plain text, and `Layout.Panel` in `mode="dialog"` names its dialog with the panel's `aria-label` or `aria-labelledby`, so a screen reader no longer announces an unnamed listbox or dialog.
