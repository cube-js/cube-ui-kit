import { cloneElement, ReactElement } from 'react';

import {
  act,
  fireEvent,
  renderWithRoot,
  screen,
  userEvent,
  waitFor,
} from '../test';

import { Button } from './Button/Button';
import { ColorInput } from './ColorInput/ColorInput';
import { ComboBox } from './ComboBox/ComboBox';
import { CommandTextArea } from './CommandTextArea/CommandTextArea';
import { Content } from './Content/Content';
import { DateInput } from './DatePicker/DateInput';
import { DatePicker } from './DatePicker/DatePicker';
import { DateRangePicker } from './DatePicker/DateRangePicker';
import { DateRangeSeparatedPicker } from './DatePicker/DateRangeSeparatedPicker';
import { MonthPicker } from './DatePicker/MonthPicker';
import { TimeInput } from './DatePicker/TimeInput';
import { Dialog } from './Dialog/Dialog';
import { DialogTrigger } from './Dialog/DialogTrigger';
import { NumberInput } from './NumberInput/NumberInput';
import { PasswordInput } from './PasswordInput/PasswordInput';
import { SearchComboBox } from './SearchComboBox/SearchComboBox';
import { SearchInput } from './SearchInput/SearchInput';
import { TagInput } from './TagInput/TagInput';
import { TextArea } from './TextArea/TextArea';
import { TextInput } from './TextInput/TextInput';

import type { KeyboardEvent } from '@react-types/shared';

vi.mock('../hooks/use-warn');

/**
 * One rule for every field a user types into: `Escape` and `Tab` go on to the
 * overlay around the field — a Dialog closes on `Escape`, its focus scope
 * moves focus on `Tab` — unless the field acts on the key or the caller's
 * `onKeyDown` prevents it. A prevented one stops at the input. Each field is
 * idle here: empty, with no list open, so it has nothing to act on.
 */
const FIELDS: [string, ReactElement<any>][] = [
  ['TextInput', <TextInput label="Field" />],
  ['TextArea', <TextArea label="Field" />],
  ['PasswordInput', <PasswordInput label="Field" />],
  ['NumberInput', <NumberInput label="Field" />],
  [
    'ComboBox',
    <ComboBox label="Field">
      <ComboBox.Item key="one">One</ComboBox.Item>
    </ComboBox>,
  ],
  [
    'SearchComboBox',
    <SearchComboBox label="Field">
      <SearchComboBox.Item key="one">One</SearchComboBox.Item>
    </SearchComboBox>,
  ],
  ['TagInput', <TagInput label="Field" />],
  ['CommandTextArea', <CommandTextArea label="Field" />],
  ['SearchInput', <SearchInput label="Field" />],
  ['DateInput', <DateInput label="Field" />],
  ['TimeInput', <TimeInput label="Field" />],
  ['DatePicker', <DatePicker label="Field" />],
  ['DateRangePicker', <DateRangePicker label="Field" />],
  ['DateRangeSeparatedPicker', <DateRangeSeparatedPicker label="Field" />],
  // Picked, not typed, but its trigger takes a caller's `onKeyDown` the same
  // way, through React Aria's date picker.
  ['MonthPicker', <MonthPicker label="Field" />],
];

// No `onKeyDown` of its own to hand the key to.
const FIELDS_WITHOUT_KEY_HANDLER: [string, ReactElement<any>][] = [
  ['ColorInput', <ColorInput label="Field" />],
];

// Where a key starts: the input, a date field's first segment, or the
// trigger inside a picker's group, which a Dialog's close button is not.
function fieldControl(root: Element) {
  return (root.querySelector<HTMLElement>(
    'input, textarea, [role="spinbutton"]',
  ) ?? root.querySelector<HTMLElement>('[role="group"] button'))!;
}

// `fireEvent`, not `userEvent`: user-event moves focus itself on an
// unprevented `Tab`, which would hide whether the key ever left the field.
function pressInField(
  field: ReactElement<any>,
  key: string,
  init: KeyboardEventInit = {},
) {
  const onParentKeyDown = vi.fn();
  const { container } = renderWithRoot(
    <div onKeyDown={(e) => onParentKeyDown(e.key)}>{field}</div>,
  );

  fireEvent.keyDown(fieldControl(container), {
    key,
    ...init,
  });

  return onParentKeyDown.mock.calls.length > 0;
}

describe.each(['Escape', 'Tab'])('%s from an idle field', (key) => {
  describe.each(FIELDS)('%s', (_, field) => {
    it('reaches ancestors without a handler', () => {
      expect(pressInField(field, key)).toBe(true);
    });

    it('reaches ancestors when the handler leaves it', () => {
      const onKeyDown = vi.fn();

      expect(pressInField(cloneElement(field, { onKeyDown }), key)).toBe(true);
      expect(onKeyDown).toHaveBeenCalledTimes(1);
    });

    it('stops at the input when the handler prevents it', () => {
      const onKeyDown = vi.fn((e) => e.preventDefault());

      expect(pressInField(cloneElement(field, { onKeyDown }), key)).toBe(false);
      expect(onKeyDown).toHaveBeenCalledTimes(1);
    });

    it('stops at the input when the handler prevents and continues it', () => {
      // TagInput and CommandTextArea hand over a plain React event.
      const onKeyDown = vi.fn((e) => {
        e.continuePropagation?.();
        e.preventDefault();
      });

      expect(pressInField(cloneElement(field, { onKeyDown }), key)).toBe(false);
    });

    it('reaches ancestors when it ends an IME composition', () => {
      // Safari fires that key with `isComposing` false, so it travels on as
      // any other key does; an open overlay holds the Escape one itself.
      const onKeyDown = vi.fn();

      expect(
        pressInField(cloneElement(field, { onKeyDown }), key, {
          keyCode: 229,
        }),
      ).toBe(true);
    });
  });

  it.each(FIELDS_WITHOUT_KEY_HANDLER)('%s reaches ancestors', (_, field) => {
    expect(pressInField(field, key)).toBe(true);
  });
});

