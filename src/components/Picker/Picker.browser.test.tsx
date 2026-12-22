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

/**
 * The list takes focus as it opens. With no options it took it back on every
 * Tab, so a control beside it, such as "Add organization", was out of the
 * keyboard's reach. With the browser's own Tab, as jsdom's can hide that.
 */
describe('<Picker /> with no options', () => {
  it('reaches the controls around the list with Tab and Shift+Tab', async () => {
    renderWithRoot(
      <Picker
        label="Organization"
        items={[] as { key: string }[]}
        emptyLabel={
          <>
            None yet <Button>Reload</Button>
          </>
        }
        header={<Button>Help</Button>}
        footer={<Button>Add organization</Button>}
      >
        {(item) => <Picker.Item key={item.key}>{item.key}</Picker.Item>}
      </Picker>,
    );

    await userEvent.click(
      screen.getByRole('button', { name: /organization/i }),
    );

    const list = await screen.findByRole('listbox');
    const button = (name: string) => screen.getByRole('button', { name });

    await waitFor(() => expect(list).toHaveFocus());

    for (const name of ['Reload', 'Add organization']) {
      await userEvent.tab();
      expect(button(name)).toHaveFocus();
    }

    for (const target of [button('Reload'), list, button('Help')]) {
      await userEvent.tab({ shift: true });
      expect(target).toHaveFocus();
    }
  });

  // Its scope would move focus the button lost to the first control, in the
  // header.
  it('focuses the selected option when a load removes the focused button', async () => {
    const renderPicker = (items: { key: string }[]) => (
      <Picker
        label="Organization"
        items={items}
        selectedKey="Acme"
        emptyLabel={<Button>Reload</Button>}
        header={<Button>Help</Button>}
      >
        {(item) => <Picker.Item key={item.key}>{item.key}</Picker.Item>}
      </Picker>
    );
    const { rerender } = renderWithRoot(renderPicker([]));

    await userEvent.click(
      screen.getByRole('button', { name: /organization/i }),
    );

    const list = await screen.findByRole('listbox');

    await waitFor(() => expect(list).toHaveFocus());
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Reload' })).toHaveFocus();

    rerender(renderPicker([{ key: 'Other' }, { key: 'Acme' }]));

    await waitFor(() =>
      expect(screen.getByRole('option', { name: 'Acme' })).toHaveFocus(),
    );
    await wait(100);
    expect(screen.getByRole('option', { name: 'Acme' })).toHaveFocus();
  });
});
