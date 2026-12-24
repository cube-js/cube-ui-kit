/**
 * Every field, with what a test needs to use it. Specs that must hold for every
 * field run over this list, so a new field belongs here, as one entry;
 * `src/components/field-promises.test.tsx` fails until it has one. Only a field
 * built from another field, as `HueSlider` is, can be missed there.
 */
import { CalendarDate, Time } from '@internationalized/date';
import { ReactElement } from 'react';

import {
  Checkbox,
  CheckboxGroup,
  ColorInput,
  ColorPicker,
  ColorSwatchGroup,
  ComboBox,
  CommandTextArea,
  DateInput,
  DatePicker,
  DateRangePicker,
  DateRangeSeparatedPicker,
  FileInput,
  FilterListBox,
  FilterPicker,
  HueSlider,
  ListBox,
  MonthPicker,
  NumberInput,
  PasswordInput,
  PeriodPicker,
  Picker,
  QuarterPicker,
  Radio,
  RadioGroup,
  RangeSlider,
  SearchComboBox,
  SearchInput,
  Select,
  Slider,
  Switch,
  TagInput,
  TextArea,
  TextInput,
  TextInputMapper,
  TimeInput,
  ToggleGroup,
  WeekPicker,
  YearPicker,
} from '../index';

import { act, fireEvent, screen, userEvent, waitFor, within } from './index';

type Edit = [name: string, edit: () => Promise<unknown>];

/** How a test, and a user, works with a field. */
export interface FieldUse {
  /** A value that shows differently from an empty field */
  value: unknown;
  /** Another one, that shows differently from `value` */
  nextValue: unknown;
  /** The props that seed the value and report its change, outside a form */
  defaultProp?: string;
  changeProp?: string;
  /** The value as the field shows it, read from the DOM */
  read: () => unknown;
  /**
   * What a user does to change `value`, each on its own. The first one leaves
   * the focus in the field.
   */
  edits: [Edit, ...Edit[]];
}

export type FieldInput = [
  name: string,
  element: ReactElement<any>,
  use: FieldUse,
];

const pressKeys = async (element: HTMLElement, keys: string) => {
  act(() => element.focus());
  expect(element).toHaveFocus();
  await userEvent.keyboard(keys);
};

/* Text */

const field = () => screen.getByTestId('Field');
const input = () =>
  field().querySelector<HTMLInputElement>(
    'input:not([type="hidden"]), textarea',
  )!;

/** Types over the whole text. */
const retype = (keys: string) => () =>
  userEvent.type(input(), keys, {
    initialSelectionStart: 0,
    initialSelectionEnd: input().value.length,
  });

const TEXT: FieldUse = {
  value: 'one',
  nextValue: 'two',
  read: () => input().value,
  edits: [['typing', () => userEvent.type(input(), 'x')]],
};

/* Options, radios and checkboxes */

const OPTIONS = [
  <ListBox.Item key="one">One</ListBox.Item>,
  <ListBox.Item key="two">Two</ListBox.Item>,
];

const SELECTION = {
  value: 'one',
  nextValue: 'two',
  defaultProp: 'defaultSelectedKey',
  changeProp: 'onSelectionChange',
};

const MULTIPLE_SELECTION = {
  value: ['one'],
  nextValue: ['two'],
  defaultProp: 'defaultSelectedKeys',
  changeProp: 'onSelectionChange',
};

const press = (role: string, name: string) => () =>
  userEvent.click(screen.getByRole(role, { name }));

const readOptions = () =>
  screen
    .queryAllByRole('option', { selected: true })
    .map((option) => option.textContent);

/** The checked checkboxes, radios or switches, by their place in the field. */
const readChecked = () =>
  Array.from(field().querySelectorAll('input'), (input) => input.checked);

/* Fields that open a popover from a button */

// The page behind an open popover is hidden from the role queries.
const trigger = () => within(field()).getByRole('button', { hidden: true });
const readTrigger = () => trigger().textContent;

async function pickTwo(open: () => Promise<unknown>) {
  await open();

  const option = screen.queryByRole('option', { name: 'Two' });

  if (option) await userEvent.click(option);
}

const PICKER: FieldUse = {
  ...SELECTION,
  read: readTrigger,
  edits: [
    ['a press', () => pickTwo(() => userEvent.click(trigger()))],
    ...['{ArrowDown}', '{ArrowUp}', '{Enter}', ' '].map((key): Edit => [
      `the "${key}" key`,
      () => pickTwo(() => pressKeys(trigger(), key)),
    ]),
  ],
};

