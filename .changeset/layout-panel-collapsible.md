---
'@cube-dev/ui-kit': minor
---

`Layout.Panel` takes `isCollapsible`: with `isResizable`, the user collapses the panel from its resize handle. A click on the handle collapses it, and a second click within 300ms resets its size instead. A drag toward the Layout's edge holds the panel at `minSize`, then collapses it once the pointer comes within 24px of the edge. A press held on the handle shows a hint with these gestures, worded for touch when a finger pressed. The panel closes through `onOpenChange(false)` and opens again at the size it had, so a controlled panel needs `onOpenChange` and a control that opens it again.
