---
"@cube-dev/ui-kit": patch
---

A `Menu.SubMenuTrigger` submenu is now named after the item that opens it, so a screen reader announces which submenu opened, and that item carries `aria-controls` while the submenu is open. A submenu given its own `aria-label` keeps it.
