---
'@cube-dev/ui-kit': patch
---

`CommandMenu` shows `emptyLabel` whenever it has no item to list, not only for a search that matches nothing: a menu that is empty before anything is typed, or whose sections hold no items, now says so instead of showing the search field over an empty list or bare section headings. While `isLoading`, the loading indicator shows as before, so pass `isLoading` while items load, or the label shows until they arrive. A menu that showed a hint of its own for an empty list, such as in `footer`, can drop it for `emptyLabel`; to word the two cases differently, switch the label on the search value.
