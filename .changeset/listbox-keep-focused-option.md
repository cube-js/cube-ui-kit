---
"@cube-dev/ui-kit": patch
---

A virtualized `ListBox` keeps its focused option rendered when the user scrolls it out of view. Before, the option unmounted: in a `ListBox` keyboard focus fell to the page, and in `FilterListBox`, `ComboBox` and the other pickers with a search input, `aria-activedescendant` named an option that no longer existed, so a screen reader lost its place.
