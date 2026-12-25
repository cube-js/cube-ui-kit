---
"@cube-dev/ui-kit": patch
---

Fixed a `useContextMenu` menu shown as a tray (`mobileType: 'tray'`), which closed by itself when the page behind it scrolled. Safari can scroll the page when a submenu opens while the tray still slides in. A tray doesn't stand beside its target, so it now stays open on a scroll.
