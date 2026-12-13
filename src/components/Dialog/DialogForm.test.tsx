import { renderWithRoot, screen, userEvent, waitFor } from '../../test';
import { Form } from '../Form/index';
import { TextInput } from '../TextInput/TextInput';

import { DialogContext } from './DialogContext';
import { DialogForm } from './DialogForm';

/**
 * A `DialogForm` with only a dialog context around it: no container, so no
 * exit animation to wait for.
 */
function Fixture({
  preserve = false,
  onSubmit = vi.fn(),
  onClose = vi.fn(),
  onDismiss = vi.fn(),
}) {
  const form = Form.useController<{ name: string }>({
    defaultValues: { name: 'Initial' },
  });
  return (
    <DialogContext.Provider value={{ onClose }}>
      <DialogForm
        form={form}
        title="Profile"
        preserve={preserve}
        onSubmit={onSubmit}
        onDismiss={onDismiss}
      >
        <TextInput name="name" label="Name" />
      </DialogForm>
    </DialogContext.Provider>
  );
}

describe('DialogForm', () => {
  it.each([false, true])(
    'closes, dismisses and resets on cancel with preserve=%s',
    async (preserve) => {
      const close = vi.fn();
      const dismiss = vi.fn();
      renderWithRoot(
        <Fixture preserve={preserve} onClose={close} onDismiss={dismiss} />,
      );
      const input = screen.getByRole('textbox', { name: 'Name' });
      await userEvent.clear(input);
      await userEvent.type(input, 'Edited');
      await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
      expect(close).toHaveBeenCalledTimes(1);
      expect(dismiss).toHaveBeenCalledTimes(1);
      // With no exit animation to wait for, the reset is immediate.
      await waitFor(() =>
        expect(input).toHaveValue(preserve ? 'Edited' : 'Initial'),
      );
    },
  );

  it('submits the defaults and closes after a successful save', async () => {
    const save = vi.fn();
    const close = vi.fn();
    renderWithRoot(<Fixture onSubmit={save} onClose={close} />);
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(close).toHaveBeenCalledTimes(1));
    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0][0]).toEqual({ name: 'Initial' });
  });
});
