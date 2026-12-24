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
import { ComboBox } from '../ComboBox/ComboBox';
import { CommandMenu } from '../CommandMenu/CommandMenu';
import { FilterListBox } from '../FilterListBox/FilterListBox';
import { FilterPicker } from '../FilterPicker/FilterPicker';
import { InfoBadge } from '../InfoBadge/InfoBadge';
import { Item } from '../Item/Item';
import { ItemAction } from '../ItemAction/ItemAction';
import { ItemBadge } from '../ItemBadge/ItemBadge';
import { ItemButton } from '../ItemButton/ItemButton';
import { ItemTable } from '../ItemTable/ItemTable';
import { ListBox } from '../ListBox/ListBox';
import { Menu } from '../Menu/Menu';
import { MenuTrigger } from '../Menu/MenuTrigger';
import { Picker } from '../Picker/Picker';
import { Select } from '../Select/Select';
import { Tabs } from '../Tabs/Tabs';
import { Tag } from '../Tag/Tag';
import { Tree } from '../Tree/Tree';

import { Tooltip } from './Tooltip';
import { CubeTooltipProviderProps, TooltipProvider } from './TooltipProvider';
import { TooltipTrigger } from './TooltipTrigger';

import type { ReactElement, RefObject } from 'react';

const TIP = 'Orders. Average order value, in the currency of the order';

/**
 * A member's label as an app shares it: an icon and a name that open one
 * tooltip, the same in a picker's items, a picker's trigger, a chip or a table
 * header.
 */
function MemberLabel({
  name = 'Average',
  ...props
}: { name?: string } & Partial<CubeTooltipProviderProps>) {
  return (
    <TooltipProvider title={TIP} delay={0} {...props}>
      {(triggerProps, ref) => (
        <span
          {...triggerProps}
          ref={ref as RefObject<HTMLSpanElement>}
          data-qa="Label"
        >
          <span aria-hidden>#</span> {name}
        </span>
      )}
    </TooltipProvider>
  );
}

const label = <MemberLabel anchor="item" />;

/** Hovers as a mouse that comes from outside the element. */
async function hover(target: Element) {
  await pointer.unhover(document.body);
  await pointer.hover(target);
}

/** The open tooltip, once every transition on the page has ended. */
async function openTip() {
  await waitFor(() =>
    expect(screen.getByRole('tooltip')).toHaveAttribute(
      'data-phase',
      'entered',
    ),
  );
  await act(async () => {
    await Promise.all(
      document.getAnimations().map((animation) => animation.finished),
    );
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
  });

  return screen.getByRole('tooltip');
}

const box = (element: Element) => element.getBoundingClientRect();

function expectWholeOnScreen(tooltip: Element) {
  const { left, top, right, bottom } = box(tooltip);

  expect(left).toBeGreaterThanOrEqual(0);
  expect(top).toBeGreaterThanOrEqual(0);
  expect(right).toBeLessThanOrEqual(window.innerWidth);
  expect(bottom).toBeLessThanOrEqual(window.innerHeight);
}

/** The tooltip is to the right of the element, and its arrow points at it. */
function expectBeside(tooltip: Element, element: Element) {
  const target = box(element);
  const arrow = box(tooltip.lastElementChild!);

  expect(tooltip).toHaveAttribute('data-placement', 'right');
  expect(Math.abs(box(tooltip).left - target.right - 8)).toBeLessThan(1.5);
  expect(
    Math.abs((arrow.top + arrow.bottom) / 2 - (target.top + target.bottom) / 2),
  ).toBeLessThan(2);
}

/** Today's place of a tooltip with no `placement`: above its own trigger. */
function expectAbove(tooltip: Element, element: Element) {
  const target = box(element);
  const { left, right, bottom } = box(tooltip);

  expect(tooltip).toHaveAttribute('data-placement', 'top');
  expect(Math.abs(target.top - bottom - 8)).toBeLessThan(1.5);
  expect(
    Math.abs((left + right) / 2 - (target.left + target.right) / 2),
  ).toBeLessThan(2);
}

const inPage = (content: ReactElement) => (
  <div style={{ padding: '120px 0 0 300px', width: 260 }}>{content}</div>
);

beforeEach(async () => page.viewport(1200, 800));

