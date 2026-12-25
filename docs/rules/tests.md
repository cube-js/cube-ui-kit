# Testing Rules for UI Kit

Test runner: **Vitest** (globals enabled — `vi`, `describe`, `it`, `expect` etc. are available without imports).

> **Before writing a spec, check you actually want one.** A spec is a permanent artefact someone maintains and re-runs. If the question is "what does this render / what CSS does this produce / what does this token resolve to", that is a _look_, not a test — run [`pnpm probe`](probe.md) and read the answer. Writing a spec to run once and delete is the habit the probe exists to replace.

## Setup

- Place test files next to components with `.test.tsx` extension
- `vi.mock('../../hooks/use-warn')` silences every `useWarn` warning in the file, past the console guard. Use it only where the file's subject is not those warnings; otherwise stub and assert ([Console Output](#console-output))
- Define test data at the top of `describe` blocks
- A jsdom test may take 15 s (`testTimeout` in `vitest.config.ts`), which leaves room for a busy machine. Give a test its own limit only when it needs more. One that takes seconds alone should do less work first. A `waitFor` or `findBy*` gives up after 10 s (`asyncUtilTimeout` in both setups), in the browser specs too: at 15 s, the test's own timeout came first and never said what it waited for. So `Test timed out` with no other error means the test ran too long, or waited in something without a limit

## Console Output

A green `pnpm test`, `pnpm test:browser` or `pnpm test:package` prints no warnings or errors: `src/test/console-guard.ts`, loaded first by each, fails a test that writes to `console.warn` or `console.error`, and lists the messages with where they came from. React's `act()` warnings are no exception: see [act()](#act). jsdom's own errors ("Not implemented: …") go through `console.error` too. Fix the cause first. Most warnings are fixtures that misuse an API: name the dialog (`aria-label` or a `Title`), label the field, give an item with non-text children a `textValue`, start a field controlled rather than switching it mid-test. A test that triggers a warning on purpose stubs it and asserts it, then restores it:

```tsx
const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

render(<InfoBadge label="Docs" tooltip="Where it runs." />);

expect(warn).toHaveBeenCalledWith('CubeUIKit:', expect.stringContaining('deprecated'));
warn.mockRestore();
```

UI Kit's `warn()` and `useWarn` pass `'CubeUIKit:'` as a separate first argument, as above; a direct `console.warn` (DialogTrigger, TooltipTrigger, Checkbox, the palette) passes one string. A keyed `useWarn` warning prints once per spec file, so assert it only in the test where it first fires and just stub it elsewhere. Assert before `mockRestore()`: restoring also clears the recorded calls. A warning printed while the tree unmounts arrives after the test body, so stub it in the test and assert it in `onTestFinished`.

`src/test/setup.ts` drops only what no spec can fix: jsdom's pseudo-element notice and tasty's rejected `@container` rules. `teardown()` from `src/test/teardown.ts`, which both setups run after each test, drops DialogTrigger's "unmounted while open" while it unmounts everything: call it, not `cleanup()`, to tear down mid-test. `pnpm probe` and `pnpm probe:browser` leave the guard out, so a probe shows a snippet's warnings instead of failing.

## Render Functions

**Choose based on component requirements:**

- `render()` - Simple components (Button, Text, standalone UI elements)
- `renderWithRoot()` - Components using overlays, popovers, portals, modals, or complex interactions (Select, ComboBox, Menu, Dialog, etc.)
- `renderWithForm()` - Form-integrated components (returns `{ formInstance, ...renderResult }`)

Note: Root provides Tasty batching, i18n, modal, portal, event-bus, notification and alert-dialog providers. Most interactive components need it, but simple presentational components don't.

## User Interactions

**Always use `userEvent` for interactions:**

- `await userEvent.click(element)`
- `await userEvent.type(input, 'text')`
- `await userEvent.clear(input)`
- `await userEvent.keyboard('{Enter}')` / `'{Escape}'` / `'{ArrowDown}'` / `'{Home}'` / etc.
- `await userEvent.tab()`

**Focus management:**

```tsx
act(() => element.focus());
```

## act()

React's `act()` warnings fail the test like any other warning:

