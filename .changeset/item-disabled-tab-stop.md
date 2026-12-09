---
"@cube-dev/ui-kit": patch
---

A disabled `ItemButton`, or another control built on `Item` such as a `Select` trigger, is no longer a Tab stop just because its label is cut off. Only a tooltip you set keeps a disabled item focusable, as in `Button`; the automatic overflow tooltip no longer opens on a disabled item.
