import { act, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, memo, StrictMode, useContext } from 'react';

import { renderWithRoot } from '../../../test/render';
import { Checkbox } from '../../Checkbox/Checkbox';
import { CheckboxGroup } from '../../Checkbox/CheckboxGroup';
import { Radio } from '../../RadioGroup/Radio';
import { RadioGroup } from '../../RadioGroup/RadioGroup';
import { TextInput } from '../../TextInput/TextInput';
import {
  FormPresentationContext,
  FormScopeContext,
  FormScopeMask,
  useFormProps,
} from '../FormContext';
import { Form } from '../index';

import { createFormController, getControllerInternals } from './controller';
import { ModernControllerContext } from './ModernControllerContext';

import type { ReactElement } from 'react';
import type { FormController } from './controller';

function silenceErrors() {
  vi.spyOn(console, 'error').mockImplementation(() => {});
}

afterEach(() => vi.restoreAllMocks());

describe('modern Form root and subscriptions', () => {
  it('exposes the controller and renders only the selected subtree', () => {
    const owner = vi.fn();
    const presentationReads = vi.fn();
    const child = vi.fn();
    let form!: FormController<{ a: number; b: number }>;
    const Presentation = memo(function Presentation() {
      presentationReads(useContext(FormPresentationContext));
      return null;
    });
    function ContextRead() {
      expect(Form.useControllerContext()).toBe(form);
      return (
        <Form.Subscribe selector={(state) => state.values.a}>
          {(a) => {
            child(a);
            return <span>{String(a)}</span>;
          }}
        </Form.Subscribe>
      );
    }
    function Owner() {
      owner();
      form = Form.useController({ defaultValues: { a: 1, b: 1 } });
      return (
        <Form form={form}>
          <Presentation />
          <ContextRead />
        </Form>
      );
    }
    const view = render(<Owner />);
    owner.mockClear();
    presentationReads.mockClear();
    child.mockClear();
    act(() => form.setValue('b', 2));
    expect(child).not.toHaveBeenCalled();
    act(() => form.setValue('a', 2));
    expect(view.getByText('2')).toBeInTheDocument();
    expect(child).toHaveBeenCalledExactlyOnceWith(2);
    expect(owner).not.toHaveBeenCalled();
    expect(presentationReads).not.toHaveBeenCalled();
    view.unmount();
    expect(
      getControllerInternals(form, 'test').store.debug.listenerCount(),
    ).toBe(0);
  });

  it('uses explicit controllers outside a root and ahead of context', () => {
    const context = createFormController({ defaultValues: { a: 1 } });
    const explicit = createFormController({ defaultValues: { a: 2 } });
    const view = render(
      <Form form={context}>
        <Form.Subscribe form={explicit} selector={(state) => state.values.a}>
          {(a) => <span>{a}</span>}
        </Form.Subscribe>
      </Form>,
    );
    expect(view.getByText('2')).toBeInTheDocument();
    view.rerender(
      <Form.Subscribe form={explicit} selector={(state) => state.values.a}>
        {(a) => <span>{a}</span>}
      </Form.Subscribe>,
    );
    act(() => explicit.setValue('a', 3));
    expect(view.getByText('3')).toBeInTheDocument();
  });

  it('honors equality for allocating Subscribe selections', () => {
    const form = createFormController({ defaultValues: { a: 1, b: 1 } });
    const child = vi.fn((value: { a: number | undefined }) => (
      <span>{value.a}</span>
    ));
    render(
      <Form.Subscribe
        form={form}
        selector={(state) => ({ a: state.values.a })}
        isEqual={(a, b) => a.a === b.a}
      >
        {child}
      </Form.Subscribe>,
    );
    child.mockClear();
    act(() => form.setValue('b', 2));
    expect(child).not.toHaveBeenCalled();
  });

  it('switches context controllers without retaining old listeners', () => {
    const a = createFormController({ defaultValues: { a: 1 } });
    const b = createFormController({ defaultValues: { a: 2 } });
    const child = (
      <Form.Subscribe selector={(state) => state.values.a}>
        {(value) => <span>{String(value)}</span>}
      </Form.Subscribe>
    );
    const view = render(<Form form={a}>{child}</Form>);
    view.rerender(<Form form={b}>{child}</Form>);
    expect(view.getByText('2')).toBeInTheDocument();
    expect(getControllerInternals(a, 'test').store.debug.listenerCount()).toBe(
      0,
    );
    view.unmount();
    expect(getControllerInternals(b, 'test').store.debug.listenerCount()).toBe(
      0,
    );
  });

  it('retains stable context on parent rerenders and forwards the DOM ref', () => {
    const form = createFormController({ defaultValues: { a: 1 } });
    const ref = createRef<HTMLFormElement>();
    const read = vi.fn();
    const Child = memo(function Child() {
      read(useContext(FormPresentationContext));
      return null;
    });
    const view = render(
      <Form form={form} ref={ref} name="profile" orientation="horizontal">
        <Child />
      </Form>,
    );
    expect(ref.current?.tagName).toBe('FORM');
    expect(read.mock.lastCall?.[0]).toMatchObject({
      idPrefix: 'profile',
      orientation: 'horizontal',
      labelPosition: 'side',
    });
    read.mockClear();
    view.rerender(
      <Form form={form} ref={ref} name="profile" orientation="horizontal">
        <Child />
      </Form>,
    );
    expect(read).not.toHaveBeenCalled();
  });

  it('survives Strict Mode with one context subscription', () => {
    const form = createFormController({ defaultValues: { a: 1 } });
    const view = render(
      <StrictMode>
        <Form form={form}>
          <Form.Subscribe selector={(state) => state.values.a}>
            {(a) => <span>{String(a)}</span>}
          </Form.Subscribe>
        </Form>
      </StrictMode>,
    );
    expect(
      getControllerInternals(form, 'test').store.debug.listenerCount(),
    ).toBe(1);
    act(() => form.setValue('a', 2));
    expect(view.getByText('2')).toBeInTheDocument();
    view.unmount();
    expect(
      getControllerInternals(form, 'test').store.debug.listenerCount(),
    ).toBe(0);
  });

  it('masks the controller in groups', () => {
    const form = createFormController({ defaultValues: { a: 1 } });
    const reads: unknown[] = [];
    function Read() {
      reads.push(useContext(ModernControllerContext));
      return null;
    }
    const view = render(
      <ModernControllerContext.Provider value={form}>
        <FormScopeMask value={{}}>
          <Read />
        </FormScopeMask>
      </ModernControllerContext.Provider>,
    );
    expect(reads).toEqual([null]);
    view.unmount();
  });

  it('binds named inputs while explicit detachment stays standalone', () => {
    const form = createFormController({ defaultValues: { a: 'value' } });
    const view = render(
      <Form form={form}>
        <TextInput name="a" label="A" />
        <TextInput name="b" form={undefined} aria-label="detached" />
      </Form>,
    );
    expect(view.getByRole('textbox', { name: 'A' })).toHaveValue('value');
    expect(form.getActiveValues()).toEqual({ a: 'value' });
    expect(view.getByRole('textbox', { name: 'detached' })).toBeInTheDocument();
  });

  it.each(['outside', 'masked', 'detached'] as const)(
    'rejects contextual Subscribe when %s',
    (scope) => {
      silenceErrors();
      const form = createFormController({ defaultValues: { a: 1 } });
      const subscription = (
        <Form.Subscribe
          {...(scope === 'detached' ? { form: undefined } : {})}
          selector={(state) => state.isDirty}
        >
          {String}
        </Form.Subscribe>
      );
      const tree =
        scope === 'outside' ? (
          subscription
        ) : (
          <Form form={form}>
            {scope === 'masked' ? (
              <FormScopeMask value={{}}>{subscription}</FormScopeMask>
            ) : (
              subscription
            )}
          </Form>
        );
      expect(() => render(tree)).toThrow(
        /Form.Subscribe.*requires a form prop/,
      );
    },
  );

  it.each(['outside', 'masked'] as const)(
    'rejects controller context access %s a root',
    (scope) => {
      silenceErrors();
      const form = createFormController({ defaultValues: { a: 1 } });
      function Read() {
        Form.useControllerContext();
        return null;
      }
      const tree =
        scope === 'outside' ? (
          <Read />
        ) : (
          <Form form={form}>
            <FormScopeMask value={{}}>
              <Read />
            </FormScopeMask>
          </Form>
        );
      expect(() => render(tree)).toThrow(/requires a <Form> root/);
    },
  );

  it.each([
    ['no controller', undefined],
    ['a plain object', { getValue() {} }],
    // The brand alone, without the store a real controller carries.
    [
      'a bare brand',
      { [Symbol.for('@cube-dev/ui-kit/form-backend')]: 'modern' },
    ],
  ])('rejects a root with %s', (_, controller) => {
    silenceErrors();
    expect(() =>
      render(<Form form={controller as unknown as FormController} />),
    ).toThrow(
      '<Form> requires a form controller created by Form.useController().',
    );
  });

  it.each([{ defaultValues: { a: 2 } }])(
    'rejects unsupported modern root props: %j',
    (props) => {
      silenceErrors();
      const form = createFormController({ defaultValues: { a: 1 } });
      expect(() => render(<Form {...(props as {})} form={form} />)).toThrow(
        /does not accept defaultValues/,
      );
      expect(form.getValue('a')).toBe(1);
    },
  );

  it('prevents accidental navigation without action and leaves native action untouched', () => {
    const form = createFormController();
    const ref = createRef<HTMLFormElement>();
    const view = render(<Form form={form} ref={ref} />);
    const submit = new Event('submit', { bubbles: true, cancelable: true });
    // Inspect cancellation without asking jsdom to perform native navigation.
    act(() => ref.current!.dispatchEvent(submit));
    expect(submit.defaultPrevented).toBe(true);
    view.rerender(
      <Form form={form} ref={ref} action="/native" method="post" />,
    );
    const native = new Event('submit', { bubbles: true, cancelable: true });
    act(() => ref.current!.dispatchEvent(native));
    expect(native.defaultPrevented).toBe(false);
    expect(ref.current).toHaveAttribute('action', '/native');
  });
});

