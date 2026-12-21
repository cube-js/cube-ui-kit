# Form: choose the API for the job

For a new form, start with `Form.useController<Model>()`, bind inputs with `name="email"` or a nested tuple such as `name={['user', 'email']}`, and submit through `<Form onSubmit={...}>` and `<Form.Submit>`. Add subscriptions only where other UI needs to read form state. The input components already subscribe to their own values and errors. `field={form.field(path)}` is an optional alternative when you want model-checked paths, input value compatibility checks, or inferred custom-validator types.

Every `<Form>` and `DialogForm` takes the controller through `form`. Upgrading from a release that still had `Form.useForm()`? Follow the [migration checklist](https://github.com/cube-js/cube-ui-kit/blob/main/src/components/Form/form-migration.md).

Recipes: [API choices](#pick-one-binding-and-one-owner-for-each-concern), [reactive UI](#read-a-value-show-status-or-reveal-a-section), [server data](#load-server-data-refresh-defaults-or-discard-edits), [programmatic edits](#edit-values-from-an-event-handler), [validation](#validate-simple-rules-sibling-fields-or-an-api-response), [conditional fields and wizards](#hide-fields-use-nested-data-or-build-a-wizard), [submission](#submit-display-server-errors-and-reset), and [custom controls](#implement-a-reusable-custom-control).

## Start with an ordinary edit form

```tsx
import { Form, Switch, TextInput } from '@cube-dev/ui-kit';
import type { FormValues } from '@cube-dev/ui-kit';

interface Profile {
  email: string | null;
  notifications: boolean | null;
}

function ProfileForm({
  initialProfile,
  save,
}: {
  initialProfile: Profile;
  save: (values: FormValues<Profile>, signal: AbortSignal) => Promise<void>;
}) {
  const form = Form.useController<Profile>({ defaultValues: initialProfile });

  return (
    <Form form={form} onSubmit={(values, { signal }) => save(values, signal)}>
      <TextInput
        name="email"
        rules={[{ type: 'email', message: 'Enter a valid email' }]}
        label="Email"
        isRequired
      />
      <Switch name="notifications" label="Notifications" />
      <Form.SubmitError />
      <Form.Submit>Save</Form.Submit>
      <Form.Reset>Reset</Form.Reset>
    </Form>
  );
}
```

The model describes possible values, including API `null`s. A text input displays `null` as empty and a switch displays it as unchecked; neither writes that display fallback into the form. Editing uses the control's normal change payload, and reset restores the nullable default. `FormValues<Model>` describes readonly, potentially incomplete data: registration and validation do not prove that every model property is present. Map to your API's request type explicitly where it requires complete data.

`defaultValues` initializes this controller once. A later `initialProfile` prop does not overwrite edits. Use the loading commands below, or remount the form with a record key when switching records should start a new editing session. `<Form>` does not accept `defaultValues`.

## Pick one binding and one owner for each concern

| Concern | Start here | Use the alternative when… |
| --- | --- | --- |
| Connect an input | `name="email"` for a literal name, or `name={['user', 'email']}` for a nested path | `field={form.field(path, options)}` adds model-checked paths, input value compatibility, and validator inference. Neither binding requires the other. |
| Locate the controller | Use the controller you created, or pass it as a prop | `Form.useControllerContext<Model>()` avoids prop threading in a descendant. It reads context without subscribing. |
| Configure a field | With `name`, put `rules`, dependencies, and retention on the input | With `field`, put these options and typed `validate` on the descriptor. Avoid configuring the same option in both places. |
| Present a field | Input props such as `label`, `description`, `isRequired` | `rules: [{ required: true }]` is useful when required validation needs a custom message or no visible required marker. |
| Handle submit/change/failure | Callbacks on the owning `<Form>` | Hook callbacks let a controller own behavior independently of a root, or provide defaults to a wrapper. Choose one location per callback. |
| Initialize values | Controller `defaultValues` | Field `defaultValue` supplies a fallback for a reusable field missing from the controller's data. |

`Form.Submit`, `Form.Reset`, and `Form.SubmitError` are aliases of the exported `SubmitButton`, `ResetButton`, and `SubmitError` components. This guide uses the `Form.*` names consistently; importing a standalone name does not select a different implementation.

`name` uses the surrounding form, or an explicit `form={form}` outside it. Tuple names accept string and numeric segments and readonly arrays; inline tuples do not need memoization. Names are not checked against the surrounding controller's model because React context cannot infer its type.

A descriptor is pure configuration, so creating it inline is expected. It neither reads state nor registers a field; the mounted input registers after commit. It supplies the controller and path even outside the root, so adding `form` or `name` to the same input is unnecessary. If both are present, the descriptor wins. Descriptor options override only matching options they supply. In particular, descriptor `rules` or `validate` replaces input-level `rules`; put built-in rules and a custom validator together on the descriptor to run both.

Controller values and defaults take precedence over field defaults, including explicit `null` and `undefined`. Root callbacks override the corresponding hook callback while mounted; omitted or undefined root callbacks fall back to the hook callback. Business callbacks update after every committed render. Defaults, `errorPolicy`, and diagnostic handlers are creation options; update values through commands and override error policy per field when needed.

Use one owning root per controller. Omitted `form` props use context; explicitly passing `form={undefined}` detaches an input. `FormScopeMask` hides the surrounding controller.

## Read a value, show status, or reveal a section

| UI needs | Use | Why it exists |
| --- | --- | --- |
| One field's value | `Form.useValue(form, path)` | Checked path and inferred value without writing a selector. |
| A field's value, errors, or metadata | `Form.useFieldState(form, path)` | Checked path with typed value/default, errors, status, dirty, touched, and active state. |
| A derived result or form-wide flag | `Form.useSelector(form, selector)` | General selection, such as `state.isDirty` or `state.canReset`. |
| A small inline region that reacts independently | `<Form.Subscribe form={form} selector={...}>` | Keeps the subscription in that subtree without extracting a component. |
| A value in an event handler or effect | `form.getValue(path)` / `form.getValues()` | One-time imperative read; it does not subscribe React. |

The value and field-state hooks are conveniences over selectors. The choice between a hook and `Subscribe` is where rerenders should happen: hooks rerender their component, while `Subscribe` rerenders its children region. Creating a controller does not subscribe its owner. Prefer a leaf component for reusable reactive UI:

```tsx
function EmailPreview() {
  const form = Form.useControllerContext<Profile>();
  const email = Form.useValue(form, 'email');
  return <output>{email ?? 'No email set'}</output>;
}
```

Use `Subscribe` for a conditional section directly inside the form:

```tsx
<Form.Subscribe form={form} selector={(state) => state.values.notifications}>
  {(enabled) =>
    enabled ? <TextInput field={form.field('email')} label="Email" /> : null
  }
</Form.Subscribe>
```

These are alternative placements of the email input, not an instruction to mount it twice. Pass `form` to `Subscribe` for inferred model types. It can also use the surrounding form when `form` is omitted, but React context cannot infer the ancestor's model. The generic on `useControllerContext<Profile>()` is your assertion that the ancestor uses `Profile`.

Selectors and equality functions must be pure. Select a primitive or a stable snapshot branch; allocating a fresh object compares unequal under the default `Object.is`. Supply `isEqual` when such an object should compare by its contents. `useFieldState` can return `undefined` before a path is tracked. Getter reads in JSX will not stay current. Plain objects and arrays in snapshots are deeply readonly and potentially incomplete; use commands for writes. Date-control values retain their methods; treat them and other non-plain values as immutable.

## Load server data, refresh defaults, or discard edits

Most forms need only initialization, adoption for incoming data, and reset for a new editing session. The other modes let integrations change the reset baseline independently of user interaction.

| Situation | Command | Effect |
| --- | --- | --- |
| Data is available before mounting | `Form.useController({ defaultValues })` | Seeds values and the reset baseline once. |
| A response arrives while the user may be typing | `adoptDefaultValues(response, { when: 'untouched' })` | Replaces the baseline and adopts untouched fields, preserving touched values. This is the default adoption policy. |
| Refresh fields that still match their previous defaults | `adoptDefaultValues(response, { when: 'clean' })` | Preserves dirty values, including programmatic edits; touched-but-clean fields can refresh. |
| Discard edits and start from a different record | `reset({ values: response })` | Replaces baseline and values, clears interaction/errors, and cancels pending submission. |
| Discard edits using the existing baseline | `reset()` / `<Form.Reset>` | Restores defaults and clears interaction/errors. |
| Change what Reset will restore without changing the draft | `setDefaultValues(response)` | Replaces only the baseline; dirtiness is recomputed against it. |

All defaults commands replace the baseline object; omitted keys are removed from it. Adoption also starts from the incoming object, then restores protected paths. It is not a partial patch. Use `setValue` or `setValues` for edits to current data.

### Advanced defaults policies

Use these only when the ordinary adoption or reset behavior above does not fit the interaction:

| Situation | Command | Effect |
| --- | --- | --- |
| Protect both touched and dirty fields | `adoptDefaultValues(response, { when: 'untouched', preserveDirty: true })` | Adds dirty-value protection to the touched check. |
| Replace values but keep touched state and submission state | `adoptDefaultValues(response, { when: 'always' })` | Replaces values and baseline; invalidates affected field validation. |
| Replace values and clear field interaction, keeping submission state | `setDefaultValues(response, { currentValues: 'replace' })` | Replaces values and baseline; clears touched/field validation, but does not cancel submission or clear its error. |

### Asynchronous loading

For asynchronous loading, protect both user edits and request ordering:

```tsx
useEffect(() => {
  const request = new AbortController();
  void load(request.signal)
    .then((profile) => {
      if (!request.signal.aborted) {
        setLoadError(undefined);
        form.adoptDefaultValues(profile, { when: 'untouched' });
      }
    })
    .catch((error: unknown) => {
      if (!request.signal.aborted) setLoadError(error);
    });
  return () => request.abort();
}, [form, load]);
```

Here `load` is a stable loader for the current record and `setLoadError` is local UI state; import `useEffect` from React. Gate editing on loading if a partially loaded record must never be submitted. When switching records, remount or reset the editing session: adopting an unrelated record while preserving old edits would mix the two.

## Edit values from an event handler

Use `setValue(path, value)` for one path and `setValues(partial)` for several top-level keys. Nested objects supplied to `setValues` replace those objects; use tuple paths to update an individual nested leaf. Neither command changes the reset baseline.

```tsx
<button
  type="button"
  onClick={() => form.setValue('notifications', true, { source: 'user' })}
>
  Enable notifications
</button>
```

`source: 'user'` defaults to touching the field and notifying `onValuesChange` when values change. Programmatic writes default to neither; override `touch` and `notify` explicitly when needed. `validate` defaults to `auto`; use `always` to force validation or `never` to invalidate without revalidating. `onValuesChange(values, change)` receives retained values and `{ names, source, kind }`. Use it for user-edit integrations such as a debounced draft saver; decide separately whether programmatic writes should trigger that saver. Defaults adoption, value replacement, and reset also notify this callback when they report changed paths; filter `change.kind` or `change.source` if only direct edits should be saved.

`batch(() => { ... })` combines synchronous commands into one publication. It is useful for several tuple writes; it is not a rollback transaction and must not wrap async work. `subscribe(listener)` is for imperative integrations that need every publication; React UI should use the hooks above and observers must call the returned unsubscribe function.

## Validate simple rules, sibling fields, or an API response

| Validation case | Start here |
| --- | --- |
| Required field with a visible marker | Input `isRequired`; it adds required validation too. |
| Email, length, range, pattern, or enum | Input `rules` using the built-in constraints, or descriptor `rules` when using `field`. They skip an empty value (`''`, `undefined`, `null`; an empty array is not one), so an optional field passes while empty; add `required` to reject one. A cleared `NumberInput` is stored as `null`, so type a number field `number \| null`. |
| Custom domain check | Descriptor `validate(value, context)` for an inferred field value and checked reads. |
| Several custom rules or existing shared rule objects | `rules: [{ validator(rule, value, context) { ... } }]`; use `FormValidationRule` for strict rule typing. |
| Validation depends on another form value | `dependsOn: ['password']`, or nested tuples such as `dependsOn: [['account', 'password']]`. |
| Validation captures props or other external values | `deps: [organizationId, checkName]`. Include changing functions too. |
| An integration explicitly versions function behavior | `rulesKey: revision`; ordinary forms can leave it out. |

`deps` and `dependsOn` deliberately have separate jobs. A string in `deps` is an external value; the same string in `dependsOn` names a form field. Use both when a validator reads both sources. `rulesKey` is an advanced function revision, not another place to list ordinary dependencies.

A password confirmation can declare its sibling dependency even when an early return skips the read:

```tsx
<TextInput
  field={form.field('confirmation', {
    dependsOn: ['password'],
    validate: (value, { getValue }) => {
      if (!value) return;
      return value === getValue('password') ? undefined : 'Passwords must match';
    },
  })}
  label="Confirm password"
  type="password"
  isRequired
/>
```

This example uses a controller whose model contains `password` and `confirmation`. A declared dependency change revalidates fields that were already validated or validating, unless the write requests `validate: 'never'`. Reads through validator `getValue`/`getValues` use one captured snapshot and cancel in-flight work if that data changes; reads alone do not schedule another run.

For a remote check, pass the cancellation signal and declare captured inputs:

```tsx
<TextInput
  field={form.field('name', {
    deps: [organizationId, checkName],
    validateTrigger: 'onChange',
    validationDelay: 200,
    validate: async (value, { signal }) => {
      if (!value) return;
      const available = await checkName(organizationId, value, signal);
      return available ? undefined : 'Name is already in use';
    },
  })}
  label="Name"
  isRequired
/>
```

Here the model contains a string `name`, and `checkName` returns `Promise<boolean>`. A validator succeeds by returning `undefined`, `null`, or an empty string. Return a ReactNode error, or throw/reject, to fail. A validator that resolves a data object fails. Superseded results cannot overwrite current errors even if the validator ignores its signal.

Automatic validation honors `validateTrigger` and `validationDelay`. An `auto` write revalidates on-change fields and fields already showing errors; otherwise on-blur fields wait for blur. A field keeps its error while it revalidates at once, and hides it while a `validationDelay` runs. A blur caused by a press validates when the press ends, so a new error cannot move the button being pressed. Explicit `form.validate()` and submission validate immediately; `form.validate(['email'])` selects a literal path, and `form.validate([['rows', 0, 'email']])` selects a nested path. Inspect `{ isValid, stale, fields }` before advancing a wizard step. Validation covers active fields only, and leaves out a disabled or read-only one, set on the input or inherited from the `Form`, as HTML does: its rules can't block submit or `form.validate()`, it doesn't count toward `isValid` (a form whose fields are all disabled is valid), and UI Kit inputs show none of its errors until it is editable again. `useFieldState` still returns them, so a custom error display checks the input's own state. Its value still submits. A check already running when the field turns uneditable still settles, and a submit or `form.validate()` made before then checks the field. To show that a check is running, mark the submit button as loading (`<Form.Submit isLoading={isValidating}>`, with `isValidating` from `Form.useSelector(form, (state) => state.isValidating)`); a loading button ignores presses and keeps focus. Don't lock the inputs or disable the button instead: inputs locked for a whole submit stay out of it, inputs that an `isValidating` lock frees while a submit validates make that submit end `stale`, so nothing submits, and a disabled button drops focus. Don't derive a field's own `isDisabled` or `isReadOnly` from `isValid` or `isInvalid`, which count that field and change when it turns uneditable: read the other fields' state, such as `state.fields.name?.status`. `errorPolicy: 'first' | 'all'` controls rule-error collection, with `first` as the default.

Rule constraints and function source are compared automatically so equivalent inline validators do not restart pending work. Captures require `deps`; different functions with identical source, including bound/native functions, also need an explicit dependency or revision. `rulesKey` skips function-source comparison only; constraints such as `min`, `pattern`, and `required` are still compared. Update the key or dependencies when function behavior changes. `deps` alone retains source comparison.

## Hide fields, use nested data, or build a wizard

Unmounting the last input at a path removes it from `activeValues` immediately and retains its draft by default. Remounting restores that draft. Use `field={form.field('details', { preserve: false })}` when leaving a section should discard its current value. Cleanup removes the value, but its default baseline remains available to reset. Visually hiding an input while leaving it mounted does not unregister it.

| Payload | How to choose it | Validation |
| --- | --- | --- |
| Mounted fields | `<Form>` / `form.submit()` defaults | Active registered fields only. |
| All retained data, including hidden sections | `<Form submitValues="all">` or `form.submit({ include: 'all' })` | Still only active registered fields. |

For a wizard, validate a step before unmounting it and choose `submitValues="all"` if previous steps belong in the final payload. That does not revalidate unmounted steps. If final submission must validate every step against the latest data, keep the relevant inputs mounted or perform whole-payload validation explicitly. A form with no active fields is invalid.

Bind nested leaves directly with `name={['rows', index, 'email']}`. The optional typed equivalent is `field={form.field(['rows', index, 'email'])}`. A string such as `'user.email'` is one literal key, not dot notation. Numeric indices and numeric string segments address the same path. Removing an array path does not shift the other indices. Registering a parent object makes its complete value active; register leaf paths when only selected children belong in the active payload. Descriptor and controller-command literal paths are checked against the model; `name` accepts dynamic paths without those checks. The declaration surface requires TypeScript 5.4 or newer.

`getValues()` / `state.values` contains all retained data; `getActiveValues()` / `state.activeValues` contains registered paths. Dirty/touched metadata includes retained fields, while validity concerns active fields.

## Submit, display server errors, and reset

Use `<Form.Submit>` for normal submission, including Enter in the form. It handles loading, keeping focus while it submits so Escape still reaches an enclosing dialog, and stays enabled after validation errors so users can request feedback again. `disableOnInvalid` opts into disabling it on invalid state. Use `form.submit()` for a workflow controlled from an event handler; inspect its result (`submitted`, `invalid`, `failed`, `ignored`, or `stale`) before continuing. Choose the payload independently for each call: imperative `submit()` defaults to active values even if the root has `submitValues="all"`.

Every submit validates: the form ignores `formNoValidate` on a submit button. For a "Save draft" button that saves without validation, use a `Button` that doesn't submit, and save the values in its `onPress`:

```tsx
<Button onPress={() => saveDraft(form.getValues())}>Save draft</Button>
```

A UI Kit `Button`'s `type` is its look, and `htmlType` its native type, which is `button` unless set, so this button doesn't submit the form. `getValues()` includes retained values of unmounted inputs; use `getActiveValues()` for only the mounted ones.

To place actions or errors outside the root, pass the controller:

```tsx
<Form.Submit form={form}>Save</Form.Submit>
<Form.Reset form={form}>Reset</Form.Reset>
<Form.SubmitError form={form} />
```

An explicit-controller Submit targets that controller's owning form even inside another DOM form. Return or await the request in `onSubmit(values, { signal, include })`; concurrent submissions are ignored. Throwing or rejecting sets `submitError`, which `Form.SubmitError` displays with a safe generic fallback. Supply `renderError` to format application errors. Ordinary edits keep that error; another submit or reset clears it.

Use `setFieldErrors('email', ['Email is already registered'])` for a server error attached to an input and `clearFieldErrors('email')` to clear it. The errors show even when the input mounts later, such as in a collapsed section or a later step, and they survive an unmount as its draft value does, until an edit or a validation of the field replaces them, or `clearFieldErrors` or a reset drops them. A disabled or read-only input shows none of them, as it shows no validation errors: report a failure the user can't fix in that field with `setSubmitError`. `setSubmitError` / `clearSubmitError` manage a form-level failure. `onSubmitFailed` receives `{ status: 'invalid', errors }` for field validation or `{ status: 'failed', error }` for a rejected submit callback; field validation does not set `submitError`.

`Form.Reset` is enabled when `state.canReset` is true: edits, touched/validation state, or a submit error can be cleared, and no submission is running. Use that selector for a custom reset UI. Direct `form.reset()` can also cancel an active submission; unmounting the owning root cancels it too. Action buttons preserve `onPress`; use `onClick` and `event.preventDefault()` to cancel their action. Root `onReset` can cancel before reset runs; `onResetCapture` is reserved for internal reset handling.

Native forms with `action`/`method` use browser submission and bypass the controller's submit pipeline. Use that path only when the browser should own the request.

## Implement a reusable custom control

Use the same field integration as built-in inputs: `FieldBaseProps<Value>`, `useFieldProps`, then `wrapWithField`. Map the control's value/event API and forward the generated id, blur, disabled, read-only, and invalid state to the interactive element. Include `null | undefined` in the accepted model type when empty values are supported and normalize only for display. A `NaN` the control reports through `useFieldProps` reaches the form as `null`, the way a cleared `NumberInput` does. Do not spread controller props onto a DOM element.

The [compiled CustomControl example](https://github.com/cube-js/cube-ui-kit/blob/main/typecheck/consumer/form-examples.tsx) shows the complete pattern. The [component creation guide](https://cube-ui-kit.vercel.app/?path=/docs/getting-started-create-component--docs) explains the shared field wrapper. `Field` is a presentational label wrapper for non-input content; it binds nothing, so it is not a way to connect a custom input.

For SSR, seed the controller with the same serializable defaults on server and client. Initial hydration uses the creation snapshot before subscribers catch up with client state. Each mounted creator owns its controller; no manual disposal is needed.

## Use a form in a dialog

`DialogForm` takes a controller as `Form` does. Create the controller above the dialog when its draft should survive unmounts, seed defaults in the creation hook, and put save callbacks on the root.

```tsx
function EditProfileDialog({ initialProfile, save }) {
  const form = Form.useController<{ email: string | null }>({ defaultValues: initialProfile });
  return (
    <DialogTrigger>
      <Button>Edit profile</Button>
      <DialogForm form={form} title="Edit profile" onSubmit={(values, { signal }) => save(values, signal)}>
        <TextInput name="email" label="Email" isRequired />
        <Form.SubmitError />
      </DialogForm>
    </DialogTrigger>
  );
}
```

The dialog closes only after successful submission, including `form.submit()` and controller-configured callbacks. Validation or save errors keep it open. Closing cancels pending submission; late responses cannot close a reopened session. By default, ending the session resets values. Use `preserve` to retain the draft in a controller owned outside the dialog. `preserve` does not keep an unmounted controller alive.

While a field the user edited differs from its default, Escape, a click outside and the close button ask "Discard changes?" first. That holds for a `<Form>` you place in a `Dialog` yourself too: the root reports its edits to the `DialogTrigger` or `DialogContainer` that owns the dialog, with no wiring. A value set from code is not an edit, nor is a field typed into and cleared back to an empty default (`''` over `undefined` or `null`), though `isDirty` still reports it. A successful submit saves what it carried, so a dialog that stays open after saving (to show a created key, say) closes at once until the user types again. Set `confirmDismiss={false}` on the trigger or container when backing out loses nothing. See [Unsaved edits](https://cube-ui-kit.vercel.app/?path=/docs/overlays-dialogtrigger--docs#unsaved-edits).

See the [DialogForm reference](https://cube-ui-kit.vercel.app/?path=/docs/overlays-dialogform--docs) for custom actions and container lifecycle.
