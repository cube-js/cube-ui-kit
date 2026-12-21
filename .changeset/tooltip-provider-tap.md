---
'@cube-dev/ui-kit': patch
---

`TooltipProvider` with a render-function child, `ItemBadge` with a `tooltip` and `CopySnippet` with `showTooltip`: on a touch screen, a tap on the trigger now toggles the tooltip. A second tap, a tap on the tooltip or anywhere else, or `Escape` closes it. The tap still reaches the trigger's own `onClick` and the handlers around it, and a `<label>` around it still checks its checkbox or focuses its field. A tap that lands in a control — the trigger itself, such as an `ItemAction`, or a button, link, list option, menu item, tab or focusable table row around it — opens nothing and runs that control's action. Inside a plain `InfoBadge` or a `Tag` with a tooltip of its own, the tap goes to them, as before. Mouse, hover, focus, `isOpen`, `defaultOpen` and `onOpenChange` work as before; a focus-only tooltip (`trigger="focus"`), a disabled one and one with no `title` take no tap. A render-function trigger now carries a `data-tap-tooltip` attribute.
