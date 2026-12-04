---
"@cube-dev/ui-kit": patch
---

`HotKeys` speaks a key written as a glyph by its name. `↵` and `↩` read "Return" on macOS and "Enter" elsewhere, as `enter` does; `⌫`, `⌦`, `↑`, `↓`, `←`, `→` and `␣` read "Backspace", "Delete", the arrow keys and "Space"; and `⌘`, `⇧`, `⌥` and `⌃` read "Command", "Shift", "Option" and "Control". The cap still draws the glyph as written, so its width doesn't change, and glyphs side by side stay one cap: `↑↓` reads "Up Arrow, Down Arrow", `⌘K` reads "Command K". Before, a screen reader read the glyph itself ("↵"). Each cap's drawing is now hidden from screen readers and its keys' names are visually hidden text inside the `<kbd>`, in place of `role="text"` and `aria-label`, so a test that read a cap's `aria-label` finds the name as its text instead. A cap's text is now its drawing followed by its name (`Ctrl+KControl K`), which changes an exact text match on a cap or on anything that holds one.
