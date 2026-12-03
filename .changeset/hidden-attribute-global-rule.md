---
"@cube-dev/ui-kit": patch
---

`hidden` and `isHidden` hide the element again inside `Root`, even when its styles set `display` (for example `Block` or `Flow`). A global `[hidden] { display: none !important }` rule restores the behavior UI Kit had before v0.75.0; `hidden="until-found"` stays with the browser, so find-in-page can still reveal it.
