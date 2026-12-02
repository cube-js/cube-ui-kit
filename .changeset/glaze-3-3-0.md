---
'@cube-dev/ui-kit': minor
---

UI Kit now pins Glaze 3.3.0 (was 3.2.1) and re-exports its new APIs: the `'hex'` format, `keepAlpha` and `backdrop` on `glaze.color()`, `glaze.contrast()`, `glaze.composite()`, `glaze.isColor()`, `GlazeError`, and partial tone windows such as `{ darkTone: { hi: 100 } }`. Through UI Kit's harness, agents get Glaze's new "Colors at runtime" rule and the `glaze:audit` tool, which finds color math written by hand. No palette color changes.
