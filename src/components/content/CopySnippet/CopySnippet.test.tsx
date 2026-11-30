import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import copy from 'clipboard-copy';

import { renderWithRoot } from '../../../test/render';

import { CopySnippet } from './CopySnippet';

vi.mock('clipboard-copy', () => ({ default: vi.fn() }));
vi.mock('../../../_internal/hooks/use-warn');

// The error `clipboard-copy` throws when the browser refuses the write.
const refused = new DOMException(
  'The request is not allowed',
  'NotAllowedError',
);

describe('CopySnippet', () => {
  it('copies the code and confirms it', async () => {
    vi.mocked(copy).mockResolvedValue();

    renderWithRoot(<CopySnippet title="Token" code="secret" />);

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

    renderWithRoot(<CopySnippet title="Token" code="secret" />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Copy Token to clipboard' }),
    );

    const message = await screen.findByText("Couldn't copy to clipboard");

    expect(message.closest('[data-theme="danger"]')).toBeInTheDocument();
    expect(screen.queryByText('Token copied')).not.toBeInTheDocument();
  });
});
