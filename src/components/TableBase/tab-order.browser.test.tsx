import { userEvent as realInput } from 'vitest/browser';

import { EditIcon } from '../../icons/EditIcon';
import { act, renderWithRoot, screen, within } from '../../test';
import { dragDataTransfer, fireDragEvent } from '../../test/drag';
import { Button } from '../Button/Button';
import { DataTable } from '../DataTable/DataTable';
import { Dialog } from '../Dialog/Dialog';
import { DialogTrigger } from '../Dialog/DialogTrigger';
import { InfoBadge } from '../InfoBadge/InfoBadge';
import { ItemTable } from '../ItemTable/ItemTable';
import { Menu } from '../Menu/Menu';

import type { ReactElement } from 'react';
import type { CubeItemTableProps } from '../ItemTable/types';

/**
 * The Tab order of a table without cell navigation, flat or tree, with real
 * keys: React Aria moves a tree's focus on `keydown`, which jsdom's
 * `userEvent.tab()` ignores, so a jsdom spec passes with the header and the
 * rows' controls skipped.
 */

interface Row {
  id: string;
  name: string;
  count: number;
  children?: Row[];
}

const ROWS: Row[] = [
  {
    id: 'a',
    name: 'Alpha',
    count: 1,
    children: [
      {
        id: 'p',
        name: 'Parent',
        count: 2,
        children: [{ id: 'q', name: 'Leaf', count: 3 }],
      },
    ],
  },
  { id: 'z', name: 'Zeta', count: 4 },
];

const MANY: Row[] = Array.from({ length: 100 }, (_, index) => ({
  id: `r${index}`,
  name: `Record ${index}`,
  count: index,
}));

const table = () => screen.queryByRole('grid') ?? screen.getByRole('treegrid');
const row = (key: string) =>
  table().querySelector<HTMLTableRowElement>(`tbody tr[data-key="${key}"]`)!;
const scroller = () => table().parentElement!;
const outside = (name: 'Before' | 'After') =>
  screen.getByRole('button', { name });

async function key(input: string) {
  await act(() => realInput.keyboard(input));
}

const tab = () => key('{Tab}');
const shiftTab = () => key('{Shift>}{Tab}{/Shift}');

/** What holds focus, by the row, control or header a user would name. */
function focused() {
  const element = document.activeElement as HTMLElement;

  if (element.matches('tr[data-key]')) return `row ${element.dataset.key}`;

  const header = element.closest<HTMLElement>('thead th');
  const name =
    element.getAttribute('aria-label') ??
    (element.matches('input') ? 'checkbox' : element.textContent);

  if (header) {
    return element === header
      ? `header ${header.dataset.key}`
      : `header: ${element.matches('input') ? 'checkbox' : (element.dataset.element ?? name)}`;
  }

  const owner = element.closest<HTMLElement>('tr[data-key]');

  return owner ? `${owner.dataset.key}: ${name}` : name;
}

/** The stops `press` makes, from the one after the current focus. */
async function stops(press: () => Promise<void>, count: number) {
  const seen: (string | null)[] = [];

  for (let index = 0; index < count; index++) {
    await press();
    seen.push(focused());
  }

  return seen;
}

function renderBetweenButtons(table: ReactElement) {
  return renderWithRoot(
    <>
      <button type="button">Before</button>
      {table}
      <button type="button">After</button>
    </>,
  );
}

function renderTree(props: Partial<CubeItemTableProps<Row>> = {}) {
  return renderBetweenButtons(
    <ItemTable<Row>
      aria-label="Records"
      data={ROWS}
      getRowKey={(item) => item.id}
      getRowChildren={(item) => item.children}
      defaultExpandedKeys={['a']}
      columns={[
        { key: 'name', title: 'Name', isRowHeader: true },
        { key: 'count', title: 'Count', isSortable: true },
      ]}
      paginationMode="off"
      {...props}
    />,
  );
}

