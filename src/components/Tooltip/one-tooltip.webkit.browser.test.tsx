import { page, userEvent as pointer } from 'vitest/browser';

import {
  act,
  renderWithRoot,
  screen,
  userEvent,
  wait,
  waitFor,
} from '../../test';
import { Button } from '../Button/Button';
import { InfoBadge } from '../InfoBadge/InfoBadge';
import { Item } from '../Item/Item';
import { ListBox } from '../ListBox/ListBox';
import { Menu } from '../Menu/Menu';
import { Select } from '../Select/Select';
import { Tag } from '../Tag/Tag';

import { TooltipProvider } from './TooltipProvider';

import type { ReactElement, RefObject } from 'react';

/**
 * One tooltip shows at a time, whatever opens it. Runs in Chromium and WebKit:
 * a tap, a hover and focus each reach the page as a different run of events.
 */

const ROW = 'The agent no longer exists';
const BADGE = 'Pick another agent';

const tap = (target: Element) =>
  userEvent.pointer({ keys: '[TouchA]', target });

/**
 * The open tooltips. An open one describes its trigger. One that has closed
 * stays on the page until its exit ends, which takes frames, and WebKit on a
 * busy CI machine can go seconds without one.
 */
const getTipElements = () =>
  screen
    .queryAllByRole('tooltip')
    .filter(({ id }) => document.querySelector(`[aria-describedby~="${id}"]`));

const getTips = () => getTipElements().map((tooltip) => tooltip.textContent);

const expectTips = (...tips: string[]) =>
  waitFor(() => expect(getTips()).toEqual(tips), { timeout: 2000 });

/** Longer than the open delay and the time tooltips stay instant. */
const settle = () => act(() => wait(900));

const badge = <InfoBadge qa="Badge" tooltip={BADGE} />;

const LISTS: [name: string, role: string, list: ReactElement][] = [
  [
    'Menu',
    'menuitem',
    <Menu key="menu" aria-label="Agents" width="240px">
      <Menu.Item key="one" tooltip={ROW} rightIcon={badge}>
        One
      </Menu.Item>
      <Menu.Item key="two">Two</Menu.Item>
    </Menu>,
  ],
  [
    'Select',
    'option',
    <Select
      key="select"
      aria-label="Agent"
      defaultSelectedKey="one"
      width="240px"
    >
      <Select.Item key="one" tooltip={ROW} rightIcon={badge}>
        One
      </Select.Item>
      <Select.Item key="two">Two</Select.Item>
    </Select>,
  ],
];

/** Opens the list and focuses its first item, from the keyboard. */
async function focusItem(role: string, list: ReactElement) {
  renderWithRoot(<div style={{ padding: 100 }}>{list}</div>);

  // Not `Tab`: WebKit skips buttons unless the user turns that on.
  const trigger = screen.queryByRole('button');

  if (trigger) {
    act(() => trigger.focus());
    await userEvent.keyboard('{Enter}');
  } else {
    await userEvent.tab();
  }

  await waitFor(() => expect(screen.getAllByRole(role)[0]).toHaveFocus());
}

beforeEach(async () => page.viewport(1000, 800));

