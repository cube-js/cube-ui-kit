import { CalendarDate } from '@internationalized/date';

import {
  ColorPicker,
  FileInput,
  FilterListBox,
  FilterPicker,
  HueSlider,
  ListBox,
  MonthPicker,
  Picker,
  QuarterPicker,
  RangeSlider,
  Slider,
  TextInputMapper,
  WeekPicker,
  YearPicker,
} from '../index';
import {
  act,
  fireEvent,
  renderWithForm,
  renderWithRoot,
  screen,
  userEvent,
  waitFor,
} from '../test';

import type { ReactElement } from 'react';

vi.mock('../hooks/use-warn');

type Props = Record<string, unknown>;

interface ReadOnlyCase {
  field: (props: Props) => ReactElement;
  /** The props that seed the value and report its change, outside a form */
  defaultProp: string;
  changeProp: string;
  value: unknown;
  nextValue: unknown;
  /** The value as the field shows it, read from the DOM */
  read: () => unknown;
  /** What a user does to change the value, each on its own */
  edits: [string, () => Promise<unknown>][];
}

const OPTIONS = [
  <ListBox.Item key="apple">Apple</ListBox.Item>,
  <ListBox.Item key="banana">Banana</ListBox.Item>,
];

const FILE = 'C:\\fakepath\\report.csv';
const NEXT_FILE = 'C:\\fakepath\\budget.csv';

const sliders = () => screen.getAllByRole<HTMLInputElement>('slider');
const readSlider = () => sliders().map((slider) => Number(slider.value));

async function editSlider(edit: (slider: HTMLInputElement) => unknown) {
  const slider = sliders()[0];

  act(() => slider.focus());
  expect(slider).toHaveFocus();
  await edit(slider);
}

const SLIDER_EDITS: ReadOnlyCase['edits'] = [
  // An arrow key and a screen reader's swipe both reach React Aria as the
  // native input's `change`.
  [
    'the arrow keys',
    () =>
      editSlider((slider) =>
        fireEvent.change(slider, {
          target: { value: String(Number(slider.value) + 1) },
        }),
      ),
  ],
  ['Home', () => editSlider(() => userEvent.keyboard('{Home}'))],
  ['Page Up', () => editSlider(() => userEvent.keyboard('{PageUp}'))],
];

const readOptions = () =>
  screen
    .getAllByRole('option', { selected: true })
    .map((option) => option.textContent);

const clickOption = (name: string) => () =>
  userEvent.click(screen.getByRole('option', { name }));

const fileInput = () => screen.getByTestId<HTMLInputElement>('FileInput');

const trigger = () => screen.getByTestId('Trigger');

async function pickBanana(open: () => Promise<unknown>) {
  await open();

  const option = screen.queryByRole('option', { name: 'Banana' });

  if (option) await userEvent.click(option);
}

const PICKER_EDITS: ReadOnlyCase['edits'] = [
  ['a press', () => pickBanana(() => userEvent.click(trigger()))],
  ...['{ArrowDown}', '{ArrowUp}', '{Enter}', ' '].map(
    (key): ReadOnlyCase['edits'][number] => [
      `the "${key}" key`,
      () =>
        pickBanana(async () => {
          act(() => trigger().focus());
          expect(trigger()).toHaveFocus();
          await userEvent.keyboard(key);
        }),
    ],
  ),
];

/** Opens a field's dialog, and makes the change in it if there is one. */
async function editInDialog(
  open: () => Promise<unknown>,
  edit: () => Promise<unknown>,
) {
  await open();

  const dialog = screen.queryByRole('dialog');

  if (!dialog) return;

  await waitFor(() => expect(dialog).toContainElement(focused()));
  await edit();
}

const focused = () => document.activeElement as HTMLElement;

/** Tab, since a read-only field keeps its place in the tab order. */
const pressKeyOn = (button: () => HTMLElement, key: string) => async () => {
  await userEvent.tab();
  expect(button()).toHaveFocus();
  await userEvent.keyboard(key);
};

const pickGreen = () =>
  userEvent.click(screen.getByRole('radio', { name: 'Green' }));

const COLOR_PICKER_EDITS: ReadOnlyCase['edits'] = [
  ['a press', () => editInDialog(() => userEvent.click(trigger()), pickGreen)],
  ...['{Enter}', ' '].map((key): ReadOnlyCase['edits'][number] => [
    `the "${key}" key`,
    () => editInDialog(pressKeyOn(trigger, key), pickGreen),
  ]),
];

const calendarButton = () => screen.getByRole('button', { name: /^Calendar/ });
const periodValue = () => screen.getByTestId('PeriodPickerValue');
const pickNextPeriod = () => userEvent.keyboard('{ArrowDown}{Enter}');

