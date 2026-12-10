---
"@cube-dev/ui-kit": patch
---

Trays now slide up out of the bottom edge as they open and back down as they close, while they fade: a `DialogTrigger` or `DialogContainer` with `type="tray"`, a `DialogTrigger` or `MenuTrigger` with `mobileType="tray"` on a phone, and a `Layout.Panel` shown as a tray. They use the decelerating curve popovers use, so a tray is mostly in place early and mostly gone early on close; the duration doesn't change. With reduced motion a tray only fades, as before. A popover, menu, list or tooltip opened from inside a tray, a modal or a popover while that one is still moving in now moves to its trigger once the motion ends, instead of staying where the trigger was, which for a tray was off screen.
