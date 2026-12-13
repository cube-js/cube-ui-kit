---
"@cube-dev/ui-kit": minor
---

**Breaking:** the form types drop the `Modern` prefix, now that there is one form engine.

- Removed: `ModernFormProps` and `ModernDialogFormProps`. Use `CubeFormProps` and `CubeDialogFormProps`.
- Renamed: the other `Modern*` types take `Form` in place of `Modern`: `FormValidationRule`, `FormValidationContext`, `FormValidationResult`, `FormFieldValidationResult`, `FormFieldState`, `FormSubmitContext`, `FormSubmitFailure` and `FormSubmitResult`. `ModernFormState` is now `FormState`.
- The Form guide in Storybook moved from "Forms/ModernForm" to "Forms/Form Guide".