const PERIOD_PICKER_EDITS: ReadOnlyCase['edits'] = [
  [
    'a press on the button',
    () => editInDialog(() => userEvent.click(calendarButton()), pickNextPeriod),
  ],
  [
    'a press on the value',
    () => editInDialog(() => userEvent.click(periodValue()), pickNextPeriod),
  ],
  ...['{Enter}', ' ', '{Alt>}{ArrowDown}{/Alt}', '{Alt>}{ArrowUp}{/Alt}'].map(
    (key): ReadOnlyCase['edits'][number] => [
      `the "${key}" key`,
      () => editInDialog(pressKeyOn(calendarButton, key), pickNextPeriod),
    ],
  ),
];

const periodPickerCase = (PeriodField: typeof MonthPicker): ReadOnlyCase => ({
  field: (p) => <PeriodField label="Field" {...p} />,
  defaultProp: 'defaultValue',
  changeProp: 'onChange',
  value: new CalendarDate(2026, 1, 1),
  nextValue: new CalendarDate(2027, 1, 1),
  read: () => periodValue().textContent,
  edits: PERIOD_PICKER_EDITS,
});

const CASES: [string, ReadOnlyCase][] = [
  [
    'Slider',
    {
      field: (p) => <Slider label="Field" {...p} />,
      defaultProp: 'defaultValue',
      changeProp: 'onChange',
      value: 40,
      nextValue: 70,
      read: readSlider,
      edits: SLIDER_EDITS,
    },
  ],
  [
    'RangeSlider',
    {
      field: (p) => <RangeSlider label="Field" {...p} />,
      defaultProp: 'defaultValue',
      changeProp: 'onChange',
      value: [20, 60],
      nextValue: [30, 70],
      read: readSlider,
      edits: SLIDER_EDITS,
    },
  ],
  [
    'HueSlider',
    {
      field: (p) => <HueSlider label="Field" {...p} />,
      defaultProp: 'defaultValue',
      changeProp: 'onChange',
      value: 200,
      nextValue: 300,
      read: readSlider,
      edits: SLIDER_EDITS,
    },
  ],
  [
    'ListBox',
    {
      field: (p) => (
        <ListBox label="Field" {...p}>
          {OPTIONS}
        </ListBox>
      ),
      defaultProp: 'defaultSelectedKey',
      changeProp: 'onSelectionChange',
      value: 'apple',
      nextValue: 'banana',
      read: readOptions,
      edits: [
        ['a press', clickOption('Banana')],
        [
          'the keyboard',
          async () => {
            await userEvent.tab();
            await userEvent.keyboard('{ArrowDown}');
            expect(
              screen.getByRole('option', { name: 'Banana' }),
            ).toHaveFocus();
            await userEvent.keyboard('{Enter}');
          },
        ],
      ],
    },
  ],
  [
    'ListBox, multiple',
    {
      field: (p) => (
        <ListBox
          isCheckable
          showSelectAll
          label="Field"
          selectionMode="multiple"
          {...p}
        >
          {OPTIONS}
        </ListBox>
      ),
      defaultProp: 'defaultSelectedKeys',
      changeProp: 'onSelectionChange',
      value: ['apple'],
      nextValue: ['banana'],
      read: readOptions,
      edits: [
        ['a press', clickOption('Banana')],
        [
          '"Select All"',
          () =>
            userEvent.click(
              screen.getByRole('checkbox', { name: 'Select All' }),
            ),
        ],
        [
          'Space on "Select All"',
          async () => {
            const selectAll = screen.getByRole('checkbox', {
              name: 'Select All',
            });

            act(() => selectAll.focus());
            expect(selectAll).toHaveFocus();
            await userEvent.keyboard(' ');
          },
        ],
        [
          'Ctrl+A',
          async () => {
            act(() => screen.getByRole('option', { name: 'Apple' }).focus());
            await userEvent.keyboard('{Control>}a{/Control}');
          },
        ],
      ],
    },
  ],
  [
    'FilterListBox',
    {
      field: (p) => (
        <FilterListBox label="Field" {...p}>
          {OPTIONS}
        </FilterListBox>
      ),
      defaultProp: 'defaultSelectedKey',
      changeProp: 'onSelectionChange',
      value: 'apple',
      nextValue: 'banana',
      read: readOptions,
      edits: [
        ['a press', clickOption('Banana')],
        [
          'the keyboard',
          async () => {
            await userEvent.click(screen.getByRole('combobox'));
            await userEvent.keyboard('{ArrowDown}{Enter}');
          },
        ],
      ],
    },
  ],
  [
    'FileInput',
    {
      field: (p) => <FileInput label="Field" {...p} />,
      defaultProp: 'defaultValue',
      changeProp: 'onChange',
      value: FILE,
      nextValue: NEXT_FILE,
      read: () => screen.getByText(/\.csv$/).textContent,
      edits: [
        [
          // What the native file dialog does once it opens.
          'the file dialog',
          () => userEvent.upload(fileInput(), new File(['a'], 'new.csv')),
        ],
      ],
    },
  ],
  [
    'Picker',
    {
      field: (p) => (
        <Picker qa="Trigger" label="Field" {...p}>
          {OPTIONS}
        </Picker>
      ),
      defaultProp: 'defaultSelectedKey',
      changeProp: 'onSelectionChange',
      value: 'apple',
      nextValue: 'banana',
      read: () => trigger().textContent,
      edits: PICKER_EDITS,
    },
  ],
  [
    'FilterPicker',
    {
      field: (p) => (
        <FilterPicker qa="Trigger" label="Field" {...p}>
          {OPTIONS}
        </FilterPicker>
      ),
      defaultProp: 'defaultSelectedKey',
      changeProp: 'onSelectionChange',
      value: 'apple',
      nextValue: 'banana',
      read: () => trigger().textContent,
      edits: PICKER_EDITS,
    },
  ],
  [
    'ColorPicker',
    {
      field: (p) => (
        <ColorPicker
          qa="Trigger"
          label="Field"
          swatches={[{ color: '#00ff00', label: 'Green' }]}
          {...p}
        />
      ),
      defaultProp: 'defaultValue',
      changeProp: 'onChange',
      value: '#ff0000',
      nextValue: '#0000ff',
      read: () => trigger().textContent,
      edits: COLOR_PICKER_EDITS,
    },
  ],
  ['WeekPicker', periodPickerCase(WeekPicker)],
  ['MonthPicker', periodPickerCase(MonthPicker)],
  ['QuarterPicker', periodPickerCase(QuarterPicker)],
  ['YearPicker', periodPickerCase(YearPicker)],
  [
    'TextInputMapper',
    {
      field: (p) => <TextInputMapper label="Field" {...p} />,
      defaultProp: 'value',
      changeProp: 'onChange',
      value: { a: '1', b: '2' },
      nextValue: { a: '1' },
      read: () =>
        screen
          .getAllByRole<HTMLInputElement>('textbox')
          .map((input) => input.value),
      edits: [
        [
          'a press on "Remove mapping"',
          () =>
            userEvent.click(
              screen.getAllByRole('button', { name: 'Remove mapping' })[0],
            ),
        ],
        [
          'typing',
          async () => {
            await userEvent.type(
              screen.getAllByRole('textbox', { name: 'Value' })[0],
              '0',
            );
            await userEvent.tab();
          },
        ],
      ],
    },
  ],
];

