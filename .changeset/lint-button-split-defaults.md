---
'@cube-dev/ui-kit': patch
---

The `cube-ui-kit/no-redundant-default-prop` lint rule no longer reports a `Button`'s `type="outline"` or `theme="default"`. Inside a `Button.Split` a Button without them takes the split's type and theme, so the autofix removed props that mattered and restyled the button.