describe('a tooltip anchored to the item around its trigger', () => {
  const lists: [name: string, item: string, list: ReactElement][] = [
    [
      'ListBox',
      '[role="option"]',
      <ListBox key="1" aria-label="Members">
        <ListBox.Item key="a" textValue="a">
          {label}
        </ListBox.Item>
      </ListBox>,
    ],
    [
      'FilterListBox',
      '[role="option"]',
      <FilterListBox key="2" aria-label="Members">
        <FilterListBox.Item key="a" textValue="a">
          {label}
        </FilterListBox.Item>
      </FilterListBox>,
    ],
    [
      'Menu',
      '[role="menuitem"]',
      <Menu key="3" aria-label="Members">
        <Menu.Item key="a" textValue="a">
          {label}
        </Menu.Item>
      </Menu>,
    ],
    [
      'Menu, in a link item',
      'li',
      <Menu key="4" aria-label="Members">
        <Menu.Item
          key="a"
          textValue="a"
          href="/a"
          actions={
            <ItemAction
              qa="Label"
              icon="x"
              tooltip={{ title: TIP, delay: 0, anchor: 'item' }}
            />
          }
        >
          Members
        </Menu.Item>
      </Menu>,
    ],
    [
      'CommandMenu',
      '[role="menuitem"]',
      <CommandMenu key="5" aria-label="Members">
        <CommandMenu.Item key="a" textValue="a">
          {label}
        </CommandMenu.Item>
      </CommandMenu>,
    ],
    [
      'Tree',
      '[data-qa="TreeItem"]',
      <Tree
        key="6"
        aria-label="Members"
        treeData={[{ key: 'a', title: label }]}
      />,
    ],
    ['Item', '[data-qa="Row"]', <Item key="7" qa="Row" children={label} />],
    [
      'ItemButton',
      'button',
      <ItemButton key="8" width="100%">
        {label}
      </ItemButton>,
    ],
    [
      'ItemButton with actions',
      'button[data-inside-wrapper]',
      <ItemButton
        key="9"
        width="100%"
        actions={<ItemAction icon="x" aria-label="Act" />}
      >
        {label}
      </ItemButton>,
    ],
  ];

  it.each(lists)('opens beside it: %s', async (_, item, list) => {
    renderWithRoot(inPage(list));

    const trigger = await screen.findByTestId('Label');

    await hover(trigger);

    const tooltip = await openTip();

    expectBeside(tooltip, trigger.closest(item)!);
    expect(trigger).toHaveAttribute('aria-describedby', tooltip.id);
    expect(trigger.closest(item)).not.toHaveAttribute('aria-describedby');
  });

  const pickers: [name: string, picker: ReactElement][] = [
    [
      'Select',
      <Select key="1" aria-label="Member" defaultSelectedKey="a">
        <Select.Item key="a" textValue="a">
          {label}
        </Select.Item>
      </Select>,
    ],
    [
      'Picker',
      <Picker key="2" aria-label="Member" defaultSelectedKey="a">
        <Picker.Item key="a" textValue="a">
          {label}
        </Picker.Item>
      </Picker>,
    ],
    [
      'FilterPicker',
      <FilterPicker key="3" aria-label="Member" defaultSelectedKey="a">
        <FilterPicker.Item key="a" textValue="a">
          {label}
        </FilterPicker.Item>
      </FilterPicker>,
    ],
    [
      'ComboBox',
      <ComboBox key="4" aria-label="Member">
        <ComboBox.Item key="a" textValue="a">
          {label}
        </ComboBox.Item>
      </ComboBox>,
    ],
  ];

  it.each(pickers)('opens beside an option: %s', async (_, picker) => {
    renderWithRoot(inPage(picker));

    await pointer.click(screen.getAllByRole('button')[0]);

    const option = await screen.findByRole('option');

    await waitFor(() => expect(option).toBeVisible());
    await hover(option.querySelector('[data-qa="Label"]')!);

    expectBeside(await openTip(), option);
  });

  it('stays on the label in the trigger of a picker', async () => {
    const [[, select]] = pickers;

    renderWithRoot(inPage(select));

    const trigger = screen.getByTestId('Label');

    await hover(trigger);

    expectAbove(await openTip(), trigger);
  });

  it.each<[string, ReactElement]>([
    ['plain text', <div key="1">{label}</div>],
    ['a tag', <Tag key="2">{label}</Tag>],
    ['a button', <Button key="3">{label}</Button>],
    [
      'a table header',
      <ItemTable
        key="4"
        aria-label="Members"
        columns={[{ key: 'name', title: label }]}
        data={[{ id: '1', name: 'One' }]}
      />,
    ],
    [
      'a chip tab',
      <Tabs key="5" type="chip" aria-label="Members">
        <Tabs.Tab key="a" title={label} />
      </Tabs>,
    ],
  ])('stays on its trigger outside an item: in %s', async (_, content) => {
    renderWithRoot(inPage(content));

    const trigger = screen.getByTestId('Label');

    await hover(trigger);

    expectAbove(await openTip(), trigger);
  });

  it('closes on Escape', async () => {
    renderWithRoot(inPage(<ItemButton width="100%">{label}</ItemButton>));
    await hover(screen.getByTestId('Label'));
    await openTip();
    await pointer.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument(),
    );
  });

  it('keeps the placement a consumer passes', async () => {
    renderWithRoot(
      inPage(
        <ItemButton width="100%">
          <MemberLabel anchor="item" placement="bottom" />
        </ItemButton>,
      ),
    );
    await hover(screen.getByTestId('Label'));

    const tooltip = await openTip();
    const row = box(screen.getByRole('button'));

    expect(tooltip).toHaveAttribute('data-placement', 'bottom');
    expect(Math.abs(box(tooltip).top - row.bottom - 8)).toBeLessThan(1.5);
    expect(
      Math.abs(
        (box(tooltip).left + box(tooltip).right) / 2 -
          (row.left + row.right) / 2,
      ),
    ).toBeLessThan(2);
  });

  const parts = (anchor?: 'item') => {
    const tooltip = { title: TIP, delay: 0, anchor };

    return [
      [
        'ItemAction',
        <Item
          key="1"
          qa="Row"
          actions={<ItemAction qa="Part" icon="x" tooltip={tooltip} />}
          children="Row"
        />,
      ],
      [
        'ItemAction beside an ItemButton',
        <ItemButton
          key="2"
          qa="Row"
          width="100%"
          actions={<ItemAction qa="Part" icon="x" tooltip={tooltip} />}
          children="Row"
        />,
      ],
      [
        'ItemBadge',
        <Item
          key="3"
          qa="Row"
          suffix={<ItemBadge qa="Part" icon="x" tooltip={tooltip} />}
          children="Row"
        />,
      ],
      [
        'InfoBadge',
        <Item
          key="4"
          qa="Row"
          suffix={<InfoBadge qa="Part" tooltip={tooltip} />}
          children="Row"
        />,
      ],
      [
        'Tag',
        <Item
          key="5"
          qa="Row"
          suffix={
            <Tag qa="Part" tooltip={tooltip}>
              New
            </Tag>
          }
          children="Row"
        />,
      ],
      [
        'TooltipTrigger',
        <Item
          key="6"
          qa="Row"
          suffix={
            <TooltipTrigger delay={0} anchor={anchor}>
              <Button qa="Part">Run</Button>
              <Tooltip>{TIP}</Tooltip>
            </TooltipTrigger>
          }
          children="Row"
        />,
      ],
    ] as [string, ReactElement][];
  };

  it.each(parts('item'))('takes it in the tooltip of a %s', async (_, row) => {
    renderWithRoot(inPage(row));
    await hover(screen.getByTestId('Part'));

    expectBeside(await openTip(), screen.getByTestId('Row'));
  });

  // The two ways in: a `tooltip` object, and `TooltipTrigger` itself.
  it.each(
    parts().filter(([name]) => ['ItemAction', 'TooltipTrigger'].includes(name)),
  )('leaves a tooltip without it alone: %s', async (_, row) => {
    renderWithRoot(inPage(row));
    await hover(screen.getByTestId('Part'));

    expectAbove(await openTip(), screen.getByTestId('Part'));
  });

  it.each<[string, ReactElement]>([
    [
      'ItemButton',
      <ItemButton
        key="1"
        qa="Row"
        width="100%"
        tooltip={{ title: TIP, delay: 0, anchor: 'item' }}
        children="Row"
      />,
    ],
    [
      'ItemButton with actions',
      <ItemButton
        key="2"
        qa="Row"
        width="100%"
        tooltip={{ title: TIP, delay: 0, anchor: 'item' }}
        actions={<ItemAction icon="x" aria-label="Act" />}
        children="Row"
      />,
    ],
  ])('never takes its own trigger for the item: %s', async (_, row) => {
    renderWithRoot(inPage(row));
    await hover(screen.getByTestId('Row'));

    expectAbove(await openTip(), screen.getByTestId('Row'));
  });
});

