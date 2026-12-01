---
'@cube-dev/ui-kit': minor
---

`Item` can put its `actions` in a row of their own below the label and description: `actionsPlacement="below"` does it at every width, and `actionsBelowState` does it under a CSS condition (`true` for `@mobile`, or any state, media or container condition), without a re-render. The new `pinnedActions` slot keeps controls such as a close button at the end of the first row when the actions move, and `Item.CloseAction` is a ready-made close button for it. `Menu.Item` and `CommandMenu.Item` reject `pinnedActions` in their type, since a control pinned inside a menu row is one no key reaches, so spreading a whole `CubeItemProps` object into one no longer type-checks.
