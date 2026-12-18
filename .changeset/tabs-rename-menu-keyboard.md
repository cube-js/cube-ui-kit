---
'@cube-dev/ui-kit': patch
---

`Tabs` keeps focus in the title's input when a rename starts from a tab's menu or context menu, so on iOS the on-screen keyboard opens, as it already did for a double-tap on the title. The tab list used to move focus from the input to the tab button in the same tap: the input got it back a frame later, which iOS doesn't count as part of the tap, so the field stayed selected with no keyboard.
