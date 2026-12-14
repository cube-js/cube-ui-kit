---
"@cube-dev/ui-kit": patch
---

`Form.Submit`, `DialogForm`'s submit button included, keeps focus while it submits. It still shows its loading state and ignores presses, but no longer goes natively disabled, which dropped focus out of the dialog: Escape reaches a `DialogForm` again mid-submit, and dismissing it cancels the submission, while a screen reader's focus stays in the dialog. A caller's own `isLoading` now adds to the submission's loading state instead of replacing it. A test that expects a submitting `Form.Submit` to be `disabled` should check `aria-busy="true"` or `aria-disabled="true"` instead.
