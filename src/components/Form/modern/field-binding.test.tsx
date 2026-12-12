import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, Suspense } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';

import { renderWithForm, renderWithRoot } from '../../../test/render';
import { wrapWithField } from '../../../utils/wrap-with-field';
import { Checkbox } from '../../Checkbox/Checkbox';
import { CheckboxGroup } from '../../Checkbox/CheckboxGroup';
import { CommandTextArea } from '../../CommandTextArea/CommandTextArea';
import { NumberInput } from '../../NumberInput/NumberInput';
import { Radio } from '../../RadioGroup/Radio';
import { RadioGroup } from '../../RadioGroup/RadioGroup';
import { Select } from '../../Select/Select';
import { Slider } from '../../Slider/Slider';
import { TextInput } from '../../TextInput/TextInput';
import { TextInputMapper } from '../../TextInputMapper/TextInputMapper';
import { Form } from '../index';
import { useFieldProps } from '../use-field/use-field-props';

import { createFormController, getControllerInternals } from './controller';

import type { FieldBaseProps } from '../../../types/form';
import type { FormController } from './controller';

function Control(
  input: FieldBaseProps & {
    value?: string;
    defaultValue?: string;
    onChange?: (value: string) => void;
    onBlur?: () => void;
    onRender?: () => void;
  },
) {
  const props = useFieldProps(input, {
    valuePropsMapper: ({ value, onChange }) => ({
      value: value ?? '',
      onChange,
    }),
  });
  props.onRender?.();
  return wrapWithField(
    <input
      id={props.id}
      aria-label={String(props.label ?? 'custom')}
      value={props.value ?? ''}
      onChange={(event) => props.onChange?.(event.target.value)}
      onBlur={props.onBlur}
      aria-invalid={props.isInvalid}
    />,
    props,
  );
}

afterEach(() => vi.restoreAllMocks());