const WITH_CONTROLS: Partial<CubeItemTableProps<Row>> = {
  selectionMode: 'multiple',
  primaryRowAction: (item) => (
    <ItemTable.RowAction icon={<EditIcon />} tooltip={`Edit ${item.name}`} />
  ),
};

describe('Tab order of a tree table header', () => {
  const HEADER: Partial<CubeItemTableProps<Row>> = {
    selectionMode: 'multiple',
    columns: [
      {
        key: 'name',
        title: (
          <>
            Name <InfoBadge aria-label="About names" tooltip="Unique." />
          </>
        ),
        isRowHeader: true,
      },
      { key: 'count', title: 'Count', isSortable: true, isResizable: true },
    ],
  };

  it('stops on the header controls a flat table stops on, then on a row', async () => {
    const { unmount } = renderBetweenButtons(
      <ItemTable<Row>
        aria-label="Records"
        data={ROWS}
        getRowKey={(item) => item.id}
        columns={HEADER.columns!}
        selectionMode="multiple"
        paginationMode="off"
      />,
    );

    await act(() => outside('Before').focus());
    // The select-all checkbox, the badge, the sortable header, its resizer.
    const flat = await stops(tab, 4);

    unmount();
    renderTree(HEADER);
    await act(() => outside('Before').focus());

    expect(await stops(tab, 4)).toEqual(flat);
    expect(flat).toContain('header count');
    expect(await stops(tab, 1)).toEqual(['row a']);
    expect(await stops(shiftTab, 5)).toEqual([...flat.reverse(), 'Before']);
  });

  it('returns to the last focused row from either side', async () => {
    renderTree();
    await act(() => outside('Before').focus());

    expect(await stops(tab, 2)).toEqual(['header count', 'row a']);
    await key('{ArrowDown}');
    expect(await stops(tab, 1)).toEqual(['After']);
    expect(await stops(shiftTab, 3)).toEqual([
      'row p',
      'header count',
      'Before',
    ]);
    expect(await stops(tab, 3)).toEqual(['header count', 'row p', 'After']);
  });

  it('keeps focus on a header a click sorts, and its keys', async () => {
    renderTree();

    const header = screen.getByRole('columnheader', { name: 'Count' });

    await act(() => realInput.click(header));
    expect(focused()).toBe('header count');
    expect(header).toHaveAttribute('aria-sort', 'ascending');

    await key('{Enter}');
    expect(focused()).toBe('header count');
    expect(header).toHaveAttribute('aria-sort', 'descending');

    // Typeahead is the rows'.
    await key('p');
    expect(focused()).toBe('header count');

    await key('{ArrowDown}');
    expect(focused()).toBe('row z');
    await key('{ArrowDown}');
    await shiftTab();
    await key('{ArrowDown}');
    expect(focused()).toBe('row a');
  });

  it('works in a DataTable that takes no cell focus', async () => {
    renderBetweenButtons(
      <DataTable<Row>
        aria-label="Records"
        data={ROWS}
        getRowKey={(item) => item.id}
        getRowChildren={(item) => item.children}
        cellSelectionMode="none"
        columns={[
          { key: 'name', title: 'Name' },
          {
            key: 'count',
            title: 'Count',
            isSortable: true,
            isResizable: false,
          },
        ]}
      />,
    );
    await act(() => outside('Before').focus());

    const forward = await stops(tab, 4);

    expect(forward.slice(-3)).toEqual(['header count', 'row a', 'After']);
    expect(await stops(shiftTab, 2)).toEqual(['row a', 'header count']);
  });

  it.each([
    ['no rows', { data: [] }],
    ['an error', { error: 'Failed' }],
    ['the skeleton', { isLoading: true, data: [] }],
  ])('adds no stop in the body with %s', async (_, props) => {
    renderTree(props as Partial<CubeItemTableProps<Row>>);
    await act(() => outside('Before').focus());

    expect(await stops(tab, 2)).toEqual(['header count', 'After']);
    expect(await stops(shiftTab, 2)).toEqual(['header count', 'Before']);
  });

  it('leaves the controls of an error to the browser', async () => {
    renderTree({
      error: (
        <>
          <button type="button">Retry</button>
          <button type="button">Details</button>
        </>
      ),
    });
    await act(() => outside('Before').focus());

    expect(await stops(tab, 4)).toEqual([
      'header count',
      'Retry',
      'Details',
      'After',
    ]);

    // With no row to go to, Down stays on the header.
    await stops(shiftTab, 3);
    await key('{ArrowDown}');
    expect(focused()).toBe('header count');
  });

  describe('when the focused row scrolled out of the virtual window', () => {
    const scrollRowAway = async (props?: Partial<CubeItemTableProps<Row>>) => {
      renderTree({
        data: MANY,
        height: '260px',
        isVirtualized: true,
        overscan: 2,
        ...props,
      });
      await vi.waitFor(() => expect(row('r1')).toBeInTheDocument());
      await act(() => row('r1').focus());
      await act(() => {
        scroller().scrollTop = 2000;
      });
      await vi.waitFor(() => expect(row('r1')).toBeNull());
    };

    it.each(['header', 'After'])(
      'leaves focus on the %s when the row mounts again',
      async (name) => {
        await scrollRowAway();

        const element =
          name === 'header'
            ? screen.getByRole('columnheader', { name: 'Count' })
            : outside('After');

        await act(() => realInput.click(element));
        await act(() => {
          scroller().scrollTop = 0;
        });
        await vi.waitFor(() => expect(row('r1')).toBeInTheDocument());
        await act(
          () =>
            new Promise<void>((resolve) =>
              requestAnimationFrame(() => resolve()),
            ),
        );
        expect(element).toHaveFocus();
      },
    );

    it("goes back to the row, not to another row's control", async () => {
      await scrollRowAway(WITH_CONTROLS);
      await tab();
      await vi.waitFor(() => expect(focused()).toBe('row r1'));
    });

    it('scrolls back to the row on Shift+Tab from after the table', async () => {
      await scrollRowAway();
      await act(() => realInput.click(outside('After')));
      await shiftTab();
      await vi.waitFor(() => expect(focused()).toBe('row r1'));
      expect(scroller().scrollTop).toBeLessThan(100);
    });
  });

  it('brings the last focused row back from outside the virtual window', async () => {
    renderTree({
      data: MANY,
      height: '260px',
      isVirtualized: true,
      overscan: 2,
    });
    await vi.waitFor(() => expect(row('r0')).toBeInTheDocument());
    await act(() => outside('Before').focus());
    await stops(tab, 2);
    await key('{ArrowDown}');
    expect(focused()).toBe('row r1');

    const leaveAndScroll = async () => {
      await act(() => outside('Before').focus());
      await act(() => {
        scroller().scrollTop = 2000;
      });
      await vi.waitFor(() => expect(row('r1')).toBeNull());
    };

    await leaveAndScroll();
    await tab();
    expect(focused()).toBe('header count');
    await tab();
    await vi.waitFor(() => expect(focused()).toBe('row r1'));

    await leaveAndScroll();
    await tab();
    await key('{ArrowDown}');
    await vi.waitFor(() => expect(focused()).toBe('row r1'));
  });
});

