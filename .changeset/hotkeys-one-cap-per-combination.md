---
"@cube-dev/ui-kit": minor
---

`HotKeys` draws each key combination as one cap in the platform's own notation, so it reads as keys pressed together: `⇧⌘Z` and `⌘↩` on macOS (modifiers in Apple's order ⌃ ⌥ ⇧ ⌘), `Ctrl+Shift+Z` and `Ctrl+Enter` on Windows and Linux (Win, Ctrl, Alt, Shift). Modifiers can be written in any order. Screen readers hear each combination in words, such as "Shift Command Z", from new translated `hotKeys.keys.*` strings, and the "or" between alternatives is now read out. Every `hotkeys` hint in `Item`, `Menu.Item` and buttons picks this up. The group around the caps no longer has a default name ("Keyboard shortcuts"), so a tooltip, a menu item or a button that reads its text from the hint now says the keys ("Redo, Shift Command Z"); pass `aria-label` to name a hint that stands alone. Each combination is a single `<kbd>`: the per-combination `Key combination N` group and the `hotKeys.ariaLabel`, `hotKeys.combination` and `hotKeys.key` strings are gone.
