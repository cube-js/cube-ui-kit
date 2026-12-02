---
'@cube-dev/ui-kit': minor
---

`Layout.Panel` takes `isCollapsible`: with `isResizable`, the user collapses the panel from its resize handle. A click on the handle collapses it, and a second click within 300ms resets its size instead. A drag toward the Layout's edge holds the panel at `minSize`, then collapses it once the pointer comes within 24px of the edge. A mouse resting on the handle shows a hint with these gestures. The panel closes through `onOpenChange(false)`. A click keeps its size; a drag reports the size it was dragged to through `onSizeChange`, and the panel opens again at its `defaultSize`, or without one at that size. Use it on a controlled panel (`isOpen` with `onOpenChange`) with a control that opens it again: nothing opens an uncontrolled panel once it closes.
