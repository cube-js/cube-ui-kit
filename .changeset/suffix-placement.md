---
'@cube-dev/ui-kit': minor
---

`Item`, `ItemButton` and the components that take `Item`'s props, such as `Tag`, `Badge`, `Banner` and `ItemCard`, take `suffixPlacement="after-label"` to put the suffix right after the label, with the row's free space after it, instead of at the end of the row (`end`, the default). When space runs short the label still truncates first, and auto-hidden actions shown in the free space move neither the label nor the suffix. `$suffix-gap` defaults to `1x` there, so the suffix stays off the label's text.