async function renderInDialog(field: ReactElement<any>) {
  const onOpenChange = vi.fn();

  renderWithRoot(
    <DialogTrigger type="modal" onOpenChange={onOpenChange}>
      <Button>Edit</Button>
      <Dialog aria-label="Edit">
        <Content>
          {field}
          <Button>Next</Button>
        </Content>
      </Dialog>
    </DialogTrigger>,
  );

  await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
  await waitFor(() => expect(screen.getByRole('dialog')).toBeVisible());

  return onOpenChange;
}

describe.each(FIELDS)('%s in a modal dialog', (name, field) => {
  async function openDialog(prevents: boolean) {
    const onKeyDown = (e: KeyboardEvent) => {
      if (prevents) e.preventDefault();
    };
    const onOpenChange = await renderInDialog(
      cloneElement(field, { onKeyDown }),
    );

    const input = fieldControl(screen.getByRole('dialog'));
    act(() => input.focus());

    return { input, onOpenChange };
  }

  it.each([false, true])(
    'closes on Escape unless the handler prevents it: %s',
    async (prevents) => {
      if (name === 'NumberInput' && !prevents) {
        // React Aria's number field commits on blur with `flushSync`, and
        // jsdom blurs the focused input while React removes the dialog.
        const error = vi.spyOn(console, 'error').mockImplementation(() => {});

        onTestFinished(() => {
          expect(error).toHaveBeenCalledWith(
            expect.stringContaining('flushSync was called from inside'),
          );
          error.mockRestore();
        });
      }

      const { input, onOpenChange } = await openDialog(prevents);

      fireEvent.keyDown(input, { key: 'Escape' });

      // The overlay closes from the keydown itself; the dialog element only
      // lingers through its exit transition.
      expect(onOpenChange.mock.calls).toEqual(
        prevents ? [[true]] : [[true], [false]],
      );
    },
  );

  it('stays open on the Escape that ends an IME composition in Safari', async () => {
    const { input, onOpenChange } = await openDialog(false);

    // Safari sends it once the composition has ended: `isComposing` false,
    // and only the composition key code. It cancels the composition, not the
    // dialog.
    fireEvent.keyDown(input, { key: 'Escape', keyCode: 229 });

    expect(onOpenChange.mock.calls).toEqual([[true]]);
  });

  it.each([false, true])(
    'moves focus on Tab unless the handler prevents it: %s',
    async (prevents) => {
      const { input } = await openDialog(prevents);

      // The dialog's focus scope moves focus itself on a `Tab` it receives,
      // whether or not it was prevented.
      fireEvent.keyDown(input, { key: 'Tab' });

      if (prevents) {
        expect(input).toHaveFocus();
      } else {
        expect(input).not.toHaveFocus();
        expect(screen.getByRole('dialog')).toContainElement(
          document.activeElement as HTMLElement,
        );
      }
    },
  );
});

// A field acting on the key with its list open: the key does that job and
// stays, so the dialog around the field stays open with focus inside.
describe('a field acting on the key in a modal dialog', () => {
  const COMMANDS = (
    <CommandTextArea label="Field">
      <CommandTextArea.Item key="/one" textValue="/one">
        /one
      </CommandTextArea.Item>
    </CommandTextArea>
  );

  it.each([
    [
      'SearchComboBox',
      <SearchComboBox label="Field">
        <SearchComboBox.Item key="one">One</SearchComboBox.Item>
      </SearchComboBox>,
      'O',
    ],
    [
      'TagInput',
      <TagInput label="Field">
        <TagInput.Item key="one">One</TagInput.Item>
      </TagInput>,
      'O',
    ],
    ['CommandTextArea', COMMANDS, '/o'],
  ] as const)(
    '%s closes its list on Escape and keeps the dialog open',
    async (_, field, text) => {
      const onOpenChange = await renderInDialog(field);
      const input = screen.getByRole('combobox');

      await userEvent.type(input, text);
      await waitFor(() =>
        expect(input).toHaveAttribute('aria-expanded', 'true'),
      );

      await userEvent.keyboard('{Escape}');

      await waitFor(() =>
        expect(input).toHaveAttribute('aria-expanded', 'false'),
      );
      expect(onOpenChange.mock.calls).toEqual([[true]]);
    },
  );

  it('CommandTextArea keeps focus when Tab inserts an option', async () => {
    await renderInDialog(COMMANDS);
    const input = screen.getByRole<HTMLTextAreaElement>('combobox', {
      name: 'Field',
    });

    await userEvent.type(input, '/o');
    await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant'));

    // Inserting focuses the field again, so focus that went to the dialog's
    // next control would still end here: watch it leave instead.
    const onBlur = vi.fn();
    input.addEventListener('blur', onBlur);

    await userEvent.keyboard('{Tab}');

    await waitFor(() => expect(input.value).toBe('/one '));
    expect(onBlur).not.toHaveBeenCalled();
  });
});
