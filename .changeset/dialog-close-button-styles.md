---
'@cube-dev/ui-kit': patch
---

`Dialog` and `DialogForm` now apply `closeButtonStyles` to the close button, and the deprecated `ResizablePanel` applies `handlerStyles` to its resize handle instead of passing them to the panel. Both props were documented but had no effect.
