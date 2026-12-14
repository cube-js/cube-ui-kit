---
"@cube-dev/ui-kit": patch
---

In Safari and other WebKit browsers, ⌘+Enter or Ctrl+Enter on a link item in `CommandMenu`, `Menu` or `SearchComboBox` now opens the link in a new tab, as do Shift+Enter and Option+Enter. Before, Safari opened nothing and other WebKit browsers loaded the link in the same tab. In Safari on Mac, Enter on a `SearchComboBox` suggestion that opens natively (another site, an `@` route, or any link when `Root` has no navigation adapter) now opens it too.