describe("Tab order of a tree row's own controls", () => {
  it.each(['a', 'p', 'z'])(
    'goes through the controls of row %s, then out, and back',
    async (id) => {
      renderTree(WITH_CONTROLS);
      await act(() => row(id).focus());

      const name = { a: 'Alpha', p: 'Parent', z: 'Zeta' }[id];
      const controls = await stops(tab, 2);

      expect(controls[0]).toMatch(new RegExp(`^${id}: `));
      expect(row(id).querySelector('input')).not.toHaveFocus();
      expect(controls[1]).toBe(`${id}: Edit ${name}`);
      expect(await stops(shiftTab, 2)).toEqual([controls[0], `row ${id}`]);
      expect(await stops(tab, 3)).toEqual([...controls, 'After']);
    },
  );

  it('selects the row with Space on its checkbox', async () => {
    renderTree(WITH_CONTROLS);
    await act(() => row('p').focus());
    // Typing on the row starts a search, which must not take the Space.
    await key('p');
    await tab();
    await key(' ');

    expect(row('p')).toHaveAttribute('aria-selected', 'true');

    // The table's own keys still work on a control.
    await key('{Escape}');
    expect(row('p')).toHaveAttribute('aria-selected', 'false');
  });

  it('opens the row menu from a control, and leaves the ⋮ out', async () => {
    renderTree({
      ...WITH_CONTROLS,
      rowContextMenu: true,
      rowMenu: () => <Menu.Item key="open">Open</Menu.Item>,
    });
    await act(() => row('p').focus());
    expect((await stops(tab, 3)).pop()).toBe('After');

    await act(() => row('p').focus());
    await stops(tab, 2);
    await key('{Shift>}{F10}{/Shift}');
    await vi.waitFor(() => expect(screen.getByRole('menu')).toBeVisible());
    expect(within(screen.getByRole('menu')).getByText('Open')).toBeVisible();
  });

  it('keeps the arrow keys on the rows', async () => {
    renderTree(WITH_CONTROLS);
    await act(() => row('z').focus());

    // A leaf has nothing to expand, and Right no longer enters its controls.
    await key('{ArrowRight}');
    expect(focused()).toBe('row z');

    await key('{ArrowUp}');
    expect(focused()).toBe('row p');
    await key('{ArrowRight}');
    await key('{ArrowRight}');
    expect(focused()).toBe('row q');
    await key('{ArrowLeft}');
    expect(focused()).toBe('row p');
    await key('{ArrowLeft}');
    await key('{ArrowLeft}');
    expect(focused()).toBe('row a');
    await key('{End}');
    expect(focused()).toBe('row z');
  });

  it('does not scroll the page at the first and the last row', async () => {
    renderWithRoot(
      <div style={{ padding: '1000px 0' }}>
        <ItemTable<Row>
          aria-label="Records"
          data={ROWS}
          getRowKey={(item) => item.id}
          getRowChildren={(item) => item.children}
          columns={[{ key: 'name', title: 'Name' }]}
          paginationMode="off"
        />
      </div>,
    );

    for (const [id, arrow] of [
      ['a', '{ArrowUp}'],
      ['z', '{ArrowDown}'],
    ]) {
      await act(() => row(id).focus());

      const { scrollY } = window;

      expect(scrollY).toBeGreaterThan(0);
      await key(arrow);
      await act(() => new Promise<void>((done) => setTimeout(done, 200)));
      expect(window.scrollY).toBe(scrollY);
      expect(focused()).toBe(`row ${id}`);
    }
  });

  it('leaves a table in a dialog a row opened alone', async () => {
    renderTree({
      primaryRowAction: (item) => (
        <DialogTrigger>
          <Button aria-label={`Open ${item.name}`}>Open</Button>
          <Dialog aria-label="Details">
            <ItemTable<Row>
              aria-label="Inner"
              qa="Inner"
              data={ROWS}
              getRowKey={(inner) => inner.id}
              columns={[{ key: 'name', title: 'Name' }]}
              selectionMode="multiple"
              onRowAction={() => {}}
              paginationMode="off"
            />
          </Dialog>
        </DialogTrigger>
      ),
    });

    const parent = row('a');

    await act(() => parent.focus());
    await tab();
    await key('{Enter}');

    const dialog = await vi.waitFor(() => screen.getByRole('dialog'));

    await vi.waitFor(() =>
      expect(dialog).toContainElement(document.activeElement as HTMLElement),
    );
    expect(dialog.querySelector('tbody')).not.toHaveAttribute('tabindex');

    for (let press = 0; press < 6; press++) {
      await tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }

    // The inner row has the key of the outer one, which is expanded.
    await act(() =>
      dialog.querySelector<HTMLElement>('tr[data-key="a"]')!.focus(),
    );
    await key('{ArrowLeft}');
    expect(parent).toHaveAttribute('aria-expanded', 'true');
  });
});

