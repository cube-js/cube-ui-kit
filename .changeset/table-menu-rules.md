---
"@cube-dev/ui-kit": patch
---

`ItemTable` and `DataTable` follow the table menu rules: a right-click on text the user selected in a row keeps the browser's menu, as a link or a text field already did. The Menu key opens a row's or a column header's menu as Shift+F10 does. A row or `'context-only'` column menu opened from the keyboard now sits against the row or header cell (a column one opened at the viewport's corner), and a row one closes when the table scrolls. In `DataTable`, a touch selects a cell on the tap, so a scroll that starts on a cell selects nothing, and Ctrl+click on a Mac keeps the selected range, as a right-click does.
