---
"@cube-dev/ui-kit": patch
---

The published lint config treats each `GridLayout` sub-component like the same one on `Layout`. `tasty/no-protected-restyle` now also reports a `fill` or `border` on `GridLayout.Panel` and `GridLayout.PanelHeader`, and a `border` on its sections, such as `GridLayout.Header`.
