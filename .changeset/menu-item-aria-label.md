---
'@cube-dev/ui-kit': patch
---

A plain `Menu.Item` given its own `aria-label` is now named by it, as a link item already was: screen readers read that name instead of the item's visible text, so a label such as "Comment on this chart, 3 open threads" can carry what a badge beside the item shows.
