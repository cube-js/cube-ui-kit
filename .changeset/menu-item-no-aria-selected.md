---
"@cube-dev/ui-kit": patch
---

A selectable `Menu` or `CommandMenu` item no longer carries `aria-selected`, which a `menuitemcheckbox` or `menuitemradio` does not take and axe reports as a critical violation. React Aria already reports the selection as `aria-checked`, so screen readers announce it as before and the selected look is unchanged. A test or style that reads `aria-selected` on a menu item should read `aria-checked` instead.
