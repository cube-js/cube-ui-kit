import { page, userEvent as pointer } from 'vitest/browser';

import {
  act,
  renderWithRoot,
  screen,
  userEvent,
  wait,
  waitFor,
} from '../../test';
import { Item } from '../Item/Item';
import { ListBox } from '../ListBox/ListBox';

import { TooltipProvider } from './TooltipProvider';

import type { RefObject } from 'react';

/**
 * A tooltip placed against the item opens and closes with the element inside
 * it. Runs in Chromium and WebKit: a tap and a hover reach the page as a
 * different run of events in each.
 */

const ROW = 'The whole row';

function Label({ name }: { name: string }) {
  return (
    <TooltipProvider title={`About ${name}`} anchor="item">
      {(props, ref) => (
        <span {...props} ref={ref as RefObject<HTMLSpanElement>} data-qa={name}>
          {name}
        </span>
      )}
    </TooltipProvider>
  );
}

const tap = (target: Element) =>
  userEvent.pointer({ keys: '[TouchA]', target });

/** The open tooltips: one that is closing describes nothing any more. */
const getTips = () =>
  screen
    .queryAllByRole('tooltip')
    .filter(({ id }) => document.querySelector(`[aria-describedby~="${id}"]`));

const expectTips = (...tips: string[]) =>
  waitFor(() => expect(getTips().map((tip) => tip.textContent)).toEqual(tips), {
    timeout: 2000,
  });

/** Longer than the open delay and the time tooltips stay instant. */
const settle = () => act(() => wait(900));

const expectBeside = (item: Element) =>
  waitFor(() => {
    const [tooltip] = getTips();

    expect(tooltip).toHaveAttribute('data-placement', 'right');
    expect(
      Math.abs(
        tooltip.getBoundingClientRect().left -
          item.getBoundingClientRect().right -
          8,
      ),
    ).toBeLessThan(1.5);
  });

/** Past the label, on the empty end of the row. */
const hoverRest = (item: Element) =>
  pointer.hover(item, { position: { x: 220, y: 14 } });

beforeEach(async () => page.viewport(1000, 800));

describe('hovering an element whose tooltip is placed against its item', () => {
  async function renderList(tooltip?: string) {
    renderWithRoot(
      <div style={{ padding: 100 }}>
        <p>Outside</p>
        <ListBox aria-label="Members" width="240px">
          <ListBox.Item key="one" textValue="One" tooltip={tooltip}>
            <Label name="One" />
          </ListBox.Item>
          <ListBox.Item key="two" textValue="Two">
            <Label name="Two" />
          </ListBox.Item>
        </ListBox>
      </div>,
    );
    await pointer.hover(screen.getByText('Outside'));
    await settle();

    return screen.getAllByRole('option');
  }

  it('closes the tooltip on the way to the rest of the item', async () => {
    const [option] = await renderList();

    await hoverRest(option);
    await settle();
    expect(getTips()).toEqual([]);

    await pointer.hover(screen.getByTestId('One'));
    await expectTips('About One');
    await expectBeside(option);

    await hoverRest(option);
    await expectTips();
  });

  it('gives way to the tooltip of the item, and takes over from it', async () => {
    const [option] = await renderList(ROW);

    await hoverRest(option);
    await expectTips(ROW);
    await pointer.hover(screen.getByTestId('One'));
    await expectTips('About One');
    await expectBeside(option);
    await hoverRest(option);
    await expectTips(ROW);
  });

  it('shows one tooltip along the list, each beside its item', async () => {
    const [one, two] = await renderList();

    await pointer.hover(screen.getByTestId('One'));
    await expectTips('About One');
    await expectBeside(one);
    await pointer.hover(screen.getByTestId('Two'));
    await expectTips('About Two');
    await expectBeside(two);
  });

  it('closes on Escape', async () => {
    await renderList();
    await pointer.hover(screen.getByTestId('One'));
    await expectTips('About One');
    await pointer.keyboard('{Escape}');
    await expectTips();
  });
});

describe('tapping an element whose tooltip is placed against its item', () => {
  it('toggles it, beside the item', async () => {
    renderWithRoot(
      <div style={{ padding: 100, width: 240 }}>
        <p>Outside</p>
        <Item qa="Row" width="100%">
          <Label name="One" />
        </Item>
      </div>,
    );

    const label = screen.getByTestId('One');

    await tap(label);
    await expectTips('About One');
    await expectBeside(screen.getByTestId('Row'));
    await tap(label);
    await expectTips();

    // The tooltip is away from the label now, and still takes a tap.
    await tap(label);
    await expectTips('About One');
    await tap(getTips()[0]);
    await expectTips();

    await tap(label);
    await expectTips('About One');
    await tap(screen.getByText('Outside'));
    await expectTips();
  });

  it('leaves the tap to an option', async () => {
    const onSelectionChange = vi.fn();

    renderWithRoot(
      <ListBox
        aria-label="Members"
        selectionMode="single"
        onSelectionChange={onSelectionChange}
      >
        <ListBox.Item key="one" textValue="One">
          <Label name="One" />
        </ListBox.Item>
      </ListBox>,
    );
    await tap(screen.getByTestId('One'));
    await settle();

    expect(onSelectionChange).toHaveBeenCalledWith('one');
    expect(getTips()).toEqual([]);
  });
});
