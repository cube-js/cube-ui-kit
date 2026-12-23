import { act, renderWithRoot, screen, userEvent, waitFor } from '../../../test';
import { Button } from '../../Button/Button';
import { Form } from '../index';

import { createFormController } from './controller';
import { DialogFixture, PopoverDialogFixture } from './dialog.fixture';

import type { DialogValues } from './dialog.fixture';

describe('DialogForm in Chromium', () => {
  it.each([false, true])(
    'popover customActions=%s keeps saves alive until success, while Cancel aborts them',
    async (customActions) => {
      let resolve!: () => void;
      let signal!: AbortSignal;
      const save = vi.fn((_values, context) => {
        signal = context.signal;
        return new Promise<void>((done) => {
          resolve = done;
        });
      });
      const form = createFormController<DialogValues>({
        defaultValues: { profile: { name: 'Initial' } },
        onSubmit: save,
      });
      renderWithRoot(
        <PopoverDialogFixture form={form} noActions={customActions}>
          {customActions
            ? (dismiss) => (
                <>
                  <Form.Submit>Submit</Form.Submit>
                  <Button onPress={dismiss}>Cancel</Button>
                </>
              )
            : null}
        </PopoverDialogFixture>,
      );
      await userEvent.type(
        await screen.findByRole('textbox', { name: 'Name' }),
        ' edit',
      );
      await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
      await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
      expect(signal.aborted).toBe(false);
      await waitFor(() => expect(screen.getByRole('dialog')).toBeVisible());
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue(
        'Initial edit',
      );
      await act(async () => resolve());
      await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
      );
      await userEvent.click(screen.getByRole('button', { name: 'Open' }));
      expect(await screen.findByRole('textbox', { name: 'Name' })).toHaveValue(
        'Initial',
      );
      await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
      await waitFor(() => expect(save).toHaveBeenCalledTimes(2));
      await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
      expect(signal.aborted).toBe(true);
      await act(async () => resolve());
      await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
      );
    },
  );

  it.each([true, false])(
    'shows the final values until the exit ends, then reopens clean (hideOnClose=%s)',
    async (hideOnClose) => {
      const form = createFormController<DialogValues>({
        defaultValues: { profile: { name: 'Initial' } },
      });
      renderWithRoot(<DialogFixture form={form} hideOnClose={hideOnClose} />);
      const input = await screen.findByRole<HTMLInputElement>('textbox', {
        name: 'Name',
      });
      await userEvent.clear(input);
      await userEvent.type(input, 'Edited');
      await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

      // Sampled every frame of the exit: the closing form never shows its
      // defaults. Real animation frames, which jsdom does not have.
      const seen = new Set<string>();
      let frames = 0;
      while (input.isConnected && input.checkVisibility() && frames++ < 120) {
        seen.add(input.value);
        await new Promise((done) => requestAnimationFrame(done));
      }
      expect(frames).toBeLessThan(120);
      expect([...seen]).toEqual(['Edited']);

      await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
      );
      await userEvent.click(screen.getByRole('button', { name: 'Open' }));
      expect(await screen.findByRole('textbox', { name: 'Name' })).toHaveValue(
        'Initial',
      );
    },
  );

  it('submits with Enter, closes, and restores focus', async () => {
    const save = vi.fn();
    const form = createFormController<DialogValues>({
      defaultValues: { profile: { name: 'Initial' } },
    });
    renderWithRoot(
      <DialogFixture form={form} onSubmit={save} hideOnClose={false} />,
    );
    const input = await screen.findByRole('textbox', { name: 'Name' });
    await userEvent.clear(input);
    await userEvent.type(input, 'Saved');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save.mock.calls[0][0]).toEqual({ profile: { name: 'Saved' } });
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    const open = screen.getByRole('button', { name: 'Open' });
    await userEvent.click(open);
    expect(await screen.findByRole('textbox', { name: 'Name' })).toHaveValue(
      'Initial',
    );
    await userEvent.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(open).toHaveFocus());
  });

  it.each([
    ['a submit', '{Enter}'],
    ['Escape', '{Backspace}{Escape}'],
  ])(
    'reopens a retained dialog clean after %s from a focused field',
    async (_, keys) => {
      const save = vi.fn();
      const form = createFormController<DialogValues>({
        defaultValues: { profile: { name: '' } },
      });
      renderWithRoot(<DialogFixture required form={form} onSubmit={save} />);
      const input = await screen.findByRole('textbox', { name: 'Name' });
      await userEvent.type(input, 'x');
      await userEvent.keyboard(keys);
      await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
      );
      // The focus restore that blurs the hidden field runs after the exit.
      await waitFor(() => expect(input).not.toHaveFocus());
      await userEvent.click(screen.getByRole('button', { name: 'Open' }));
      const reopened = await screen.findByRole('textbox', { name: 'Name' });
      expect(reopened).toHaveValue('');
      expect(reopened).not.toHaveAttribute('aria-invalid', 'true');
    },
  );

  // A natively disabled Submit drops focus to the page here, so Escape never reaches the dialog.
  it('a clicked Submit keeps focus while it saves, so Escape still cancels the save', async () => {
    let signal!: AbortSignal;
    const save = vi.fn((_values, context) => {
      signal = context.signal;
      return new Promise<void>(() => {});
    });
    const form = createFormController<DialogValues>({
      defaultValues: { profile: { name: 'Initial' } },
      onSubmit: save,
    });
    renderWithRoot(<DialogFixture form={form} />);
    const submit = await screen.findByTestId('SubmitButton');
    await userEvent.click(submit);
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(submit).toHaveAttribute('aria-busy', 'true');
    expect(submit).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(signal.aborted).toBe(true));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  });

  it('Escape cancels pending work even when hidden dialogs preserve drafts', async () => {
    let resolve!: () => void;
    let signal!: AbortSignal;
    const save = vi.fn((_values, context) => {
      signal = context.signal;
      return new Promise<void>((done) => {
        resolve = done;
      });
    });
    const form = createFormController<DialogValues>({
      defaultValues: { profile: { name: null } },
      onSubmit: save,
    });
    renderWithRoot(<DialogFixture form={form} preserve />);
    await userEvent.type(
      await screen.findByRole('textbox', { name: 'Name' }),
      'Draft',
    );
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(signal.aborted).toBe(true));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    const input = await screen.findByRole('textbox', { name: 'Name' });
    expect(input).toHaveValue('Draft');
    await userEvent.clear(input);
    await userEvent.type(input, 'New draft');
    await act(async () => resolve());
    expect(input).toHaveValue('New draft');
    await waitFor(() => expect(screen.getByRole('dialog')).toBeVisible());
  });
});
