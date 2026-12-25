---
"@cube-dev/ui-kit": patch
---

Fix focus and presses around a `Menu.SubMenuTrigger`. A submenu that closes while it holds focus, because the mouse left it or a Button in its header or footer was pressed, gives focus back to the item that opened it, so Escape, Tab and the arrow keys go on from there. A mouse press on a Button in a submenu's header or footer closes only that submenu, as Enter does, instead of every open menu. A press inside a dialog, menu or list opened from a `Menu`, from a popover `DialogTrigger` or from an option of a `Select` no longer closes the overlay it was opened from.