/** Opens a field's dialog, and makes the change in it if there is one. */
async function editInDialog(
  open: () => Promise<unknown>,
  edit: () => Promise<unknown>,
) {
  await open();

  const dialog = screen.queryByRole('dialog');

  if (!dialog) return;

  await waitFor(() =>
    expect(dialog).toContainElement(document.activeElement as HTMLElement),
  );
  await edit();
}

/** Tab, since a read-only field keeps its place in the tab order. */
const tabTo = (button: () => HTMLElement, key: string) => async () => {
  await userEvent.tab();
  expect(button()).toHaveFocus();
  await userEvent.keyboard(key);
};

const pickGreen = press('radio', 'Green');

/** Escape gives the focus back to the field. */
async function pickGreenAndClose() {
  await pickGreen();
  await userEvent.keyboard('{Escape}');
}

const COLOR_PICKER: FieldUse = {
  value: '#ff0000',
  nextValue: '#0000ff',
  read: readTrigger,
  edits: [
    [
      'a press',
      () => editInDialog(() => userEvent.click(trigger()), pickGreenAndClose),
    ],
    ...['{Enter}', ' '].map((key): Edit => [
      `the "${key}" key`,
      () => editInDialog(tabTo(trigger, key), pickGreenAndClose),
    ]),
  ],
};

const calendarButton = () => screen.getByRole('button', { name: /^Calendar/ });
const periodValue = () => screen.getByTestId('PeriodPickerValue');
const pickNextPeriod = () => userEvent.keyboard('{ArrowDown}{Enter}');

const PERIOD_PICKER: FieldUse = {
  value: new CalendarDate(2026, 1, 1),
  nextValue: new CalendarDate(2027, 1, 1),
  read: () => periodValue().textContent,
  edits: [
    [
      'a press on the button',
      () =>
        editInDialog(() => userEvent.click(calendarButton()), pickNextPeriod),
    ],
    [
      'a press on the value',
      () => editInDialog(() => userEvent.click(periodValue()), pickNextPeriod),
    ],
    ...['{Enter}', ' ', '{Alt>}{ArrowDown}{/Alt}', '{Alt>}{ArrowUp}{/Alt}'].map(
      (key): Edit => [
        `the "${key}" key`,
        () => editInDialog(tabTo(calendarButton, key), pickNextPeriod),
      ],
    ),
  ],
};

/* Dates and times typed in segments */

const segments = () => within(field()).getAllByRole('spinbutton');

const DATE: FieldUse = {
  value: new CalendarDate(2025, 6, 10),
  nextValue: new CalendarDate(2026, 7, 11),
  read: () => segments().map((segment) => segment.textContent),
  edits: [['an arrow key', () => pressKeys(segments()[0], '{ArrowUp}')]],
};

const DATE_RANGE: FieldUse = {
  ...DATE,
  value: {
    start: new CalendarDate(2025, 6, 10),
    end: new CalendarDate(2025, 8, 20),
  },
  nextValue: {
    start: new CalendarDate(2026, 7, 11),
    end: new CalendarDate(2026, 9, 21),
  },
};

/* Sliders */

const sliders = () => screen.getAllByRole<HTMLInputElement>('slider');

const SLIDER: FieldUse = {
  value: 40,
  nextValue: 70,
  read: () => sliders().map((slider) => Number(slider.value)),
  edits: [
    // An arrow key and a screen reader's swipe both reach React Aria as the
    // native input's `change`.
    [
      'the arrow keys',
      async () => {
        const [slider] = sliders();

        act(() => slider.focus());
        expect(slider).toHaveFocus();
        fireEvent.change(slider, {
          target: { value: String(Number(slider.value) + 1) },
        });
      },
    ],
    ['Home', () => pressKeys(sliders()[0], '{Home}')],
    ['Page Up', () => pressKeys(sliders()[0], '{PageUp}')],
  ],
};

