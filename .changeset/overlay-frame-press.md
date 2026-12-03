---
'@cube-dev/ui-kit': patch
---

A press inside an `<iframe>` on the page now closes an open menu, submenu, `Select` list, `DatePicker` calendar, popover dialog, panel or tapped `InfoBadge` tooltip, as a press anywhere else on the page does. Before, the press landed in the frame's own document and the overlay stayed open. An overlay stays open for a frame inside it, inside an overlay opened from it, inside a `data-popover-keep` area, or when it doesn't close on an outside press. Focus stays in the frame. Tab from a `DateRangePicker` field with `hideTrigger` into a frame now closes its calendar too, as Tab to any other element does.
