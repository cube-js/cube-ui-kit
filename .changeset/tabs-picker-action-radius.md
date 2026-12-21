---
'@cube-dev/ui-kit': patch
---

`Tabs`: the "All tabs" trigger (`showTabPicker`) and a `Tabs.Action` with `type="clear"` keep a button's default border radius in every strip but `file`, instead of showing a square hover and focus ring beside rounded tabs. In a `chip` strip they now match the chips. `file` strips keep their square, divided buttons. An app that rounded these controls itself, with `radius` on the action or a style aimed at the picker's trigger, can drop that override.
