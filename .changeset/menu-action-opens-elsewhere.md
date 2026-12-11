---
"@cube-dev/ui-kit": minor
---

`Menu`, `CommandMenu` and `SubMenuTrigger` pass a second argument to `onAction`: `{ opensElsewhere }`, `true` when a Cmd/Ctrl-, Shift- or Alt-click, or a modified `Enter` or `Space`, made the browser open a link item in a new tab or window, or download it, and `false` for every other activation. A surface that closes after an action can check it and stay open, as the user is still on the page. The `MenuActionDetails` type is exported.
