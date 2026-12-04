---
"@cube-dev/ui-kit": patch
---

`useContextMenu` closes its menu when the target, an element inside it or any of its ancestors scrolls. The menu used to stay at the point where it opened while its target scrolled away under it. A scroll inside the menu leaves it open.
