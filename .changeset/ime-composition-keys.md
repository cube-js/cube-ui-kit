---
'@cube-dev/ui-kit': patch
---

Text fields leave the keys typed during an IME composition (Chinese, Japanese, Korean) to the input method: `FilterListBox`, `FilterPicker` with a list or a tree of options, `SearchComboBox`, `InlineInput`, `CommandTextArea` and `TagInput`, and `CommandMenu` for the key Safari sends as a composition ends. Before, the `Enter` that confirmed a composition picked, inserted or committed the half-composed text (with `allowsCustomValue`, `FilterPicker` added it as a value), the arrow keys moved the list's focus instead of the candidate, and `Escape` cleared the search, closed the list or cancelled the edit. Dialogs, popovers, trays and overlay `Layout.Panel`s no longer close on the `Escape` that cancels a composition, and keep it from the page behind them: an overlay panel closed on it in every browser, and the others on the one Safari sends once the composition has ended.