describe('modern field binding', () => {
  it('normalizes grouped input rules before required detection and validation', async () => {
    const form = createFormController({ defaultValues: { name: '' } });
    const view = renderWithRoot(
      <Form form={form}>
        <TextInput
          name="name"
          label="Name"
          isRequired
          rules={[[{ required: true, message: 'Choose a name' }]]}
        />
      </Form>,
    );
    await act(async () => {
      await form.validate();
    });
    expect(view.getByText('Choose a name')).toBeInTheDocument();
    expect(form.getFieldSnapshot('name')?.errors).toEqual(['Choose a name']);
  });

  it('renders only the changed input and affected selectors', () => {
    const owner = vi.fn();
    const shell = vi.fn();
    const a = vi.fn();
    const b = vi.fn();
    const selected = vi.fn();
    let form!: FormController<{ a: string; b: string }>;
    function Shell() {
      shell();
      return (
        <Form form={form}>
          <Control name="a" label="A" onRender={a} />
          <Control name="b" label="B" onRender={b} />
          <Form.Subscribe selector={(state) => state.values.a}>
            {(value) => {
              selected(value);
              return null;
            }}
          </Form.Subscribe>
        </Form>
      );
    }
    function Owner() {
      owner();
      form = Form.useController({ defaultValues: { a: 'a', b: 'b' } });
      return <Shell />;
    }
    const view = render(<Owner />);
    for (const spy of [owner, shell, a, b, selected]) spy.mockClear();
    act(() =>
      form.batch(() => {
        form.setValue('a', 'next');
        form.touch('a');
      }),
    );
    expect(a).toHaveBeenCalledTimes(1);
    expect(selected).toHaveBeenCalledExactlyOnceWith('next');
    expect(b).not.toHaveBeenCalled();
    expect(owner).not.toHaveBeenCalled();
    expect(shell).not.toHaveBeenCalled();
    a.mockClear();
    act(() => form.touch('a', false));
    expect(a).not.toHaveBeenCalled();
    view.unmount();
    expect(
      getControllerInternals(form, 'test').store.debug.listenerCount(),
    ).toBe(0);
    expect(
      getControllerInternals(form, 'test').store.debug.registrationCount(),
    ).toBe(0);
  });

  it('binds a custom control, preserves caller callbacks, and shows ReactNode errors', async () => {
    const onChange = vi.fn();
    const onBlur = vi.fn();
    const notify = vi.fn();
    const form = createFormController({
      defaultValues: { a: '' },
      onValuesChange: notify,
    });
    const view = render(
      <Control
        form={form}
        name="a"
        label="A"
        onChange={onChange}
        onBlur={onBlur}
      />,
    );
    await userEvent.type(view.getByRole('textbox'), 'x');
    await userEvent.tab();
    expect(form.getValue('a')).toBe('x');
    expect(onChange).toHaveBeenCalledExactlyOnceWith('x');
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledTimes(1);
    act(() =>
      form.setFieldErrors('a', [<strong key="error">Try again</strong>]),
    );
    expect(view.getByText('Try again')).toBeInTheDocument();
    expect(view.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
    expect(view.getByLabelText('A', { selector: 'input' })).toBe(
      view.getByRole('textbox'),
    );
  });

  it('shows errors set before the field mounts, and keeps them across a remount', () => {
    const form = createFormController<{ a?: string }>();
    act(() => form.setFieldErrors('a', ['Name is taken']));
    const view = render(<Control form={form} name="a" label="A" />);
    expect(view.getByText('Name is taken')).toBeInTheDocument();
    expect(view.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
    expect(form.getSnapshot().isInvalid).toBe(true);
    view.rerender(<></>);
    view.rerender(<Control form={form} name="a" label="A" />);
    expect(view.getByText('Name is taken')).toBeInTheDocument();
  });

  it('shows errors set before a field with a default value and rules mounts', () => {
    const form = createFormController<{ a?: string }>();
    act(() => form.setFieldErrors('a', ['Name is taken']));
    const view = render(
      <Control
        form={form}
        name="a"
        label="A"
        defaultValue="taken"
        rules={[{ required: true }]}
      />,
    );
    expect(view.getByRole('textbox')).toHaveValue('taken');
    expect(view.getByText('Name is taken')).toBeInTheDocument();
    expect(form.getSnapshot().isInvalid).toBe(true);
  });

  it('keeps form defaults, including null and undefined, ahead of field defaults', () => {
    const form = createFormController({
      defaultValues: { a: null, b: undefined } as {
        a: null;
        b: undefined;
        c?: string;
      },
    });
    const view = render(
      <Form form={form}>
        <Control name="a" label="A" defaultValue="field" />
        <Control name="b" label="B" defaultValue="field" />
        <Control name="c" label="C" defaultValue="first" />
      </Form>,
    );
    expect(form.getValues()).toEqual({ a: null, b: undefined, c: 'first' });
    view.rerender(
      <Form form={form}>
        <Control name="c" label="C" defaultValue="later" />
      </Form>,
    );
    expect(form.getValue('c')).toBe('first');
    expect(form.getSnapshot().isDirty).toBe(false);
  });

  it('honors explicit controller precedence and explicit detachment', async () => {
    const context = createFormController({ defaultValues: { a: 'context' } });
    const explicit = createFormController({ defaultValues: { a: 'explicit' } });
    const changed = vi.fn();
    const view = render(
      <Form form={context}>
        <Control name="a" label="A" form={explicit} />
        <Control
          name="b"
          label="B"
          form={undefined}
          value="detached"
          onChange={changed}
        />
      </Form>,
    );
    expect(view.getByRole('textbox', { name: 'A' })).toHaveValue('explicit');
    await userEvent.type(view.getByRole('textbox', { name: 'B' }), 'x');
    expect(changed).toHaveBeenCalled();
    expect(context.getActiveValues()).toEqual({});
    expect(explicit.getActiveValues()).toEqual({ a: 'explicit' });
  });

  it('switches names, controllers, and standalone mode without stale registrations', () => {
    const a = createFormController({
      defaultValues: { first: 'one', second: 'two' },
    });
    const b = createFormController({ defaultValues: { second: 'other' } });
    const view = render(<Control form={a} name="first" />);
    const id = view.getByRole('textbox').id;
    view.rerender(<Control form={a} name="second" />);
    expect(a.getActiveValues()).toEqual({ second: 'two' });
    expect(a.getValue('first')).toBe('one');
    expect(view.getByRole('textbox').id).not.toBe(id);
    view.rerender(<Control form={b} name="second" />);
    expect(a.getActiveValues()).toEqual({});
    expect(view.getByRole('textbox')).toHaveValue('other');
    view.rerender(<Control form={b} value="standalone" />);
    expect(b.getActiveValues()).toEqual({});
    expect(view.getByRole('textbox')).toHaveValue('standalone');
    view.rerender(<Control form={a} name="first" />);
    expect(view.getByRole('textbox')).toHaveValue('one');
  });

  it('releases the old registration and aborts validation when a nested input changes controller', async () => {
    const modern = createFormController({
      defaultValues: { profile: { name: 'modern' } },
    });
    const other = createFormController({
      defaultValues: { profile: { name: 'other' } },
    });
    let signal: AbortSignal | undefined;
    const validator = vi.fn((_rule, _value, context) => {
      signal = context.signal;
      return new Promise(() => {});
    });
    function Fixture({ mode }: { mode: 'modern' | 'other' }) {
      return (
        <TextInput
          form={mode === 'other' ? other : modern}
          name={['profile', 'name']}
          label="Name"
          rules={mode === 'modern' ? [{ validator }] : undefined}
        />
      );
    }
    const view = render(
      <StrictMode>
        <Fixture mode="other" />
      </StrictMode>,
    );
    const input = view.getByRole('textbox', { name: 'Name' });
    await userEvent.type(input, '!');
    expect(other.getValues()).toEqual({ profile: { name: 'other!' } });
    view.rerender(
      <StrictMode>
        <Fixture mode="modern" />
      </StrictMode>,
    );
    expect(view.getByRole('textbox', { name: 'Name' })).toBe(input);
    expect(other.getActiveValues()).toEqual({});
    expect(input).toHaveValue('modern');
    let pending!: ReturnType<typeof modern.validate>;
    act(() => {
      pending = modern.validate();
    });
    await waitFor(() => expect(validator).toHaveBeenCalledTimes(1));
    view.rerender(
      <StrictMode>
        <Fixture mode="other" />
      </StrictMode>,
    );
    expect(signal?.aborted).toBe(true);
    await act(async () => {
      expect((await pending).stale).toBe(true);
    });
    expect(modern.getActiveValues()).toEqual({});
    expect(modern.getValue(['profile', 'name'])).toBe('modern');
    expect(input).toHaveValue('other!');
    view.unmount();
    expect(
      getControllerInternals(other, 'test').store.debug.registrationCount(),
    ).toBe(0);
    expect(
      getControllerInternals(modern, 'test').store.debug.listenerCount(),
    ).toBe(0);
  });

  it.each([true, false])(
    'retains values through Strict Mode replay with preserve=%s',
    async (preserve) => {
      const form = createFormController({ defaultValues: { a: 'seed' } });
      form.setValue('a', 'before mount');
      const view = render(
        <StrictMode>
          <Control form={form} name="a" preserve={preserve} />
        </StrictMode>,
      );
      await act(async () => {});
      expect(view.getByRole('textbox')).toHaveValue('before mount');
      expect(form.getFieldSnapshot('a')?.registrationCount).toBe(1);
      await userEvent.type(view.getByRole('textbox'), '!');
      view.unmount();
      await act(async () => {});
      expect(form.getActiveValues()).toEqual({});
      expect(form.getValue('a')).toBe(preserve ? 'before mount!' : undefined);
      expect(
        getControllerInternals(form, 'test').store.debug.listenerCount(),
      ).toBe(0);
      expect(
        getControllerInternals(form, 'test').store.debug.registrationCount(),
      ).toBe(0);
    },
  );

  it('does not let deferred removal delete a value written after unmount', async () => {
    const form = createFormController({ defaultValues: { a: 'seed' } });
    const view = render(<Control form={form} name="a" preserve={false} />);
    act(() => {
      view.unmount();
      form.setValue('a', 'new owner');
    });
    await act(async () => {});
    expect(form.getValue('a')).toBe('new owner');
  });

  it('shares duplicate values but gives every input a unique accessible id', () => {
    const form = createFormController({ defaultValues: { a: 'shared' } });
    const other = createFormController({ defaultValues: { a: 'other' } });
    const view = render(
      <StrictMode>
        <Form form={form} name="settings">
          <Control name="a" label="First" />
          <Control name="a" label="Second" />
        </Form>
        <Form form={other} name="settings">
          <Control name="a" label="Other" />
        </Form>
      </StrictMode>,
    );
    const inputs = view.getAllByRole('textbox');
    expect(new Set(inputs.map((input) => input.id)).size).toBe(3);
    for (const label of ['First', 'Second', 'Other'])
      expect(
        view.getByLabelText(label, { selector: 'input' }),
      ).toBeInTheDocument();
    expect(form.getFieldSnapshot('a')?.registrationCount).toBe(2);
    view.rerender(
      <Form form={form}>
        <Control name="a" id="authored" label="One" />
      </Form>,
    );
    expect(view.getByLabelText('One', { selector: 'input' })).toHaveAttribute(
      'id',
      'authored',
    );
    expect(form.getValue('a')).toBe('shared');
  });

  it('does not register or seed an abandoned render', () => {
    const form = createFormController();
    const pending = new Promise(() => {});
    function Suspended(): never {
      useFieldProps({ form, name: 'a', defaultValue: 'never committed' });
      throw pending;
    }
    const before = form.getSnapshot();
    const view = render(
      <Suspense fallback="loading">
        <Suspended />
      </Suspense>,
    );
    expect(view.getByText('loading')).toBeInTheDocument();
    expect(form.getSnapshot()).toBe(before);
    expect(
      getControllerInternals(form, 'test').store.debug.registrationCount(),
    ).toBe(0);
    expect(
      getControllerInternals(form, 'test').store.debug.listenerCount(),
    ).toBe(0);
  });

  it.each(['literal', 'tuple', 'descriptor'] as const)(
    'hydrates a %s binding with stable ids and catches intervening writes',
    async (binding) => {
      const form = createFormController({
        defaultValues: { a: 'server', rows: [{ 'email.work': 'server' }] },
      });
      const path =
        binding === 'literal' ? 'a' : (['rows', 0, 'email.work'] as const);
      function Fixture() {
        const props = useFieldProps({
          form,
          name: path,
          ...(binding === 'descriptor' ? { field: form.field(path) } : {}),
          id: undefined as string | undefined,
          value: undefined as string | undefined,
        });
        return (
          <input id={props.id} name={props.name} value={props.value} readOnly />
        );
      }
      const before = form.getSnapshot();
      const container = document.createElement('div');
      container.innerHTML = renderToString(<Fixture />);
      document.body.append(container);
      const id = container.querySelector('input')!.id;
      expect(container.querySelector('input')).toHaveValue('server');
      expect(container.querySelector('input')).toHaveAttribute(
        'name',
        binding === 'literal' ? 'a' : 'rows.0.email\\.work',
      );
      expect(form.getSnapshot()).toBe(before);
      expect(
        getControllerInternals(form, 'test').store.debug.registrationCount(),
      ).toBe(0);
      form.setValue(path, 'client');
      const onRecoverableError = vi.fn();
      let root!: ReturnType<typeof hydrateRoot>;
      await act(async () => {
        root = hydrateRoot(container, <Fixture />, { onRecoverableError });
      });
      expect(container.querySelector('input')).toHaveValue('client');
      expect(container.querySelector('input')!.id).toBe(id);
      expect(onRecoverableError).not.toHaveBeenCalled();
      act(() => root.unmount());
      expect(
        getControllerInternals(form, 'test').store.debug.registrationCount(),
      ).toBe(0);
      expect(
        getControllerInternals(form, 'test').store.debug.listenerCount(),
      ).toBe(0);
      container.remove();
    },
  );

  it('honors shouldUpdate without touching or notifying a rejected change', async () => {
    const notify = vi.fn();
    const form = createFormController({
      defaultValues: { a: 'one' },
      onValuesChange: notify,
    });
    const shouldUpdate = vi.fn(() => false);
    const view = render(
      <Control form={form} name="a" shouldUpdate={shouldUpdate} />,
    );
    await userEvent.type(view.getByRole('textbox'), '!');
    expect(shouldUpdate).toHaveBeenCalledWith({ a: 'one' }, { a: 'one!' });
    expect(form.getValue('a')).toBe('one');
    expect(form.getSnapshot().isTouched).toBe(false);
    expect(notify).not.toHaveBeenCalled();
  });

  it('keeps duplicate fields active until their last cleanup and restores dropped defaults on reset', async () => {
    const form = createFormController({ defaultValues: { a: 'baseline' } });
    const view = render(
      <>
        <Control key="first" form={form} name="a" preserve={false} />
        <Control key="second" form={form} name="a" preserve={false} />
      </>,
    );
    act(() => form.setValue('a', 'edited'));
    view.rerender(
      <>
        <Control key="second" form={form} name="a" preserve={false} />
      </>,
    );
    await act(async () => {});
    expect(form.getActiveValues()).toEqual({ a: 'edited' });
    view.unmount();
    await act(async () => {});
    expect(form.getValue('a')).toBeUndefined();
    act(() => form.reset());
    expect(form.getValue('a')).toBe('baseline');
  });

  it('rejects an object that carries the brand without a controller behind it', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const stub = {
      [Symbol.for('@cube-dev/ui-kit/form-backend')]: 'modern',
    } as unknown as FormController;
    expect(() =>
      renderWithRoot(<TextInput name="a" label="A" form={stub} />),
    ).toThrow(
      'The "a" field requires a form controller created by Form.useController().',
    );
  });
});

describe('modern built-in input integration', () => {
  it('binds text, number, checkbox, and editor inputs and filters form-only DOM props', async () => {
    const form = createFormController({
      defaultValues: { text: '', number: 3, check: false, editor: '' },
    });
    const view = renderWithRoot(
      <Form form={form}>
        <TextInput name="text" label="Text" preserve={false} />
        <NumberInput name="number" label="Number" />
        <Checkbox name="check" label="Check" />
        <CommandTextArea name="editor" label="Editor" />
      </Form>,
    );
    await userEvent.type(view.getByRole('textbox', { name: 'Text' }), 'hello');
    await userEvent.clear(view.getByRole('textbox', { name: 'Number' }));
    await userEvent.type(view.getByRole('textbox', { name: 'Number' }), '7');
    await userEvent.tab();
    await userEvent.click(view.getByRole('checkbox', { name: 'Check' }));
    await userEvent.type(
      view.getByRole('combobox', { name: 'Editor' }),
      'message',
    );
    expect(form.getActiveValues()).toEqual({
      text: 'hello',
      number: 7,
      check: true,
      editor: 'message',
    });
    expect(
      view.container.querySelector(
        '[form],[preserve],[rules],[isequal],[validatetrigger]',
      ),
    ).toBeNull();
  });

  it('binds selection controls without registering group options', async () => {
    const form = createFormController({
      defaultValues: { pick: 'a', radio: 'a', checks: ['a'] },
    });
    const view = renderWithRoot(
      <Form form={form}>
        <Select name="pick" label="Pick">
          <Select.Item key="a">Alpha</Select.Item>
          <Select.Item key="b">Beta</Select.Item>
        </Select>
        <RadioGroup name="radio" label="Radio">
          <Radio value="a" name="option-a">
            First
          </Radio>
          <Radio value="b" name="option-b">
            Second
          </Radio>
        </RadioGroup>
        <CheckboxGroup name="checks" label="Checks">
          <Checkbox value="a" name="check-a">
            One
          </Checkbox>
          <Checkbox value="b" name="check-b">
            Two
          </Checkbox>
        </CheckboxGroup>
      </Form>,
    );
    await userEvent.click(view.getByRole('button', { name: /Pick/ }));
    await userEvent.click(await screen.findByRole('option', { name: 'Beta' }));
    await userEvent.click(view.getByRole('radio', { name: 'Second' }));
    await userEvent.click(view.getByRole('checkbox', { name: 'Two' }));
    expect(form.getActiveValues()).toEqual({
      pick: 'b',
      radio: 'b',
      checks: ['a', 'b'],
    });
    expect(
      getControllerInternals(form, 'test').store.debug.registrationCount(),
    ).toBe(3);
  });

  it('binds object mapper values and keeps nested controls detached', async () => {
    const form = createFormController({
      defaultValues: { mapping: { first: 'one' } },
    });
    const view = renderWithRoot(
      <Form form={form}>
        <TextInputMapper
          name="mapping"
          keyProps={{ placeholder: 'Key' }}
          valueProps={{ placeholder: 'Value' }}
        />
      </Form>,
    );
    const input = view.getByPlaceholderText('Value');
    await userEvent.clear(input);
    await userEvent.type(input, 'two');
    await userEvent.tab();
    await waitFor(() =>
      expect(form.getValue('mapping')).toEqual({ first: 'two' }),
    );
    expect(
      getControllerInternals(form, 'test').store.debug.registrationCount(),
    ).toBe(1);
  });
});

/**
 * An input can gain or lose its name or its controller after mount: every
 * hook stays mounted and the binding registers like a first mount.
 */
describe('rebinding after mount', () => {
  const CONTROLLED_STATE_WARNING =
    /changed from (un)?controlled to (un)?controlled/;

  function controlledStateWarnings(warn: ReturnType<typeof vi.spyOn>) {
    return warn.mock.calls
      .map((call) => String(call[0]))
      .filter((message) => CONTROLLED_STATE_WARNING.test(message));
  }

  it('an input that loses its name releases the field and keeps what was typed', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    function Fixture({ name }: { name?: string }) {
      return <TextInput name={name} label="A" />;
    }

    const { formInstance, rerender, getByRole } = renderWithForm(
      <Fixture name="a" />,
    );

    await userEvent.type(getByRole('textbox'), 'x');

    expect(formInstance.getValue('a')).toBe('x');

    rerender(<Fixture />);

    expect(formInstance.getActiveValues()).toEqual({});
    // React Aria keeps the last value when a control becomes uncontrolled,
    // and says so in development.
    expect(getByRole('textbox')).toHaveValue('x');
    expect(controlledStateWarnings(warn)).toEqual([
      'WARN: A component changed from controlled to uncontrolled.',
    ]);

    await userEvent.type(getByRole('textbox'), 'y');

    expect(getByRole('textbox')).toHaveValue('xy');
    expect(formInstance.getActiveValues()).toEqual({});
  });

  it('an input that gains a name binds like a first mount: typed text is dropped, the default seeds the field', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    function Fixture({ name }: { name?: string }) {
      return <TextInput name={name} label="A" defaultValue="init" />;
    }

    const { formInstance, rerender, getByRole, getByTestId } = renderWithForm(
      <Fixture />,
      { formProps: { name: 'shell' } },
    );

    await userEvent.type(getByRole('textbox'), 'x');

    expect(getByRole('textbox')).toHaveValue('initx');
    expect(formInstance.getActiveValues()).toEqual({});

    rerender(<Fixture name="gained" />);

    expect(formInstance.getActiveValues()).toEqual({ gained: 'init' });

    const input = getByRole('textbox');

    // The field, not the DOM, is the source of truth once bound: it starts
    // from `defaultValue`, which is also the dirty baseline.
    expect(input).toHaveValue('init');
    expect(formInstance.getFieldSnapshot('gained')?.dirty).toBe(false);
    expect(controlledStateWarnings(warn)).toEqual([
      'WARN: A component changed from uncontrolled to controlled.',
    ]);

    // The id is derived from the current binding, and the label follows it.
    expect(input.id).toMatch(/^shell_gained-/);
    expect(getByTestId('Label')).toHaveAttribute('for', input.id);

    await userEvent.type(input, 'y');

    expect(formInstance.getValue('gained')).toBe('inity');
    expect(formInstance.getFieldSnapshot('gained')?.dirty).toBe(true);

    act(() => {
      formInstance.reset();
    });

    expect(formInstance.getValue('gained')).toBe('init');
    expect(formInstance.getFieldSnapshot('gained')?.dirty).toBe(false);
  });

  it("a switch changes the id in one step: no commit carries the previous binding's id", async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    function Fixture({ name }: { name?: string }) {
      return <TextInput name={name} label="A" />;
    }

    const { rerender, getByRole, getByTestId } = renderWithForm(<Fixture />, {
      formProps: { name: 'shell' },
    });

    const input = getByRole('textbox');
    const label = getByTestId('Label');
    const ids: string[] = [input.getAttribute('id')!];
    const fors: string[] = [label.getAttribute('for')!];
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        const target = record.target as Element;

        if (target === input) ids.push(target.getAttribute('id')!);
        if (target === label) fors.push(target.getAttribute('for')!);
      }
    });

    observer.observe(input, { attributes: true, attributeFilter: ['id'] });
    observer.observe(label, { attributes: true, attributeFilter: ['for'] });

    for (const name of ['a', undefined, 'b']) {
      rerender(<Fixture name={name} />);
      // MutationObserver delivers records as microtasks.
      await act(async () => {});
    }

    observer.disconnect();

    // One transition per switch, so no commit can duplicate a sibling's id.
    expect(ids).toEqual([
      expect.not.stringMatching(/^shell_/),
      expect.stringMatching(/^shell_a-/),
      expect.not.stringMatching(/^shell_/),
      expect.stringMatching(/^shell_b-/),
    ]);
    expect(fors).toEqual(ids);
    // Binding, unbinding and binding again switch who owns the value.
    expect(controlledStateWarnings(warn)).toEqual([
      'WARN: A component changed from uncontrolled to controlled.',
      'WARN: A component changed from controlled to uncontrolled.',
      'WARN: A component changed from uncontrolled to controlled.',
    ]);
  });

  it('switching a name back and forth reuses the same id', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    function Fixture({ name }: { name?: string }) {
      return <TextInput name={name} label="A" />;
    }

    const { rerender, getByRole } = renderWithForm(<Fixture name="flip" />, {
      formProps: { name: 'shell' },
    });
    const id = getByRole('textbox').id;

    expect(id).toMatch(/^shell_flip-/);

    rerender(<Fixture />);
    rerender(<Fixture name="flip" />);

    await waitFor(() => expect(getByRole('textbox')).toHaveAttribute('id', id));
  });

  it.each([
    {
      component: 'NumberInput',
      render: (name?: string) => <NumberInput name={name} label="N" />,
      role: 'textbox',
    },
    {
      component: 'Slider',
      render: (name?: string) => (
        <Slider name={name} label="S" minValue={0} maxValue={10} />
      ),
      role: 'group',
    },
  ])(
    '$component keeps its label pointing at the element after the id changes',
    ({ render: renderInput, role }) => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});

      const { rerender, getByRole, getByTestId } = renderWithForm(
        renderInput(),
        { formProps: { name: 'shell' } },
      );

      const before = getByRole(role).getAttribute('id');

      expect(getByTestId('Label')).toHaveAttribute('for', before);

      rerender(renderInput('n'));

      // react-aria seeds its ids once; the components re-apply the current id.
      const after = getByRole(role).getAttribute('id');

      expect(after).toMatch(/^shell_n-/);
      expect(getByTestId('Label')).toHaveAttribute('for', after);
    },
  );

  it('a field created after mount carries its rules, so a late controller still validates it', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    let form!: FormController<{ a?: string }>;

    function Owner({ late }: { late: boolean }) {
      form = Form.useController<{ a?: string }>();

      return (
        <TextInput
          name="a"
          label="A"
          rules={[{ required: true }]}
          form={late ? form : undefined}
        />
      );
    }

    const { rerender } = renderWithRoot(<Owner late={false} />);

    expect(form.getActiveValues()).toEqual({});
    // Its rules have no form until the form arrives, and it says so.
    expect(warn).toHaveBeenCalledWith(
      'CubeUIKit:',
      expect.stringContaining('The "rules" prop is not supported'),
    );

    rerender(<Owner late />);

    expect(form.getFieldSnapshot('a')?.active).toBe(true);

    await act(async () => {
      expect((await form.validate()).isValid).toBe(false);
    });

    expect(form.getFieldSnapshot('a')?.status).toBe('invalid');
  });

  it('an input that receives a controller after mount registers with its default', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    let form!: FormController<{ a?: string }>;

    function Owner({ late }: { late: boolean }) {
      form = Form.useController<{ a?: string }>();

      return (
        <TextInput
          id="fixed"
          name="a"
          label="A"
          defaultValue="init"
          rules={[{ required: true }]}
          form={late ? form : undefined}
        />
      );
    }

    const { rerender, getByRole } = renderWithRoot(<Owner late={false} />);

    expect(form.getActiveValues()).toEqual({});
    expect(warn).toHaveBeenCalledWith(
      'CubeUIKit:',
      expect.stringContaining('The "rules" prop is not supported'),
    );

    rerender(<Owner late />);

    expect(form.getActiveValues()).toEqual({ a: 'init' });
    expect(form.getSnapshot().isDirty).toBe(false);

    await userEvent.type(getByRole('textbox'), 'x');

    expect(form.getValue('a')).toBe('initx');
  });

  it('unmounting releases the field from a controller that arrived after mount', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    let form!: FormController<{ a?: string }>;

    function Owner({ late }: { late: boolean }) {
      form = Form.useController<{ a?: string }>();

      return (
        <TextInput
          name="a"
          label="A"
          rules={[{ required: true }]}
          form={late ? form : undefined}
        />
      );
    }

    const { rerender, unmount } = renderWithRoot(<Owner late={false} />);

    rerender(<Owner late />);

    expect(form.getFieldSnapshot('a')?.active).toBe(true);

    unmount();

    // A ghost registration would keep failing the required rule.
    expect(
      getControllerInternals(form, 'test').store.debug.registrationCount(),
    ).toBe(0);
    await act(async () => {
      expect((await form.validate()).fields).toEqual([]);
    });
  });

  it('a Form name change moves the ids under the new prefix', () => {
    function Fixture({ prefix, twice }: { prefix: string; twice?: boolean }) {
      const form = Form.useController();

      return (
        <Form form={form} name={prefix}>
          <TextInput name="a" label="A" />
          {twice ? <TextInput name="a" label="B" /> : null}
        </Form>
      );
    }

    const { rerender, getAllByRole, getAllByTestId } = renderWithRoot(
      <Fixture prefix="one" />,
    );

    expect(getAllByRole('textbox').map((el) => el.id)).toEqual([
      expect.stringMatching(/^one_a-/),
    ]);

    rerender(<Fixture prefix="two" />);
    rerender(<Fixture prefix="two" twice />);

    const ids = getAllByRole('textbox').map((el) => el.id);

    expect(ids).toEqual([
      expect.stringMatching(/^two_a-/),
      expect.stringMatching(/^two_a-/),
    ]);
    expect(new Set(ids).size).toBe(2);
    expect(getAllByTestId('Label').map((el) => el.getAttribute('for'))).toEqual(
      ids,
    );
  });

  it('a renamed field is seeded like a first mount: its default is the new baseline', () => {
    function Fixture({ name }: { name: string }) {
      return <TextInput name={name} label="A" defaultValue="init" />;
    }

    const { formInstance, rerender } = renderWithForm(<Fixture name="a" />);

    act(() => {
      formInstance.setValue('a', 'typed');
    });

    expect(formInstance.getFieldSnapshot('a')?.dirty).toBe(true);

    rerender(<Fixture name="b" />);

    expect(formInstance.getActiveValues()).toEqual({ b: 'init' });
    expect(formInstance.getFieldSnapshot('b')?.dirty).toBe(false);
  });
});
