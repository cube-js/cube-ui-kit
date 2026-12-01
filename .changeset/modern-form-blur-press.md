---
"@cube-dev/ui-kit": patch
---

Modern forms: a press on a button no longer gets lost when the field it blurs turns invalid. The blur's validation now waits until the press ends, so a new error can't move the button before the click and the form submits on the first click, as the legacy engine did. A field with `validationDelay` now also hides its old error while the delayed re-validation waits, instead of showing it for a value the user already replaced.
