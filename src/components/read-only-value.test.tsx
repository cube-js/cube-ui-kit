import { cloneElement } from 'react';

import {
  act,
  renderWithForm,
  renderWithRoot,
  screen,
  userEvent,
  waitFor,
} from '../test';
import {
  FIELD_INPUTS,
  FORM_ATTACHABLE_INPUTS,
} from '../test/form-attachable-inputs';

vi.mock('../hooks/use-warn');

const bindable = new Set(FORM_ATTACHABLE_INPUTS.map(([name]) => name));

/** Some fields, such as `TextInputMapper`, save an edit when focus leaves. */
async function editAndLeave(edit: () => Promise<unknown>) {
  await edit();
  act(() => (document.activeElement as HTMLElement | null)?.blur());
}

describe.each(FIELD_INPUTS)('read-only <%s />', (name, element, use) => {
  const {
    value,
    nextValue,
    read,
    edits,
    defaultProp = 'defaultValue',
    changeProp = 'onChange',
  } = use;

  // The editable half proves the edit is a real one, so the read-only half
  // can't pass because the test pressed nothing.
  it.each(edits)(
    'keeps its value on %s, as an editable one does not',
    async (_, edit) => {
      const onChange = vi.fn();
      const field = cloneElement(element, {
        [defaultProp]: value,
        [changeProp]: onChange,
      });

      const editable = renderWithRoot(field);

      await editAndLeave(edit);
      await waitFor(() => expect(onChange).toHaveBeenCalled());
      editable.unmount();
      onChange.mockClear();

      renderWithRoot(cloneElement(field, { isReadOnly: true }));

      const shown = read();

      await editAndLeave(edit);

      expect(onChange).not.toHaveBeenCalled();
      expect(read()).toEqual(shown);
    },
  );

  it('is reached by Tab', async () => {
    renderWithRoot(
      cloneElement(element, { [defaultProp]: value, isReadOnly: true }),
    );

    await userEvent.tab();

    expect(screen.getByTestId('Field')).toContainElement(
      document.activeElement as HTMLElement,
    );
  });

  // The rest is about the value a form holds.
  if (!bindable.has(name)) return;

  it.each(edits)(
    'keeps its value on %s in a read-only Form',
    async (_, edit) => {
      const { formInstance } = renderWithForm(
        cloneElement(element, { name: 'field' }),
        { formProps: { isReadOnly: true, defaultValues: { field: value } } },
      );
      const shown = read();

      await editAndLeave(edit);

      expect(formInstance.getValues()).toEqual({ field: value });
      expect(read()).toEqual(shown);
    },
  );

  it('follows its value from the code', async () => {
    const { formInstance } = renderWithForm(
      cloneElement(element, { name: 'field' }),
      { formProps: { isReadOnly: true, defaultValues: { field: value } } },
    );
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
        cloneElement(element, { name: 'field', isReadOnly: false }),
        { formProps: { isReadOnly: true, defaultValues: { field: value } } },
      );

      await editAndLeave(edit);

      await waitFor(() =>
        expect(formInstance.getValues()).not.toEqual({ field: value }),
      );
    },
  );
});
