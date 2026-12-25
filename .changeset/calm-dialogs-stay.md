---
"@cube-dev/ui-kit": patch
---

Fixed what happens to a `Dialog`, a picker or another menu opened from a `Menu`, such as from the `footer` of a `Menu.SubMenuTrigger` submenu. A press on the page outside it now acts on it alone and leaves the menus open, so a `Dialog` with `isDismissable={false}` stays. One in a popover also stays open when the mouse leaves the submenu. As before, opening another popover or pressing inside an `<iframe>` closes them all, and a submenu closes when the mouse is no longer over it, for example after a press on the backdrop of a modal `Dialog`.