/** The fields a form can hold the value of. */
export const FORM_ATTACHABLE_INPUTS: FieldInput[] = [
  [
    'Checkbox',
    <Checkbox label="Checkbox" />,
    {
      value: true,
      nextValue: false,
      defaultProp: 'defaultSelected',
      read: readChecked,
      edits: [['a press', press('checkbox', 'Checkbox')]],
    },
  ],
  [
    'CheckboxGroup',
    <CheckboxGroup label="CheckboxGroup">
      <Checkbox value="one">One</Checkbox>
      <Checkbox value="two">Two</Checkbox>
    </CheckboxGroup>,
    {
      value: ['one'],
      nextValue: ['two'],
      read: readChecked,
      edits: [['a press', press('checkbox', 'Two')]],
    },
  ],
  [
    'ColorInput',
    <ColorInput label="ColorInput" />,
    {
      ...TEXT,
      value: '#ff0000',
      nextValue: '#0000ff',
      edits: [['typing', retype('#00ff00{Enter}')]],
    },
  ],
  [
    'ColorPicker',
    <ColorPicker
      label="ColorPicker"
      swatches={[{ color: '#00ff00', label: 'Green' }]}
    />,
    COLOR_PICKER,
  ],
  [
    'ColorSwatchGroup',
    <ColorSwatchGroup
      label="ColorSwatchGroup"
      colors={[
        { color: '#ff0000', label: 'Red' },
        { color: '#00ff00', label: 'Green' },
      ]}
    />,
    {
      value: '#ff0000',
      nextValue: '#00ff00',
      read: readChecked,
      edits: [['a press', pickGreen]],
    },
  ],
  [
    'ComboBox',
    <ComboBox label="ComboBox">{OPTIONS}</ComboBox>,
    {
      ...TEXT,
      ...SELECTION,
      edits: [['typing', retype('Two{Enter}')]],
    },
  ],
  ['CommandTextArea', <CommandTextArea label="CommandTextArea" />, TEXT],
  ['DateInput', <DateInput label="DateInput" />, DATE],
  ['DatePicker', <DatePicker label="DatePicker" />, DATE],
  ['DateRangePicker', <DateRangePicker label="DateRangePicker" />, DATE_RANGE],
  [
    'DateRangeSeparatedPicker',
    <DateRangeSeparatedPicker label="DateRangeSeparatedPicker" />,
    DATE_RANGE,
  ],
  [
    'FileInput',
    <FileInput label="FileInput" />,
    {
      value: 'C:\\fakepath\\report.csv',
      nextValue: 'C:\\fakepath\\budget.csv',
      read: readTrigger,
      edits: [
        [
          // What the native file dialog does once it opens.
          'the file dialog',
          () => userEvent.upload(input(), new File(['a'], 'new.csv')),
        ],
      ],
    },
  ],
  [
    'FilterListBox',
    <FilterListBox label="FilterListBox">{OPTIONS}</FilterListBox>,
    {
      ...SELECTION,
      read: readOptions,
      edits: [
        ['a press', press('option', 'Two')],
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
    'FilterPicker',
    <FilterPicker label="FilterPicker">{OPTIONS}</FilterPicker>,
    PICKER,
  ],
  [
    'HueSlider',
    <HueSlider label="HueSlider" />,
    { ...SLIDER, value: 200, nextValue: 300 },
  ],
  [
    'ListBox',
    <ListBox label="ListBox">{OPTIONS}</ListBox>,
    {
      ...SELECTION,
      read: readOptions,
      edits: [
        ['a press', press('option', 'Two')],
        [
          'the keyboard',
          async () => {
            await userEvent.tab();
            await userEvent.keyboard('{ArrowDown}');
            expect(screen.getByRole('option', { name: 'Two' })).toHaveFocus();
            await userEvent.keyboard('{Enter}');
          },
        ],
      ],
    },
  ],
  [
    'ListBox (multiple)',
    <ListBox isCheckable showSelectAll label="ListBox" selectionMode="multiple">
      {OPTIONS}
    </ListBox>,
    {
      ...MULTIPLE_SELECTION,
      read: readOptions,
      edits: [
        ['a press', press('option', 'Two')],
        ['"Select All"', press('checkbox', 'Select All')],
        [
          'Space on "Select All"',
          () =>
            pressKeys(
              screen.getByRole('checkbox', { name: 'Select All' }),
              ' ',
            ),
        ],
        [
          'Ctrl+A',
          () =>
            pressKeys(
              screen.getByRole('option', { name: 'One' }),
              '{Control>}a{/Control}',
            ),
        ],
      ],
    },
  ],
  ['MonthPicker', <MonthPicker label="MonthPicker" />, PERIOD_PICKER],
  [
    'NumberInput',
    <NumberInput label="NumberInput" />,
    {
      ...TEXT,
      value: 4,
      nextValue: 7,
      edits: [
        ['an arrow key', () => pressKeys(input(), '{ArrowUp}')],
        [
          'typing',
          async () => {
            await userEvent.type(input(), '5');
            await userEvent.tab();
          },
        ],
      ],
    },
  ],
  ['PasswordInput', <PasswordInput label="PasswordInput" />, TEXT],
  // The four pickers built on it test every edit; one is enough here.
  [
    'PeriodPicker',
    <PeriodPicker label="PeriodPicker" />,
    { ...PERIOD_PICKER, edits: [PERIOD_PICKER.edits[0]] },
  ],
  ['Picker', <Picker label="Picker">{OPTIONS}</Picker>, PICKER],
  ['QuarterPicker', <QuarterPicker label="QuarterPicker" />, PERIOD_PICKER],
  [
    'RangeSlider',
    <RangeSlider label="RangeSlider" />,
    { ...SLIDER, value: [20, 60], nextValue: [30, 70] },
  ],
  [
    'RadioGroup',
    <RadioGroup label="RadioGroup">
      <Radio value="one">One</Radio>
      <Radio value="two">Two</Radio>
    </RadioGroup>,
    {
      value: 'one',
      nextValue: 'two',
      read: readChecked,
      edits: [['a press', press('radio', 'Two')]],
    },
  ],
  [
    'RadioGroup (buttons)',
    <RadioGroup label="RadioGroup" type="button">
      <Radio value="one">One</Radio>
      <Radio value="two">Two</Radio>
    </RadioGroup>,
    {
      value: 'one',
      nextValue: 'two',
      read: readChecked,
      edits: [['a press', press('radio', 'Two')]],
    },
  ],
  [
    'Select',
    <Select label="Select">{OPTIONS}</Select>,
    { ...PICKER, edits: [PICKER.edits[0]] },
  ],
  ['Slider', <Slider label="Slider" />, SLIDER],
  [
    'Switch',
    <Switch label="Switch" />,
    {
      value: true,
      nextValue: false,
      defaultProp: 'defaultSelected',
      read: readChecked,
      edits: [['a press', press('switch', 'Switch')]],
    },
  ],
  [
    'TagInput',
    <TagInput label="TagInput" />,
    {
      value: ['one'],
      nextValue: ['two'],
      read: () =>
        within(field())
          .queryAllByRole('row')
          .map((tag) => tag.textContent),
      edits: [['typing', () => userEvent.type(input(), 'three{Enter}')]],
    },
  ],
  ['TextArea', <TextArea label="TextArea" />, TEXT],
  ['TextInput', <TextInput label="TextInput" />, TEXT],
  [
    'TextInputMapper',
    <TextInputMapper label="TextInputMapper" />,
    {
      value: { a: '1', b: '2' },
      nextValue: { a: '1' },
      defaultProp: 'value',
      read: () =>
        screen
          .queryAllByRole<HTMLInputElement>('textbox')
          .map((input) => input.value),
      edits: [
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
        [
          'a press on "Remove mapping"',
          () =>
            userEvent.click(
              screen.getAllByRole('button', { name: 'Remove mapping' })[0],
            ),
        ],
      ],
    },
  ],
  [
    'TimeInput',
    <TimeInput label="TimeInput" />,
    { ...DATE, value: new Time(9, 0), nextValue: new Time(11, 30) },
  ],
  [
    'ToggleGroup',
    <ToggleGroup label="ToggleGroup">
      <ToggleGroup.Item key="one">One</ToggleGroup.Item>
      <ToggleGroup.Item key="two">Two</ToggleGroup.Item>
    </ToggleGroup>,
    {
      ...SELECTION,
      read: () =>
        screen
          .queryAllByRole('radio', { checked: true })
          .map((item) => item.textContent),
      edits: [['a press', press('radio', 'Two')]],
    },
  ],
  [
    'ToggleGroup (multiple)',
    <ToggleGroup label="ToggleGroup" selectionMode="multiple">
      <ToggleGroup.Item key="one">One</ToggleGroup.Item>
      <ToggleGroup.Item key="two">Two</ToggleGroup.Item>
    </ToggleGroup>,
    {
      ...MULTIPLE_SELECTION,
      read: () =>
        screen
          .queryAllByRole('button', { pressed: true })
          .map((item) => item.textContent),
      edits: [['a press', press('button', 'Two')]],
    },
  ],
  ['WeekPicker', <WeekPicker label="WeekPicker" />, PERIOD_PICKER],
  ['YearPicker', <YearPicker label="YearPicker" />, PERIOD_PICKER],
];

/**
 * Every field: the form-attachable ones, plus `SearchInput` and
 * `SearchComboBox`, which render the field chrome but never bind to a form, so
 * what a form does to a value (`null`, a reset) can't be asked of them.
 */
export const FIELD_INPUTS: FieldInput[] = [
  ...FORM_ATTACHABLE_INPUTS,
  ['SearchInput', <SearchInput label="SearchInput" />, TEXT],
  [
    'SearchComboBox',
    <SearchComboBox label="SearchComboBox">{OPTIONS}</SearchComboBox>,
    {
      ...TEXT,
      defaultProp: 'defaultInputValue',
      changeProp: 'onInputChange',
    },
  ],
];
