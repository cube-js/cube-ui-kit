---
"@cube-dev/ui-kit": minor
---

**ItemTable, DataTable**: a table wider than its frame now fades on each side that has more columns to scroll to, beside any pinned columns. The fade follows the scroll through CSS alone, so Safari before 26 shows none, and it is off in forced colors mode. A cell or a control that takes focus from the keyboard scrolls clear of it. A test that waits until `document.getAnimations()` is empty, or for every `finished`, should now skip animations whose `timeline` isn't `document.timeline`: a fade that follows the scroll never finishes.
