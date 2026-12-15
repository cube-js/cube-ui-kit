---
"@cube-dev/ui-kit": patch
---

An open submenu of an inline `Menu` (one with no `MenuTrigger`) now closes on a press on a `Button` or `ItemButton` outside it, after the button's own press runs, and on a press inside a `useContextMenu` target, as a press on plain content already closed it. A submenu under a `MenuTrigger` or a context menu keeps its behavior.
