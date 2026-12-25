---
"@cube-dev/ui-kit": patch
---

Fixed a `useContextMenu` menu shown as a tray (`mobileType: 'tray'`), which closed by itself when the page behind it scrolled, for example because a list there reloaded with fewer rows. A tray doesn't stand beside its target, so it now stays open on a scroll.
