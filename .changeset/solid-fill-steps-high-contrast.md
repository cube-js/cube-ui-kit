---
"@cube-dev/ui-kit": patch
---

Solid (`type="primary"`) buttons and items show a different fill at rest, on hover and when pressed in high contrast, in every theme. Before, all three states had the same fill. `#<theme>-accent-surface-2`, `#<theme>-accent-surface-3` and `#<theme>-accent-surface-hover` now step down from `#<theme>-accent-surface` itself, so the hover and pressed fills of `success` and `warning` are also a little darker in light and dark.
