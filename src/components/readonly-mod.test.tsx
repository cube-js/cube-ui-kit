import { parseDate, parseTime } from '@internationalized/date';

import {
  Checkbox,
  ColorInput,
  ComboBox,
  CommandTextArea,
  DateInput,
  DatePicker,
  DateRangePicker,
  DateRangeSeparatedPicker,
  NumberInput,
  PasswordInput,
  PeriodPicker,
  Radio,
  SearchComboBox,
  SearchInput,
  Switch,
  TagInput,
  TextArea,
  TextInput,
  TimeInput,
} from '../index';
import {
  hoverWithPointer,
  renderWithForm,
  renderWithRoot,
  screen,
} from '../test';

import type { ReactElement } from 'react';

vi.mock('../hooks/use-warn');

type Props = { isReadOnly?: boolean };

/**
 * Every field that draws the shared input box, with the test id of that box.
 * `isReadOnly` has to reach the box as the `readonly` mod, so its default look
 * and a theme's `readonly` key both apply.
 */
const BOXED_FIELDS: [string, string, (props: Props) => ReactElement][] = [
  [
    'TextInput',
    'InputWrapper',
    (p) => <TextInput label="Field" defaultValue="a" {...p} />,
  ],
  [
    'TextArea',
    'InputWrapper',
    (p) => <TextArea label="Field" defaultValue="a" {...p} />,
  ],
  [
    'PasswordInput',
    'InputWrapper',
    (p) => <PasswordInput label="Field" defaultValue="a" {...p} />,
  ],
  [
    'SearchInput',
    'InputWrapper',
    (p) => <SearchInput label="Field" defaultValue="a" {...p} />,
  ],
  [
    'NumberInput',
    'InputWrapper',
    (p) => <NumberInput label="Field" defaultValue={1} {...p} />,
  ],
  [
    'CommandTextArea',
    'InputWrapper',
    (p) => <CommandTextArea label="Field" defaultValue="a" {...p} />,
  ],
  ['ColorInput', 'InputWrapper', (p) => <ColorInput label="Field" {...p} />],
  [
    'TagInput',
    'InputWrapper',
    (p) => (
      <TagInput label="Field" defaultValue={['a']} {...p}>
        <TagInput.Item key="a">A</TagInput.Item>
      </TagInput>
    ),
  ],
  [
    'ComboBox',
    'ComboBoxWrapper',
    (p) => (
      <ComboBox label="Field" {...p}>
        <ComboBox.Item key="a">A</ComboBox.Item>
      </ComboBox>
    ),
  ],
  [
    'SearchComboBox',
    'SearchComboBoxWrapper',
    (p) => (
      <SearchComboBox label="Field" {...p}>
        <SearchComboBox.Item key="a">A</SearchComboBox.Item>
      </SearchComboBox>
    ),
  ],
  [
    'DateInput',
    'DateInput',
    (p) => (
      <DateInput label="Field" defaultValue={parseDate('2026-01-01')} {...p} />
    ),
  ],
  [
    'TimeInput',
    'TimeInput',
    (p) => <TimeInput label="Field" defaultValue={parseTime('10:00')} {...p} />,
  ],
  [
    'DatePicker',
    'DatePicker',
    (p) => (
      <DatePicker label="Field" defaultValue={parseDate('2026-01-01')} {...p} />
    ),
  ],
  [
    'DateRangePicker',
    'DateRangePicker',
    (p) => <DateRangePicker label="Field" {...p} />,
  ],
  [
    'DateRangeSeparatedPicker',
    'DateTimeInput',
    (p) => <DateRangeSeparatedPicker label="Field" {...p} />,
  ],
  [
    'PeriodPicker',
    'PeriodPicker',
    (p) => <PeriodPicker label="Field" {...p} />,
  ],
];

