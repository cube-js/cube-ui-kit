---
"@cube-dev/ui-kit": patch
---

A double-click next to a control no longer highlights its label. `Button`, pressable items (`ItemButton`, tabs, `Radio.Button`, `ListBox`, `Select` and `ComboBox` options, `Menu` items, `ToggleGroup` items) and the track of `Tabs type="radio"` and `Radio.Tabs` are now `user-select: none`, with the `-webkit-` prefix for Safari: a double-click on the padding of `Radio.Tabs` or between its segments used to select the nearest label, and now selects nothing. Copying a sentence leaves a button's label out, as with a native button. `Button type="link"`, static `Item`s and the text in an `InlineInput` stay selectable. To make a control's label selectable again, pass `userSelect` and `'-webkit-user-select'` in its `styles`.
