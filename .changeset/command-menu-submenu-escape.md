---
"@cube-dev/ui-kit": patch
---

Escape in a `CommandMenu` opened as a sub-menu closes it and returns focus to its item, so the next Escape closes the menu above. Before, focus fell to the page and the menu above stayed open.
