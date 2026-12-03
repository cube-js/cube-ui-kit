---
"@cube-dev/ui-kit": patch
---

`hidden` and `isHidden` hide the element again, even when its styles set `display` (for example `Block` or `Flow`). `Root` adds a global `[hidden] { display: none !important }` rule, restoring the behavior UI Kit had before v0.75.0. The rule applies to every element on a page that renders `Root`, not only UI Kit components, so author CSS can no longer show an element that has `hidden`. `hidden="until-found"` stays with the browser, so find-in-page can still reveal it.
