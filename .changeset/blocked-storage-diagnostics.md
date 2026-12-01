---
"@cube-dev/ui-kit": patch
---

Importing `@cube-dev/ui-kit` no longer throws in a browser that blocks `localStorage` (a sandboxed iframe, blocked site data). The `UIKIT_DEBUG` check read the storage getter outside its guard, and a field module runs that check at import, so the `SecurityError` aborted loading the package. Blocked storage now means no debug override, and diagnostics fall back to `NODE_ENV`.
