---
'@cube-dev/ui-kit': patch
---

Components now position and outline their parts with one Tasty shorthand (`inset`, and `outline` with its `/ offset`) instead of separate sides, and render the same CSS. A `styles` override of that whole shorthand now replaces the component's own: an `inset` on `Dialog`, `Panel`, `Prefix`, `Suffix`, `Tooltip` or a `Layout.Panel` takes effect instead of losing to their side offsets, and an `outline` given to `Checkbox`, `Switch`, `InlineInput` or a table cell sets its own offset (`'… / 1px'`) instead of keeping theirs. A single side (`top`, `left`) still layers over the component's `inset` as before.