describe('the label of a member in a picker', () => {
  async function openInPicker(
    width: number,
    props: Partial<CubeTooltipProviderProps>,
  ) {
    await page.viewport(width, 800);
    renderWithRoot(
      <div style={{ position: 'fixed', top: 200, right: 45, width: 300 }}>
        <Select aria-label="Measure" width="100%">
          {['Count', 'Average', 'Total'].map((name) => (
            <Select.Item key={name} textValue={name}>
              <MemberLabel name={name} {...props} />
            </Select.Item>
          ))}
        </Select>
      </div>,
    );
    await pointer.click(screen.getByRole('button'));

    const option = await screen.findByRole('option', { name: /Average/ });

    await hover(option.querySelector('[data-qa="Label"]')!);

    return { option, tooltip: await openTip() };
  }

  it('has a whole tooltip, below the option, on a narrow screen', async () => {
    const { option, tooltip } = await openInPicker(390, { anchor: 'item' });

    expect(tooltip).toHaveAttribute('data-placement', 'bottom');
    expect(Math.abs(box(tooltip).top - box(option).bottom - 8)).toBeLessThan(
      1.5,
    );
    expectWholeOnScreen(tooltip);
  });

  it('has a whole tooltip, beside the option, on a wide screen', async () => {
    const { option, tooltip } = await openInPicker(1440, { anchor: 'item' });

    expect(tooltip).toHaveAttribute('data-placement', 'left');
    expect(Math.abs(box(option).left - box(tooltip).right - 8)).toBeLessThan(
      1.5,
    );
    expectWholeOnScreen(tooltip);
  });
});

