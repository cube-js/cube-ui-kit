---
"@cube-dev/ui-kit": minor
---

`NavTabs` now wears the `chip` tab look in place of the `default` one: no sliding accent underline, and the current item is a chip with `Item`'s neutral selected fill and a full-contrast label, as a selected `Tabs type="chip"` tab is. Items sit `.5x` apart in a horizontal strip, and the `type` mod on the strip and its items reads `chip`. A theme that re-declared `#primary-accent-text` or `#primary-accent-surface` for the current item now re-declares `#surface-text`; `#primary-accent-text` still colors the focus ring.
