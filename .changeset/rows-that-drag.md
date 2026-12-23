---
"@cube-dev/ui-kit": minor
---

`ItemTable` gets `isRowDraggable`, which says which rows a drag can pick up. A row it refuses has no grab cursor and no drag hint, and a drag of a selection leaves it behind. It still opens, selects and takes drops. A row in `disabledKeys`, which never dragged, no longer shows the grab cursor either.
