---
"@cube-dev/ui-kit": patch
---

`ItemTable` and `ListBox`, with the pickers built on it, no longer ask for a page of an infinite list again and again when it fails to load. A page that adds no rows while `hasMore` stays on is asked for once, then again when the user scrolls towards the end, or when the rows or `hasMore` change.
