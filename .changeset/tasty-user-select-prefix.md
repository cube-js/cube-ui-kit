---
"@cube-dev/ui-kit": patch
---

UI Kit now pins Tasty 3.19.5 (was 3.19.4), which writes `-webkit-user-select` next to every `userSelect` style. Safari before 27.3 and iOS Safari read only the prefixed property, so the kit's existing selection rules now take effect there too: field labels and descriptions, the `Pagination` ellipsis, `CopyPasteBlock`, table headers, dragged rows and a range drag in a table. A `userSelect` in your own styles gets the prefix as well once your app resolves this Tasty. Write `userSelect` alone: a hand-written `-webkit-user-select` is no longer needed.