const FLAT: Row[] = MANY.slice(0, 4);
const MENU = <Menu.Item key="open">Open</Menu.Item>;
const LABEL_MENU = (
  <Menu>
    <Menu.Item key="finance">Finance</Menu.Item>
  </Menu>
);

function renderFlat(props: Partial<CubeItemTableProps<Row>> = {}) {
  return renderBetweenButtons(
    <ItemTable<Row>
      aria-label="Records"
      data={FLAT}
      getRowKey={(item) => item.id}
      columns={[{ key: 'name', title: 'Name', isRowHeader: true }]}
      selectionMode="multiple"
      paginationMode="off"
      onRowAction={() => {}}
      {...props}
    />,
  );
}

const selected = () =>
  Array.from(
    table().querySelectorAll<HTMLElement>('tbody tr[aria-selected="true"]'),
    (element) => element.dataset.key,
  );

const VIRTUAL: Partial<CubeItemTableProps<Row>> = {
  data: MANY,
  height: '260px',
  isVirtualized: true,
  overscan: 2,
};

describe('Tab order of a flat table with checkboxes', () => {
  /** The stops of the row with the tab stop, and the header's before it. */
  const through = (id: string) => [
    'header: checkbox',
    `row ${id}`,
    `${id}: Select row`,
    `${id}: Row actions`,
  ];

  const WITH_MENU: Partial<CubeItemTableProps<Row>> = {
    rowMenu: MENU,
    rowContextMenu: true,
    bulkActions: [{ key: 'move', label: 'Move', onAction: () => {} }],
  };

  it('lands on a row on every pass, then on its own controls, and back', async () => {
    renderFlat(WITH_MENU);
    await act(() => outside('Before').focus());

    for (let pass = 0; pass < 2; pass++) {
      expect(await stops(tab, 5)).toEqual([...through('r0'), 'After']);
      expect(await stops(shiftTab, 5)).toEqual([
        ...through('r0').reverse(),
        'Before',
      ]);
    }
  });

  it('lands on the row a click left the tab stop on', async () => {
    const onRowAction = vi.fn();

    renderFlat({ ...WITH_MENU, onRowAction });
    await act(() => realInput.click(within(row('r2')).getByText('Record 2')));
    expect(onRowAction).toHaveBeenCalledTimes(1);
    await act(() => outside('Before').focus());

    expect(await stops(tab, 5)).toEqual([...through('r2'), 'After']);
    expect(await stops(shiftTab, 5)).toEqual([
      ...through('r2').reverse(),
      'Before',
    ]);
    expect(await stops(tab, 2)).toEqual(['header: checkbox', 'row r2']);
    await key('{Enter}');
    expect(onRowAction).toHaveBeenCalledTimes(2);
  });

  it('lands on the row a mouse drag moved', async () => {
    const onDrop = vi.fn();

    renderFlat({
      ...WITH_MENU,
      dropOnRow: { isTarget: (item) => item.id === 'r0', onDrop },
    });
    // The press focuses the row; a pointer drag is synthetic events.
    await act(() => realInput.click(within(row('r2')).getByText('Record 2')));

    const data = dragDataTransfer();

    for (const [type, id] of [
      ['dragstart', 'r2'],
      ['dragenter', 'r0'],
      ['dragover', 'r0'],
      ['drop', 'r0'],
      ['dragend', 'r2'],
    ] as const) {
      const { top, height } = row(id).getBoundingClientRect();

      await act(async () =>
        fireDragEvent(row(id), type, data, top + height / 2),
      );
    }

    await vi.waitFor(() => expect(onDrop).toHaveBeenCalled());
    await act(() => outside('Before').focus());

    expect(await stops(tab, 5)).toEqual([...through('r2'), 'After']);
  });

  it('lands on the row whose checkbox was clicked', async () => {
    renderFlat();
    await act(() =>
      realInput.click(within(row('r2')).getByRole('checkbox'), { force: true }),
    );
    expect(selected()).toEqual(['r2']);
    await act(() => outside('Before').focus());

    expect(await stops(tab, 4)).toEqual([
      'header: checkbox',
      'row r2',
      'r2: Select row',
      'After',
    ]);
  });

  it('lands on the first visible row once the tab stop scrolled out', async () => {
    renderFlat(VIRTUAL);
    await vi.waitFor(() => expect(row('r1')).toBeInTheDocument());
    await act(() => row('r1').focus());
    await act(() => outside('Before').focus());
    await act(() => {
      scroller().scrollTop = 2000;
    });
    await vi.waitFor(() => expect(row('r1')).toBeNull());
    await vi.waitFor(() =>
      expect(table().querySelector('tbody tr[tabindex="0"]')).not.toBeNull(),
    );

    const [, landed, checkbox] = await stops(tab, 3);
    const id = landed!.replace('row ', '');

    expect(landed).toMatch(/^row r\d+$/);
    expect(id).not.toBe('r1');
    expect(checkbox).toBe(`${id}: Select row`);
  });

  it('stops the arrow keys on every row, one with nothing to open included', async () => {
    renderFlat({
      onRowAction: undefined,
      rowLink: (item) => (item.id === 'r2' ? '/records/r2' : undefined),
    });
    await act(() => outside('Before').focus());
    await stops(tab, 2);
    expect(focused()).toBe('row r0');
    expect(await stops(() => key('{ArrowDown}'), 3)).toEqual([
      'row r1',
      'row r2',
      'row r3',
    ]);
    expect(await stops(tab, 2)).toEqual(['r3: Select row', 'After']);
  });

  it('leaves the order of a table whose rows only select, or do not', async () => {
    const { unmount } = renderFlat({ onRowAction: undefined });

    await act(() => outside('Before').focus());
    expect(await stops(tab, 6)).toEqual([
      'header: checkbox',
      'r0: Select row',
      'r1: Select row',
      'r2: Select row',
      'r3: Select row',
      'After',
    ]);

    unmount();
    renderFlat({ selectionMode: 'none' });
    await act(() => row('r2').focus());
    await act(() => outside('Before').focus());
    expect(await stops(tab, 2)).toEqual(['row r2', 'After']);
  });
});

