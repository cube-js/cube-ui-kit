---
"@cube-dev/ui-kit": patch
---

Fix `FilterListBox` with `defaultSelectedKey` or `defaultSelectedKeys`: the list now opens on the selected option, so Enter acts on it and not on the first one, and with `allowsCustomValue` a selected custom value is listed, before the other options. In `FilterListBox` and `FilterPicker` with `allowsCustomValue`, Select All no longer adds an option called "all", and the custom values listed in the open list stay in it.
