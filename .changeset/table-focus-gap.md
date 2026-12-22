---
"@cube-dev/ui-kit": patch
---

`DataTable`: a key pressed while keyboard cell navigation is still scrolling a far cell into view is no longer lost. Focus stays in the table until the cell is on screen, so quick keys, such as `Ctrl+End` then `Home`, always land on the right cell and never reach the page.
