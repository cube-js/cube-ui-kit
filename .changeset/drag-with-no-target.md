---
"@cube-dev/ui-kit": patch
---

In an `ItemTable` where nothing can take a row, picking it up with the keyboard no longer holds it while no key moves it: the drag ends at once and the arrow keys keep working. A drop target outside the table (`getRowDragData`) counts when it can take focus, as the docs ask: give it a `tabIndex` or make it a button, or it takes only pointer drags.
