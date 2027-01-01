---
"@cube-dev/ui-kit": patch
---

A menu opened with `useAnchoredMenu` or `useContextMenu` no longer has an `aria-labelledby` that points at an element that doesn't exist. That reference hid React Aria's development warning about a menu without a name, so the warning "An aria-label or aria-labelledby prop is required for accessibility" can show now. To fix it, pass an `aria-label` or `aria-labelledby` with the menu's props. The context menus of `Tree`, `Tabs`, `ItemTable` and `DataTable` now have names, and so does the `⋮` button of a tab: the `aria-label` in the trigger props you pass, or a translated default. An `aria-label` or `aria-labelledby` in the menu's own props still wins.

Outside a `MenuTrigger`, the `aria-label` of a `CommandMenu` now names its list of commands too, not only its search field. The list used to say "Command menu".
