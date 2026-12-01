---
'@cube-dev/ui-kit': minor
---

`Item` and the components built on it take `hiddenActionsSpace` to choose how auto-hidden actions (`autoHideActions`) get their space: `collapse` (the default: no width while hidden), `preserve` (keep their width while hidden) or the new `suffix`, where shown actions take the suffix's place and the suffix fades out, so the label keeps the room it has at rest instead of moving under the pointer. The `hotkeys` hint, which renders in the suffix slot, fades the same way; with the slot empty, `suffix` works as `collapse`. `ItemButton` takes `collapse` and `preserve`. `preserveActionsSpace` is deprecated: use `hiddenActionsSpace="preserve"`, which wins when both are set.