describe('a tap that opens a tooltip', () => {
  it.each(LISTS)(
    'closes the one focus opened on the item, in a %s',
    async (_, role, list) => {
      await focusItem(role, list);
      await expectTips(ROW);

      const target = screen.getAllByTestId('Badge').at(-1)!;

      await tap(target);
      await expectTips(BADGE);

      await tap(target);
      await expectTips();
    },
  );

  it.each<[string, ReactElement]>([
    ['InfoBadge', <InfoBadge key="1" qa="Target" tooltip="Opened" />],
    [
      'Tag',
      <Tag key="2" qa="Target" tooltip="Opened">
        Tag
      </Tag>,
    ],
    [
      'disabled Button',
      <Button key="3" isDisabled qa="Target" tooltip="Opened">
        Export
      </Button>,
    ],
    [
      'TooltipProvider',
      <TooltipProvider key="4" title="Opened">
        {(props, ref) => (
          <span
            {...props}
            ref={ref as RefObject<HTMLSpanElement>}
            data-qa="Target"
          >
            Text
          </span>
        )}
      </TooltipProvider>,
    ],
  ])('closes another, and closes for another: %s', async (_, target) => {
    renderWithRoot(
      <div style={{ padding: 100, display: 'grid', gap: 80 }}>
        {target}
        <Button tooltip="Focused">Save</Button>
        <p>Elsewhere</p>
      </div>,
    );

    const button = screen.getByRole('button', { name: 'Save' });

    // A key first, so the focus is the keyboard's and opens the tooltip.
    await userEvent.keyboard('{ArrowDown}');
    act(() => button.focus());
    await expectTips('Focused');

    await tap(screen.getByTestId('Target'));
    await expectTips('Opened');

    act(() => button.blur());
    await userEvent.keyboard('{ArrowDown}');
    act(() => button.focus());
    await expectTips('Focused');

    await tap(screen.getByTestId('Target'));
    await expectTips('Opened');
    await tap(screen.getByText('Elsewhere'));
    await expectTips();
  });

  /**
   * React Stately has one timer for the open every hover schedules. It runs
   * once tooltips are no longer instant, which any trigger's close brings on
   * while the tapped tooltip stays open.
   */
  it('closes for one a hover opens after its delay', async () => {
    renderWithRoot(
      <div style={{ padding: 100, display: 'grid', gap: 80 }}>
        <Button tooltip="First">First</Button>
        <Tag qa="Target" tooltip="Opened">
          Tag
        </Tag>
        <Button tooltip="Second">Second</Button>
        <p>Elsewhere</p>
      </div>,
    );

    // Two moves, so that the last input is the mouse, not an earlier tap.
    await pointer.hover(screen.getByText('Elsewhere'));
    await settle();
    await pointer.hover(screen.getByRole('button', { name: 'First' }));
    await expectTips('First');
    await tap(screen.getByTestId('Target'));
    await expectTips('Opened');
    await pointer.hover(screen.getByText('Elsewhere'));
    await settle();
    await expectTips('Opened');

    await pointer.hover(screen.getByRole('button', { name: 'Second' }));
    await expectTips('Second');
  });
});

