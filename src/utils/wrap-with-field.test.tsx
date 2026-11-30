import { cloneElement, createRef, useState } from 'react';

import { Checkbox } from '../components/Checkbox/Checkbox';
import { DatePicker } from '../components/DatePicker/DatePicker';
import { Field } from '../components/Form/Field';
import { Form } from '../components/Form/Form';
import { createFormController } from '../components/Form/modern/controller';
import { SearchComboBox } from '../components/SearchComboBox/SearchComboBox';
import { SearchInput } from '../components/SearchInput/SearchInput';
import { TagInput } from '../components/TagInput/TagInput';
import { TextInput } from '../components/TextInput/TextInput';
import { useWarn } from '../hooks/use-warn';
import {
  act,
  hoverWithPointer,
  render,
  renderWithForm,
  renderWithRoot,
  screen,
  userEvent,
} from '../test';
import {
  FIELD_INPUTS,
  FORM_ATTACHABLE_INPUTS,
} from '../test/form-attachable-inputs';

import { RESERVED_FIELD_PROPS, SHARED_FIELD_PROPS } from './field-chrome';
import { TRIGGER_TOOLTIP_WARNING } from './legacy-tooltip';
import { wrapWithField } from './wrap-with-field';

import type { DOMRefValue, FocusableRefValue } from '@react-types/shared';
import type { FieldBaseProps } from '../types/form';

vi.mock('../hooks/use-warn');

// A DOM ref holds the element; a focusable or DOM handle unwraps to it.
function elementOf(value: unknown) {
  if (value instanceof HTMLElement) return value;

  return (value as DOMRefValue | null)?.UNSAFE_getDOMNode() ?? null;
}

/**
 * A field renders its chrome when there is something to show, and only the
 * control otherwise. Which props are passed decides, never what they hold, so
 * a message that comes and goes cannot remount a focused control.
 */
