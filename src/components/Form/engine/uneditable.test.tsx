import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { act } from '../../../test';
import { TextInput } from '../../TextInput/TextInput';
import { Form } from '../index';

import { createFormController } from './controller';

import type { FieldValidationRule } from '../../../types/form';
import type { FormController } from './controller';

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((yes) => {
    resolve = yes;
  });
  return { promise, resolve };
}

/** A form that disables itself while it submits, as many saving forms do. */
function SavingForm({
  form,
  rules,
}: {
  form: FormController<{ slug: string }>;
  rules: FieldValidationRule[];
}) {
  const isSubmitting = Form.useSelector(form, (state) => state.isSubmitting);

  return (
    <Form form={form} isDisabled={isSubmitting}>
      <TextInput name="slug" label="Slug" rules={rules} />
      <Form.Submit>Save</Form.Submit>
    </Form>
  );
}

/** A form whose field is read-only while the form validates. */
function CheckingForm({
  form,
  rules,
}: {
  form: FormController<{ slug: string }>;
  rules: FieldValidationRule[];
}) {
  const isValidating = Form.useSelector(form, (state) => state.isValidating);

  return (
    <Form form={form}>
      <TextInput
        name="slug"
        label="Slug"
        isReadOnly={isValidating}
        rules={rules}
      />
    </Form>
  );
}

