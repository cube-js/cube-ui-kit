import { userEvent } from 'vitest/browser';

import { renderWithRoot, screen, wait, waitFor } from '../../test';
import { Button } from '../Button/Button';

import { Picker } from './Picker';

/**
 * Over the open list, the trigger's tooltip covered the options next to it.
 * The pointer has to leave the trigger and come back, which jsdom can't show.
 */
describe('<Picker /> trigger tooltip', () => {
  it('stays off while the list is open, and comes back once it closes', async () => {
    renderWithRoot(
      <>
        <Button>Elsewhere</Button>
        <Picker label="Fruit" tooltip="Pick a fruit">
          <Picker.Item key="apple">Apple</Picker.Item>
          <Picker.Item key="banana">Banana</Picker.Item>
        </Picker>
      </>,
    );

    const trigger = screen.getByRole('button', { name: /fruit/i });
    const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });

    await userEvent.click(trigger);
    await screen.findByRole('listbox');
    await userEvent.hover(elsewhere);
    await userEvent.hover(trigger);
    // Past the tooltip's open delay.
    await wait(400);

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument(),
    );
    // Turning the tooltip off and on keeps the trigger's node and focus.
    expect(screen.getByRole('button', { name: /fruit/i })).toBe(trigger);
    expect(trigger).toHaveFocus();
    await userEvent.hover(elsewhere);
    await userEvent.hover(trigger);

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Pick a fruit',
    );
  });

  it('shows no tooltip for a cut-off value while the list is open', async () => {
    const long = 'Dragon fruit from the far side of the orchard';

    renderWithRoot(
      <>
        <Button>Elsewhere</Button>
        <Picker label="Fruit" width="15x" defaultSelectedKey="dragon">
          <Picker.Item key="dragon">{long}</Picker.Item>
          <Picker.Item key="banana">Banana</Picker.Item>
        </Picker>
      </>,
    );

    const trigger = screen.getByRole('button', { name: /fruit/i });
    const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });

    // Closed, Item shows the cut-off value in its automatic tooltip.
    await userEvent.hover(elsewhere);
    await userEvent.hover(trigger);
    expect(await screen.findByRole('tooltip')).toHaveTextContent(long);

    await userEvent.click(trigger);
    await screen.findByRole('listbox');
    await userEvent.hover(elsewhere);
    await userEvent.hover(trigger);
    await wait(400);

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});
