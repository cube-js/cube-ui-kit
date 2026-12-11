---
"@cube-dev/ui-kit": patch
---

`Menu` and `CommandMenu` no longer treat Ctrl as a new-tab key on macOS, where it isn't one: Ctrl+Enter on a link item there followed the link with a full page load in the current tab, skipping the app's router and its prompts. It now routes the link in place, as `Enter` does, and `onAction` reports `opensElsewhere: false`. `SearchComboBox` link suggestions follow the same rule. Ctrl+click on a Mac still opens the link's context menu without activating the item.
