---
"@cube-dev/ui-kit": patch
---

`CopyPasteBlock` calls `onCopy` after its copy button copies the value, as it does after a keyboard copy. Before, the button never called it. `onCopy` is no longer passed on to the root element, and it receives no arguments, as its `() => void` type says.
