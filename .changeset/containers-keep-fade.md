---
"@cube-dev/ui-kit": patch
---

The published lint config lets `Content`, `Header`, `Footer`, `Panel`, `Layout`, `GridLayout` and `Layout`'s sections, such as `Layout.Content`, keep `fade`, which masks the edges of your scrolling content, so `tasty/no-protected-restyle` no longer reports it there. On `Layout.Container` and `Layout.Center`, set it in root `styles`, since the root is what scrolls.
