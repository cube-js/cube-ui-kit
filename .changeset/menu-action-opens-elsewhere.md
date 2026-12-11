---
"@cube-dev/ui-kit": minor
---

`Menu`, `CommandMenu` and `SubMenuTrigger` pass a second argument to `onAction`: `{ opensElsewhere }`, `true` when the browser opened a link item in another tab or window, or downloaded it (a Cmd/Ctrl-, Shift- or Alt-click or a modified `Enter` or `Space`, with Cmd but not Ctrl on macOS, or the item's own `target`, `!` prefix on `to` or `download`), and `false` for every other activation. A surface that closes after an action can check it and stay open, as the user is still on the page. The `MenuActionDetails` type is exported. A test that asserts the exact arguments of an `onAction` mock, such as `toHaveBeenCalledWith('copy')`, now needs the second one: `toHaveBeenCalledWith('copy', { opensElsewhere: false })`.