describe('field chrome without a label', () => {
  // `TagInput` has refusal messages of its own; see below.
  const quietInputs = FORM_ATTACHABLE_INPUTS.filter(
    ([name]) => name !== 'TagInput',
  );

  // Only these show the errors of a `validate` under the control.
  const showsValidateErrors = new Set([
    'NumberInput',
    'PasswordInput',
    'TextArea',
    'TextInput',
  ]);

  it.each(quietInputs)(
    '%s renders only the control without a label, binding or text props',
    (_, element) => {
      renderWithRoot(
        cloneElement(element, { label: undefined, 'aria-label': 'Billing' }),
      );

      expect(screen.queryByTestId('Field')).not.toBeInTheDocument();
    },
  );

  it.each(FORM_ATTACHABLE_INPUTS)(
    '%s renders one field wrapper with isBare={false}',
    (_, element) => {
      renderWithRoot(
        cloneElement(element, {
          label: undefined,
          'aria-label': 'Billing',
          isBare: false,
        }),
      );

      expect(screen.getAllByTestId('Field')).toHaveLength(1);
    },
  );

  it.each([
    ['a null message', { message: null }],
    ['an undefined message', { message: undefined }],
    ['an undefined description', { description: undefined }],
    ['an undefined error message', { errorMessage: undefined }],
    ['field styles', { fieldStyles: { width: '40x' } }],
    ['field props', { fieldProps: {} }],
    ['isHidden={false}', { isHidden: false }],
  ] satisfies [string, object][])(
    'renders the chrome for %s, whatever it holds',
    (_, props) => {
      render(<TextInput aria-label="Name" {...props} />);

      expect(screen.getByTestId('Field')).toBeInTheDocument();
    },
  );

  it.each(FORM_ATTACHABLE_INPUTS)(
    '%s hides without a label with isHidden',
    (_, element) => {
      renderWithRoot(
        cloneElement(element, {
          label: undefined,
          'aria-label': 'Billing',
          isHidden: true,
        }),
      );

      expect(screen.getByTestId('Field')).not.toBeVisible();
    },
  );

  it.each(quietInputs)(
    '%s asks for the chrome for a validate only when it shows its errors',
    (name, element) => {
      renderWithRoot(
        cloneElement(element, {
          label: undefined,
          'aria-label': 'Billing',
          validate: () => null,
        }),
      );

      expect(screen.queryAllByTestId('Field')).toHaveLength(
        showsValidateErrors.has(name) ? 1 : 0,
      );
    },
  );

  // A prop spread in only while there is an error would move the control into
  // the wrapper; `isBare={false}` keeps the wrapper from the start.
  it('preserves the input, focus and draft with isBare={false} when a message prop is added and omitted', async () => {
    function Name() {
      const [hasError, setHasError] = useState(false);

      return (
        <TextInput
          isBare={false}
          aria-label="Name"
          {...(hasError ? { errorMessage: 'Too short' } : {})}
          onChange={(value) => setHasError(value.length === 1)}
        />
      );
    }

    render(<Name />);
    const input = screen.getByRole('textbox', { name: 'Name' });

    await userEvent.type(input, 'a');

    expect(screen.getByRole('textbox', { name: 'Name' })).toBe(input);
    expect(input).toHaveFocus();
    expect(input).toHaveValue('a');
    expect(input).toHaveAccessibleDescription('Too short');

    await userEvent.type(input, 'b');

    expect(screen.getByRole('textbox', { name: 'Name' })).toBe(input);
    expect(input).toHaveFocus();
    expect(input).toHaveValue('ab');
    expect(screen.queryByText('Too short')).not.toBeInTheDocument();
  });

  it('shows and describes a standalone TagInput duplicate refusal by default', async () => {
    renderWithRoot(<TagInput aria-label="Tags" defaultValue={['alpha']} />);
    const input = screen.getByRole('textbox', { name: 'Tags' });

    await userEvent.type(input, 'alpha{Enter}');

    expect(screen.getByTestId('FieldMessage')).toHaveTextContent(
      '"alpha" is already added',
    );
    expect(input).toHaveAccessibleDescription(/"alpha" is already added/);
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
  });

  // Its own validation errors need a place, as a form's do.
  it('shows the error of a label-less validate and keeps the control focused', async () => {
    render(
      <TextInput
        aria-label="Code"
        validate={(value) => (value.length < 3 ? 'Too short' : null)}
      />,
    );
    const input = screen.getByRole('textbox', { name: 'Code' });

    await userEvent.type(input, 'a');

    expect(screen.getByRole('textbox', { name: 'Code' })).toBe(input);
    expect(input).toHaveFocus();
    expect(input).toHaveAccessibleDescription('Too short');

    await userEvent.type(input, 'bc');

    expect(input).toHaveValue('abc');
    expect(screen.queryByText('Too short')).not.toBeInTheDocument();
  });

  it('keeps a control mounted and focused while its error clears', async () => {
    function TenantName() {
      const [error, setError] = useState<string | undefined>('Unknown tenant');

      return (
        <TextInput
          aria-label="Tenant"
          errorMessage={error}
          isInvalid={!!error}
          onChange={() => setError(undefined)}
        />
      );
    }

    render(<TenantName />);

    const input = screen.getByRole('textbox', { name: 'Tenant' });

    expect(screen.getByText('Unknown tenant')).toBeInTheDocument();

    await act(async () => {
      await userEvent.type(input, 'acme');
    });

    expect(screen.queryByText('Unknown tenant')).not.toBeInTheDocument();
    expect(input).toBeInTheDocument();
    expect(input).toHaveFocus();
    expect(input).toHaveValue('acme');
  });

  it('keeps a control mounted and focused when its error appears', async () => {
    function Terms() {
      const [error, setError] = useState<string>();

      return (
        <Checkbox
          defaultSelected
          errorMessage={error}
          isInvalid={!!error}
          onChange={(isSelected) =>
            setError(isSelected ? undefined : 'You must accept')
          }
        >
          Accept
        </Checkbox>
      );
    }

    render(<Terms />);

    const checkbox = screen.getByRole('checkbox', { name: 'Accept' });

    await act(async () => {
      checkbox.focus();
      await userEvent.keyboard(' ');
    });

    expect(checkbox).toBeInTheDocument();
    expect(checkbox).toHaveFocus();
    expect(checkbox).toHaveAccessibleDescription('You must accept');
  });

  // `useState<string | null>(null)`: a `null` message is a passed prop too.
  it('keeps a control mounted while a null error turns into text', async () => {
    function Name() {
      const [error, setError] = useState<string | null>(null);

      return (
        <TextInput
          aria-label="Name"
          errorMessage={error}
          isInvalid={!!error}
          onChange={(value) => setError(value.length < 3 ? 'Too short' : null)}
        />
      );
    }

    render(<Name />);

    const input = screen.getByRole('textbox', { name: 'Name' });

    await act(async () => {
      await userEvent.type(input, 'ab');
    });

    expect(input).toHaveAccessibleDescription('Too short');

    await act(async () => {
      await userEvent.type(input, 'cd');
    });

    expect(input).toBeInTheDocument();
    expect(input).toHaveFocus();
    expect(input).toHaveValue('abcd');
    expect(screen.queryByText('Too short')).not.toBeInTheDocument();
  });

  // A side label carries the description in its column; with no label it
  // would read as one.
  it('puts the description under the input with a side label position', () => {
    render(
      <Checkbox labelPosition="side" description="Sent weekly">
        Subscribe
      </Checkbox>,
    );

    expect(
      screen.getByText('Sent weekly').closest('[data-element]'),
    ).toHaveAttribute('data-element', 'Description');
    expect(
      screen.getByText('Sent weekly').closest('[data-element="InputArea"]'),
    ).not.toBeNull();
  });

  // They skip `useFieldProps`, so they ask for the chrome themselves.
  it.each([
    ['SearchInput', <SearchInput key="input" aria-label="Books" />],
    [
      'SearchComboBox',
      <SearchComboBox key="combo" aria-label="Books">
        <SearchComboBox.Item key="dune">Dune</SearchComboBox.Item>
      </SearchComboBox>,
    ],
  ])('%s renders the chrome only for a description', (_, element) => {
    const { rerender } = renderWithRoot(element);

    expect(screen.queryByTestId('Field')).not.toBeInTheDocument();

    rerender(cloneElement(element, { description: 'By title or author' }));

    expect(screen.getByTestId('Field')).toBeInTheDocument();
    expect(screen.getByText('By title or author')).toBeInTheDocument();
  });

  // An inline field has no room for the texts, but still says it is invalid.
  it('keeps the bare control with isBare, invalid state included', () => {
    render(
      <TextInput
        isBare
        isInvalid
        aria-label="Price"
        description="In USD"
        errorMessage="Too high"
      />,
    );

    expect(screen.queryByTestId('Field')).not.toBeInTheDocument();
    expect(screen.queryByText('In USD')).not.toBeInTheDocument();
    expect(screen.queryByText('Too high')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Price' })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });

  it.each(FORM_ATTACHABLE_INPUTS)(
    '%s renders bare with isBare and keeps the prop off the DOM',
    (_, element) => {
      const error = vi.spyOn(console, 'error');

      renderWithRoot(
        cloneElement(element, {
          label: undefined,
          'aria-label': 'Billing',
          isBare: true,
          description: 'Used on invoices',
          errorMessage: 'Too short',
        }),
      );

      expect(screen.queryByTestId('Field')).not.toBeInTheDocument();
      expect(screen.queryByText('Used on invoices')).not.toBeInTheDocument();
      expect(screen.queryByText('Too short')).not.toBeInTheDocument();
      expect(document.querySelector('[isbare]')).toBeNull();
      expect(error.mock.calls.flat().map(String).join('\n')).not.toContain(
        'isBare',
      );

      error.mockRestore();
    },
  );

  // Its rule errors come from the form, not from its props, and need a place.
  it.each(FORM_ATTACHABLE_INPUTS)(
    '%s bound to a form shows its rule error in one wrapper',
    async (_, element) => {
      const error = vi.spyOn(console, 'error');
      const { formInstance } = renderWithForm(
        cloneElement(element, {
          label: undefined,
          'aria-label': 'Billing',
          name: 'billing',
          rules: [
            {
              validator: async () => {
                throw new Error('Billing is wrong');
              },
            },
          ],
        }),
      );

      await act(async () => {
        await formInstance.validateFields().catch(() => {});
      });

      expect(screen.getAllByTestId('Field')).toHaveLength(1);
      expect(screen.getByText('Billing is wrong')).toBeInTheDocument();
      // The `isBare={false}` the binding asks with never reaches the DOM.
      expect(error.mock.calls.flat().map(String).join('\n')).not.toContain(
        'does not recognize',
      );

      error.mockRestore();
    },
  );

  it('keeps a bound field bare with isBare, invalid state included', async () => {
    const { formInstance } = renderWithForm(
      <Checkbox
        isBare
        name="terms"
        rules={[{ required: true, message: 'You must accept' }]}
      >
        Accept
      </Checkbox>,
    );

    await act(async () => {
      await formInstance.validateFields().catch(() => {});
    });

    expect(screen.queryByTestId('Field')).not.toBeInTheDocument();
    expect(screen.queryByText('You must accept')).not.toBeInTheDocument();
    expect(screen.getByRole('checkbox')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });

  // The legacy `<Field>` binds its child and hands it the error.
  it('shows the rule error of a label-less legacy Form.Item child', async () => {
    const { formInstance } = renderWithForm(
      <Field
        name="terms"
        rules={[{ required: true, message: 'You must accept' }]}
      >
        <Checkbox>Accept</Checkbox>
      </Field>,
    );

    await act(async () => {
      await formInstance.validateFields().catch(() => {});
    });

    expect(
      screen.getByRole('checkbox', { name: 'Accept' }),
    ).toHaveAccessibleDescription('You must accept');
  });

  it.each([undefined, 'region'])(
    'keeps exactly one wrapper for a legacy Form.Item with name %s',
    (name) => {
      const { formInstance } = renderWithForm(
        <Field name={name} label="Region">
          <TextInput {...(name ? {} : { 'aria-label': 'Region' })} />
        </Field>,
      );

      expect(screen.getAllByTestId('Field')).toHaveLength(1);
      expect(
        screen.getByRole('textbox', { name: 'Region' }),
      ).toBeInTheDocument();
      expect(formInstance.getFieldNames()).toEqual(name ? [name] : []);
    },
  );
});

/**
 * A field's `ref` is its control's, so whether the field chrome renders never
 * changes what it points at, and a bare field's is never `null`. The label has
 * a `labelRef` of its own.
 */
describe('field refs', () => {
  it.each(FIELD_INPUTS)(
    '%s points its ref at the control with and without the chrome',
    (_, element) => {
      const ref = createRef<unknown>();
      const labelRef = createRef<HTMLElement>();
      const { unmount } = renderWithRoot(
        cloneElement(element, { ref, labelRef }),
      );

      const control = elementOf(ref.current);
      const field = screen.getByTestId('Field');

      expect(control).toBeInstanceOf(HTMLElement);
      expect(field).toContainElement(control);
      expect(control).not.toBe(field);
      expect(labelRef.current).toHaveTextContent(element.props.label);
      expect(control).not.toContainElement(labelRef.current);

      const tagName = control?.tagName;
      const qa = control?.getAttribute('data-qa');

      unmount();

      // `isBare` too: `TagInput` asks for its chrome without a label.
      renderWithRoot(
        cloneElement(element, {
          ref,
          labelRef,
          label: undefined,
          'aria-label': 'Billing',
          isBare: true,
        }),
      );

      const bareControl = elementOf(ref.current);

      expect(screen.queryByTestId('Field')).not.toBeInTheDocument();
      expect(bareControl).toBeInstanceOf(HTMLElement);
      expect(bareControl?.tagName).toBe(tagName);
      expect(bareControl?.getAttribute('data-qa')).toBe(qa);
      expect(labelRef.current).toBeNull();
    },
  );

  it.each(FIELD_INPUTS)(
    '%s points labelRef at the visually hidden label with isBare',
    (_, element) => {
      const error = vi.spyOn(console, 'error');
      const labelRef = createRef<HTMLElement>();

      renderWithRoot(cloneElement(element, { labelRef, isBare: true }));

      expect(labelRef.current).toHaveTextContent(element.props.label);
      expect(document.querySelector('[labelref]')).toBeNull();
      expect(error.mock.calls.flat().map(String).join('\n')).not.toContain(
        'labelRef',
      );

      error.mockRestore();
    },
  );

  it('reaches the field wrapper through fieldProps', () => {
    const fieldRef = createRef<HTMLDivElement>();

    render(<TextInput label="Name" fieldProps={{ ref: fieldRef }} />);

    expect(fieldRef.current).toBe(screen.getByTestId('Field'));
  });

  it("points a grouped Checkbox's labelRef at its label", () => {
    const labelRef = createRef<HTMLElement>();

    render(
      <Checkbox.Group label="Group">
        <Checkbox value="a" label="Alpha" labelRef={labelRef} />
      </Checkbox.Group>,
    );

    expect(labelRef.current).toHaveTextContent('Alpha');
    expect(labelRef.current).not.toHaveTextContent('Group');
  });

  // `focus()` searches the picker's element for its first segment, which a
  // bare picker used to leave unset.
  it('focuses the first segment of a bare DatePicker through its ref', () => {
    const ref = createRef<FocusableRefValue<HTMLElement>>();

    renderWithRoot(<DatePicker ref={ref} aria-label="Due" />);

    act(() => ref.current?.focus());

    expect(ref.current?.UNSAFE_getDOMNode()).toContainElement(
      document.activeElement as HTMLElement,
    );
    expect(document.activeElement).toHaveAttribute('role', 'spinbutton');
  });

  it.each<[string, { label?: string; 'aria-label'?: string }]>([
    ['with the chrome', { label: 'Custom' }],
    ['bare', { 'aria-label': 'Custom' }],
  ])('ignores the ref of the deprecated three-argument call %s', (_, props) => {
    const ref = createRef<HTMLDivElement>();

    function Custom() {
      return wrapWithField(<input data-qa="custom" />, ref, props);
    }

    render(<Custom />);

    expect(screen.getByTestId('custom')).toBeInTheDocument();
    expect(ref.current).toBeNull();
  });
});

/**
 * An input's style props place and size its outer element: the field wrapper
 * when it renders, the control otherwise. `styles` stays on the control and
 * `fieldStyles` on the wrapper, under the style props.
 */
describe('field layout style props', () => {
  // `TextInputMapper` takes no style props.
  const inputs = FIELD_INPUTS.filter(([name]) => name !== 'TextInputMapper');

  const WIDTH = 'calc(37 * var(--gap))';

  // Every rendered element the test width reached.
  function sized() {
    return [...document.body.querySelectorAll<HTMLElement>('*')].filter(
      (element) => getComputedStyle(element).width === WIDTH,
    );
  }

  // What turns the field chrome on. The style props follow the chrome,
  // whichever prop asked for it. Search fields never bind to a form.
  const unlabelled = { label: undefined, 'aria-label': 'Billing' };
  const chromeSources: [string, object, boolean][] = [
    ['a label', {}, false],
    ['a form binding', { ...unlabelled, name: 'billing' }, true],
    ['isBare={false}', { ...unlabelled, isBare: false }, false],
    ['a description', { ...unlabelled, description: 'Details' }, false],
  ];
  const bindable = new Set(FORM_ATTACHABLE_INPUTS.map(([name]) => name));

  it.each(
    inputs.flatMap(([name, element]) =>
      chromeSources
        .filter(([, , inForm]) => !inForm || bindable.has(name))
        .map(
          ([source, props, inForm]) =>
            [name, source, element, props, inForm] as const,
        ),
    ),
  )(
    '%s sizes its field wrapper with a style prop, given %s',
    (_, __, element, props, inForm) => {
      const input = cloneElement(element, { ...props, width: '37x' });

      if (inForm) renderWithForm(input);
      else renderWithRoot(input);

      const field = screen.getByTestId('Field');

      expect(sized()).toEqual([field]);
      expect(field).toHaveAttribute('data-fill-width');
    },
  );

  it.each(inputs)(
    '%s sizes the control with a style prop when bare',
    (_, element) => {
      const ref = createRef<unknown>();

      renderWithRoot(
        cloneElement(element, {
          ref,
          width: '37x',
          label: undefined,
          'aria-label': 'Billing',
          isBare: true,
        }),
      );

      expect(screen.queryByTestId('Field')).not.toBeInTheDocument();
      expect(sized()).toEqual([elementOf(ref.current)]);
    },
  );

  it.each(inputs)(
    '%s keeps styles on the control in its field',
    (_, element) => {
      renderWithRoot(cloneElement(element, { styles: { width: '37x' } }));

      const field = screen.getByTestId('Field');
      const [control, ...others] = sized();

      expect(others).toHaveLength(0);
      expect(field).toContainElement(control);
      expect(control).not.toBe(field);
      expect(field).not.toHaveAttribute('data-fill-width');
    },
  );

  it.each(inputs)(
    '%s sizes the control with controlWidth, and the field with width',
    (_, element) => {
      renderWithRoot(
        cloneElement(element, { width: '20x', controlWidth: '37x' }),
      );

      const field = screen.getByTestId('Field');
      const [control, ...others] = sized();

      expect(others).toHaveLength(0);
      expect(field).toContainElement(control);
      expect(control).not.toBe(field);
      expect(getComputedStyle(field).width).toBe('calc(20 * var(--gap))');
      // It is a prop, never an attribute.
      expect(document.querySelector('[controlwidth]')).toBeNull();
    },
  );

  it.each(inputs)(
    '%s sizes the control with controlWidth over width when bare',
    (_, element) => {
      const ref = createRef<unknown>();

      renderWithRoot(
        cloneElement(element, {
          ref,
          width: '10x',
          controlWidth: '37x',
          label: undefined,
          'aria-label': 'Billing',
          isBare: true,
        }),
      );

      expect(sized()).toEqual([elementOf(ref.current)]);
    },
  );

  it('puts controlWidth over styles.width', () => {
    render(
      <TextInput
        label="Name"
        controlWidth="37x"
        styles={{ width: '10x', inlineSize: '9x' }}
      />,
    );

    const [control, ...others] = sized();

    expect(others).toHaveLength(0);
    expect(control).toHaveAttribute('data-qa', 'InputWrapper');
    // A logical size counts as `width`, so it goes too.
    expect(getComputedStyle(control).inlineSize).toBe('auto');
  });

  it('leaves the width alone with controlWidth={false}', () => {
    // What `cond && size` gives when `cond` is false.
    render(
      <>
        <TextInput aria-label="Bare" width="37x" controlWidth={false} />
        <TextInput
          label="Labelled"
          styles={{ width: '37x' }}
          controlWidth={false}
        />
      </>,
    );

    expect(sized().map((element) => element.dataset.qa)).toEqual([
      'InputWrapper',
      'InputWrapper',
    ]);
  });

  // The inputs with a prop that styles the control over `styles`.
  const overStyles: Record<string, string> = {
    DateInput: 'wrapperStyles',
    DatePicker: 'wrapperStyles',
    DateRangePicker: 'wrapperStyles',
    DateRangeSeparatedPicker: 'wrapperStyles',
    FileInput: 'inputStyles',
    MonthPicker: 'wrapperStyles',
    PeriodPicker: 'wrapperStyles',
    QuarterPicker: 'wrapperStyles',
    TimeInput: 'wrapperStyles',
    WeekPicker: 'wrapperStyles',
    YearPicker: 'wrapperStyles',
  };

  it.each(inputs.filter(([name]) => name in overStyles))(
    '%s puts controlWidth over the styles above styles',
    (name, element) => {
      renderWithRoot(
        cloneElement(element, {
          controlWidth: '37x',
          [overStyles[name]]: { width: '10x' },
        }),
      );

      const [control, ...others] = sized();

      expect(others).toHaveLength(0);
      expect(screen.getByTestId('Field')).toContainElement(control);
    },
  );

  it('sizes a grouped Checkbox itself, never its group', () => {
    render(
      <Checkbox.Group label="Group">
        <Checkbox value="one" width="37x">
          One
        </Checkbox>
      </Checkbox.Group>,
    );

    const [checkbox, ...others] = sized();

    expect(others).toHaveLength(0);
    expect(checkbox).toContainElement(screen.getByRole('checkbox'));
    expect(screen.getByTestId('Field')).not.toHaveAttribute('data-fill-width');
  });

  it('keeps a sub-element of styles on the control', () => {
    render(
      <TextInput
        label="Name"
        prefix="$"
        width="10x"
        styles={{ Prefix: { width: '37x' } }}
      />,
    );

    const [prefix, ...others] = sized();

    expect(others).toHaveLength(0);
    expect(prefix).toHaveAttribute('data-element', 'Prefix');
  });

  it('moves a state map to the wrapper whole', () => {
    render(
      <TextInput
        label="Name"
        // A modifier, not a media query: jsdom applies no `@media` rule.
        width={{ '': '37x', invalid: '1x' }}
      />,
    );

    const field = screen.getByTestId('Field');

    expect(sized()).toEqual([field]);
    expect(field).toHaveAttribute('data-fill-width');
  });

  it('sizes the wrapper with a logical size', () => {
    render(<TextInput label="Name" inlineSize="37x" />);

    const field = screen.getByTestId('Field');

    // The wrapper's own `width` would override `inline-size`.
    expect(sized()).toEqual([field]);
    expect(field).toHaveAttribute('data-fill-width');
  });

  it('lets fieldStyles reset a fieldProps style with null', () => {
    render(
      <TextInput
        label="Name"
        fieldProps={{ styles: { width: '37x' } }}
        fieldStyles={{ width: null }}
      />,
    );

    expect(sized()).toEqual([]);
  });

  it('puts a style prop over fieldStyles, and fieldStyles over fieldProps', () => {
    render(
      <TextInput
        label="Name"
        width="37x"
        fieldStyles={{ width: '10x', height: '9x' }}
        fieldProps={{ styles: { height: '8x' } }}
      />,
    );

    const field = screen.getByTestId('Field');
    const style = getComputedStyle(field);

    expect(style.width).toBe(WIDTH);
    expect(style.height).toBe('calc(9 * var(--gap))');
    // Only style props fill: `fieldStyles` sizes the wrapper alone.
    expect(field).not.toHaveAttribute('data-fill-height');
  });

  it('lets the control fill a field its style props size', () => {
    render(<TextInput label="Name" height="20x" />);

    const field = screen.getByTestId('Field');
    const area = field.querySelector('[data-element="InputArea"]')!;

    expect(field).toHaveAttribute('data-fill-height');
    expect(field).not.toHaveAttribute('data-fill-width');
    expect(getComputedStyle(area).display).toBe('grid');
    expect(getComputedStyle(area).height).toBe('100%');
  });

  it('keeps the input area a block in a field sized by fieldStyles', () => {
    render(<TextInput label="Name" fieldStyles={{ width: '37x' }} />);

    const area = screen
      .getByTestId('Field')
      .querySelector('[data-element="InputArea"]')!;

    expect(getComputedStyle(area).display).toBe('block');
  });

  it('adds fieldProps.mods to the mods the field computes', () => {
    render(
      <TextInput
        label="Name"
        labelPosition="side"
        fieldProps={{ mods: { custom: true } }}
      />,
    );

    const field = screen.getByTestId('Field');

    expect(field).toHaveAttribute('data-has-sider');
    expect(field).toHaveAttribute('data-custom');
  });
});

/**
 * The chrome reads its own props off an input's props by name, so an input's
 * own props never take those names (`RESERVED_FIELD_PROPS`).
 */
describe('field prop names', () => {
  // Formerly `triggerTooltip`; `tooltip` is the control's, as on `Select`.
  const pickers = FIELD_INPUTS.filter(([name]) =>
    ['ColorPicker', 'FilterPicker', 'Picker'].includes(name),
  );

  it('reads only the reserved and shared props off the input', () => {
    const read = new Set<PropertyKey>();
    const props = new Proxy(
      { label: 'Name' },
      {
        get(target, key, receiver) {
          read.add(key);

          return Reflect.get(target, key, receiver);
        },
      },
    );

    render(wrapWithField(<input aria-label="Name" />, props));

    // `tooltip` is read only to warn that the label badge is `labelTooltip`.
    expect([...read].filter((key) => key !== 'tooltip').sort()).toEqual(
      [...RESERVED_FIELD_PROPS, ...SHARED_FIELD_PROPS].sort(),
    );
  });

  // The deprecated `message` shows only without `errorMessage`.
  const reservedTexts = [
    {
      description: 'Reserved description',
      extra: 'Reserved extra',
      labelSuffix: 'Reserved suffix',
      errorMessage: 'Reserved error',
    },
    { message: 'Reserved message' },
  ];

  it.each(
    FIELD_INPUTS.flatMap(([name, element]) =>
      reservedTexts.map((texts) => [name, element, texts] as const),
    ),
  )(
    '%s renders the reserved texts in its field, never in its control',
    (_, element, texts) => {
      const ref = createRef<unknown>();

      renderWithRoot(
        cloneElement(element, {
          ref,
          ...texts,
          labelTooltip: 'Reserved badge',
          isInvalid: true,
        }),
      );

      const field = screen.getByTestId('Field');
      const control = elementOf(ref.current);

      for (const text of Object.values(texts)) {
        expect(field).toHaveTextContent(text);
      }

      expect(screen.getByTestId('Label')).toContainElement(
        screen.getByTestId('InfoBadge'),
      );
      expect(control?.textContent).not.toContain('Reserved');
      expect(control).not.toContainElement(screen.getByTestId('InfoBadge'));
    },
  );

  it.each(pickers)(
    '%s warns about the deprecated triggerTooltip',
    (_, element) => {
      vi.mocked(useWarn).mockClear();

      renderWithRoot(cloneElement(element, { triggerTooltip: 'Old' }));

      expect(useWarn).toHaveBeenCalledWith(true, TRIGGER_TOOLTIP_WARNING);
    },
  );

  it.each(pickers)('%s does not warn about tooltip', (_, element) => {
    vi.mocked(useWarn).mockClear();

    renderWithRoot(cloneElement(element, { tooltip: 'New' }));

    expect(useWarn).toHaveBeenCalledWith(false, TRIGGER_TOOLTIP_WARNING);
    expect(useWarn).not.toHaveBeenCalledWith(true, TRIGGER_TOOLTIP_WARNING);
  });

  it.each(pickers)(
    '%s shows its tooltip on the trigger',
    async (_, element) => {
      renderWithRoot(cloneElement(element, { tooltip: 'Trigger tip' }));

      await hoverWithPointer(screen.getAllByRole('button')[0]);

      expect(await screen.findByRole('tooltip')).toHaveTextContent(
        'Trigger tip',
      );
    },
  );

  it.each(pickers)(
    '%s still shows the deprecated triggerTooltip on the trigger',
    async (_, element) => {
      renderWithRoot(cloneElement(element, { triggerTooltip: 'Trigger tip' }));

      await hoverWithPointer(screen.getAllByRole('button')[0]);

      expect(await screen.findByRole('tooltip')).toHaveTextContent(
        'Trigger tip',
      );
    },
  );
});

describe('field message slot precedence', () => {
  it.each([
    ['null', null],
    ['false', false],
    ['empty text', ''],
  ] as const)(
    'an explicit %s error slot suppresses the legacy message fallback',
    (_, errorMessage) => {
      render(
        <TextInput
          aria-label="Region"
          errorMessage={errorMessage}
          message="Legacy fallback"
        />,
      );

      expect(screen.queryByTestId('FieldMessage')).not.toBeInTheDocument();
      expect(
        screen.getByRole('textbox', { name: 'Region' }),
      ).not.toHaveAccessibleDescription();
    },
  );

  it('uses the legacy message when the error slot is undefined', () => {
    render(
      <TextInput
        aria-label="Region"
        errorMessage={undefined}
        message="Legacy fallback"
      />,
    );

    expect(screen.getByTestId('FieldMessage')).toHaveTextContent(
      'Legacy fallback',
    );
    expect(
      screen.getByRole('textbox', { name: 'Region' }),
    ).toHaveAccessibleDescription('Legacy fallback');
  });

  it('renders a numeric zero in the error slot without falling back', () => {
    render(
      <TextInput
        aria-label="Region"
        errorMessage={0}
        message="Legacy fallback"
      />,
    );

    expect(screen.getByTestId('FieldMessage')).toHaveTextContent(/^0$/);
    expect(
      screen.getByRole('textbox', { name: 'Region' }),
    ).toHaveAccessibleDescription('0');
    expect(screen.queryByText('Legacy fallback')).not.toBeInTheDocument();
  });

  describe.each(['legacy', 'modern'] as const)('%s form errors', (backend) => {
    it.each([
      ['an explicit null error slot', { errorMessage: null }, false],
      ['an undefined error slot', { errorMessage: undefined }, true],
      ['a null legacy message', { message: null }, true],
    ] satisfies [string, Partial<FieldBaseProps>, boolean][])(
      'respects %s without changing the invalid state',
      async (_, slots, showsError) => {
        const control = (
          <TextInput
            name="region"
            aria-label="Region"
            rules={[{ required: true, message: 'Choose a region' }]}
            {...slots}
          />
        );

        if (backend === 'legacy') {
          const { formInstance } = renderWithForm(control);

          await act(async () => {
            await formInstance.validateFields().catch(() => {});
          });
        } else {
          const form = createFormController({ defaultValues: { region: '' } });
          renderWithRoot(<Form form={form}>{control}</Form>);

          await act(async () => {
            await form.validate();
          });
        }

        const input = screen.getByRole('textbox', { name: 'Region' });
        expect(input).toHaveAttribute('aria-invalid', 'true');

        if (showsError) {
          expect(screen.getByTestId('FieldMessage')).toHaveTextContent(
            'Choose a region',
          );
          expect(input).toHaveAccessibleDescription('Choose a region');
        } else {
          expect(screen.queryByTestId('FieldMessage')).not.toBeInTheDocument();
          expect(input).not.toHaveAccessibleDescription();
        }
      },
    );
  });
});

/**
 * `forceField` renders the chrome as `isBare={false}` does, and warns once. It
 * cannot override an explicit request for a bare control.
 */
describe('the deprecated forceField', () => {
  // First in the file to pass `forceField`: the warning is once per module.
  it('renders the chrome without a label, and warns once', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    render(
      <>
        <TextInput forceField aria-label="Name" />
        <TextInput forceField aria-label="Email" />
      </>,
    );

    expect(screen.getAllByTestId('Field')).toHaveLength(2);
    expect(
      spy.mock.calls.filter((args) => String(args[1]).includes('forceField')),
    ).toHaveLength(1);

    spy.mockRestore();
  });

  // `forceField` only ever forced the wrapper; `false` is no opt-out.
  it('treats forceField={false} as unset', () => {
    render(
      <Checkbox forceField={false} description="Sent weekly">
        Accept
      </Checkbox>,
    );

    expect(screen.getByText('Sent weekly')).toBeInTheDocument();
  });

  it('lets isBare win over a supplied label and deprecated forceField', () => {
    render(
      <TextInput
        isBare
        forceField
        label="Price"
        errorMessage="Too high"
        isInvalid
      />,
    );

    expect(screen.queryByTestId('Field')).not.toBeInTheDocument();
    expect(screen.queryByTestId('FieldMessage')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Price' })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });
});