describe('readonly mod', () => {
  describe.each(BOXED_FIELDS)('<%s />', (_, boxQa, render) => {
    it('marks its box read-only', () => {
      renderWithRoot(render({ isReadOnly: true }));

      for (const box of screen.getAllByTestId(boxQa)) {
        expect(box).toHaveAttribute('data-readonly');
      }
    });

    it('leaves an editable box unmarked', () => {
      const { container } = renderWithRoot(render({}));

      expect(container.querySelector('[data-readonly]')).toBeNull();
    });
  });

  // Only `TextInputBase` tracks hover; the other boxes take no hover state.
  it.each([
    ['editable', false],
    ['read-only', true],
  ])('a %s text field shows hover only when it can change', async (_, ro) => {
    renderWithRoot(<TextInput label="Field" isReadOnly={ro} />);

    const input = screen.getByRole('textbox');
    const box = screen.getByTestId('InputWrapper');

    await hoverWithPointer(input);

    expect(box.hasAttribute('data-hovered')).toBe(!ro);
    expect(input.hasAttribute('data-hovered')).toBe(!ro);
  });

  describe.each([
    [
      'standalone',
      (p: Props) => (
        <Checkbox {...p} defaultSelected>
          Email
        </Checkbox>
      ),
    ],
    [
      'grouped',
      (p: Props) => (
        <Checkbox.Group label="Contact" defaultValue={['email']} {...p}>
          <Checkbox value="email">Email</Checkbox>
        </Checkbox.Group>
      ),
    ],
  ])('<Checkbox /> %s', (_, render) => {
    it('marks the wrapper and the box read-only, without hover', async () => {
      renderWithRoot(render({ isReadOnly: true }));

      const wrapper = screen.getByTestId('CheckboxWrapper');
      const box = wrapper.querySelector('[data-element="Input"]');

      expect(wrapper).toHaveAttribute('data-readonly');
      expect(box).toHaveAttribute('data-readonly');

      await hoverWithPointer(wrapper);

      expect(wrapper).not.toHaveAttribute('data-hovered');
      expect(box).not.toHaveAttribute('data-hovered');
    });

    it('leaves an editable checkbox unmarked', () => {
      renderWithRoot(render({}));

      expect(screen.getByTestId('CheckboxWrapper')).not.toHaveAttribute(
        'data-readonly',
      );
    });
  });

  it.each([
    ['editable', false],
    ['read-only', true],
  ])('a %s switch carries the mod and hover to match', async (_, ro) => {
    renderWithRoot(<Switch isReadOnly={ro}>Wifi</Switch>);

    const wrapper = screen.getByTestId('SwitchWrapper');
    const track = wrapper.querySelector('[data-element="Input"]');

    expect(track!.hasAttribute('data-readonly')).toBe(ro);

    await hoverWithPointer(wrapper);

    expect(track!.hasAttribute('data-hovered')).toBe(!ro);
  });

  describe.each([
    ['radio', 'RadioWrapper'],
    ['button', 'RadioButton'],
    ['tabs', 'RadioButton'],
  ] as const)('<Radio type="%s" />', (type, wrapperQa) => {
    function renderGroup(props: Props) {
      return renderWithRoot(
        <Radio.Group label="Plan" type={type} defaultValue="a" {...props}>
          <Radio value="a">A</Radio>
          <Radio value="b">B</Radio>
        </Radio.Group>,
      );
    }

    it('takes read-only from its group, without hover', async () => {
      renderGroup({ isReadOnly: true });

      const [, other] = screen.getAllByTestId(wrapperQa);

      for (const radio of screen.getAllByRole('radio')) {
        expect(radio).toHaveAttribute('data-readonly');
      }

      expect(other).toHaveAttribute('data-readonly');

      await hoverWithPointer(other);

      expect(other).not.toHaveAttribute('data-hovered');
    });

    it('leaves an editable radio unmarked', () => {
      renderGroup({});

      for (const wrapper of screen.getAllByTestId(wrapperQa)) {
        expect(wrapper).not.toHaveAttribute('data-readonly');
      }
    });
  });

  it('follows a read-only Form into every field', () => {
    renderWithForm(
      <>
        <TextInput label="Name" name="name" />
        <Checkbox name="agree">Agree</Checkbox>
        <Switch name="wifi">Wifi</Switch>
        <Radio.Group label="Plan" name="plan">
          <Radio value="a">A</Radio>
        </Radio.Group>
      </>,
      { formProps: { isReadOnly: true } },
    );

    expect(screen.getByTestId('InputWrapper')).toHaveAttribute('data-readonly');
    expect(screen.getByTestId('CheckboxWrapper')).toHaveAttribute(
      'data-readonly',
    );
    expect(screen.getByTestId('SwitchWrapper')).toHaveAttribute(
      'data-readonly',
    );
    expect(screen.getByTestId('RadioWrapper')).toHaveAttribute('data-readonly');
  });
});
