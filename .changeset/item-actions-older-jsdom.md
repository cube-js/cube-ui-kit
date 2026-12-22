---
"@cube-dev/ui-kit": patch
---

Fix the always-shown `actions` of an `Item` reading as invisible in tests that run on jsdom 26, so `toBeVisible()` passes for them again.
