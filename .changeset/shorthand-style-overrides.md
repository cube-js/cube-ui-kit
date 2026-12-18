---
'@cube-dev/ui-kit': patch
---

Components now write the position of their parts as one Tasty `inset` instead of separate sides, and render the same CSS. A few overrides behave differently:

- A whole `inset` now replaces the component's own instead of losing to its side offsets: on `Dialog`, `Layout.Panel`, `Prefix` and `Suffix`, and through `Panel`'s `innerStyles`, `Tooltip`'s `tipStyles` and `Slider`'s `thumbStyles` and `trackStyles`. A single side (`top`, `left`) still layers over it as before.
- Set a table cell's padding with `inlinePadding` and `blockPadding`: a raw `paddingInline` or `paddingBlock` in `cellStyles` no longer replaces the cell's own.
- A table's resize handle and drop indicators take a new ring offset only with their whole `outline` (`'… / 1px'`), not as an `outlineOffset` on its own.
