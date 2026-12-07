---
"@cube-dev/ui-kit": patch
---

`useContextMenu` closes its menu when the target, an element inside it or any of its ancestors scrolls. The menu used to stay at the point where it opened while its target scrolled away under it. A menu opened with `open()` and no attached target, such as an `ItemTable` row or column menu, takes the element the event landed on as its target, or the focused element when it was opened from the keyboard. A scroll inside the menu leaves it open. Closing an `ItemTable` row menu no longer scrolls the table back to the row, except for a keyboard user, whose focused row the table still reveals.
