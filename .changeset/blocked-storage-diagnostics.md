---
"@cube-dev/ui-kit": patch
---

Field components now load in a browser that blocks `localStorage` (a sandboxed iframe, blocked site data). The `UIKIT_DEBUG` check read the storage getter outside its guard, so a `SecurityError` from it aborted the import; blocked storage now means no debug override, and diagnostics fall back to `NODE_ENV`.
