---
'@cube-dev/ui-kit': patch
---

`Menu`: a hover on a menu that is closing no longer moves focus to its items or closes the popover a menu item opened. The dialog or popover a menu item opened keeps focus and stays open, so the first `Escape` closes it.
