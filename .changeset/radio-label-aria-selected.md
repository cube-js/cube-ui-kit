---
'@cube-dev/ui-kit': patch
---

A button or tabs `Radio` no longer puts `aria-selected` on its `<label>`, where no role allows it and axe reports `aria-allowed-attr`. The native radio inside still carries the checked state, and the `selected` mod and styles are unchanged.
