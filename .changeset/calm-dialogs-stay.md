---
"@cube-dev/ui-kit": patch
---

Fixed what happens to a `Dialog`, a picker or another menu opened from a `Menu`, such as from the `footer` of a `Menu.SubMenuTrigger` submenu. A press outside it now acts on it alone and closes no menu, so a `Dialog` with `isDismissable={false}` stays open. One in a popover also stays open when the mouse leaves the submenu. As before, a submenu closes when the mouse is no longer over it, for example after a press on the backdrop of a modal `Dialog`.