describe('Form contexts', () => {
  function Probe({ props = {} }: { props?: Record<string, unknown> }) {
    const merged = useFormProps(props);
    const presentation = useContext(FormPresentationContext);
    const scope = useContext(FormScopeContext);

    return (
      <span
        data-qa="probe"
        data-label-position={String(merged.labelPosition)}
        data-has-form={String('form' in merged && merged.form != null)}
        data-presentation-keys={JSON.stringify(
          Object.keys(presentation).sort(),
        )}
        data-scope-keys={JSON.stringify(Object.keys(scope).sort())}
      />
    );
  }

  const PRESENTATION_KEYS = [
    'idPrefix',
    'labelPosition',
    'labelStyles',
    'necessityIndicator',
    'orientation',
    'requiredMark',
    'showValid',
    'validateTrigger',
  ].sort();

  it('useFormProps merges presentation, then the controller, then props; an explicit undefined form detaches', () => {
    const form = createFormController();
    const { getAllByTestId } = renderWithRoot(
      <>
        <Probe />
        <Form form={form} labelPosition="side">
          <Probe />
          <Probe props={{ labelPosition: 'top' }} />
          <Probe props={{ form: undefined }} />
        </Form>
      </>,
    );
    const [outside, inherited, overridden, detached] = getAllByTestId('probe');

    expect(outside.dataset.hasForm).toBe('false');
    expect(JSON.parse(outside.dataset.presentationKeys!)).toEqual([]);
    expect(JSON.parse(outside.dataset.scopeKeys!)).toEqual([]);

    expect(inherited.dataset.hasForm).toBe('true');
    expect(inherited.dataset.labelPosition).toBe('side');
    expect(JSON.parse(inherited.dataset.presentationKeys!)).toEqual(
      PRESENTATION_KEYS,
    );
    expect(overridden.dataset.labelPosition).toBe('top');
    expect(detached.dataset.hasForm).toBe('false');
    expect(detached.dataset.labelPosition).toBe('side');
  });

  it('FormScopeMask masks presentation and the controller, and hands down its scope', () => {
    const form = createFormController();
    const { getByTestId } = renderWithRoot(
      <Form form={form} labelPosition="side">
        <FormScopeMask value={{ isInvalid: true }}>
          <Probe />
        </FormScopeMask>
      </Form>,
    );
    const masked = getByTestId('probe');

    expect(masked.dataset.hasForm).toBe('false');
    expect(masked.dataset.labelPosition).toBe('undefined');
    expect(JSON.parse(masked.dataset.presentationKeys!)).toEqual([]);
    expect(JSON.parse(masked.dataset.scopeKeys!)).toEqual(['isInvalid']);
  });

  it.each([
    {
      group: 'RadioGroup',
      render: (probe: ReactElement) => (
        <RadioGroup name="g" label="G">
          <Radio value="one">One</Radio>
          {probe}
        </RadioGroup>
      ),
      scopeKeys: ['isDisabled', 'isInvalid', 'isRequired', 'isValid'],
    },
    {
      group: 'CheckboxGroup',
      render: (probe: ReactElement) => (
        <CheckboxGroup name="g" label="G">
          <Checkbox value="one">One</Checkbox>
          {probe}
        </CheckboxGroup>
      ),
      scopeKeys: ['isDisabled', 'isInvalid', 'isValid'],
    },
  ])(
    '$group masks presentation and the controller for its options',
    ({ render: renderGroup, scopeKeys }) => {
      const form = createFormController();
      const { getByTestId } = renderWithRoot(
        <Form form={form} labelPosition="side" name="outer">
          {renderGroup(<Probe />)}
        </Form>,
      );
      const probe = getByTestId('probe');

      expect(JSON.parse(probe.dataset.scopeKeys!)).toEqual(scopeKeys);
      expect(JSON.parse(probe.dataset.presentationKeys!)).toEqual([]);
      expect(probe.dataset.labelPosition).toBe('undefined');
      expect(probe.dataset.hasForm).toBe('false');
      expect(
        getControllerInternals(form, 'test').store.debug.registrationCount(),
      ).toBe(1);
    },
  );

  it('a named input inside a group does not register with the outer form', async () => {
    const form = createFormController<{ g?: string; nested?: string }>();
    const { getByRole } = renderWithRoot(
      <Form form={form}>
        <RadioGroup name="g" label="G">
          <Radio value="one">One</Radio>
          <TextInput name="nested" label="Nested" />
        </RadioGroup>
      </Form>,
    );

    await userEvent.type(getByRole('textbox'), 'x');

    expect(form.getFieldSnapshot('nested')).toBeUndefined();
    expect(
      getControllerInternals(form, 'test').store.debug.registrationCount(),
    ).toBe(1);
    expect(getByRole('textbox')).toHaveValue('x');
  });
});
