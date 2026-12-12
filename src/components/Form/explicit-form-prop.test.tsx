import { cloneElement } from 'react';

import { Checkbox, ColorPicker, Select, TextInput } from '../../index';
import { FORM_ATTACHABLE_INPUTS } from '../../test/form-attachable-inputs';
import { act, renderWithRoot, userEvent, waitFor } from '../../test/index';

import { Form } from './index';

import type { FormController } from './index';

/**
 * Inputs can be linked to a form via the `form` prop instead of relying on the `<Form />` context. These
 * tests guard that path, since the form context is now injected inside `useFieldProps`.
 */
describe('explicit form prop', () => {
  function Standalone({ form }: { form: FormController<any> }) {
    return (
      <>
        <TextInput form={form} name="text" label="Text" />
        <Checkbox form={form} name="checkbox" label="Checkbox" />
        <Select form={form} name="select" label="Select">
          <Select.Item key="one">One</Select.Item>
          <Select.Item key="two">Two</Select.Item>
        </Select>
      </>
    );
  }

  it('should link an input to a form outside of any <Form />', async () => {
    let formInstance!: FormController<any>;

    function Wrapper() {
      formInstance = Form.useController();

      return <Standalone form={formInstance} />;
    }

    const { getByRole } = renderWithRoot(<Wrapper />);

    await userEvent.type(getByRole('textbox'), 'Hello');

    expect(formInstance.getValue('text')).toBe('Hello');

    await userEvent.click(getByRole('checkbox'));

    expect(formInstance.getValue('checkbox')).toBe(true);
  });

  it('should propagate the form value back into the input', async () => {
    let formInstance!: FormController<any>;

    function Wrapper() {
      formInstance = Form.useController();

      return <Standalone form={formInstance} />;
    }

    const { getByRole } = renderWithRoot(<Wrapper />);

    await act(async () => {
      formInstance.setValue('text', 'From the form');
    });

    expect(getByRole('textbox')).toHaveValue('From the form');
  });

  it('should validate rules of an explicitly linked field', async () => {
    let formInstance!: FormController<any>;

    function Wrapper() {
      formInstance = Form.useController();

      return (
        <TextInput
          form={formInstance}
          name="text"
          label="Text"
          rules={[{ required: true, message: 'Required!' }]}
        />
      );
    }

    const { getByRole, getByText } = renderWithRoot(<Wrapper />);

    await act(async () => {
      await formInstance.validate(['text']);
    });

    expect(getByText('Required!')).toBeInTheDocument();
    expect(getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
  });

  it('should prefer the explicit form prop over the surrounding form context', async () => {
    let outerForm!: FormController<any>;
    let explicitForm!: FormController<any>;

    function Wrapper() {
      outerForm = Form.useController();
      explicitForm = Form.useController();

      return (
        <Form form={outerForm}>
          <TextInput form={explicitForm} name="text" label="Text" />
        </Form>
      );
    }

    const { getByRole } = renderWithRoot(<Wrapper />);

    await userEvent.type(getByRole('textbox'), 'Hi');

    expect(explicitForm.getValue('text')).toBe('Hi');
    expect(outerForm.getValue('text')).toBeUndefined();
  });

  describe.each(FORM_ATTACHABLE_INPUTS)('%s', (name, element) => {
    it('should register in a form passed via the form prop', () => {
      let formInstance!: FormController<any>;

      function Wrapper() {
        formInstance = Form.useController();

        return cloneElement(element, { form: formInstance, name: 'field' });
      }

      renderWithRoot(<Wrapper />);

      expect(formInstance.getFieldSnapshot('field')?.active).toBe(true);
    });
  });
});

// React Aria writes `form` onto native inputs as the id of their `<form>`, so a
// form instance there rendered `form="[object Object]"` and detached the input
// from its form: Enter in it submitted nothing (CUB-5075).
describe('form instance in the DOM', () => {
  function formAttributes(root: ParentNode) {
    return Array.from(root.querySelectorAll('[form]'), (el) => el.outerHTML);
  }

  describe.each(FORM_ATTACHABLE_INPUTS)('%s', (name, element) => {
    it('should not leak a controller', () => {
      function Wrapper() {
        const form = Form.useController();

        return (
          <>
            {cloneElement(element, { form, name: 'explicit' })}
            <Form form={form}>{cloneElement(element, { name: 'nested' })}</Form>
            {cloneElement(element, { form })}
          </>
        );
      }

      const { container } = renderWithRoot(<Wrapper />);

      expect(formAttributes(container)).toEqual([]);
    });
  });

  // The swatches only mount with the popover, under the picker's form context.
  it('should not leak a controller from an open ColorPicker', async () => {
    function Wrapper() {
      const form = Form.useController();

      return (
        <Form form={form}>
          <ColorPicker name="color" label="Color" swatches={['#ff0000']} />
        </Form>
      );
    }

    const { getByRole } = renderWithRoot(<Wrapper />);

    await userEvent.click(getByRole('button', { name: /color/i }));
    await waitFor(() => expect(getByRole('dialog')).toBeInTheDocument());

    expect(
      getByRole('dialog').querySelectorAll('input').length,
    ).toBeGreaterThan(0);
    expect(formAttributes(document.body)).toEqual([]);
  });
});
