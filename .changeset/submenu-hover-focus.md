---
"@cube-dev/ui-kit": patch
---

Resting the pointer on a `Menu.SubMenuTrigger` opens its submenu without moving focus into it, so a screen reader doesn't start reading the submenu and typed keys stay in the parent menu. ArrowRight, Enter or Space on the trigger moves focus into the open submenu. A keyboard or click open still focuses the submenu as `autoFocus` says.