describe('fields the user cannot edit', () => {
  it.each([
    ['disabled', { isDisabled: true }],
    ['read-only', { isReadOnly: true }],
  ])(
    'submits past a %s field whose rule fails, with its value',
    async (_, state) => {
      const onSubmit = vi.fn();
      const form = createFormController({
        defaultValues: { title: '', note: 'kept' },
        onSubmit,
      });
      const view = render(
        <Form form={form}>
          <TextInput
            name="title"
            label="Title"
            rules={[{ required: true, message: 'Enter a title' }]}
            {...state}
          />
          <TextInput name="note" label="Note" />
          <Form.Submit>Save</Form.Submit>
        </Form>,
      );
      await userEvent.click(view.getByRole('button', { name: 'Save' }));
      await waitFor(() =>
        expect(onSubmit).toHaveBeenCalledExactlyOnceWith(
          { title: '', note: 'kept' },
          expect.anything(),
        ),
      );
      expect(view.queryByText('Enter a title')).toBeNull();
      expect(view.getByRole('textbox', { name: 'Title' })).not.toHaveAttribute(
        'aria-invalid',
      );
    },
  );

  it.each([
    ['disabled', { isDisabled: true }],
    ['read-only', { isReadOnly: true }],
  ])('leaves the fields of a %s Form out of validation', async (_, state) => {
    const form = createFormController({ defaultValues: { title: '' } });
    render(
      <Form form={form} {...state}>
        <TextInput name="title" label="Title" isRequired />
      </Form>,
    );
    // A wizard step that checks `isValid` still advances.
    await expect(form.validate()).resolves.toEqual({
      fields: [],
      stale: false,
      isValid: true,
    });
    expect(form.getSnapshot().isValid).toBe(true);
    await expect(form.submit()).resolves.toMatchObject({
      status: 'submitted',
    });
  });

  it.each([
    ['disabled', { isDisabled: true }],
    ['read-only', { isReadOnly: true }],
  ])(
    'hides and stops counting the error of a field that becomes %s, until it is editable again',
    async (_, state) => {
      const form = createFormController({ defaultValues: { title: '' } });
      const field = (props = {}) => (
        <Form form={form}>
          <TextInput
            name="title"
            label="Title"
            rules={[{ required: true, message: 'Enter a title' }]}
            {...props}
          />
        </Form>
      );
      const view = render(field());
      await act(async () => {
        await form.validate();
      });
      const title = view.getByRole('textbox');
      expect(form.getSnapshot().isInvalid).toBe(true);
      expect(title).toHaveAttribute('aria-invalid', 'true');
      view.rerender(field(state));
      expect(form.getSnapshot().isInvalid).toBe(false);
      expect(title).not.toHaveAttribute('aria-invalid');
      expect(view.queryByText('Enter a title')).toBeNull();
      let result: unknown;
      await act(async () => {
        result = await form.submit();
      });
      expect(result).toEqual({ status: 'submitted' });
      view.rerender(field());
      expect(form.getSnapshot().isInvalid).toBe(true);
      expect(title).toHaveAttribute('aria-invalid', 'true');
      expect(view.getByText('Enter a title')).toBeInTheDocument();
    },
  );

  it('still checks the fields of a submit that disables its own form', async () => {
    let check = deferred();
    const onSubmit = vi.fn();
    const form = createFormController({
      defaultValues: { slug: 'taken' },
      onSubmit,
    });
    const rules: FieldValidationRule[] = [
      {
        validator: async (_rule, value) => {
          await check.promise;
          if (value === 'taken') throw new Error('Taken');
        },
      },
    ];
    const view = render(<SavingForm form={form} rules={rules} />);
    const slug = view.getByRole('textbox');
    await userEvent.click(view.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(slug).toBeDisabled());
    await act(async () => check.resolve());
    expect(await view.findByText('Taken')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
    check = deferred();
    await userEvent.clear(slug);
    await userEvent.type(slug, 'free');
    await userEvent.click(view.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(slug).toBeDisabled());
    await act(async () => check.resolve());
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(
        { slug: 'free' },
        expect.anything(),
      ),
    );
  });

  it('keeps counting a run in flight when the field turns read-only while it validates', async () => {
    const check = deferred();
    const onSubmit = vi.fn();
    const form = createFormController({
      defaultValues: { slug: 'free' },
      onSubmit,
    });
    const rules: FieldValidationRule[] = [{ validator: () => check.promise }];
    const view = render(<CheckingForm form={form} rules={rules} />);
    const slug = view.getByRole('textbox');
    let submitted: Promise<unknown> = Promise.resolve();
    act(() => {
      submitted = form.submit();
    });
    await waitFor(() => expect(slug).toHaveAttribute('readonly'));
    expect(form.getSnapshot().isValidating).toBe(true);
    // The run still shows on the read-only input.
    expect(view.getByTestId('LoadingIcon')).toBeInTheDocument();
    await act(async () => check.resolve());
    await expect(submitted).resolves.toEqual({ status: 'submitted' });
    expect(onSubmit).toHaveBeenCalledOnce();
    expect(slug).not.toHaveAttribute('readonly');
  });

  it('checks a field read-only for its own run in flight when a submit starts', async () => {
    const check = deferred();
    const onSubmit = vi.fn();
    const form = createFormController({
      defaultValues: { slug: 'taken' },
      onSubmit,
    });
    const rules: FieldValidationRule[] = [
      {
        validator: async (_rule, value) => {
          await check.promise;
          if (value === 'taken') throw new Error('Taken');
        },
      },
    ];
    const view = render(<CheckingForm form={form} rules={rules} />);
    const slug = view.getByRole('textbox');
    // A check that started before the submit, such as on blur.
    act(() => {
      void form.validate();
    });
    await waitFor(() => expect(slug).toHaveAttribute('readonly'));
    let submitted: Promise<unknown> = Promise.resolve();
    act(() => {
      submitted = form.submit();
    });
    await act(async () => check.resolve());
    await expect(submitted).resolves.toMatchObject({ status: 'invalid' });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(await view.findByText('Taken')).toBeInTheDocument();
  });

  it('never submits unchecked inputs that a form-wide lock frees mid-submit', async () => {
    const check = deferred();
    const onSubmit = vi.fn();
    const form = createFormController({
      defaultValues: { slug: 'ok', title: '' },
      onSubmit,
    });
    const rules: FieldValidationRule[] = [{ validator: () => check.promise }];
    function LockedForm() {
      const isValidating = Form.useSelector(
        form,
        (state) => state.isValidating,
      );

      return (
        <Form form={form} isReadOnly={isValidating}>
          <TextInput name="slug" label="Slug" rules={rules} />
          <TextInput isRequired name="title" label="Title" />
        </Form>
      );
    }
    const view = render(<LockedForm />);
    act(() => {
      void form.validate(['slug']);
    });
    await waitFor(() =>
      expect(view.getByRole('textbox', { name: 'Title' })).toHaveAttribute(
        'readonly',
      ),
    );
    let submitted: Promise<unknown> = Promise.resolve();
    act(() => {
      submitted = form.submit();
    });
    await act(async () => check.resolve());
    // The lock lifts before the submit settles, so the empty title it
    // never checked makes the submit stale rather than sent.
    await expect(submitted).resolves.not.toEqual({ status: 'submitted' });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('still checks a field that another of its inputs can edit', async () => {
    const onSubmit = vi.fn();
    const form = createFormController({
      defaultValues: { title: '' },
      onSubmit,
    });
    render(
      <Form form={form}>
        <TextInput isDisabled name="title" label="Title" isRequired />
        <TextInput name="title" label="Title again" isRequired />
      </Form>,
    );
    let result: unknown;
    await act(async () => {
      result = await form.submit();
    });
    expect(result).toMatchObject({ status: 'invalid' });
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
