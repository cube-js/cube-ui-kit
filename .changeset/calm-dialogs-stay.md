---
"@cube-dev/ui-kit": patch
---

Fixed a `Dialog` opened from a `Menu.SubMenuTrigger` submenu, such as from its `footer`. A press outside it now acts on the `Dialog` alone: the menus stay open, and so does a `Dialog` with `isDismissable={false}`. A popover `Dialog` no longer closes when the mouse leaves the submenu on its way to it. A press on a Button outside a popover `Dialog` opened from any `Menu` now leaves the menu open too.
