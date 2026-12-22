---
'@cube-dev/ui-kit': patch
---

`Item`, `ItemButton` and the components built on them, such as `Tabs`: on a device without hover, such as a phone, `autoHideActions` now shows the actions at rest, so a tap can reach them. With `hiddenActionsSpace="suffix"`, they sit beside the suffix there instead of replacing it.
