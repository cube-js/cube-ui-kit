# Upgrading a form from `Form.useForm()` to the controller

UI Kit had two form engines: the original one, created with `Form.useForm()`, and the controller from `Form.useController()`. The original engine is removed. Every `<Form>` and `DialogForm` now takes a controller through `form`, and throws without one. This guide maps the old API onto the controller and lists the behavior that changes. Start with a leaf form whose defaults, conditional fields, and submission payload are understood.

The [compiled consumer examples](https://github.com/cube-js/cube-ui-kit/blob/main/typecheck/consumer/form-examples.tsx) cover creation with a colocated selector, narrow descendant subscriptions, conditional fields, async defaults, a custom control, and cancellable validation. `pnpm build && pnpm test:types:consumer` checks those examples against the declarations consumers receive. The published library is compiled for React 19.3 or newer; CI checks adapters and packaged consumers both with and without React Compiler. See [the compiler guide](https://github.com/cube-js/cube-ui-kit/blob/main/scripts/compiler/README.md).

## Create the controller

```tsx
const form = Form.useController<Profile>({ defaultValues: initialProfile });
// <Form form={form}>
```

`Form.useController()` returns a stable command object. Defaults and store policy are read once; business callbacks update after each committed render without replacing values. Seed defaults in the creation hook, then use commands for fetched data. `<Form>` rejects `defaultValues`; callback props on the root bind the latest committed callbacks. An omitted or undefined root callback falls back to its latest hook counterpart.

The following API mapping describes migration choices; names are not mechanically interchangeable.

| Removed API or pattern | Controller equivalent |
| --- | --- |
| `const [form] = Form.useForm()` | `const form = Form.useController<T>()` |
| `form.isDirty` in JSX | `Form.useSelector(form, state => state.isDirty)` |
| `getFieldValue(name)` / `getFieldsValue()` | Imperative `getValue(path)` / `getValues()` |
| Read a value during render | `Form.useValue(form, path)`; selectors / `Subscribe` for derived or inline UI |
| `setFieldsValue(values)` | `setValues(values)`; review touch/notification/validation options |
| `setInitialFieldsValue(values)` | `setDefaultValues(values)` to change the baseline; `adoptDefaultValues` to load data into eligible fields |
| `resetFields()` | `reset()`; `reset({ values })` replaces baseline and current values |
| `validateFields()` | `validate()` returns `{ isValid, stale, fields }`; inspect the result and each field's errors |
| `submit()` | `submit()` returns a tagged result such as `submitted`, `invalid`, or `failed` |
| `getFieldInstance(name)`, `getFieldError(name)`, `isFieldTouched(name)` | `getFieldSnapshot(path)` (`errors`, `touched`, `dirty`, `status`) |
| `form.isTouched`, `isSubmitting`, `submitError` read imperatively | `getSnapshot()`; in render, a selector |
| `setFields([{ name, errors }])` | `setFieldErrors(path, errors)` / `clearFieldErrors(path)` |
| `<Form>` or `DialogForm` without `form` | Create a controller and pass it |
| `<Form defaultValues>` | `Form.useController({ defaultValues })` |
| `Form.Item` / `Field` with `name` around a built-in input | Put `name`, `label`, `rules` and the other field props on the input itself |
| `Form.Item` / `Field` around a custom control | `useFieldProps` plus `wrapWithField` inside that control |
| `Field` around content that is not an input | Keep it: `Field` still renders a label, description and message around any content, without binding |
| `useField` | `useFieldProps` |
| `FormContext`, `CubeFormInstance`, `Fields` | `Form.useControllerContext()`, `FormController`, your own model type |
| `ModernFormProps`, `ModernDialogFormProps` | `CubeFormProps`, `CubeDialogFormProps` |
| `ModernValidationRule`, `ModernValidationContext`, `ModernValidationResult`, `ModernFieldValidationResult`, `ModernFieldState`, `ModernFormState`, `ModernSubmitContext`, `ModernSubmitFailure`, `ModernSubmitResult` | `FormValidationRule`, `FormValidationContext`, `FormValidationResult`, `FormFieldValidationResult`, `FormFieldState`, `FormState`, `FormSubmitContext`, `FormSubmitFailure`, `FormSubmitResult` |

For `DialogForm`, pass the controller, move defaults to its creation options, and review dismissal/reset behavior: dialogs cancel pending submission and reset when the editing session ends unless `preserve` is set. Keep the controller outside the dialog when preserving drafts across unmounts. Your own wrappers that took a `Form.useForm()` instance need the same migration; casting a controller to the old instance type does not migrate them.

## Review the behavior changes

The [Form guide](form-guide.md) is the reference for implementing forms. Start there for [API choices](form-guide.md#pick-one-binding-and-one-owner-for-each-concern), [reactive reads](form-guide.md#read-a-value-show-status-or-reveal-a-section), [incoming data](form-guide.md#load-server-data-refresh-defaults-or-discard-edits), [validation](form-guide.md#validate-simple-rules-sibling-fields-or-an-api-response), and [submission](form-guide.md#submit-display-server-errors-and-reset). The following differences need particular attention during migration:

| Area | Migration decision |
| --- | --- |
| Field bindings and paths | Use `name={path}` for ordinary binding or `field={form.field(path, options)}` for model-aware type checking. Strings are literal keys; convert dot notation to tuple names for nested data. Do not configure the same binding through `field`, `name`, and `form`. |
| Empty API values | Include `null` in the model where the API returns it. Built-in typed bindings display an empty state without rewriting the stored null. A cleared `NumberInput` held `NaN` in the old engine and holds `null` now, so replace a `Number.isNaN` check on submitted values with a `null` check. |
| Render-time reads | Use `useValue`, `useFieldState`, or selectors. Imperative getters and the controller creator do not subscribe React. |
| Late defaults | Defaults initialize once. Choose adoption to preserve edits, reset for a new editing session, or baseline-only updates deliberately. |
| Programmatic writes | `setValue` / `setValues` do not touch or invoke `onValuesChange` by default. Review `source`, `touch`, `notify`, and `validate` options. |
| Validator result | `undefined`, `null`, and an empty string succeed. Return an error or throw/reject to fail. Adapt validators that resolve a data object. |
| Validator dependencies | `deps` contains external captures; `dependsOn` contains form paths for revalidation. Reads only cancel stale in-flight work. Ordinary validators do not need `rulesKey`. |
| Hidden fields and payload | Unmounted fields retain drafts by default but leave the default active submission payload. `submitValues="all"` includes retained values and still validates only active fields. |
| Actions | Submit remains enabled after errors by default. Opt into `disableOnInvalid` if required. Reset follows `state.canReset`, which includes touched/validation/error state. |
| Errors and cancellation | `onSubmitFailed` distinguishes `invalid` from `failed`. Reset and root unmount cancel submission; ordinary edits retain submit errors. |
| Custom controls | Use `useFieldProps` and `wrapWithField`; `Field` no longer binds. |

## Per-form checklist

1. Record existing defaults, validation timing, dynamic names, conditionally mounted fields, and submitted payloads.
2. Check surrounding wrappers. Migrate a wrapper that takes or reads the old instance together with its forms.
3. Create a typed controller and move initial defaults into its creation options. Choose adoption/reset semantics for later data.
4. Replace render-time getters and flags with narrow selectors or `Subscribe`. Update custom controls through `useFieldProps`.
5. Adapt validators' success values and cancellation. Declare external captured inputs in `deps` and sibling form paths in `dependsOn`.
6. Decide whether hidden fields are retained and whether submission uses active or all values. Verify the actual payload with conditional sections both visible and hidden.
7. Test required/async errors, double submit, server failure, reset, unmount during requests, keyboard focus, and navigation guards. Submit stays enabled after validation errors; pass `disableOnInvalid` to keep the old disabled-button behavior. Verify this visible change with QA. Confirm unaffected fields and the creator do not rerender on each keystroke.
8. Run your type checks and the tests that cover the form. Review visual changes before merging.