describe.each(CASES)('read-only <%s />', (_, testCase) => {
  const { field, defaultProp, changeProp, value, nextValue, read, edits } =
    testCase;

  // The editable half proves the edit is a real one, so the read-only half
  // can't pass because the test pressed nothing.
  it.each(edits)(
    'keeps its value on %s, as an editable one does not',
    async (_, edit) => {
      const onChange = vi.fn();
      const props = { [defaultProp]: value, [changeProp]: onChange };

      const editable = renderWithRoot(field(props));

      await edit();
      await waitFor(() => expect(onChange).toHaveBeenCalled());
      editable.unmount();
      onChange.mockClear();

      renderWithRoot(field({ ...props, isReadOnly: true }));

      const shown = read();

      await edit();

      expect(onChange).not.toHaveBeenCalled();
      expect(read()).toEqual(shown);
    },
  );

  it.each(edits)(
    'keeps its value on %s in a read-only Form',
    async (_, edit) => {
      const { formInstance } = renderWithForm(field({ name: 'field' }), {
        formProps: { isReadOnly: true, defaultValues: { field: value } },
      });
      const shown = read();

      await edit();

      expect(formInstance.getValues()).toEqual({ field: value });
      expect(read()).toEqual(shown);
    },
  );

  it('follows its value from the code', async () => {
    const { formInstance } = renderWithForm(field({ name: 'field' }), {
      formProps: { isReadOnly: true, defaultValues: { field: value } },
    });
    const shown = read();

    await act(async () => formInstance.setValue('field', nextValue));

    await waitFor(() => expect(read()).not.toEqual(shown));
  });

  // `false` is the field's own word against the form's. Every edit: a part of
  // the field may read the form's state on its own.
  it.each(edits)(
    'changes on %s when it opts out of a read-only Form',
    async (_, edit) => {
      const { formInstance } = renderWithForm(
        field({ name: 'field', isReadOnly: false }),
        { formProps: { isReadOnly: true, defaultValues: { field: value } } },
      );

      await edit();

      await waitFor(() =>
        expect(formInstance.getValues()).not.toEqual({ field: value }),
      );
    },
  );
});
