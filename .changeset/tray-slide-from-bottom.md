---
"@cube-dev/ui-kit": patch
---

Trays now slide up out of the bottom edge as they open and back down as they close, while they fade: a `DialogTrigger` or `DialogContainer` with `type="tray"`, a `Layout.Panel` shown as a tray, and a `MenuTrigger` with `mobileType="tray"` on a phone. They use the decelerating curve popovers use, so a tray is mostly in place early and mostly gone early on close; the duration doesn't change. With reduced motion a tray only fades, as before.