describe('a tooltip anchored to an item that moves or goes', () => {
  const names = Array.from({ length: 300 }, (_, i) => `Member ${i}`);
  const list = (items = names) => (
    <div style={{ padding: '100px 0 0 200px', width: 300 }}>
      <ListBox aria-label="Members" height="200px">
        {items.map((name) => (
          <ListBox.Item key={name} textValue={name}>
            <MemberLabel name={name} anchor="item" />
          </ListBox.Item>
        ))}
      </ListBox>
    </div>
  );
  const option = (name: string) => screen.getByRole('option', { name });

  function getScroller(element: Element) {
    let scroller = element.parentElement!;

    while (scroller.scrollHeight <= scroller.clientHeight + 1) {
      scroller = scroller.parentElement!;
    }

    return scroller;
  }

  async function openOn(name: string) {
    const row = option(name);

    await hover(row.querySelector('[data-qa="Label"]')!);

    return { row, tooltip: await openTip() };
  }

  it('follows the item on a scroll that keeps it in view', async () => {
    renderWithRoot(list());

    const { row, tooltip } = await openOn('Member 3');
    const top = box(row).top;

    getScroller(row).scrollTop = 20;
    await waitFor(() => expect(box(row).top).toBeCloseTo(top - 20, 0));
    await waitFor(() => expectBeside(tooltip, row));
  });

  /**
   * Open without a hover, which the scroll would end by moving the item from
   * under the pointer. The label is out of view before its item is.
   */
  it('closes once the item, not only its label, is scrolled away', async () => {
    renderWithRoot(
      <div
        data-qa="Scroller"
        style={{ height: 120, overflow: 'auto', marginTop: 200 }}
      >
        <div style={{ height: 900, width: 260 }}>
          <ItemButton width="100%" height="100px">
            <MemberLabel anchor="item" defaultOpen />
          </ItemButton>
        </div>
      </div>,
    );

    const tooltip = await openTip();
    const scroller = screen.getByTestId('Scroller');
    const top = box(scroller).top;

    scroller.scrollTop = 80;
    await act(() => wait(100));
    expect(box(screen.getByTestId('Label')).bottom).toBeLessThan(top);
    expect(box(screen.getByRole('button')).bottom).toBeGreaterThan(top);
    expect(tooltip).toHaveAttribute('data-phase', 'entered');
    expectBeside(tooltip, screen.getByRole('button'));

    scroller.scrollTop = 400;
    await waitFor(() =>
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument(),
    );
    expect(screen.getByTestId('Label')).toBeInTheDocument();
  });

  it('goes with an item a virtualized list unmounts', async () => {
    renderWithRoot(list());

    const { row } = await openOn('Member 3');

    getScroller(row).scrollTop = 5000;
    await waitFor(() => expect(row).not.toBeInTheDocument());
    await waitFor(() =>
      expect(screen.queryByText(TIP)).not.toBeInTheDocument(),
    );
  });

  it('goes with an item that unmounts', async () => {
    const { rerender } = renderWithRoot(list(names.slice(0, 5)));

    await openOn('Member 3');
    rerender(list(names.slice(0, 2)));
    await waitFor(() =>
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument(),
    );
  });

  /**
   * The tooltip opens while the menu still scales in, and is placed again once
   * the menu stops.
   */
  it('ends beside the item of a menu that is still opening', async () => {
    renderWithRoot(
      <div style={{ padding: '100px 0 0 300px' }}>
        <MenuTrigger>
          <Button>Members</Button>
          <Menu aria-label="Members" width="200px">
            <Menu.Item key="a" textValue="a">
              <MemberLabel anchor="item" isOpen />
            </Menu.Item>
          </Menu>
        </MenuTrigger>
      </div>,
    );
    await userEvent.keyboard('{Tab}{Enter}');

    const tooltip = await openTip();

    expectBeside(tooltip, screen.getByRole('menuitem'));
  });

  it('is beside its item when it is open from the start', async () => {
    renderWithRoot(
      inPage(
        <ItemButton width="100%">
          <MemberLabel anchor="item" defaultOpen />
        </ItemButton>,
      ),
    );
    await act(() => wait(50));

    expectBeside(await openTip(), screen.getByRole('button'));
  });
});
