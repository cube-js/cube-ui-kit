---
'@cube-dev/ui-kit': patch
---

`TooltipProvider` with a render-function child, and `ItemBadge`: on a touch screen, a tap on a trigger with no action now toggles the tooltip, as on a plain `InfoBadge` and a `Tag`. A second tap, a tap on the tooltip or anywhere else, or `Escape` closes it, and a React press handler or a `<label>` around the trigger doesn't take the tap. A tap that lands in a control — the trigger itself, such as a `Button`, or a button, link, list option, menu item, tab or focusable table row around it — still goes to that control and opens nothing. Hover, focus, `isOpen`, `defaultOpen` and `onOpenChange` work as before; a focus-only tooltip (`trigger="focus"`) and one with no `title` take no tap.
