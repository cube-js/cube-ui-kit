---
"@cube-dev/ui-kit": patch
---

`ItemTable` fits a phone: below 600px of its own inner width, its search shares the toolbar row with the buttons while they fit and drops under them when they don't, two or more bulk actions fold into one Actions menu that opens upward, and the footer pages with the compact "‹ 3 of 14 ›" and no page size picker (a single page then hides the page control). At any width, the toolbar wraps instead of cutting button labels, and the floating bulk bar keeps its labels whole and sits over the rows instead of covering the footer. The toolbar's `narrow` state lets `toolbarStyles` restyle the narrow layout.
