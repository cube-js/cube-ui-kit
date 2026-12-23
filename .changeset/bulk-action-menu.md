---
"@cube-dev/ui-kit": minor
---

A bulk action of `ItemTable` can open a menu over the selected rows: give it `menu`, which returns a `Menu` or a `CommandMenu`, instead of `onAction`. The menu closes on a pick, or stays open while the user ticks several items with `closeOnSelect: false`, and the selection stays either way. When a key press takes the bulk bar away, focus now moves to the "Select all" checkbox instead of the page.
