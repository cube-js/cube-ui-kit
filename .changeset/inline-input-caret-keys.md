---
'@cube-dev/ui-kit': patch
---

`InlineInput` keeps Home, End and the up and down arrows in its field while editing, as it already did for the left and right arrows, so they move the caret instead of reaching the host. In `Tabs`, renaming a tab and pressing Home or End no longer jumps to the first or last tab, and the arrows no longer move between the tabs of a vertical tab list.
