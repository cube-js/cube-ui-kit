---
"@cube-dev/ui-kit": patch
---

`ItemTable`: a keyboard or screen reader drag onto a row (`dropOnRow`) now moves focus with the drop target, scrolling it into view, so the focus ring sits on the row Enter drops onto. Focus used to stay on the row picked up. A drop leaves focus on the row dropped onto, and Escape puts it back on the row picked up.
