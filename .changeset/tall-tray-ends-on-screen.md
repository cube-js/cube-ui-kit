---
"@cube-dev/ui-kit": patch
---

A `Dialog` or `CommandMenu` in a bottom tray no longer runs past the bottom of the screen when it has more content than fits. Both now take the tray's own `90dvh` cap, so the last row and the footer show whole. A `height` you set still replaces the cap.
