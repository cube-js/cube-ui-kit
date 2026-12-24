import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { cloneElement } from 'react';

import { act, renderWithForm, renderWithRoot, screen, waitFor } from '../test';
import {
  FIELD_INPUTS,
  FORM_ATTACHABLE_INPUTS,
} from '../test/form-attachable-inputs';

vi.mock('../hooks/use-warn');

/** Components that use the field helpers and are no field of their own. */
const NOT_A_FIELD: Record<string, string> = {
  Radio: 'a member of RadioGroup',
  SliderBase: 'a part of Slider and RangeSlider',
  TextInputBase: 'a part of the text inputs',
};

const SRC = resolve(__dirname, '..');

/** Every component whose source calls a field helper, by its file's name. */
function readFieldComponents() {
  return readdirSync(SRC, { recursive: true, encoding: 'utf8' }).flatMap(
    (file) => {
      const [, name] = file.match(/(?:^|[\\/])([A-Z]\w*)\.tsx$/) ?? [];
      const isField =
        name &&
        /\b(useFieldProps|wrapWithField)\s*[<(]/.test(
          readFileSync(join(SRC, file), 'utf8'),
        );

      return isField ? [name] : [];
    },
  );
}

it('lists every component that calls useFieldProps or wrapWithField', () => {
  const listed = new Set(FIELD_INPUTS.map(([name]) => name.split(' ')[0]));
  const found = readFieldComponents();

  expect(
    found.filter((name) => !listed.has(name) && !(name in NOT_A_FIELD)),
    'These are fields that no shared test covers. Add each to `FIELD_INPUTS` in src/test/form-attachable-inputs.tsx, or to `NOT_A_FIELD` in this file with the reason why it is no field',
  ).toEqual([]);
  expect(
    Object.keys(NOT_A_FIELD).filter((name) => !found.includes(name)),
    'These no longer call a field helper. Remove them from `NOT_A_FIELD`',
  ).toEqual([]);
});

const bindable = new Set(FORM_ATTACHABLE_INPUTS.map(([name]) => name));

describe.each(FIELD_INPUTS)('<%s />', (name, element, use) => {
  // `qa` marks the control. The rest is on it too or on the root around it, as
  // in a `Picker`, whose `className` is on the wrapper of its trigger.
  it.each([
    ['with a label', {}],
    ['bare', { isBare: true, label: undefined, 'aria-label': 'Field' }],
  ])("takes the caller's base props %s", (_, props) => {
    renderWithRoot(
      cloneElement(element, {
        ...props,
        qa: 'custom',
        qaVal: 'example',
        className: 'custom-control',
        style: { outline: '1px solid red' },
        tokens: { '$custom-token': '7px' },
        mods: { custom: true },
        // Neither is a base prop, so neither reaches the DOM.
        element: 'CustomControl',
        title: 'Native title override',
      }),
    );

    const control = screen.getByTestId('custom');
    const root = control.closest<HTMLElement>('.custom-control');

    expect(root).toHaveAttribute('data-qaval', 'example');
    expect(root).toHaveStyle({
      outline: '1px solid red',
      '--custom-token': '7px',
    });
    expect(control.closest('[data-custom]')).not.toBeNull();
    expect(root).toContainElement(control.closest('[data-custom]'));

    for (const target of [control, root]) {
      expect(target).not.toHaveAttribute('data-element', 'CustomControl');
      expect(target).not.toHaveAttribute('title');
    }
  });

  it('keeps an edit when it is disabled while focused', async () => {
    const { value, read, edits, defaultProp = 'defaultValue' } = use;
    const [[, edit]] = edits;
    const field = (isDisabled: boolean) => (
      <>
        {cloneElement(element, {
          name: 'field',
          [defaultProp]: value,
          isDisabled,
        })}
        <button>Next</button>
      </>
    );
    const { rerender, formInstance } = renderWithForm(field(false), {
      formProps: { defaultValues: { field: value } },
    });
    const initial = read();

    await edit();
    await waitFor(() => expect(read()).not.toEqual(initial));

    const edited = read();

    // A popover gives the focus back once it has closed.
    await waitFor(() =>
      expect(screen.getByTestId('Field')).toContainElement(
        document.activeElement as HTMLElement,
      ),
    );
    rerender(field(true));
    act(() => screen.getByText('Next').focus());
    expect(read()).toEqual(edited);

    if (bindable.has(name)) {
      expect(formInstance.getValues()).not.toEqual({ field: value });
    }

    rerender(field(false));
    expect(read()).toEqual(edited);
  });
});

// The search fields bind to no form, so no form gives them a `null` or a reset.
it.each(FORM_ATTACHABLE_INPUTS)(
  '<%s /> shows null as empty, and takes its default back on a reset',
  async (_, element, { value, read }) => {
    const field = cloneElement(element, { name: 'field' });
    const { unmount } = renderWithForm(field);
    const empty = read();
    const expectShown = (shown: unknown) =>
      shown === null
        ? expect(read()).toEqual(empty)
        : expect(read()).not.toEqual(empty);

    unmount();

    for (const [initial, next] of [
      [null, value],
      [value, null],
    ]) {
      const { formInstance, unmount } = renderWithForm(field, {
        formProps: { defaultValues: { field: initial } },
      });
      const shown = read();

      expect(formInstance.getValues()).toEqual({ field: initial });
      expectShown(initial);

      await act(async () => formInstance.setValue('field', next));
      expectShown(next);

      await act(async () => formInstance.reset());

      expect(formInstance.getValues()).toEqual({ field: initial });
      expect(read()).toEqual(shown);

      unmount();
    }
  },
);
