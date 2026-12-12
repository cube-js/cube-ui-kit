---
"@cube-dev/ui-kit": minor
---

**Breaking:** the original form engine, created with `Form.useForm()`, is removed. Every form now runs on the controller from `Form.useController()`.

- `<Form>` and `DialogForm` require a `form` controller, and throw without one. Seed values with `Form.useController({ defaultValues })`: `<Form>` no longer takes `defaultValues`.
- `Field` is now presentational: a label, a description and messages around content that is not an input, such as a read-only value or a code snippet. It no longer takes `name`, `rules`, `defaultValue` or `form`, and binds nothing. Around a built-in input, put those props on the input itself: `<Select name="kind" label="Kind" />` instead of `<Field name="kind" label="Kind"><Select /></Field>`. A custom control binds with `useFieldProps` and `wrapWithField`.
- A form with no inputs, such as a confirmation `DialogForm`, now submits. The controller used to refuse it as invalid without calling `onSubmit`.
- `Form.Submit` and `Form.Reset` outside a form render a plain submit or reset button; `Form.SubmitError` renders nothing there.
- Removed: `Form.useForm` and `useForm`, `Form.Item` (put `name`, `rules` and the rest on the input; `Field` only wraps non-input content), `useField` (use `useFieldProps`), `FormContext` (use `Form.useControllerContext` for the controller, `useFormProps` for the form's layout props, and `useProviderProps` for its `isDisabled`, `isReadOnly`, `isInvalid` and `isValid`), the `CubeFormInstance`, `Fields`, `UseFieldParams` and `FieldReturnValue` types, and the `cubeInputType` statics on inputs.
- Types: `CubeFieldProps` is no longer generic and holds only the presentational props, `Field` takes no function as its child, and `FormScopeMask`'s `value` is a `FormScopeValue` (`isRequired`, `isInvalid`, `isValid`, `isDisabled`).
- `CubeFormProps` and `CubeDialogFormProps` are the prop types of `Form` and `DialogForm`. `ModernFormProps` and `ModernDialogFormProps` remain as deprecated aliases.

The [upgrade guide](https://github.com/cube-js/cube-ui-kit/blob/main/src/components/Form/modern-form-migration.md) maps each removed method to the controller and lists the behavior that changes, such as a cleared `NumberInput` holding `null` instead of `NaN`.
