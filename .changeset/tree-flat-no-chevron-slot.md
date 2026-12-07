---
"@cube-dev/ui-kit": patch
---

A `Tree` whose rows can't expand no longer keeps an empty chevron slot before each row: its checkboxes sit where a checkable `ListBox` puts them. So a tree-mode `FilterPicker` with no nested options lines up with a list-mode one next to it. Trees with an expandable row are unchanged.
