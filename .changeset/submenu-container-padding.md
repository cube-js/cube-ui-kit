---
"@cube-dev/ui-kit": patch
---

`Menu.SubMenuTrigger` applies `containerPadding`, the gap it keeps from the viewport's edges (12 px by default, as before). It used to ignore the prop. The same gap counts when the submenu decides whether it fits beside its item or opens over the menu. The Menu docs now list the trigger's `isDisabled` prop, not `disabled`.
