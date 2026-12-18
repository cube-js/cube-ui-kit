---
'@cube-dev/ui-kit': patch
---

Components now write the positions, paddings and focus rings of their parts as Tasty shorthands (`inset`, `inlinePadding`/`blockPadding`, `outline` with its `/ offset`) instead of separate sides, and render the same CSS. A few overrides behave differently:

- A whole `inset` now replaces the component's own instead of losing to its side offsets, for example on `Dialog`, `Layout.Panel`, `Prefix` and `Suffix`, and through `Panel`'s `innerStyles`, `Tooltip`'s `tipStyles`, `Slider`'s `thumbStyles` and `trackStyles` and `Switch`'s `inputStyles.Thumb`. A single side (`top`, `left`) still layers over it as before.
- Set a table cell's padding with `inlinePadding` and `blockPadding`: a raw `paddingInline` or `paddingBlock` in the table's `cellStyles`, or a `paddingBlock` in its `headerCellStyles`, no longer replaces the cell's own.
- An `outlineOffset` on its own in a table's `styles` for `Resizer`, `DropIndicator`, `RowFocusRing` or `FocusRing` no longer moves their ring: pass the whole `outline` with its `/ offset`.