describe('the pointer back on an item from a badge inside it', () => {
  async function hoverLabel(role: string) {
    await pointer.hover(screen.getAllByRole(role)[0], {
      position: { x: 20, y: 10 },
    });
  }

  async function hoverBadge() {
    await pointer.hover(screen.getAllByTestId('Badge').at(-1)!);
  }

  async function openList(role: string, list: ReactElement) {
    // Off the list, so that the first hover is an arrival.
    renderWithRoot(
      <div style={{ padding: 100 }}>
        <p>Outside</p>
        {list}
      </div>,
    );
    await pointer.hover(screen.getByText('Outside'));

    const trigger = screen.queryByRole('button');

    if (trigger) await pointer.click(trigger);

    await waitFor(() => expect(screen.getAllByRole(role)[0]).toBeVisible());
    await settle();
  }

  it.each(LISTS)(
    'opens the tooltip of the item again, in a %s',
    async (_, role, list) => {
      await openList(role, list);
      await hoverLabel(role);
      await expectTips(ROW);
      await hoverBadge();
      await expectTips(BADGE);
      await hoverLabel(role);
      await expectTips(ROW);

      // It closes as any other once the pointer leaves the item.
      await pointer.hover(screen.getAllByRole(role)[1]);
      await expectTips();
    },
  );

  /** A key press closes nothing on the badge, but ends the instant tooltips. */
  it('opens it after a key press too', async () => {
    const [, role, list] = LISTS[0];

    await openList(role, list);
    await hoverLabel(role);
    await expectTips(ROW);
    await hoverBadge();
    await expectTips(BADGE);
    await pointer.keyboard('{Shift}');
    await settle();
    await expectTips(BADGE);
    await hoverLabel(role);
    await expectTips(ROW);
  });

  /** The first return left tooltips no longer instant for the second one. */
  it('keeps it when the pointer brushes past the badge again', async () => {
    const [, role, list] = LISTS[0];

    await openList(role, list);
    await hoverLabel(role);
    await expectTips(ROW);
    await hoverBadge();
    await expectTips(BADGE);
    await hoverLabel(role);
    await expectTips(ROW);
    await settle();

    await hoverBadge();
    await hoverLabel(role);
    await settle();
    expect(getTips()).toEqual([ROW]);
  });

  /**
   * React Aria saw no arrival: the tooltip turned on under a resting pointer.
   * It closes nothing on the leave then.
   */
  it('closes on the leave when the tooltip came after the pointer', async () => {
    const content = (tooltip?: string) => (
      <div style={{ padding: 100 }}>
        <p>Outside</p>
        <Menu aria-label="Agents" width="240px">
          <Menu.Item key="one" tooltip={tooltip} rightIcon={badge}>
            One
          </Menu.Item>
        </Menu>
      </div>
    );
    const { rerender } = renderWithRoot(content());

    await pointer.hover(screen.getByText('Outside'));
    await settle();
    await hoverLabel('menuitem');
    rerender(content(ROW));
    await hoverBadge();
    await expectTips(BADGE);
    // Twice, since each return watches for the leave.
    await hoverLabel('menuitem');
    await expectTips(ROW);
    await hoverBadge();
    await expectTips(BADGE);
    await hoverLabel('menuitem');
    await expectTips(ROW);
    await pointer.hover(screen.getByText('Outside'));
    await expectTips();
  });

  it('opens the innermost of the tooltips around the badge', async () => {
    renderWithRoot(
      <div style={{ padding: 100 }}>
        <p>Outside</p>
        <TooltipProvider title="Card">
          {(props, ref) => (
            <div {...props} ref={ref as RefObject<HTMLDivElement>}>
              <TooltipProvider title="Row">
                {(rowProps, rowRef) => (
                  <div {...rowProps} ref={rowRef as RefObject<HTMLDivElement>}>
                    <span>Label</span> {badge}
                  </div>
                )}
              </TooltipProvider>
            </div>
          )}
        </TooltipProvider>
      </div>,
    );
    await pointer.hover(screen.getByText('Outside'));
    await settle();
    await pointer.hover(screen.getByText('Label'));
    await expectTips('Row');
    await hoverBadge();
    await expectTips(BADGE);
    await pointer.hover(screen.getByText('Label'));
    await settle();
    expect(getTips()).toEqual(['Row']);
  });

  it.each<[string, () => Promise<void>]>([
    ['Escape', () => pointer.keyboard('{Escape}')],
    [
      'a press',
      () =>
        pointer.click(screen.getAllByRole('menuitem')[0], {
          position: { x: 20, y: 10 },
        }),
    ],
  ])('leaves one dismissed by %s closed', async (_, dismiss) => {
    const [, role, list] = LISTS[0];

    await openList(role, list);
    await hoverLabel(role);
    await expectTips(ROW);
    await dismiss();
    await expectTips();

    await pointer.hover(screen.getAllByRole(role)[0], {
      position: { x: 60, y: 14 },
    });
    await settle();
    expect(getTips()).toEqual([]);
  });

  it('opens nothing once the one of the badge is dismissed', async () => {
    const [, role, list] = LISTS[0];

    await openList(role, list);
    await hoverBadge();
    await expectTips(BADGE);
    await pointer.keyboard('{Escape}');
    await expectTips();
    await hoverLabel(role);
    await settle();
    expect(getTips()).toEqual([]);
  });

  it('ignores a control inside described by something else', async () => {
    renderWithRoot(
      <div style={{ padding: 100 }}>
        <p>Outside</p>
        <p id="hint">A hint, not a tooltip</p>
        <TooltipProvider title="Card">
          {(props, ref) => (
            <div {...props} ref={ref as RefObject<HTMLDivElement>}>
              <p>Label</p>
              <button type="button" aria-describedby="hint">
                Action
              </button>
            </div>
          )}
        </TooltipProvider>
      </div>,
    );
    await pointer.hover(screen.getByText('Outside'));
    await pointer.hover(screen.getByText('Label'));
    await expectTips('Card');
    await pointer.click(screen.getByRole('button'));
    await expectTips();
    await pointer.hover(screen.getByText('Label'));
    await settle();
    expect(getTips()).toEqual([]);
  });
});

/** A label whose tooltip is placed against the item around it. */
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

const expectBeside = (item: Element) =>
  waitFor(() => {
    const [tooltip] = getTipElements();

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
    await tap(getTipElements()[0]);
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