- **"An update to … was not wrapped in act(...)"**: test code changed state outside `act()`. Wrap the call that changes it, as `act(() => element.focus())`, not the whole test.
- **The same warning from a timer**, such as an overlay's transition during a bare `setTimeout` sleep: wait for the end state instead, as `waitFor(() => expect(popover).toHaveAttribute('data-entered'))` or the overlay's unmount. Run a sleep that has to stay as `await act(() => wait(ms))`, with `wait` from `src/test`. Before a check that something did not happen, first wait for the state it follows (the exit finished, the overlay unmounted, and for focus one frame more, where React Aria restores it): a check that runs earlier passes either way. To check that an overlay is still open, let a close render (`await act(() => wait(50))`), then read its trigger's `aria-expanded`. Its content can't tell: a closed overlay keeps it mounted through its exit. With no trigger that has `aria-expanded` (a modal, a context menu), read the overlay's `data-entered` once it has entered, and query the overlay again after the wait, as `useContextMenu`'s close unmounts it. It misses a close that lands during the wait: `act()` holds that render to its end, and `data-entered` clears two frames later.
- **"The current testing environment is not configured to support act(...)"**: an `act()` scope holds a Testing Library helper. `userEvent` and `fireEvent` run each event in `act()`, and `userEvent`, `waitFor` and `findBy*` turn the act environment off while they wait, so call them bare: `await userEvent.click(button)`, never inside `await act(async () => { … })`.
- Import `act` from `src/test`. It is Testing Library's, but keeps the act environment on until an awaited synchronous callback has settled (`src/test/act.ts`): Testing Library's own turns it off as soon as such a callback returns, while React flushes the rest a task later, and React's `act` from `react` never turns it on. That matters in the browser project. In jsdom the environment stays on, so the older specs that import Testing Library's work the same.

In the browser project the act environment is off outside `act()` (`src/test/setup.browser.ts`). There, React's work runs on real input, frames, observers and timers, not inside `act()`: a spec waits for what they change with `waitFor` or `vi.waitFor`.

## Async Testing

Use `waitFor()` for async state changes:

```tsx
await userEvent.click(button);

await waitFor(() => {
  expect(element).toBeInTheDocument();
});
```

Wait for removal: `await waitForElementToBeRemoved(() => queryByRole('dialog'))`

## Common Patterns

### Basic Rendering & User Interactions

```tsx
it('should handle button press', async () => {
  const onPress = vi.fn();
  const { getByRole } = render(<Button onPress={onPress}>Label</Button>);

  await userEvent.click(getByRole('button'));

  expect(onPress).toHaveBeenCalled();
});
```

### Popover/Overlay State

```tsx
it('should open and close popover', async () => {
  const { getByRole, queryByRole } = renderWithRoot(<Select label="test">...</Select>);

  expect(queryByRole('listbox')).not.toBeInTheDocument();

  await userEvent.click(getByRole('button'));
  await waitFor(() => expect(queryByRole('listbox')).toBeInTheDocument());

  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(queryByRole('listbox')).not.toBeInTheDocument());
});
```

While a modal, fullscreen or tray `Dialog` is open, the page behind it is `aria-hidden`, so role queries do not find it. `{ hidden: true }` finds those elements, but an element hidden itself has no accessible name, so query the page behind an open modal by text or `qa`. Lists, popovers and tooltips opened from the dialog stay visible to role queries.

### Form Integration

```tsx
// renderWithForm wraps the input in a <Form> with Form.useController();
// formInstance is that controller.
it('should integrate with Form', async () => {
  const { getByRole, formInstance } = renderWithForm(
    <TextInput name="test" label="test" />
  );

  await userEvent.type(getByRole('textbox'), 'Hello');
  expect(formInstance.getValue('test')).toBe('Hello');
});

// Seed values through the controller's defaults.
it('should show the default value', () => {
  const { getByRole } = renderWithForm(<TextInput name="test" label="test" />, {
    formProps: { defaultValues: { test: 'Hi' } },
  });

  expect(getByRole('textbox')).toHaveValue('Hi');
});
```

### Props & State Changes (Rerender)

```tsx
it('should respect state props', async () => {
  const { getByRole, rerender } = renderWithRoot(<Component isDisabled />);

  expect(getByRole('button')).toBeDisabled();

  rerender(<Component isReadOnly />);
  expect(getByRole('button')).toHaveAttribute('readonly');
});
```

### Keyboard Navigation

```tsx
it('should handle keyboard navigation', async () => {
  const { getByRole } = renderWithRoot(<ComboBox label="test">...</ComboBox>);
  const input = getByRole('combobox');

  act(() => input.focus());
  await userEvent.keyboard('{ArrowDown}');

  await waitFor(() => expect(input).toHaveAttribute('aria-expanded', 'true'));
});
```

### Filtering/Search

```tsx
it('should filter options', async () => {
  const { getByRole, getAllByRole } = renderWithRoot(<ComboBox label="test">{items}</ComboBox>);

  await userEvent.type(getByRole('combobox'), 'red');

  await waitFor(() => {
    expect(getAllByRole('option')).toHaveLength(2);
  });
});
```

### Validation

```tsx
it('should display validation errors', async () => {
  const { getByRole, getByText } = renderWithForm(
    <TextInput name="test" label="test" rules={[{ required: true, message: 'Required' }]} />
  );

  await userEvent.type(getByRole('textbox'), 'a');
  await userEvent.clear(getByRole('textbox'));
  await userEvent.tab();

  await waitFor(() => expect(getByText('Required')).toBeInTheDocument());
});
```

### Parameterized Tests

```tsx
it.each([
  ['aria-label', { 'aria-label': 'test' }],
  ['label', { label: 'test' }],
])('should not warn if %s is provided', (_, props) => {
  const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  render(<Button {...props} />);
  expect(spy).not.toHaveBeenCalled();
  spy.mockRestore();
});
```

