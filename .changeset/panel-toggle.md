---
"@cube-dev/ui-kit": minor
---

New `PanelToggle`: a button that opens and closes a panel on any of the four sides (`side`), controlled with `isOpen` and `onOpenChange` like `Layout.Panel`. Its icon, also exported as `SidebarIcon`, is a frame with a bar on the panel's side that grows from a line into a block as the panel opens, with the panel's own slide transition. It sets `aria-expanded`, and without children it names itself after its side ("Toggle left panel"), in all 12 locales, and shows that name as its tooltip.
