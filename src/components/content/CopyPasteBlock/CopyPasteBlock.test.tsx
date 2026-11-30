import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import copy from 'clipboard-copy';

import { renderWithRoot } from '../../../test/render';

import { CopyPasteBlock } from './CopyPasteBlock';

vi.mock('clipboard-copy', () => ({ default: vi.fn() }));
vi.mock('../../../_internal/hooks/use-warn');

// The error `clipboard-copy` throws when the browser refuses the write.
const refused = new DOMException(
  'The request is not allowed',
  'NotAllowedError',
);

describe('CopyPasteBlock', () => {
  it('copies the value and confirms it', async () => {
    vi.mocked(copy).mockResolvedValue();

    renderWithRoot(<CopyPasteBlock title="Token" value="secret" />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Copy Token to clipboard' }),
    );

    expect(copy).toHaveBeenCalledWith('secret');
    expect(await screen.findByText('Token copied')).toBeInTheDocument();
  });

  // Vitest fails the run on an unhandled rejection, so this also checks that
  // the refused write is caught.
  it('tells the user when the clipboard refuses the write', async () => {
    vi.mocked(copy).mockRejectedValue(refused);

    renderWithRoot(<CopyPasteBlock title="Token" value="secret" />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Copy Token to clipboard' }),
    );

    const message = await screen.findByText("Couldn't copy to clipboard");

    expect(message.closest('[data-theme="danger"]')).toBeInTheDocument();
    expect(screen.queryByText('Token copied')).not.toBeInTheDocument();
  });

  it('calls onCopy after a copy from the button', async () => {
    vi.mocked(copy).mockResolvedValue();
    const onCopy = vi.fn();

    renderWithRoot(
      <CopyPasteBlock title="Token" value="secret" onCopy={onCopy} />,
    );

    await userEvent.click(
      screen.getByRole('button', { name: 'Copy Token to clipboard' }),
    );

    await waitFor(() => expect(onCopy).toHaveBeenCalledTimes(1));
  });

  it('does not call onCopy when the clipboard refuses the write', async () => {
    vi.mocked(copy).mockRejectedValue(refused);
    const onCopy = vi.fn();

    renderWithRoot(
      <CopyPasteBlock title="Token" value="secret" onCopy={onCopy} />,
    );

    await userEvent.click(
      screen.getByRole('button', { name: 'Copy Token to clipboard' }),
    );

    const message = await screen.findByText("Couldn't copy to clipboard");

    expect(message.closest('[data-theme="danger"]')).toBeInTheDocument();
    expect(onCopy).not.toHaveBeenCalled();
  });

  it('calls onCopy after a keyboard copy', async () => {
    const onCopy = vi.fn();

    renderWithRoot(
      <CopyPasteBlock
        qa="Block"
        title="Token"
        value="secret"
        onCopy={onCopy}
      />,
    );

    const block = screen.getByTestId('Block');

    act(() => block.focus());
    // `userEvent.copy()` fires `copy` only when something is selected.
    window.getSelection()?.selectAllChildren(block);

    await userEvent.copy();

    expect(await screen.findByText('Token copied')).toBeInTheDocument();
    expect(onCopy).toHaveBeenCalledTimes(1);
  });
});
