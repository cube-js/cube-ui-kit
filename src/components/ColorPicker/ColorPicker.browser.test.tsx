import { userEvent } from 'vitest/browser';

import { renderWithRoot, screen, wait, waitFor } from '../../test';
import { Button } from '../Button/Button';

import { ColorPicker } from './ColorPicker';

/**
 * Over the open color dialog, the trigger's tooltip covered the editor next to
 * it. The pointer has to leave the trigger and come back, which jsdom can't
 * show.
 */
describe('<ColorPicker /> trigger tooltip', () => {
  it('stays off while the dialog is open, and comes back once it closes', async () => {
    renderWithRoot(
      <>
        <Button>Elsewhere</Button>
        <ColorPicker
          aria-label="Brand color"
          defaultValue="#26fcb2"
          tooltip="Pick a brand color"
        />
      </>,
    );

    const trigger = screen.getByRole('button', { name: 'Brand color' });
    const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });

    await userEvent.click(trigger);
    await screen.findByRole('dialog');
    await userEvent.hover(elsewhere);
    await userEvent.hover(trigger);
    // Past the tooltip's open delay.
    await wait(400);

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    // Turning the tooltip off and on keeps the trigger's node and focus.
    expect(screen.getByRole('button', { name: 'Brand color' })).toBe(trigger);
    expect(trigger).toHaveFocus();
    await userEvent.hover(elsewhere);
    await userEvent.hover(trigger);

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Pick a brand color',
    );
  });

  it('shows no tooltip for a cut-off label while the dialog is open', async () => {
    const long = 'Brand primary from the far side of the style guide';

    renderWithRoot(
      <>
        <Button>Elsewhere</Button>
        <ColorPicker
          aria-label="Brand color"
          width="15x"
          defaultValue="#26fcb2"
        >
          {long}
        </ColorPicker>
      </>,
    );

    const trigger = screen.getByRole('button', { name: 'Brand color' });
    const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });

    // Closed, Item shows the cut-off label in its automatic tooltip.
    await userEvent.hover(elsewhere);
    await userEvent.hover(trigger);
    expect(await screen.findByRole('tooltip')).toHaveTextContent(long);

    await userEvent.click(trigger);
    await screen.findByRole('dialog');
    await userEvent.hover(elsewhere);
    await userEvent.hover(trigger);
    await wait(400);

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});
