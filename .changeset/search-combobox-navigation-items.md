---
"@cube-dev/ui-kit": minor
---

`SearchComboBox.Item` takes `to` or `href` (with `navigationOptions`, `target`, `rel`, `download`, `ping`, `referrerPolicy` and `hrefLang`), as `Menu.Item` does, so a search field can open what it finds. Picking such a suggestion with a click or `Enter` routes it through the app's navigation adapter, then fires `onSelect` and clears the input. Its row is a real link: Cmd/Ctrl-, Shift- or Alt-click, a middle click and Cmd/Ctrl/Shift/Alt+`Enter` (Cmd, not Ctrl, on macOS) open it natively (a new tab, a new window or a download) without `onSelect`, leaving the text and the list, and a right click shows the link's context menu. Controls that hold a value (ListBox, ComboBox, Select, Picker and their filtering variants) still drop destinations, including those of a `SearchComboBox.Item` placed in them. `CubeSearchComboBoxItemProps` is exported.
