---
'@cube-dev/ui-kit': patch
---

`InfoBadge`: a plain badge (no `to` or `onPress`), a field's `labelTooltip` included, is now a Tab stop, so keyboard users can open its tooltip. Keyboard focus shows the focus ring and opens the tooltip; `Escape`, any other key or moving focus away closes it. Hover and the tap toggle work as before, and the badge still never presses the control or `<label>` around it. Inside another control — a button, a link, a form control, a list option, a menu item, a tab, or a table row or cell that takes focus — the badge takes no focus at all, as before, so nested badges need no change. Each standalone badge and each field with a `labelTooltip` adds one Tab stop, so a test that presses Tab a fixed number of times may need one more. A disabled plain badge stays reachable too, as a disabled interactive one already was.
