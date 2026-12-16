---
"@cube-dev/ui-kit": patch
---

`Tag`: on a touch screen, a tap now toggles a tooltip of the Tag's own (a string, or an object with a `title` and no `auto: true`), as on a plain `InfoBadge`. A second tap, a tap on the tooltip or anywhere else, or `Escape` closes it, and a React press handler or a `<label>` around the Tag no longer takes the tap; a listener added natively on an ancestor, such as a data grid's row click, still gets it. The automatic tooltip of a cut-off label, a tap on the close button and a mouse click work as before.
