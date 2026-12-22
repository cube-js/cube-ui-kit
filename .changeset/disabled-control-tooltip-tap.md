---
'@cube-dev/ui-kit': patch
---

On a touch screen, a tap on a disabled control now toggles the tooltip that says why it is disabled: the control's own `tooltip` (`Button`, `ItemButton`, `ItemAction`, `Checkbox`, `Switch`, `Radio`, the text inputs, `InlineInput`, and list and menu items), or a `TooltipProvider` with a render-function child around it. A second tap, a tap on the tooltip or anywhere else, or `Escape` closes it. A tap on an enabled control still runs its action and opens nothing. An `InfoBadge` inside a disabled control opens on a tap too.