describe.each([
  { name: 'flat table', render: renderFlat, ids: ['r0', 'r1', 'r2'] },
  { name: 'tree', render: renderTree, ids: ['a', 'p', 'z'] },
])('Space on a focused row of a $name', ({ render, ids }) => {
  const [first, second, third] = ids;
  const renderRows = (props: Partial<CubeItemTableProps<Row>> = {}) =>
    render({
      selectionMode: 'multiple',
      treeSelectionBehavior: 'independent',
      ...props,
    });

  it('toggles the row, and Shift+Space extends the selection', async () => {
    const onRowAction = vi.fn();

    renderRows({ onRowAction });
    await act(() => outside('Before').focus());
    // The tree has a sortable header too.
    while (focused() !== `row ${first}`) await tab();

    await key(' ');
    expect(selected()).toEqual([first]);
    expect(focused()).toBe(`row ${first}`);

    await key('{ArrowDown}');
    await key('{ArrowDown}');
    await key('{Shift>} {/Shift}');
    expect(selected()).toEqual([first, second, third]);

    // Back toward the first row shrinks the range, as Shift+click does.
    await key('{ArrowUp}');
    await key('{Shift>} {/Shift}');
    expect(selected()).toEqual([first, second]);

    await key(' ');
    expect(selected()).toEqual([first]);
    expect(onRowAction).not.toHaveBeenCalled();
  });

  it('selects one row with single selection', async () => {
    renderRows({ selectionMode: 'single' });
    await act(() => row(first).focus());
    await key(' ');
    await key('{ArrowDown}');
    await key(' ');
    expect(selected()).toEqual([second]);
  });

  it('does nothing on a row that cannot be selected, and scrolls nothing', async () => {
    const { container } = renderRows({
      disabledKeys: [second],
      isRowSelectable: (item) => item.id !== first,
    });

    container.style.paddingBottom = '3000px';

    for (const id of [first, second]) {
      await act(() => row(id).focus());
      await key(' ');
      await act(() => new Promise<void>((done) => setTimeout(done, 200)));
      expect(focused()).toBe(`row ${id}`);
    }

    expect(selected()).toEqual([]);
    expect(window.scrollY).toBe(0);
  });

  it('leaves the bulk bar and its menu a Tab away, and focus on the row', async () => {
    renderRows({
      bulkActions: [{ key: 'label', label: 'Label', menu: () => LABEL_MENU }],
    });
    await act(() => row(second).focus());
    await key(' ');
    await screen.findByRole('button', { name: 'Label' });
    expect(focused()).toBe(`row ${second}`);

    // The row's checkbox, the bar, then out.
    const forward = await stops(tab, 4);

    expect(forward.slice(0, 2)).toEqual([`${second}: Select row`, 'Label']);
    expect(forward).toContain('After');

    while (focused() !== 'Label') await shiftTab();
    await key('{Enter}');
    await screen.findByRole('menuitem', { name: 'Finance' });
    await key('{Escape}');
    await vi.waitFor(() => expect(focused()).toBe('Label'));

    // The bar goes with the selection, and takes no focus from the row.
    while (focused() !== `row ${second}`) await shiftTab();
    await key(' ');
    await vi.waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Label' })).toBeNull(),
    );
    expect(focused()).toBe(`row ${second}`);
  });

  it('toggles once while it is held', async () => {
    renderRows();
    await act(() => row(first).focus());
    await key('{ >3/}');
    expect(selected()).toEqual([first]);
  });
});