### Screen Reader

When what the user _hears_ is the behavior under test — an announcement, a description, reading order, focus moving into a dialog — assert it with the virtual screen reader. Import from `src/test/screen-reader.ts` by path, and never start the package's `virtual` singleton yourself:

```tsx
import { startScreenReader } from '../../test/screen-reader';

const reader = await startScreenReader();

await reader.press('Tab');
await reader.press('Enter');
await waitFor(async () =>
  expect(await reader.lastSpokenPhrase()).toBe('dialog, Rename file'),
);
```

`readWithScreenReader()` returns a top-to-bottom reading instead. Recipes and the simulator's blind spots: [screen-reader.md](screen-reader.md).

## Query Selectors Priority

1. `getByRole()` - most accessible
2. `getByLabelText()` - form fields
3. `getByTestId()` - QA attributes (`qa` prop)
4. `getByText()` - text content

Use `query*` when checking non-existence, `getAll*` for multiple elements.

## Common Matchers

- `toBeInTheDocument()`, `toHaveTextContent()`, `toHaveAttribute()`, `toHaveValue()`
- `toBeDisabled()`, `toBeChecked()`
- `toHaveBeenCalled()`, `toHaveBeenCalledWith()`, `toHaveBeenCalledTimes()`

## Best Practices

### Do

- ✅ Test user-facing behavior, not implementation
- ✅ Use semantic queries (`getByRole`)
- ✅ Wait for async changes with `waitFor()`
- ✅ Test accessibility (ARIA, keyboard navigation)
- ✅ Test form integration when supported
- ✅ Use descriptive test names

### Don't

- ❌ Don't test implementation details
- ❌ Don't wrap Testing Library helpers in `act()`: they handle it ([act()](#act))
- ❌ Don't query by class names when semantic queries work
- ❌ Don't add specs just to inspect `styles` or simple layout props; use the probe. A layout or consumer-customization regression does need a behavior check, using a browser only when jsdom cannot observe the failure.
- ❌ Don't leave a warning printing: fix it, or stub and assert it ([Console Output](#console-output))

## Debugging

- `screen.debug()` - print DOM
- `waitFor(() => {...}, { timeout: 5000 })` - custom timeout

## React 19 and compiled behavior

Follow the [React Compiler rules](react-compiler.md). Run affected behavior in source and release-compiled modes: `pnpm test` runs source, `pnpm test:compiled` compiled. `pnpm test:browser` runs compiled only, as CI does; `UIKIT_REACT_COMPILER=off pnpm test:browser` runs it uncompiled, to compare when a browser failure looks compiler-specific. Preserve Strict Mode, hydration, observer/ref cleanup, accessibility, and frozen Form contracts. Callback migrations check current committed data, resource configuration and cleanup, and retained identity only where that is a real contract. Built/packed consumer fixtures cover public declarations and native runtime imports. Whole-library Hooks diagnostics and Compiler coverage must not regress; a baseline update is not a fix for a failing gate.

For trusted CDP pointer input in browser specs, translate iframe coordinates using its bounding rectangle and `offsetWidth`/`offsetHeight` scale, including scaled border offsets. Vitest can scale its test iframe; adding only its left/top offsets can send whitespace clicks outside the rendered row. For touch, import the helpers in `src/test/touch.ts` (`useTouchEmulation`, `tapAt`, `centerOf`, `touchHold`) by path, not through `src/test/index.ts`, which jsdom specs load; they do that translation. Turn touch emulation on only through `useTouchEmulation()`: Chromium keeps `hover: none` on the page after it is turned off, so `vitest.browser.config.ts` runs every spec that calls it after the others, and a spec that turns it on another way leaks a touch screen into the specs after it. For a pointer drag, import `src/test/drag.ts` (`dragDataTransfer`, `fireDragEvent`) by path too: outside a real drag Chromium ignores React Aria's `effectAllowed` and `dropEffect` writes on a bare `DataTransfer`, so the drag stops once React Aria has written its payload.

**A new overlay gets an entry in `overlayCases`** (`src/test/overlays.tsx`): `src/components/overlays.browser.test.tsx` then checks in it what every overlay promises, which is focus as it opens, Escape, opening again while it closes, Tab, a press outside and a phone's height. A step it doesn't have is skipped with the reason, in the entry.

Name a browser spec `*.webkit.browser.test.tsx` only for behavior that differs in WebKit, such as which events a link reads its modifier keys from: `vitest.browser.config.ts` runs it in WebKit as well as Chromium, and CI runs it in WebKit on the first shard. To check where a link opened, point it at a `/__menu-link-test/` path and read `/__menu-link-test/requests`: each load is listed with its `dest`, `document` for a new tab and `iframe` for a load in the test's own frame.

jsdom's user agent counts as WebKit, so a jsdom spec that activates a link item with a modifier key reaches `window.open`, which jsdom doesn't implement: stub it.
