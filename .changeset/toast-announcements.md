---
"@cube-dev/ui-kit": patch
---

Screen readers announce toasts: each toast is a live region, assertive for `danger` and `warning` and polite for the other themes, as notifications are. Before, a toast rendered with no live-region role, so it was never announced, although the docs said it was.
