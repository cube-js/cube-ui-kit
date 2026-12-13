---
"@cube-dev/ui-kit": minor
---

**Breaking:** the form types drop the `Modern` prefix, now that there is one form engine, and an input's `form` prop takes only a controller.

- Removed: `ModernFormProps` and `ModernDialogFormProps`. Use `CubeFormProps` and `CubeDialogFormProps`.
- Renamed: `ModernValidationRule` → `FormValidationRule`, `ModernValidationContext` → `FormValidationContext`, `ModernValidationResult` → `FormValidationResult`, `ModernFieldValidationResult` → `FormFieldValidationResult`, `ModernFieldState` → `FormFieldState`, `ModernFormState` → `FormState`, `ModernSubmitContext` → `FormSubmitContext`, `ModernSubmitFailure` → `FormSubmitFailure` and `ModernSubmitResult` → `FormSubmitResult`.
- The `form` prop of inputs is typed `FormController` instead of `any`. Passing anything else, such as a native form id or `null`, is now a type error. To detach an input from its form, pass `form={undefined}`. At runtime an input still ignores a value that is not a controller.
- The Form guide in Storybook moved from "Forms/ModernForm" to "Forms/Form Guide".
