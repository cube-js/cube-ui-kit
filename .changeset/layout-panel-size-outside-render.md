---
"@cube-dev/ui-kit": patch
---

`Layout.Panel` reports a keyboard resize and a clamp to its host's bounds through `onSizeChange` and `sizeStorageKey` from the key press or the clamp, not during render, so a consumer that sets state in `onSizeChange` no longer gets React's "Cannot update a component while rendering a different component" error.
