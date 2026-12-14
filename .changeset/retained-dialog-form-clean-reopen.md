---
"@cube-dev/ui-kit": patch
---

`DialogForm` in a retained dialog (`hideOnClose`) now reopens clean after a submit or dismissal from a focused field: the field's late blur no longer marks it touched and shows a validation error in the next session.
