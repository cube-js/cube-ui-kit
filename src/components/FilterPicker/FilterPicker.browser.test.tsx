import { userEvent as browserUserEvent } from 'vitest/browser';

import { renderWithRoot, screen, userEvent, wait, waitFor } from '../../test';
import { Button } from '../Button/Button';

import { FilterPicker } from './FilterPicker';

/**
 * The empty row renders `emptyLabel`, a `ReactNode`, as an `Item` label, which
 * is one line with an ellipsis. A long message was cut, and an action in it
 * landed outside the popover, out of reach. The empty row's label wraps now.
 *
 * In a browser because the assertions are about layout.
 */
const MESSAGE =
  'Die Mitglieder dieser Gruppe konnten nicht geladen werden, bitte versuche es später noch einmal.';

const MODES = [
  ['list', { items: [] }],
  ['tree', { treeData: [] }],
] as const;

function rect(element: Element) {
  return element.getBoundingClientRect();
}

async function open(emptyLabel: React.ReactNode, props: object) {
  renderWithRoot(
    <FilterPicker
      aria-label="Groups"
      placeholder="Pick"
      width="30x"
      emptyLabel={emptyLabel}
      {...props}
    />,
  );

  await userEvent.click(screen.getByRole('button', { name: /groups/i }));

  return screen.findByRole('dialog');
}

describe.each(MODES)('<FilterPicker /> %s mode empty state', (_, props) => {
  it('wraps a long message to the popover width', async () => {
    const popover = await open(MESSAGE, props);
    const label = (await screen.findByText(MESSAGE)).closest(
      '[data-element="Label"]',
    )!;

    expect(getComputedStyle(label).whiteSpace).toBe('normal');
    // Nothing is cut: the label's content fits its box.
    expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
    expect(rect(label).right).toBeLessThanOrEqual(rect(popover).right);
  });

  it('keeps an action in the message inside the popover, a Tab away', async () => {
    const popover = await open(
      <>
        {MESSAGE} <Button type="link">Erneut versuchen</Button>
      </>,
      props,
    );
    const retry = await screen.findByRole('button', {
      name: 'Erneut versuchen',
    });

    expect(rect(retry).left).toBeGreaterThanOrEqual(rect(popover).left);
    expect(rect(retry).right).toBeLessThanOrEqual(rect(popover).right);

    await waitFor(() => expect(screen.getByRole('combobox')).toHaveFocus());
    await browserUserEvent.tab();
    expect(retry).toHaveFocus();
  });

  it('keeps a short default on one row', async () => {
    await open(undefined, props);
    const label = (await screen.findByText('No items')).closest(
      '[data-element="Label"]',
    )!;
    const lineHeight = parseFloat(getComputedStyle(label).lineHeight);

    expect(label.getBoundingClientRect().height).toBeLessThan(lineHeight * 2);
  });
});

/**
 * Over the open list, the trigger's tooltip covered the options next to it.
 * In a browser because jsdom never opened it there: the pointer has to leave
 * the trigger and come back.
 */
describe('<FilterPicker /> trigger tooltip', () => {
  it('stays off while the list is open, and comes back once it closes', async () => {
    renderWithRoot(
      <>
        <Button>Elsewhere</Button>
        <FilterPicker label="Fruit" tooltip="Pick a fruit">
          <FilterPicker.Item key="apple">Apple</FilterPicker.Item>
          <FilterPicker.Item key="banana">Banana</FilterPicker.Item>
        </FilterPicker>
      </>,
    );

    const trigger = screen.getByRole('button', { name: /fruit/i });
    const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });

    await browserUserEvent.click(trigger);
    await screen.findByRole('listbox');
    await browserUserEvent.hover(elsewhere);
    await browserUserEvent.hover(trigger);
    // Past the tooltip's open delay.
    await wait(400);

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    await browserUserEvent.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument(),
    );
    // Turning the tooltip off and on keeps the trigger's node and focus.
    expect(screen.getByRole('button', { name: /fruit/i })).toBe(trigger);
    expect(trigger).toHaveFocus();
    await browserUserEvent.hover(elsewhere);
    await browserUserEvent.hover(trigger);

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Pick a fruit',
    );
  });

  it('shows no tooltip for a cut-off value while the list is open', async () => {
    const long = 'Dragon fruit from the far side of the orchard';

    renderWithRoot(
      <>
        <Button>Elsewhere</Button>
        <FilterPicker label="Fruit" width="15x" defaultSelectedKey="dragon">
          <FilterPicker.Item key="dragon">{long}</FilterPicker.Item>
          <FilterPicker.Item key="banana">Banana</FilterPicker.Item>
        </FilterPicker>
      </>,
    );

    const trigger = screen.getByRole('button', { name: /fruit/i });
    const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });

    // Closed, Item shows the cut-off value in its automatic tooltip.
    await browserUserEvent.hover(elsewhere);
    await browserUserEvent.hover(trigger);
    expect(await screen.findByRole('tooltip')).toHaveTextContent(long);

    await browserUserEvent.click(trigger);
    await screen.findByRole('listbox');
    await browserUserEvent.hover(elsewhere);
    await browserUserEvent.hover(trigger);
    await wait(400);

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});
