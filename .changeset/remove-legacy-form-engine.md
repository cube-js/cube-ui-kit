---
"@cube-dev/ui-kit": minor
---

**Breaking:** the original form engine, created with `Form.useForm()`, is removed. Every form now runs on the controller from `Form.useController()`.

- `<Form>` and `DialogForm` require a `form` controller, and throw without one. Seed values with `Form.useController({ defaultValues })`: `<Form>` no longer takes `defaultValues`.
- `Field` is now presentational: a label, a description and messages around content that is not an input, such as a read-only value or a code snippet. It no longer takes `name`, `rules`, `defaultValue` or `form`, and binds nothing. Around a built-in input, put those props on the input itself: `<Select name="kind" label="Kind" />` instead of `<Field name="kind" label="Kind"><Select /></Field>`. A custom control binds with `useFieldProps` and `wrapWithField`.
- A form with no inputs, such as a confirmation `DialogForm`, now submits. The controller used to refuse it as invalid without calling `onSubmit`.
- `Form.Submit` and `Form.Reset` outside a form render a plain submit or reset button; `Form.SubmitError` renders nothing there.
- Removed: `Form.useForm` and `useForm`, `Form.Item` (use `Field`), `useField` (use `useFieldProps`), `FormContext` (use `Form.useControllerContext`), the `CubeFormInstance` and `Fields` types, and the `cubeInputType` statics on inputs.
- `CubeFormProps` and `CubeDialogFormProps` are the prop types of `Form` and `DialogForm`. `ModernFormProps` and `ModernDialogFormProps` remain as deprecated aliases.

The [upgrade guide](https://github.com/cube-js/cube-ui-kit/blob/main/src/components/Form/modern-form-migration.md) maps each removed method to the controller and lists the behavior that changes, such as a cleared `NumberInput` holding `null` instead of `NaN`.
