import { I18nProvider as AriaI18nProvider } from 'react-aria';

import { createUIKitI18n } from '../../../i18n';
import {
  act,
  fireEvent,
  render,
  renderWithRoot,
  screen,
  userEvent,
  waitFor,
} from '../../../test';
import { Button } from '../../actions/Button/Button';
import { Content } from '../../content/Content';
import { Form } from '../../form/Form/index';
import { createFormController } from '../../form/Form/modern/controller';
import { Dialog } from '../../overlays/Dialog/Dialog';
import { DialogTrigger } from '../../overlays/Dialog/DialogTrigger';
import { Root } from '../../Root';

import { NumberInput } from './NumberInput';

import type { FieldValidationRule } from '../../../shared/form';

vi.mock('../../../_internal/hooks/use-warn');

describe('<NumberInput />', () => {
  it('shows the invalid state and message from validate', async () => {
    const { getByRole, getByText } = render(
      <NumberInput
        label="Quantity"
        validate={(value) => (value > 10 ? 'Too many' : null)}
      />,
    );

    const input = getByRole('textbox');

    await userEvent.type(input, '20');
    await userEvent.tab();

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input.closest('[data-invalid]')).not.toBeNull();
    expect(getByText('Too many')).toBeInTheDocument();
  });

  describe('validate before the field is touched', () => {
    function renderAtLeastFive() {
      return renderWithRoot(
        <NumberInput
          label="Quantity"
          validate={(value) =>
            Number.isNaN(value) || value < 5 ? 'At least 5' : null
          }
        />,
      );
    }

    it('shows nothing for the empty value the field mounts with', () => {
      renderAtLeastFive();

      expect(screen.getByRole('textbox').closest('[data-invalid]')).toBeNull();
      expect(screen.queryByText('At least 5')).not.toBeInTheDocument();
    });

    it('shows the error once the user leaves the field', async () => {
      renderAtLeastFive();
      const input = screen.getByRole('textbox');

      await userEvent.click(input);
      await userEvent.tab();

      expect(input.closest('[data-invalid]')).not.toBeNull();
      expect(screen.getByText('At least 5')).toBeInTheDocument();
    });

    it('shows the error once a stepper changes the value', async () => {
      renderAtLeastFive();

      await userEvent.click(
        screen.getByRole('button', { name: 'Increase Quantity' }),
      );

      expect(
        screen.getByRole('textbox').closest('[data-invalid]'),
      ).not.toBeNull();
      expect(screen.getByText('At least 5')).toBeInTheDocument();
    });

    it('waits for the typed number to commit', async () => {
      renderAtLeastFive();
      const input = screen.getByRole('textbox');

      await userEvent.type(input, '7');

      expect(input.closest('[data-invalid]')).toBeNull();
      expect(screen.queryByText('At least 5')).not.toBeInTheDocument();
    });
  });

  it('clears a controlled value set to null and stays controlled', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { getByRole, rerender } = render(
      <NumberInput label="Quantity" value={5} onChange={() => {}} />,
    );

    expect(getByRole('textbox')).toHaveValue('5');

    rerender(<NumberInput label="Quantity" value={null} onChange={() => {}} />);

    expect(getByRole('textbox')).toHaveValue('');
    expect(warn).not.toHaveBeenCalledWith(
      expect.stringMatching(/controlled to uncontrolled/),
    );

    warn.mockRestore();
  });

  it('merges wrapperProps with the group props', () => {
    const { container } = render(
      <NumberInput label="Quantity" wrapperProps={{ 'data-custom': 'qty' }} />,
    );

    const wrapper = container.querySelector('[data-custom="qty"]');

    expect(wrapper).toHaveAttribute('role', 'group');
    expect(wrapper).toContainElement(screen.getByRole('textbox'));
  });

  describe('steppers', () => {
    it.each([
      ['a text label', { label: 'Quantity' }],
      ['a rich label', { label: <strong>Quantity</strong> }],
      ['aria-label', { 'aria-label': 'Quantity' }],
    ])('names the steppers after the field with %s', (_, props) => {
      renderWithRoot(<NumberInput {...props} />);

      expect(
        screen.getByRole('button', { name: 'Increase Quantity' }),
      ).toBeVisible();
      expect(
        screen.getByRole('button', { name: 'Decrease Quantity' }),
      ).toBeVisible();
    });

    // React Aria ships no Vietnamese strings, so its own names stay English.
    it('uses the UI Kit translation of the stepper names', () => {
      render(
        <Root i18n={createUIKitI18n('vi-VN')}>
          <NumberInput label="Quantity" />
        </Root>,
      );

      expect(
        screen.getByRole('button', { name: 'Tăng Quantity' }),
      ).toBeVisible();
      expect(
        screen.getByRole('button', { name: 'Giảm Quantity' }),
      ).toBeVisible();
    });

    // The label is composed in through `aria-labelledby`, so the translated
    // name must read on its own, without a `{{label}}` slot left empty.
    it('uses the translated name without a slot when the label is not text', () => {
      render(
        <Root i18n={createUIKitI18n('ja-JP')}>
          <NumberInput label={<strong>数量</strong>} />
        </Root>,
      );

      expect(screen.getByRole('button', { name: '増やす 数量' })).toBeVisible();
      expect(screen.getByRole('button', { name: '減らす 数量' })).toBeVisible();
    });

    it('keeps incrementAriaLabel and decrementAriaLabel from the caller', () => {
      renderWithRoot(
        <NumberInput
          label="Quantity"
          incrementAriaLabel="Add one"
          decrementAriaLabel="Remove one"
        />,
      );

      expect(screen.getByRole('button', { name: 'Add one' })).toBeVisible();
      expect(screen.getByRole('button', { name: 'Remove one' })).toBeVisible();
    });

    it('keeps a surrounding popover open when stepping', async () => {
      renderWithRoot(
        <DialogTrigger type="popover">
          <Button>Settings</Button>
          <Dialog aria-label="Settings">
            <Content>
              <NumberInput label="Quantity" defaultValue={1} />
            </Content>
          </Dialog>
        </DialogTrigger>,
      );

      await userEvent.click(screen.getByRole('button', { name: 'Settings' }));
      await waitFor(() => expect(screen.getByRole('dialog')).toBeVisible());

      await userEvent.click(
        screen.getByRole('button', { name: 'Increase Quantity' }),
      );
      // A Button's press dismisses its popover through the event bus, which
      // delivers on a later task.
      await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

      expect(screen.getByRole('textbox')).toHaveValue('2');
      expect(screen.getByRole('dialog')).toBeVisible();
    });
  });

  it('calls onKeyDown and onKeyUp with the key', async () => {
    const onKeyDown = vi.fn((e) => e.key);
    const onKeyUp = vi.fn((e) => e.key);
    const { getByRole } = render(
      <NumberInput label="test" onKeyDown={onKeyDown} onKeyUp={onKeyUp} />,
    );

    await userEvent.type(getByRole('textbox'), '4{ArrowUp}');

    expect(onKeyDown.mock.results.map((r) => r.value)).toEqual([
      '4',
      'ArrowUp',
    ]);
    expect(onKeyUp.mock.results.map((r) => r.value)).toEqual(['4', 'ArrowUp']);
    expect(getByRole('textbox')).toHaveValue('5');
  });

  // React Aria runs the number field's own keys before the user handler, so
  // `preventDefault()` there cannot cancel them — see "Keyboard Events" in the
  // docs. That order is what lets an Enter handler read the committed number.
  it('commits the typed number before onKeyDown sees Enter', async () => {
    const calls: string[] = [];
    const { getByRole } = render(
      <NumberInput
        label="test"
        onChange={(value) => calls.push(`change:${value}`)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') calls.push('keydown:Enter');
        }}
      />,
    );

    await userEvent.type(getByRole('textbox'), '42{Enter}');

    expect(calls).toEqual(['change:42', 'keydown:Enter']);
  });

  // A disabled field with a tooltip keeps its focus so the keyboard reaches
  // the tooltip; it must not step or take text while it has it.
  it('neither steps nor takes text while disabled with a tooltip', async () => {
    const onChange = vi.fn();

    renderWithRoot(
      <NumberInput
        isDisabled
        aria-label="Font size"
        defaultValue={11}
        tooltip="Turn data labels on to change this"
        onChange={onChange}
      />,
    );

    const input = screen.getByRole('textbox');

    await userEvent.tab();

    expect(input).toHaveFocus();
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Turn data labels on to change this',
    );

    await userEvent.keyboard('{ArrowUp}{ArrowDown}{PageUp}{End}5');
    fireEvent.wheel(input, { deltaY: -10 });

    expect(input).toHaveValue('11');
    expect(onChange).not.toHaveBeenCalled();
    expect(
      screen.getByRole('button', { name: 'Increase Font size' }),
    ).toBeDisabled();
  });

  // React Aria commits a number field's value on blur, formatted, so passing
  // through would round a value the user can't edit.
  it('keeps its value when focus passes through while disabled with a tooltip', async () => {
    const onChange = vi.fn();

    renderWithRoot(
      <>
        <NumberInput
          isDisabled
          aria-label="Ratio"
          defaultValue={3.14159}
          tooltip="Locked by the template"
          onChange={onChange}
        />
        <button type="button">After</button>
      </>,
    );

    await userEvent.tab();

    expect(screen.getByRole('textbox')).toHaveFocus();

    await userEvent.tab();

    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('steps on ArrowUp even when onKeyDown prevents the key', async () => {
    const onKeyDown = vi.fn((e) => e.preventDefault());
    const { getByRole } = render(
      <NumberInput label="test" defaultValue={1} onKeyDown={onKeyDown} />,
    );

    await userEvent.type(getByRole('textbox'), '{ArrowUp}');

    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(getByRole('textbox')).toHaveValue('2');
  });

  it.each([
    ['ArrowUp', true],
    ['4', false],
  ] as const)(
    'exposes native default prevention for %s before the callback',
    (key, prevented) => {
      const onKeyDown = vi.fn((event) => [
        event.defaultPrevented,
        event.isDefaultPrevented(),
        event.nativeEvent.defaultPrevented,
      ]);
      const { getByRole } = render(
        <NumberInput label="test" defaultValue={1} onKeyDown={onKeyDown} />,
      );

      fireEvent.keyDown(getByRole('textbox'), { key });

      expect(onKeyDown).toHaveBeenCalledTimes(1);
      expect(onKeyDown.mock.results[0].value).toEqual([
        prevented,
        prevented,
        prevented,
      ]);
    },
  );

  it.each(['Enter', 'ArrowUp'])(
    'lets onKeyDown continue %s after native number handling',
    (key) => {
      const calls: string[] = [];
      const { getByRole } = render(
        <div onKeyDown={(e) => calls.push(`parent:${e.key}`)}>
          <NumberInput
            label="test"
            defaultValue={1}
            onChange={(value) => calls.push(`change:${value}`)}
            onKeyDown={(e) => {
              calls.push(`input:${e.key}`);
              e.continuePropagation();
            }}
          />
        </div>,
      );

      const input = getByRole('textbox');
      if (key === 'Enter') {
        fireEvent.change(input, { target: { value: '42' } });
      }
      fireEvent.keyDown(input, { key });

      expect(calls).toEqual([
        `change:${key === 'Enter' ? 42 : 2}`,
        `input:${key}`,
        `parent:${key}`,
      ]);
    },
  );

  it.each([false, true])(
    'stops Enter without continuation when a callback is present: %s',
    (hasCallback) => {
      const calls: string[] = [];
      const { getByRole } = render(
        <div onKeyDown={(e) => calls.push(`parent:${e.key}`)}>
          <NumberInput
            label="test"
            onChange={(value) => calls.push(`change:${value}`)}
            onKeyDown={
              hasCallback ? (e) => calls.push(`input:${e.key}`) : undefined
            }
          />
        </div>,
      );

      const input = getByRole('textbox');
      fireEvent.change(input, { target: { value: '42' } });
      fireEvent.keyDown(input, { key: 'Enter' });

      expect(calls).toEqual(
        hasCallback ? ['change:42', 'input:Enter'] : ['change:42'],
      );
    },
  );

  it('lets an ordinary key reach ancestors after its callback', () => {
    const calls: string[] = [];
    const { getByRole } = render(
      <div onKeyDown={(e) => calls.push(`parent:${e.key}`)}>
        <NumberInput
          label="test"
          onKeyDown={(e) => calls.push(`input:${e.key}`)}
        />
      </div>,
    );

    fireEvent.keyDown(getByRole('textbox'), { key: '4' });

    expect(calls).toEqual(['input:4', 'parent:4']);
  });

  it('steps and propagates ArrowUp when the callback prevents default', () => {
    const calls: string[] = [];
    const { getByRole } = render(
      <div onKeyDown={(e) => calls.push(`parent:${e.key}`)}>
        <NumberInput
          label="test"
          defaultValue={1}
          onChange={(value) => calls.push(`change:${value}`)}
          onKeyDown={(e) => {
            calls.push(`input:${e.key}`);
            e.preventDefault();
          }}
        />
      </div>,
    );

    fireEvent.keyDown(getByRole('textbox'), { key: 'ArrowUp' });

    expect(calls).toEqual(['change:2', 'input:ArrowUp', 'parent:ArrowUp']);
  });

  // Keys other than Enter go on by default, so stopping one is how a callback
  // holds it; that must still hold Escape and Tab.
  it.each(['Escape', 'Tab'])('keeps a %s the callback stops', (key) => {
    const onParentKeyDown = vi.fn();
    const { getByRole } = render(
      <div onKeyDown={onParentKeyDown}>
        <NumberInput label="test" onKeyDown={(e) => e.stopPropagation()} />
      </div>,
    );

    fireEvent.keyDown(getByRole('textbox'), { key });

    expect(onParentKeyDown).not.toHaveBeenCalled();
  });

  it.each([false, true])(
    'provides an Aria keyup event with continuation: %s',
    (shouldContinue) => {
      const calls: string[] = [];
      const { getByRole } = render(
        <div onKeyUp={(e) => calls.push(`parent:${e.key}`)}>
          <NumberInput
            label="test"
            onKeyUp={(e) => {
              calls.push(`input:${e.key}`);
              if (shouldContinue) e.continuePropagation();
            }}
          />
        </div>,
      );

      fireEvent.keyUp(getByRole('textbox'), { key: '4' });

      expect(calls).toEqual(
        shouldContinue ? ['input:4', 'parent:4'] : ['input:4'],
      );
    },
  );

  it('keeps readonly keyboard callbacks without stepping its value', () => {
    const calls: string[] = [];
    const onChange = vi.fn();
    const { getByRole } = render(
      <NumberInput
        label="test"
        isReadOnly
        defaultValue={1}
        onChange={onChange}
        onKeyDown={(e) => calls.push(`down:${e.key}`)}
        onKeyUp={(e) => calls.push(`up:${e.key}`)}
      />,
    );

    const input = getByRole('textbox');
    fireEvent.keyDown(input, { key: 'Escape' });
    fireEvent.keyUp(input, { key: 'Escape' });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    fireEvent.keyUp(input, { key: 'ArrowUp' });

    expect(calls).toEqual([
      'down:Escape',
      'up:Escape',
      'down:ArrowUp',
      'up:ArrowUp',
    ]);
    expect(onChange).not.toHaveBeenCalled();
    expect(input).toHaveValue('1');
  });

  describe('suffix order', () => {
    // Reads the Suffix slot in DOM order: the unit, each stepper button, the
    // validation/loading `State` and a trailing action.
    function readSuffixSlot(container: HTMLElement) {
      const slot = container.querySelector('[data-element="Suffix"]');

      return Array.from(
        slot?.querySelectorAll(
          '[data-qa="unit"], [data-qa="action"], button, [data-element="State"]',
        ) ?? [],
      ).map((el) =>
        el.matches('button')
          ? 'stepper'
          : (el.getAttribute('data-qa') ?? el.getAttribute('data-element')),
      );
    }

    it.each(['small', 'medium', 'large'] as const)(
      'puts a unit suffix before the steppers by default (%s)',
      (size) => {
        const { container } = render(
          <NumberInput
            aria-label="Width"
            size={size}
            value={40}
            suffix={<span data-qa="unit">px</span>}
          />,
        );

        expect(readSuffixSlot(container)).toEqual([
          'unit',
          'stepper',
          'stepper',
        ]);
      },
    );

    it('puts the suffix before the steppers with suffixPosition="before"', () => {
      const { container } = render(
        <NumberInput
          aria-label="Width"
          value={40}
          suffix={<span data-qa="unit">px</span>}
          suffixPosition="before"
        />,
      );

      expect(readSuffixSlot(container)).toEqual(['unit', 'stepper', 'stepper']);
    });

    it('puts the suffix after the steppers with suffixPosition="after"', () => {
      const { container } = render(
        <NumberInput
          aria-label="Width"
          value={40}
          suffix={<span data-qa="unit">px</span>}
          suffixPosition="after"
        />,
      );

      expect(readSuffixSlot(container)).toEqual(['stepper', 'stepper', 'unit']);
    });

    it.each([undefined, 'before', 'after'] as const)(
      'renders only the suffix when the stepper is hidden (suffixPosition=%s)',
      (suffixPosition) => {
        const { container } = render(
          <NumberInput
            hideStepper
            aria-label="Width"
            value={40}
            suffix={<span data-qa="unit">px</span>}
            suffixPosition={suffixPosition}
          />,
        );

        expect(readSuffixSlot(container)).toEqual(['unit']);
      },
    );

    it.each([undefined, 'after'] as const)(
      'keeps the loading state first and actions last (suffixPosition=%s)',
      (suffixPosition) => {
        const { container } = render(
          <NumberInput
            isLoading
            aria-label="Width"
            value={40}
            suffix={<span data-qa="unit">px</span>}
            suffixPosition={suffixPosition}
            actions={<span data-qa="action">+</span>}
          />,
        );

        const steppers = ['stepper', 'stepper'];

        expect(readSuffixSlot(container)).toEqual([
          'State',
          ...(suffixPosition === 'after'
            ? [...steppers, 'unit']
            : ['unit', ...steppers]),
          'action',
        ]);
      },
    );

    it('renders no Suffix slot without a suffix when the stepper is hidden', () => {
      const { container } = render(
        <NumberInput hideStepper aria-label="Width" value={40} />,
      );

      expect(
        container.querySelector('[data-element="Suffix"]'),
      ).not.toBeInTheDocument();
    });
  });

  describe('isInteger', () => {
    const renderInteger = (props = {}, locale = 'en-US') => {
      const onChange = vi.fn();
      const utils = render(
        <AriaI18nProvider locale={locale}>
          <NumberInput
            isInteger
            label="Amount"
            minValue={0}
            onChange={onChange}
            {...props}
          />
        </AriaI18nProvider>,
      );

      return { ...utils, input: utils.getByRole('textbox'), onChange };
    };

    it('keeps a typed fraction and refuses it, instead of dropping its separator', async () => {
      const { input, onChange, getByText } = renderInteger();

      await userEvent.type(input, '1000.50');
      await userEvent.tab();

      // `maximumFractionDigits: 0` drops the "." here, and commits 100050.
      expect(input).toHaveValue('1,000.5');
      expect(onChange).toHaveBeenLastCalledWith(1000.5);
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(getByText('Enter a whole number.')).toBeInTheDocument();
    });

    it('keeps a pasted fraction instead of rounding it', async () => {
      const { input, onChange, getByText } = renderInteger();

      await userEvent.click(input);
      await userEvent.paste('1000.50');
      await userEvent.tab();

      expect(input).toHaveValue('1,000.5');
      expect(onChange).toHaveBeenLastCalledWith(1000.5);
      expect(getByText('Enter a whole number.')).toBeInTheDocument();
    });

    it.each([
      ['1000.9999', '1,000.9999', 1000.9999, {}],
      ['1000.0001', '1,000.0001', 1000.0001, {}],
      [
        '1000.50',
        '1,000.5',
        1000.5,
        { formatOptions: { maximumFractionDigits: 0 } },
      ],
    ])(
      'keeps every fraction digit of %s, %s, beyond the formatter default',
      async (typed, shown, committed, props) => {
        const { input, onChange, getByText } = renderInteger(props);

        await userEvent.type(input, typed);
        await userEvent.tab();

        // React Aria rounds to 3 fraction digits by default, to 1001 and 1000.
        expect(input).toHaveValue(shown);
        expect(onChange).toHaveBeenLastCalledWith(committed);
        expect(input).toHaveAttribute('aria-invalid', 'true');
        expect(getByText('Enter a whole number.')).toBeInTheDocument();
      },
    );

    it('takes a whole number with a group separator', async () => {
      const { input, onChange, queryByText } = renderInteger();

      await userEvent.type(input, '1,000');
      await userEvent.tab();

      expect(onChange).toHaveBeenLastCalledWith(1000);
      expect(input).not.toHaveAttribute('aria-invalid');
      expect(queryByText('Enter a whole number.')).not.toBeInTheDocument();
    });

    it('reads "." as the group separator in de-DE', async () => {
      const { input, onChange } = renderInteger({}, 'de-DE');

      await userEvent.type(input, '1.000');
      await userEvent.tab();

      expect(input).toHaveValue('1.000');
      expect(onChange).toHaveBeenLastCalledWith(1000);
      expect(input).not.toHaveAttribute('aria-invalid');
    });

    it('refuses a fraction typed with "," in de-DE', async () => {
      const { input, onChange } = renderInteger({}, 'de-DE');

      await userEvent.type(input, '1000,5');
      await userEvent.tab();

      expect(input).toHaveValue('1.000,5');
      expect(onChange).toHaveBeenLastCalledWith(1000.5);
      expect(input).toHaveAttribute('aria-invalid', 'true');
    });

    it('translates its message', async () => {
      render(
        <Root i18n={createUIKitI18n('de-DE')}>
          <NumberInput isInteger label="Betrag" minValue={0} />
        </Root>,
      );
      const input = screen.getByRole('textbox');

      await userEvent.type(input, '1000,5');
      await userEvent.tab();

      expect(
        screen.getByText('Geben Sie eine ganze Zahl ein.'),
      ).toBeInTheDocument();
    });

    // A currency shows 2 fraction digits by default.
    it('shows a whole currency amount without cents', () => {
      const { input } = renderInteger({
        defaultValue: 1000,
        formatOptions: { style: 'currency', currency: 'USD' },
      });

      expect(input).toHaveValue('$1,000');
    });

    it('leaves an emptied field to isRequired', async () => {
      const { input, queryByText } = renderInteger({ defaultValue: 5 });

      await userEvent.clear(input);
      await userEvent.tab();

      expect(input).not.toHaveAttribute('aria-invalid');
      expect(queryByText('Enter a whole number.')).not.toBeInTheDocument();
    });

    it('runs the caller’s validate for a whole number', async () => {
      const { input, getByText } = renderInteger({
        validate: (value: number) => (value > 10 ? 'Too many' : null),
      });

      await userEvent.type(input, '20');
      await userEvent.tab();

      expect(getByText('Too many')).toBeInTheDocument();
    });

    it('shows its message without a label', async () => {
      const { input, getByText } = renderInteger({
        label: undefined,
        'aria-label': 'Amount',
      });

      await userEvent.type(input, '1.5');
      await userEvent.tab();

      expect(getByText('Enter a whole number.')).toBeInTheDocument();
    });

    describe('on an iPhone', () => {
      beforeEach(() => {
        vi.spyOn(navigator, 'platform', 'get').mockReturnValue('iPhone');
      });

      afterEach(() => {
        vi.restoreAllMocks();
      });

      it('asks for the digit keyboard', () => {
        const { input } = renderInteger();

        expect(input).toHaveAttribute('inputmode', 'numeric');
      });

      it('keeps the decimal keyboard without isInteger', () => {
        const { input } = renderInteger({ isInteger: false });

        expect(input).toHaveAttribute('inputmode', 'decimal');
      });

      it('keeps the full keyboard when the field takes negatives', () => {
        const { input } = renderInteger({ minValue: undefined });

        // The iPhone digit pad has no minus key.
        expect(input).toHaveAttribute('inputmode', 'text');
      });
    });

    // A descriptor's own options replace the input's `rules`, so the
    // control's rule has to reach the binding past them.
    describe.each(['legacy', 'name', 'descriptor'] as const)(
      'in a form bound by %s',
      (binding) => {
        const renderInForm = (rules?: FieldValidationRule[]) => {
          const onSubmit = vi.fn();
          const modern = createFormController<{ amount?: number }>();
          const input = (
            <>
              <NumberInput
                isInteger
                label="Amount"
                minValue={0}
                {...(binding === 'descriptor'
                  ? {
                      field: modern.field('amount', {
                        rules,
                        validate: (value) =>
                          value === 13 ? 'Unlucky' : undefined,
                      }),
                    }
                  : { name: 'amount', rules })}
              />
              <Form.Submit>Save</Form.Submit>
            </>
          );

          function Legacy() {
            const [form] = Form.useForm();

            return (
              <Form form={form} onSubmit={onSubmit}>
                {input}
              </Form>
            );
          }

          renderWithRoot(
            binding === 'legacy' ? (
              <Legacy />
            ) : (
              <Form form={modern} onSubmit={onSubmit}>
                {input}
              </Form>
            ),
          );

          return { onSubmit, input: screen.getByRole('textbox') };
        };
        const save = () =>
          userEvent.click(screen.getByRole('button', { name: 'Save' }));

        it('does not submit a fraction', async () => {
          const { onSubmit, input } = renderInForm();

          await userEvent.type(input, '1000.50');
          await save();

          await waitFor(() => {
            expect(input).toHaveAttribute('aria-invalid', 'true');
          });
          expect(screen.getByText('Enter a whole number.')).toBeInTheDocument();
          expect(onSubmit).not.toHaveBeenCalled();
        });

        it('shows the caller’s own integer message instead, once', async () => {
          const message = 'Enter a whole dollar amount, without cents.';
          const { onSubmit, input } = renderInForm([
            { type: 'integer', message },
          ]);

          await userEvent.type(input, '1000.50');
          await userEvent.tab();

          // Not even before the form's own check settles.
          expect(screen.queryByText('Enter a whole number.')).toBeNull();

          await save();

          await waitFor(() => {
            expect(input).toHaveAttribute('aria-invalid', 'true');
          });
          expect(screen.getAllByText(message)).toHaveLength(1);
          expect(screen.queryByText('Enter a whole number.')).toBeNull();
          expect(onSubmit).not.toHaveBeenCalled();
        });

        it('keeps its own message for a caller rule without a text one', async () => {
          const { onSubmit, input } = renderInForm([{ type: 'integer' }]);

          await userEvent.type(input, '1000.50');
          await save();

          await waitFor(() => {
            expect(input).toHaveAttribute('aria-invalid', 'true');
          });
          expect(screen.getAllByText('Enter a whole number.')).toHaveLength(1);
          expect(onSubmit).not.toHaveBeenCalled();
        });

        it('refuses a fraction a caller rule lets through', async () => {
          const { onSubmit, input } = renderInForm([
            { type: 'integer', message: 'Own', transform: Math.round },
          ]);

          await userEvent.type(input, '1000.50');
          await save();

          await waitFor(() => {
            expect(screen.getAllByText('Own')).toHaveLength(1);
          });
          expect(onSubmit).not.toHaveBeenCalled();
        });

        it('submits a whole number', async () => {
          const { onSubmit, input } = renderInForm();

          await userEvent.type(input, '1000');
          await save();

          await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
          expect(onSubmit.mock.calls[0][0]).toEqual({ amount: 1000 });
        });

        it('submits while empty', async () => {
          const { onSubmit } = renderInForm();

          await save();

          await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
        });

        if (binding === 'descriptor') {
          it('keeps the descriptor’s own validate', async () => {
            const { onSubmit, input } = renderInForm();

            await userEvent.type(input, '13');
            await save();

            await waitFor(() => {
              expect(screen.getByText('Unlucky')).toBeInTheDocument();
            });
            expect(onSubmit).not.toHaveBeenCalled();
          });
        }
      },
    );
  });

  describe('in a native form', () => {
    const formValue = (container: HTMLElement, name: string) =>
      new FormData(container.querySelector('form')!).get(name);

    it('submits the number under its name, not the formatted text', () => {
      const { container, getByRole } = render(
        <form>
          <NumberInput name="qty" label="Quantity" defaultValue={1234.5} />
        </form>,
      );

      expect(getByRole('textbox')).toHaveValue('1,234.5');
      expect(formValue(container, 'qty')).toBe('1234.5');
    });

    it('submits an empty string while empty', () => {
      const { container } = render(
        <form>
          <NumberInput name="qty" label="Quantity" />
        </form>,
      );

      expect(formValue(container, 'qty')).toBe('');
    });

    it('submits the typed number when Enter submits the form', async () => {
      const onSubmit = vi.fn((event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        return new FormData(event.currentTarget).get('qty');
      });
      const { getByRole } = render(
        <form onSubmit={onSubmit}>
          <NumberInput name="qty" label="Quantity" />
          <button type="submit">Save</button>
        </form>,
      );

      await userEvent.type(getByRole('textbox', { name: 'Quantity' }), '42');
      await userEvent.keyboard('{Enter}');

      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(onSubmit).toHaveReturnedWith('42');
    });

    it('submits nothing while disabled', () => {
      const { container } = render(
        <form>
          <NumberInput isDisabled name="qty" label="Quantity" value={3} />
        </form>,
      );

      expect(formValue(container, 'qty')).toBeNull();
    });

    it('renders no hidden input without a name', () => {
      const { container } = render(
        <form>
          <NumberInput label="Quantity" value={3} />
        </form>,
      );

      expect(
        container.querySelector('input[type="hidden"]'),
      ).not.toBeInTheDocument();
    });
  });
});
