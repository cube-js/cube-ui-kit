# Input Component Rules

Rules for **input components** — components that can be attached to a `<Form>`. An input component is anything that calls `useFieldProps` and accepts a `name` prop, e.g. `TextInput`, `Select`, `ComboBox`, `Checkbox`, `RadioGroup`, `Switch`, `Slider`, `DatePicker`, `FileInput`, `ListBox`, `Picker`.

Each input component lives in its own folder, `src/components/{ComponentName}/`, like every other component.

## 1. Prop contract

- Extend `FieldBaseProps<Value>` (the control’s accepted model value, including supported empty values) from `src/types/form.ts` (it already includes `FormBaseProps` + `FieldCoreProps`). Never redeclare shared field props (`label`, `name`, `isRequired`, `isDisabled`, `description`, `rules`, …).
- Name the props interface `Cube{ComponentName}Props`.
- Mix in `FieldLayoutStyleProps` (`utils/field-layout.ts`, tasty's position and dimension props plus `controlWidth`) and no other style-prop interface. An input's style props place and size its outer element (§3), and `controlWidth` the control; everything else goes through `styles` and the part props (`inputStyles`, `triggerStyles`, …).
- Never give the control, or a part of it, a prop named like one of `RESERVED_FIELD_PROPS` (`utils/field-chrome.ts`): `wrapWithField` reads those names off the input's props, so the chrome would render it too. The control's own version takes its part's prefix (`triggerDescription`, `inputStyles`) or a name the chrome does not own: `tooltip` is the control's tooltip, as on `Select`, `Picker`, `Button` and `Item`, and the label's badge is `labelTooltip`. `SHARED_FIELD_PROPS` (`id`, `isDisabled`, `isRequired`, `isInvalid`, `isValid`) are read by both, by design. Until the legacy `tooltip` warning goes, `wrapWithField` also reads `tooltip` to warn, so an input whose control takes `tooltip` passes `tooltip: undefined` to `wrapWithField`, as `Select`, `Picker`, `FilterPicker`, `ColorPicker`, `Checkbox`, `Switch` and the text inputs (`TextInputBase`) do. _field prop names_ in `utils/wrap-with-field.test.tsx` checks that the wrapper reads nothing else but `tooltip` and that every input renders the reserved texts in its field, never in its control.

### Validation props

- Use **`isInvalid`** and **`isValid`** booleans. Never add or read `validationState`.
- `validationState` is a deprecated compatibility prop. It is normalized into `isInvalid`/`isValid` by `useFieldProps` and stripped from the resolved props, so component bodies never see it.
- Precedence (implemented once in `resolveValidationProps`):
  1. explicit `isInvalid` / `isValid`
  2. explicit `validationState` (logs a deprecation warning in dev)
  3. form-derived state (field errors, or `showValid` + a valid field status)
- `isInvalid` wins over `isValid` when both resolve to `true`.
- Pass `isInvalid` straight through to React Aria hooks — they accept it natively and have deprecated `validationState` themselves.
- Honour the resolved `isDisabled` **and** `isReadOnly`: a bound field whose input is disabled or read-only is left out of validation and shows none of the form's errors or valid state (`canEditField` in `engine/field-binding.ts`), so an input that still takes edits while read-only would submit them unchecked. A read-only form reaches every UI Kit input rendered inside it, a component's own controls too, and through a popover. So a control that isn't the field's value (`TabPicker`'s list, `Pagination`'s selects, a table's row checkboxes) takes `isReadOnly={false}`, and a field hands its resolved `isReadOnly` to the inputs it is built from, as a prop or through a `<Provider>` ([§2](#2-hooks)): without it, a field that opts out with `isReadOnly={false}` keeps read-only parts.

## 2. Hooks

`useFieldProps` is the **single entry point**. It already applies `useProviderProps` and `useFormProps` internally, so a component body needs one call:

```tsx
function MyField(props: CubeMyFieldProps, ref) {
  props = useFieldProps(props, {
    defaultValidationTrigger: 'onBlur',
    valuePropsMapper: ({ value, onChange }) => ({ value: value ?? '', onChange }),
  });

  // props.id is set, props.labelProps.for matches it,
  // props.isInvalid / props.isValid are resolved booleans.
}
```

Rules:

- **Do not** call `useProviderProps` or `useFormProps` manually in an input component.
- **Do not** generate your own `useId()` and **do not** set `labelProps.for` — `useFieldProps` owns both.
- **Do not** call `useFieldBinding` directly. It is internal to `useFieldProps`.
- If a component must read the raw props before context merging (e.g. `Checkbox` distinguishing its own props from group context), capture `originalProps = props` before the `useFieldProps` call.

### `useFieldProps` params

- **`defaultValidationTrigger`** — `'onChange'` for toggles and selection controls (`Checkbox`, `Switch`, `Radio`, `Select`, `ListBox`, `FileInput`), `'onBlur'` for free-text controls (`TextInput`, `TextArea`, `NumberInput`, `DateInput`).
- **`valuePropsMapper`** — maps the form value onto the component's own value API. Required whenever the component does not use `value`/`onChange` verbatim (`selectedKey`/`onSelectionChange`, `isSelected`/`onChange`, `selectedKeys`, …).
- **`unsafe__isDisabled`** — opts out of field wiring for the lifetime of the mount. Only for components that can be nested inside a group that owns the form connection (`Checkbox` inside `CheckboxGroup`). The value must be stable across renders.
- **`showsValidateErrors`** — the control shows the errors of its `validate` under itself (`TextInput`, `TextArea`, `PasswordInput`, `NumberInput`), so a `validate` asks for the field chrome without a label.
- **`controlRules`** — the control's own form rules, run ahead of the caller's `rules` (`NumberInput`'s `isInteger`). A field outside a form ignores them without the warning the caller's own `rules` get. Use it for a check the control's own prop implies, not for rules a caller could pass.

### Modes

`useFieldProps` calls **the same hooks in every mode**, and the mode only decides which props come back:

| Mode | Condition | What comes back |
| --- | --- | --- |
| Bound | A form controller plus `name`, not `unsafe__isDisabled` | Per-field value/error/status subscription, commit-time registration, and a name-prefixed React `useId()` id; no creator or unrelated-field subscription |
| Named, no form | `name` but no controller in props or context | The props as given; the binding runs inert and registers nothing |
| Standalone | no `name` | The caller's own `value`/`onChange` untouched, plus an id from React's `useId()` and matching label props; the binding runs inert |
| Disabled | `unsafe__isDisabled` | The props as given |

Because every hook runs every time, an input may gain or lose `name`, or receive a `form` later, without a hook-order error. Do not add a hook to `useFieldProps` behind a condition and do not return before the hooks.

When a props interface extends a react-aria props type that carries the DOM `form?: string` attribute (text fields, number field, checkbox, switch, radio group, slider, date and time fields), keep the kit's `form` (the controller) on top: add `'form'` to the `Omit<Aria…Props, …>` the interface already uses, or use `Omit<Aria…Props, 'form'>` before extending the Aria type directly. Adobe's consolidated types are checked in-repo, including with `preserveSymlinks`. The consumer-facing fixtures in `typecheck/consumer/`, compiled against `dist/` by `pnpm test:types:consumer`, render form-attachable inputs with `form={controller}` and fail when the DOM attribute wins.

Components must apply the current `id` from props to the element the label points at. React Aria hooks seed their ids once (`useId(props.id)`), so a component that hands `props.id` only to the hook keeps the mount-time id after a rebind; `TextInput` gets this for free from `useTextField`, `NumberInput` merges `{ id: props.id }` into `inputProps` and `SliderBase` sets `id` after spreading `groupProps`.

The form itself comes from the `form` prop when it is set, and from the enclosing `<Form>` otherwise. That makes `<TextInput name="email" form={form} />` a supported way to link an input to a form it is not nested in, and to override the surrounding form. Keep `form` in the props of every form-attachable component and always pass the whole props object to `useFieldProps` so this keeps working.

Controllers are branded (see `Form/backend.ts`). `Form.useController()` creates the controller; named inputs and custom controls using `useFieldProps` bind through `use-field-binding.ts`. Registration and option updates happen in layout effects, never during render. A changed name/controller releases the old registration immediately; values remain retained by default. `preserve={false}` removes an inactive value after one microtask so Strict Mode effect replay can reconnect safely; reset can restore its baseline. Controller values/defaults, including explicit `undefined` and `null`, precede field defaults. Every duplicate input has its own stable React id and registration token. Only value, errors, or status changes rerender the input; metadata belongs in `Form.useSelector` or `Form.Subscribe`.

Custom controls use `useFieldProps` and `wrapWithField` directly; `Field` is presentational and binds nothing. Do not call a controller getter during render to implement a reactive input. The root exposes its controller through `useFormProps`. Standalone inputs and explicit `form={undefined}` remain detached. `FormScopeMask` masks the controller. The shared hook strips the controller from resolved input props before passing them to React Aria, whose `form` attribute is a DOM id; see [DOM conventions](#7-dom-conventions) before handing the raw props to a React Aria hook. Rules run after field events or explicit controller validation, with AbortSignal cancellation and `errorPolicy` ordering. Forward `deps` for external validator inputs and `dependsOn` for declared field dependencies; `rulesKey` opts into manual function versioning and skips source comparison; declarative constraints are always compared. `deps` alone does not disable source comparison. Validator reads cancel in-flight work but only declared `dependsOn` paths schedule dependent revalidation. Equivalent inline rules must not restart pending work. Root and action helpers use selector subscriptions; never read controller getters as render state.

`FormScopeMask` (exported) scopes the inputs below it to a new form context: Radio/Checkbox groups render it around their options so a nested `name` never registers as an independent field. The groups also render a `<Provider isDisabled isReadOnly>` with their own resolved state, because each option is a field that reads the provider before the form context: without it, an enclosing disabled form beats a group's `isDisabled={false}` on every option. `<Provider>` skips `undefined`, so a group that sets nothing keeps the form's state. A wrapper that scopes its inputs for the same purpose must render `FormScopeMask`: the controller and the presentation props (`labelPosition`, `idPrefix`, …) travel through contexts that only the mask resets.

`useFormProps` stays a public export because wrappers outside the UI Kit call it to read the form context and then hand adjusted props to a nested input. Since it merges as `{ ...presentation, form: controller, ...scope, ...props }`, and `useFieldProps` applies it again, any prop the wrapper sets explicitly wins — but a **deleted** key falls back to the context value, and so does a provider state prop (`isDisabled`, `isReadOnly`, `isRequired`, `isInvalid`, `isValid`) set to `undefined`, which `useProviderProps` treats as unset. To detach a nested input from the form, pass `form={undefined}` explicitly, or omit `name`; destructuring `form` away is not enough.

## 3. Field chrome

- Wrap the control with `wrapWithField(control, props)` as the return value. It renders a `FieldWrapper` (label, description, message, necessity indicator) when the field has something to show, and the bare control otherwise (`rendersFieldChrome` in `utils/wrap-with-field.tsx`). An explicit `isBare` decides first: `true` omits field layout and text slots, preserving any supplied label as a visually hidden accessible label with the merged label id/for, and `false` renders the chrome. Bare labels contain no interactive decorations. Unset, a non-empty `label` renders the chrome, as does the deprecated `forceField`.
- `useFieldProps` asks for the chrome with `isBare={false}` (`withFieldChrome` in `utils/field-chrome.ts`, which keeps an explicit `isBare`) on a field bound to a form, whose validation errors need a place, or whose caller passes `description`, `errorMessage`, `message`, `fieldStyles`, `fieldProps` or `isHidden` (`asksForFieldChrome`). `SearchInput` and `SearchComboBox`, which skip `useFieldProps`, ask the same way. `TagInput` asks with `withFieldChrome` itself for its refusals. `TextInput`, `TextArea`, `PasswordInput` and `NumberInput` pass `showsValidateErrors`, so a `validate` asks too; other controls do not show its errors.
- Never decide wrapper presence from message content. A prop counts whatever it holds, `undefined`, `null` and `''` too, so a message that comes and goes never moves the control in or out of the wrapper: React remounts a re-parented control, and it loses focus and its draft mid-keystroke. Read the caller's own props, since a form binding adds props of its own. `label` is the one exception: it counts by content, so an empty or undefined `label` is no label. Parent-owned controls (nested lists, date/time segments, table checkboxes and compact selectors) pass `isBare` explicitly, after any spread of the parent's resolved props, which can carry `isBare={false}`; existing grouped Checkbox/Radio rendering paths stay inline.
- `errorMessage` takes precedence when it is defined, including explicit null/false/empty suppression; otherwise fall back to deprecated `message`. Keep `description` independent. Do not change the binding adapter to implement presentation precedence.
- The field's `ref` is its control's: attach it, or the object ref behind its imperative handle, to the control's own root element, so it is the same element with or without the chrome and never `null` on a bare field. The chrome takes no ref. `labelRef` reaches the label, visible or visually hidden, and `fieldProps={{ ref }}` the wrapper. The deprecated `wrapWithField(control, ref, props)` ignores its `ref`.
- `wrapWithField` destructures the wrapper props itself. Pass the full `props` object; do not hand-pick keys and do not blank out `form`.
- Shorthands are merged by the wrapper: `fieldStyles` over `fieldProps.styles` (as style layers, so a `null` reset survives) and `labelStyles` → `labelProps.styles`. Do not merge them in the component. `fieldProps.mods` adds to the mods the wrapper computes.
- Route the style props with `splitFieldLayout(props, options)` (`utils/field-layout.ts`), called on the props passed to `wrapWithField` (after `useFieldProps` or `withFieldChrome`). Render the control with the `styles` it returns and pass `{ ...props, ...field }` to `wrapWithField`. Bare, the style props join the control's `styles`. With the chrome they go to the wrapper, over `fieldStyles`, and a wrapper they size gets `fill-width` / `fill-height`: its input area becomes a one-column grid, so the control stretches unless its own CSS fixes or caps its size. `fieldStyles` never sets them. `styles` always stays on the control, and `controlWidth` (declared on `FieldLayoutStyleProps`) sets its width over `styles`, with or without the chrome. Options: `hasChrome: false` on a path that never wraps (a grouped `Checkbox`), `fillHeightOnFlex` for a control that grows with its flex line when bare (lists, text areas), `defaultStyles` for the control's own styles under `styles`, and `overStyles` for a prop that styles the same element over `styles` (`wrapperStyles` on the date pickers), so `controlWidth` still wins over it. The _field layout style props_ matrix in `utils/wrap-with-field.test.tsx` runs over every input.
- The `id` belongs on the interactive control, never on the field wrapper.
- Put a React Aria hook's group props (`radioGroupProps`, `groupProps`) on the control's own element, not in `fieldProps`: a field rendered bare has no wrapper, and the role, name, keyboard and focus handlers go with it. `RadioGroup`, `CheckboxGroup`, `ColorSwatchGroup` and `SliderBase` do this.

## 4. Base components are presentational

`TextInputBase`, `DateInputBase` and similar `*Base` components render markup only. They must not call `useFieldProps`, `useFormProps` or `useProviderProps`. Form wiring belongs to the public component that renders the base (`TextInput`, `TextArea`, `PasswordInput`, `NumberInput`, `CommandTextArea`). Wiring a field in both the wrapper and the base registers the field twice.

## 5. Search controls are not form fields

`SearchInput` and `SearchComboBox` look like inputs but are **not** form-attachable. They drive local UI filtering, so they never register with a form. They call `useProviderProps` + `useValidationProps` instead of `useFieldProps`, which gives them the shared validation props and provider defaults without registering a field. Do not add `useFieldProps` to them.

## 6. Shared validation helpers

Import each helper from the file that defines it:

- **`getValidationMods({ isInvalid, isValid })`** (`utils/resolve-validation-props.ts`) → `{ invalid, valid }` for tasty `mods`.
- **`getValidationTheme(theme, { isInvalid, isValid })`** (`utils/resolve-validation-props.ts`) → `'danger'` / `'success'` / the passed theme, for trigger buttons and items.
- **`<ValidationIndicator isInvalid isValid isLoading />`** (`components/ValidationIndicator/ValidationIndicator.tsx`) — renders the `data-element="State"` suffix block (validation icon or loading spinner). Use `hasValidationIndicator()` to decide whether a `data-element="Suffix"` container is needed at all.
- **`resolveValidationProps(props)`** (`utils/resolve-validation-props.ts`) / **`useValidationProps(props)`** (`hooks/use-validation-props.ts`) — normalization. Only `useFieldProps` and components outside the field pipeline should need these.

Do not hand-write `{ invalid: …, valid: … }` mods or validation-icon markup.

### Validation support matrix

Every input component renders **both** states. When you add a new one, copy the reference that matches its shape instead of inventing a new treatment. Mirror the danger token the component already uses with its success counterpart (`#danger` → `#success`, `#danger-text.50` → `#success-text.50`) rather than picking a new color.

- **Input chrome** — `valid` / `invalid` border on `INPUT_WRAPPER_STYLES` plus a `<ValidationIndicator>` suffix. Reference: `TextInputBase`. Used by `TextInput`, `TextArea`, `PasswordInput`, `NumberInput`, `CommandTextArea`, `SearchInput`, `SearchComboBox`, `ComboBox`, `TagInput`, and — through `DateInputBase` — `DateInput`, `TimeInput`, `DatePicker`, `DateRangePicker`, `DateRangeSeparatedPicker`. `FileInput` reuses the same border tokens and indicator on its `Action`-based control.
- **Trigger button** — `getValidationTheme` for the danger theme plus `getValidationIcon` appended to the trigger's `suffix`. Reference: `Select`. Used by `Picker` and `FilterPicker`.
- **Listbox border** — `valid` / `invalid` border on the list container. Reference: `ListBox`. Used by `FilterListBox`. `ListBox` items additionally map the state onto an item theme via `getValidationTheme(…, { includeValid: true })`.
- **Control fill and border** — `getValidationMods` on the control element with matching `fill` / `border` / `color` entries. Reference: `Checkbox`. Used by `Switch` and `Radio`. `CheckboxGroup` and `RadioGroup` own no chrome of their own; they publish the state through `FormScopeMask` and the items render it. Button-shaped radios go through `getValidationTheme('default', …, { includeValid: true })`.
- **Track and thumb fill** — `Slider` and `RangeSlider`. The state is resolved inside `SliderBase`, so it reaches `SliderThumb` / `SliderTrack` through `SliderBaseChildArguments`, not through the outer props.
- **Delegated to inner inputs** — `TextInputMapper` forwards `isInvalid` / `isValid` to its `KeyComponent` and `ValueComponent`.

`HueSlider` binds to the form and shows its validation state through the `Slider` it renders.

## 7. DOM conventions

- Set `data-input-type` on the interactive element (`textinput`, `checkbox`, `datetimeinput`, …).
- Default the `qa` prop of the control to the component name: `qa={qa || 'Checkbox'}`.
- Use `ComponentBaseProps` (or `ComponentBasePropsWithoutChildren`) for a field that owns its root, and use `filterComponentBaseProps` for generic DOM forwarding. Keep `className` and `style` for integrations. Declare `theme` or `title` separately when the component gives the prop a defined meaning.
- Keep the kit's `form` (the form controller) out of every React Aria hook that forwards `form` to a native element as a DOM form id: `useTextField`, `useCheckbox` / `useCheckboxGroupItem`, `useSwitch`, `useCheckboxGroup`, `useRadioGroup` (both group hooks hand it to every item, `ColorSwatchGroup` included) and `useSelect` (for `HiddenSelect`). The date and time field hooks forward it too, to hidden inputs the kit does not render today, and `useSliderThumb` forwards its own `form` to the range input the kit does render: the instance stays off it only because `Slider` and `RangeSlider` build each `SliderThumb` from an explicit prop list without `form`. Destructure `form` out of the props the hook receives, or pass `form: undefined`. Otherwise the controller renders as `form="[object Object]"`, which detaches the input from its `<form>`, so Enter no longer submits it. `explicit-form-prop.test.tsx` checks every form-attachable input for a leaked `form` attribute, and `field-accessibility.test.tsx` checks that a screen reader hears each one's description and error and that `aria-label` alone names it. Both run over `FORM_ATTACHABLE_INPUTS` in `src/test/form-attachable-inputs.tsx`: add new inputs there, and a separate case for controls that only mount in a popover. React Aria before 3.48 also had a `FocusScope` failure for a lone unchecked radio in a dialog form; the upgraded dependency includes that upstream fix.
- Take the control's styles from `splitFieldLayout` (§3), not `extractStyles`.
- With `autoFocus`, also set `data-autofocus` on the element that takes focus, or on a wrapper whose first tabbable element does, and only then, so a consumer's own mark survives. This holds for actions (`useAction`) and `CommandMenu` too. A `hideOnClose` dialog mounts its content once, hidden, and focuses the last marked element on every open; `DialogContainer.test.tsx` covers each kind of marked control.

## 8. Deliverables per input component

Every input component ships:

- `ComponentName.tsx` — implementation following the rules above
- an export of `ComponentName.tsx` in `src/index.ts` (an `index.ts` in the folder only to assemble a compound or group several public files)
- `ComponentName.stories.tsx` — shared argTypes from `src/stories/form-field-args.ts` (use `VALIDATION_ARGS` rather than re-declaring `isInvalid` / `isValid`); size the whole field with style props (`width`) in meta args, and the control alone with `controlWidth`; existing `fieldStyles` sizing still works; export a single `Validation` story rendering the valid and invalid case together (see [storybook.md](storybook.md))
- `ComponentName.docs.mdx` — links `Supports all [Field properties](/docs/getting-started-field-properties--docs)` instead of duplicating field props (see [documentation.md](documentation.md))
- an entry in `FIELD_INPUTS` (`src/test/form-attachable-inputs.tsx`): the element, two values, how the shown value is read and one way a user changes it. The specs that hold for every field run over this list, and `src/components/field-promises.test.tsx` fails for a component that calls `useFieldProps` or `wrapWithField` without an entry
- `ComponentName.test.tsx` — uses `renderWithForm` for form integration and `renderWithRoot` otherwise (see [tests.md](tests.md))

After changing an input component's API, run `pnpm audit-docs --component=ComponentName`.

## Typed field descriptors

`field={form.field(path, options)}` carries controller/path/options into the shared hook, including nested tuple paths. Construction is pure; registration stays in the commit effect. `useFieldProps` resolves descriptor identity/options and strips `field`, `deps`, and `dependsOn` before DOM forwarding. Its return type omits them too, and drops the controller from `form`'s type, since the controller is stripped as well: a `form` declared as `FormController<…>` comes back `undefined`. `FieldBaseProps` types `form` as `FormController<any>`, so its result's `form` is `undefined` too. A custom control that needs the controller reads it from its own props, and declares `form?: FormController<Model>` in an interface that extends `FieldBaseProps` when it wants typed commands (`typecheck/consumer/use-field-props-result.test-d.tsx`). Keep the base value API correct (booleans for toggles, numbers for numeric controls, selection keys for selectors). The descriptor generic, like `FieldBaseProps<Value>`, describes accepted model values, not only emitted changes: include `null | undefined` when the binding handles missing values. Normalize only for display; never write the fallback into the form on mount. Add nullable-model consumer fixtures (`typecheck/consumer/form-nullable.tsx`) and preserve nulls through submission/reset in runtime tests (`src/components/Form/engine/nullable.test.tsx`). Do not add another registration path or read controller getters during render. Existing `name` bindings and rule props keep working.

## Tuple field names

Inputs accept `name={readonlyTuple}` without a descriptor. The shared binding retains the path for store access and converts it to an escaped string for DOM names/ids; do not coerce arrays with `String()` or `.join()` in a component. `useFieldProps` returns a string `name`, including standalone/masked inputs, so custom controls can safely forward resolved props. Native React Aria name types must not narrow public field names back to `string`: omit `name` alongside `form`, or explicitly redeclare the kit's name where the Aria interface is extended directly.
