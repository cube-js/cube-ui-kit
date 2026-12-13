---
"@cube-dev/ui-kit": minor
---

**Breaking:** the form types drop the `Modern` prefix, now that there is one form engine, and an input's `form` prop takes only a controller.

- Removed: `ModernFormProps` and `ModernDialogFormProps`. Use `CubeFormProps` and `CubeDialogFormProps`.
- Renamed: the other `Modern*` types take `Form` in place of `Modern`: `FormValidationRule`, `FormValidationContext`, `FormValidationResult`, `FormFieldValidationResult`, `FormFieldState`, `FormSubmitContext`, `FormSubmitFailure` and `FormSubmitResult`. `ModernFormState` is now `FormState`.
- The `form` prop of inputs is typed `FormController` instead of `any`. Passing anything else, such as a native form id, is now a type error. At runtime an input still ignores a value that is not a controller.
- The Form guide in Storybook moved from "Forms/ModernForm" to "Forms/Form Guide".
