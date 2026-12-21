---
'@cube-dev/ui-kit': patch
---

`Tabs`: the "All tabs" trigger (`showTabPicker`) and `clear` `Tabs.Action` buttons now take a button's default border radius in every strip but `file`, instead of a square hover and focus ring beside rounded tabs. `clear` is the default action type in `narrow` and `radio` strips, so this also rounds their actions without a `type` and a `narrow` strip's scroll arrows. In a `chip` strip the trigger and actions now match the chips. `file` strips keep their square, divided buttons. An app that rounded these controls itself, with `radius` on the action or a style aimed at the picker's trigger, can drop that override.
