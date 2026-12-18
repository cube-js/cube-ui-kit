---
'@cube-dev/ui-kit': minor
---

`Menu.Item` and `CommandMenu.Item` take `isIndeterminate`, a mixed state for a checkable item, such as a label on some of the selected objects. In a `selectionMode="multiple"` menu, an unselected item marked `isIndeterminate` reports `aria-checked="mixed"` and, with `icon="checkmark"`, shows a dash where the tick goes; a press selects it. A selected item shows as selected even when marked. `Item` with `icon="checkmark"` draws the same dash for the `indeterminate` mod. A menu that drew its own dash in the icon slot and passed `aria-checked="mixed"` can use `icon="checkmark"` with `isIndeterminate` instead.