describe('Space on a row, where another key or control has it', () => {
  it('belongs to a search under way in a tree', async () => {
    renderTree({
      selectionMode: 'multiple',
      data: [
        { id: 'x', name: 'Big one', count: 1 },
        { id: 'y', name: 'Big two', count: 2 },
      ],
      getRowChildren: (item) => item.children,
    });
    await act(() => row('x').focus());
    await key('big t');
    expect(focused()).toBe('row y');
    expect(selected()).toEqual([]);
  });

  it('does not scroll the page from a tree that does not select', async () => {
    const { container } = renderTree();

    container.style.paddingBottom = '3000px';
    await act(() => row('a').focus());
    await key(' ');
    await act(() => new Promise<void>((done) => setTimeout(done, 200)));
    expect(window.scrollY).toBe(0);
    expect(row('a')).toHaveAttribute('aria-expanded', 'true');
  });

  it('selects a draggable row, which Enter picks up', async () => {
    renderFlat({ onRowAction: undefined, isReorderable: true });
    await act(() => row('r1').focus());
    await key(' ');
    expect(selected()).toEqual(['r1']);
  });

  it.each([
    ['flat table', renderFlat],
    ['tree', renderTree],
  ])('never selects the row a virtual move left in a %s', async (_, render) => {
    const onSelectionChange = vi.fn();

    render({ selectionMode: 'multiple', onSelectionChange, ...VIRTUAL });
    await vi.waitFor(() => expect(row('r0')).toBeInTheDocument());
    await act(() => row('r0').focus());

    const left = row('r0');

    // Both keys in one task: the last row has not mounted when Space arrives,
    // which real key presses can't time.
    await act(async () => {
      for (const name of ['End', ' ']) {
        left.dispatchEvent(
          new KeyboardEvent('keydown', {
            key: name,
            bubbles: true,
            cancelable: true,
          }),
        );
      }
    });
    await vi.waitFor(() => expect(focused()).toBe('row r99'));
    expect(onSelectionChange).not.toHaveBeenCalled();

    await key(' ');
    expect(onSelectionChange).toHaveBeenLastCalledWith(
      ['r99'],
      [expect.objectContaining({ id: 'r99' })],
    );
  });
});
