---
"@cube-dev/ui-kit": patch
---

`ItemTable`: a keyboard or screen reader drag onto a row (`dropOnRow`) now moves focus with the drop target, scrolling it into view, so the focus ring sits on the row Enter drops onto, and that row no longer says Enter starts a drag. Focus used to stay on the row picked up. A drop leaves focus on the row dropped onto, and Escape puts it back on the row picked up. In a virtualized `ItemTable` or `DataTable`, the rows a drag picks up now stay mounted while it scrolls away from them, so a keyboard drop far from where they started lands instead of being refused.
