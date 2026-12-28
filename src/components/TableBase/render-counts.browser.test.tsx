import { createRef, useState } from 'react';
import { isVirtualDragging } from 'react-aria/private/dnd/DragManager';
import { userEvent as realInput } from 'vitest/browser';

import { act, renderWithRoot, screen, wait } from '../../test';
import { dragDataTransfer, fireDragEvent } from '../../test/drag';
import { DataTable } from '../DataTable/DataTable';
import { ItemTable } from '../ItemTable/ItemTable';
import { Menu } from '../Menu/Menu';

import type { ReactNode } from 'react';
import type { CubeDataTableApi, CubeDataTableProps } from '../DataTable/types';
import type { CubeItemTableProps } from '../ItemTable/types';

/**
 * Which rows each step renders, counted by a column's `render`. It never
 * measures time. In the browser suite because it runs compiled, as the package
 * ships: uncompiled, the rows' inputs are new on every render.
 */

interface Item {
  id: string;
  name: string;
  children?: Item[];
}

let rendered: string[] = [];

const COLUMNS = [
  {
    key: 'name',
    title: 'Name',
    width: 160,
    render: (value: string, row: Item) => {
      rendered.push(row.id);

      return <b>{value}</b>;
    },
  },
  { key: 'id', title: 'Id', width: 160 },
];
const items = (count: number, prefix = 'r'): Item[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `${prefix}${index}`,
    name: `Row ${prefix}${index}`,
  }));
const ITEMS = items(300);
const TREE = items(60, 'g').map((row) => ({
  ...row,
  children: items(3, `${row.id}-`),
}));
const getChildren = (row: Item) => row.children;
const EXPANDED = TREE.map((row) => row.id);

const table = () => screen.queryByRole('grid') ?? screen.getByRole('treegrid');
const body = () =>
  table().querySelector<HTMLElement>('tbody:not([data-pinned])')!;
const scroller = () =>
  table().closest<HTMLElement>('[data-element="Scroller"]')!;
const rows = () =>
  Array.from(body().querySelectorAll<HTMLElement>('tr[data-element="Row"]'));
const rowKeys = () => rows().map((row) => row.dataset.key!);
const row = (key: string) =>
  body().querySelector<HTMLElement>(`tr[data-key="${key}"]`)!;
const checkbox = (key: string) => row(key).querySelector('input')!;
const cell = (key: string, column: string) =>
  row(key).querySelector<HTMLElement>(`[data-key="${column}"]`)!;
const tabStop = () =>
  rows().find((element) => element.tabIndex === 0)?.dataset.key;

/** Long enough for a scroll to settle, which commits once more. */
const settle = () => act(() => wait(220));

/** The rows a step renders, in the order they first do. */
async function rowsRenderedBy(step: () => unknown) {
  await settle();
  rendered = [];
  await act(async () => {
    await step();
  });
  await settle();

  // Once each: a second render of a row in one step is waste too.
  expect(rendered).toEqual([...new Set(rendered)]);

  return new Set(rendered);
}

const press = (keys: string) => () => realInput.keyboard(keys);

/** Scrolls, and expects the rows that came in and those the tab stop left. */
async function expectScrollToRender(distance: number) {
  await settle();

  const mounted = new Set(rowKeys());
  const from = tabStop();
  const result = await rowsRenderedBy(() => {
    scroller().scrollTop += distance;
  });
  const to = tabStop();
  const expected = new Set(rowKeys().filter((key) => !mounted.has(key)));

  // Or the scroll brought nothing in, and there is nothing to check.
  expect(expected.size).toBeGreaterThan(0);
  expect(expected.size).toBeLessThanOrEqual(2);
  if (from !== to) {
    if (from) expected.add(from);
    if (to) expected.add(to);
  }
  expect(result).toEqual(expected);
}

let renderParent: () => void;

/** Renders again with the same props when `renderParent` is called. */
function Parent({ children }: { children: () => ReactNode }) {
  const [, setCount] = useState(0);

  renderParent = () => setCount((count) => count + 1);

  return children();
}

const rowMenu = () => <Menu.Item key="open">Open</Menu.Item>;

const renderItems = (props: Partial<CubeItemTableProps<Item>> = {}) =>
  renderWithRoot(
    <Parent>
      {() => (
        <ItemTable<Item>
          rowContextMenu
          data={ITEMS}
          columns={COLUMNS}
          height="400px"
          paginationMode="off"
          selectionMode="multiple"
          rowMenu={rowMenu}
          {...props}
        />
      )}
    </Parent>,
  );

// A keyboard drag is global: one a failed test leaves running would take the
// keys of every test after it.
afterEach(async () => {
  if (isVirtualDragging()) await act(press('{Escape}'));
});

let renderedRows: string[] = [];

/** Runs as the `<tr>` renders, which has a memo of its own. */
const getRowProps = ({ row }: { row: Item }) => {
  renderedRows.push(row.id);

  return undefined;
};

/**
 * The same columns, the first with `colSpan`: every fifth row has a cell over
 * two of them. `asked` takes each row it is asked about.
 */
function withSpans<C extends object>(columns: readonly C[]) {
  const asked: string[] = [];
  const colSpan = ({ row: { id } }: { row: Item }) => {
    asked.push(id);

    return Number(id.slice(1)) % 5 === 4 ? 2 : undefined;
  };

  return { asked, columns: [{ ...columns[0], colSpan }, ...columns.slice(1)] };
}

describe('ItemTable renders', () => {
  it('no `<tr>` but those of the rows that changed', async () => {
    renderItems({ getRowProps });
    await settle();
    renderedRows = [];

    await expectScrollToRender(41);
    expect(new Set(renderedRows)).toEqual(new Set(rendered));

    renderedRows = [];
    await rowsRenderedBy(() => checkbox('r3').click());
    expect(new Set(renderedRows)).toEqual(new Set(['r3']));
  });

  it('the rows a scroll brings in', async () => {
    renderItems();

    await expectScrollToRender(41);
    await act(async () => {
      scroller().scrollTop = 4000;
    });
    await expectScrollToRender(41);
    await expectScrollToRender(-41);
  });

  it('no more rows for wide cells, and asks each row for one once', async () => {
    const { asked, columns } = withSpans(COLUMNS);

    renderItems({ columns });
    await settle();
    expect(asked.toSorted()).toEqual(rowKeys().toSorted());

    const mounted = new Set(rowKeys());

    asked.length = 0;
    await expectScrollToRender(41);
    expect(asked).toEqual(rowKeys().filter((key) => !mounted.has(key)));

    asked.length = 0;
    expect(await rowsRenderedBy(() => checkbox('r4').click())).toEqual(
      new Set(['r4']),
    );
    await act(() => row('r4').focus());
    expect(await rowsRenderedBy(press('{ArrowDown}'))).toEqual(
      new Set(['r4', 'r5']),
    );
    expect(await rowsRenderedBy(() => renderParent())).toEqual(new Set());
    expect(asked).toEqual([]);
  });

  it('the rows whose selection changed', async () => {
    renderItems();

    expect(await rowsRenderedBy(() => checkbox('r2').click())).toEqual(
      new Set(['r2']),
    );
    expect(
      await rowsRenderedBy(() =>
        checkbox('r5').dispatchEvent(
          new MouseEvent('click', { bubbles: true, shiftKey: true }),
        ),
      ),
    ).toEqual(new Set(['r3', 'r4', 'r5']));
    expect(
      await rowsRenderedBy(() => table().querySelector('input')!.click()),
    ).toEqual(
      new Set(
        rowKeys().filter((key) => !['r2', 'r3', 'r4', 'r5'].includes(key)),
      ),
    );
  });

  it('the two rows an arrow key moves between, and none for Tab, a hover or the same props', async () => {
    renderItems();
    await act(() => row('r3').focus());

    expect(await rowsRenderedBy(press('{ArrowDown}'))).toEqual(
      new Set(['r3', 'r4']),
    );
    expect(await rowsRenderedBy(press('{Tab}'))).toEqual(new Set());
    expect(checkbox('r4')).toHaveFocus();
    expect(await rowsRenderedBy(() => realInput.hover(row('r6')))).toEqual(
      new Set(),
    );
    expect(await rowsRenderedBy(() => renderParent())).toEqual(new Set());
  });

  it('the same rows of a tree', async () => {
    renderItems({
      data: TREE,
      getRowChildren: getChildren,
      defaultExpandedKeys: EXPANDED,
    });

    await expectScrollToRender(41);
    // The parent shows that it is selected in part.
    expect(await rowsRenderedBy(() => checkbox('g1-0').click())).toEqual(
      new Set(['g1', 'g1-0']),
    );
    await act(() => row('g1').focus());
    expect(await rowsRenderedBy(press('{ArrowDown}'))).toEqual(new Set());
    expect(row('g1-0')).toHaveFocus();
    expect(await rowsRenderedBy(() => renderParent())).toEqual(new Set());
  });

  it.each([
    ['a tree', {}, 1],
    // What a drag carries reads the name too, once per row.
    ['a tree whose rows drag', { getRowDragData: () => ({ kind: 'row' }) }, 2],
  ])(
    'the names of the rows that come into %s, and no other',
    async (_, props, reads) => {
      const named: string[] = [];
      // `render` shows the cell, so only the row's name runs `format`.
      const format = (value: string, item: Item) => {
        named.push(item.id);

        return value;
      };
      const namedBy = async (step: () => unknown) => {
        await settle();
        named.length = 0;
        const result = await rowsRenderedBy(step);

        return { result, names: [...named] };
      };

      renderItems({
        data: TREE,
        columns: [{ ...COLUMNS[0], format }, COLUMNS[1]],
        getRowChildren: getChildren,
        defaultExpandedKeys: EXPANDED,
        ...props,
      });
      await settle();
      expect(new Set(named)).toEqual(new Set(rowKeys()));

      expect((await namedBy(() => renderParent())).names).toEqual([]);
      expect((await namedBy(() => checkbox('g1-0').click())).names).toEqual([]);

      const mounted = new Set(rowKeys());
      const scroll = await namedBy(() => {
        scroller().scrollTop += 41;
      });
      const added = rowKeys().filter((key) => !mounted.has(key));

      expect(added.length).toBeGreaterThan(0);
      expect(new Set(scroll.names)).toEqual(new Set(added));
      expect(scroll.names).toHaveLength(added.length * reads);

      await act(() => row('g1').focus());
      // Typing reads on from the focused row, up to the one it finds.
      expect((await namedBy(press('r'))).names).toEqual(['g1-0']);
      expect(row('g1-0')).toHaveFocus();
      // Past the first search's end, or `z` would lengthen it.
      await act(() => wait(1100));
      // No row matches, so every visible one is read, once.
      const missed = (await namedBy(press('z'))).names;

      expect(new Set(missed).size).toBe(missed.length);
      expect(missed).toHaveLength(TREE.length * 4);
      expect(row('g1-0')).toHaveFocus();
    },
  );

  it('the names of a flat draggable table only for the rows that render', async () => {
    const named: string[] = [];
    const columnsWith = (prefix: string) => [
      {
        ...COLUMNS[0],
        // `render` shows the cell, so only the row's name runs `format`.
        format: (value: string, item: Item) => {
          named.push(item.id);

          return `${prefix}${value}`;
        },
      },
      COLUMNS[1],
    ];
    let columns = columnsWith('');
    const namedBy = async (step: () => unknown) => {
      await settle();
      named.length = 0;
      await rowsRenderedBy(step);

      return [...named];
    };

    renderWithRoot(
      <Parent>
        {() => (
          <ItemTable<Item>
            isReorderable
            data={ITEMS}
            columns={columns}
            height="400px"
            paginationMode="off"
            selectionMode="multiple"
          />
        )}
      </Parent>,
    );

    expect(await namedBy(() => renderParent())).toEqual([]);
    expect(await namedBy(() => checkbox('r2').click())).toEqual([]);

    columns = columnsWith('X ');
    expect((await namedBy(() => renderParent())).toSorted()).toEqual(
      rowKeys().toSorted(),
    );
    expect(await namedBy(() => renderParent())).toEqual([]);

    await act(() => row('r2').focus());
    await act(press('{ArrowDown}{ArrowUp}'));
    expect(await namedBy(press('{Enter}'))).toEqual([]);
    expect(await namedBy(press('{ArrowDown}'))).toEqual([]);
    expect(isVirtualDragging()).toBe(true);
  });

  it('the same rows between section captions', async () => {
    renderItems({
      sections: SECTIONS,
      getSectionKey,
    });

    await expectScrollToRender(41);
    expect(await rowsRenderedBy(() => checkbox('r3').click())).toEqual(
      new Set(['r3']),
    );
    expect(await rowsRenderedBy(() => renderParent())).toEqual(new Set());
  });
});

const SECTIONS = [
  { key: 'first', title: 'First' },
  { key: 'rest', title: 'Rest' },
];
const getSectionKey = (item: Item) =>
  ITEMS.indexOf(item) < 3 ? 'first' : 'rest';

/** A table with several rows selected, whose order follows its drops. */
function Reorderable() {
  const [data, setData] = useState(ITEMS);

  return (
    <ItemTable<Item>
      isReorderable
      data={data}
      columns={COLUMNS}
      height="400px"
      paginationMode="off"
      selectionMode="multiple"
      defaultSelectedKeys={['r2', 'r3']}
      onReorder={(_, next) => setData(next)}
    />
  );
}

describe('A draggable ItemTable with several rows selected renders', () => {
  it('the row a selection changes, though every selected row says the new count', async () => {
    renderWithRoot(<Reorderable />);
    await act(() => row('r2').focus());
    await act(press('{ArrowDown}'));

    expect(row('r2')).toHaveAccessibleDescription(
      'Press Enter to drag 2 selected items.',
    );
    expect(await rowsRenderedBy(() => checkbox('r5').click())).toEqual(
      new Set(['r5']),
    );
    expect(row('r2')).toHaveAccessibleDescription(
      'Press Enter to drag 3 selected items.',
    );
    await expectScrollToRender(41);
  });

  it('no row for a step of a pointer drag, and the rows a drop moves', async () => {
    renderWithRoot(<Reorderable />);

    const data = dragDataTransfer();
    const topOf = (key: string) => row(key).getBoundingClientRect().top + 4;
    const over = (key: string) => () =>
      fireDragEvent(body(), 'dragover', data, topOf(key));

    expect(
      await rowsRenderedBy(() =>
        fireDragEvent(row('r2'), 'dragstart', data, topOf('r2')),
      ),
    ).toEqual(new Set());
    await act(async () =>
      fireDragEvent(body(), 'dragenter', data, topOf('r5')),
    );
    await act(async () => over('r5')());
    expect(await rowsRenderedBy(over('r6'))).toEqual(new Set());
    expect(
      await rowsRenderedBy(() => {
        const y = topOf('r6');

        fireDragEvent(body(), 'drop', data, y);
        fireDragEvent(row('r2'), 'dragend', data, y);
      }),
    ).toEqual(new Set(['r2', 'r3', 'r4', 'r5']));
    expect(rowKeys().slice(0, 7)).toEqual([
      'r0',
      'r1',
      'r4',
      'r5',
      'r2',
      'r3',
      'r6',
    ]);
  });

  it('no row for a step of a keyboard drag', async () => {
    renderWithRoot(<Reorderable />);
    await act(() => row('r2').focus());
    // A key first, or React Aria starts the drag for a pointer.
    await act(press('{ArrowDown}{ArrowUp}'));

    expect(await rowsRenderedBy(press('{Enter}'))).toEqual(new Set());
    expect(row('r2')).toHaveAttribute('data-lifted');
    expect(await rowsRenderedBy(press('{ArrowDown}'))).toEqual(new Set());
    expect(isVirtualDragging()).toBe(true);
  });
});

const WIDE = [
  COLUMNS[0],
  ...Array.from({ length: 20 }, (_, index) => ({
    key: `c${index}`,
    title: `Column ${index}`,
    width: 160,
    getValue: (item: Item) => `${item.id}.${index}`,
  })),
];
const TOTAL = [{ id: 'total', name: 'Total' }];

const renderData = (props: Partial<CubeDataTableProps<Item>> = {}) =>
  renderWithRoot(
    <Parent>
      {() => (
        <DataTable<Item>
          showRowNumbers
          data={ITEMS}
          columns={WIDE}
          pinnedBottomRows={TOTAL}
          height="400px"
          width="800px"
          paginationMode="off"
          {...props}
        />
      )}
    </Parent>,
  );

describe('DataTable renders', () => {
  it('the rows a scroll brings in, and every row for other columns', async () => {
    renderData();

    // Its rows hold no tab stop of their own.
    await expectScrollToRender(33);
    expect(
      await rowsRenderedBy(() => {
        scroller().scrollLeft += 10;
      }),
    ).toEqual(new Set());

    await settle();
    rendered = [];
    await act(async () => {
      scroller().scrollLeft += 600;
    });
    await settle();
    expect(new Set(rendered)).toEqual(new Set([...rowKeys(), 'total']));
  });

  it.each([
    ['flat rows', {}, ['r3', 'r4', 'r5', 'r6']],
    [
      'a tree',
      {
        data: TREE,
        getRowChildren: getChildren,
        defaultExpandedKeys: EXPANDED,
      },
      ['g1', 'g1-0', 'g1-1', 'g1-2'],
    ],
  ])(
    'the rows a step of the cell range changes, in %s',
    async (_, props, [first, second, third, fourth]) => {
      renderData(props);
      await act(() => realInput.click(cell(first, 'c0')));

      expect(
        await rowsRenderedBy(() => realInput.click(cell(second, 'c0'))),
      ).toEqual(new Set([first, second]));
      // The row the range grows into, and the one the active cell left.
      expect(
        await rowsRenderedBy(press('{Shift>}{ArrowDown}{/Shift}')),
      ).toEqual(new Set([second, third]));
      expect(
        await rowsRenderedBy(press('{Shift>}{ArrowDown}{/Shift}')),
      ).toEqual(new Set([third, fourth]));
      expect(await rowsRenderedBy(press('{ArrowRight}'))).toEqual(
        new Set([second, third, fourth]),
      );
      expect(await rowsRenderedBy(press('{ArrowRight}'))).toEqual(
        new Set([fourth]),
      );
      expect(await rowsRenderedBy(() => renderParent())).toEqual(new Set());
    },
  );

  it.each([
    ['flat rows', {}, 'r3'],
    [
      'a tree',
      {
        data: TREE,
        getRowChildren: getChildren,
        defaultExpandedKeys: EXPANDED,
      },
      'g1-0',
    ],
  ])(
    'and asks which rows span and merge only for new rows, in %s',
    async (_, props, key) => {
      const asked: string[] = [];
      const askedBy = async (step: () => unknown) => {
        await settle();
        asked.length = 0;
        await rowsRenderedBy(step);

        return asked.length;
      };

      // Written inline, as consumers do: a step in the table's own state
      // doesn't render them again.
      renderWithRoot(
        <DataTable<Item>
          data={ITEMS}
          columns={[
            WIDE[0],
            {
              ...WIDE[1],
              isMergedWithPrevious: (item, previous) => {
                asked.push(`merged ${item.id}`);

                return item.name === previous.name;
              },
            },
            WIDE[2],
          ]}
          isFullWidthRow={({ row: { id } }) => {
            asked.push(`full ${id}`);

            return id === 'r9';
          }}
          height="400px"
          width="800px"
          paginationMode="off"
          {...props}
        />,
      );
      await settle();
      expect(asked.length).toBeGreaterThan(0);

      expect(await askedBy(() => realInput.click(cell(key, 'c1')))).toBe(0);
      expect(await askedBy(press('{ArrowDown}'))).toBe(0);
      expect(await askedBy(press('{Shift>}{ArrowDown}{/Shift}'))).toBe(0);
      expect(
        await askedBy(() => {
          scroller().scrollTop += 33;
        }),
      ).toBe(0);
    },
  );

  it('no more rows for wide cells, and asks each row for one once', async () => {
    const { asked, columns } = withSpans(WIDE);
    const askedBy = async (step: () => unknown) => {
      asked.length = 0;

      return { result: await rowsRenderedBy(step), asked: [...asked] };
    };

    renderData({ columns });
    await settle();
    // The page is 300 rows long, and the pinned one is never asked.
    expect(asked.toSorted()).toEqual(rowKeys().toSorted());

    const mounted = new Set(rowKeys());

    asked.length = 0;
    await expectScrollToRender(33);
    expect(asked).toEqual(rowKeys().filter((key) => !mounted.has(key)));

    // Rows it knows: a step sideways, a click, an arrow key, a range step and
    // a parent render ask nothing.
    asked.length = 0;
    await settle();
    rendered = [];
    await act(async () => {
      scroller().scrollLeft += 600;
    });
    await settle();
    expect(new Set(rendered)).toEqual(new Set([...rowKeys(), 'total']));
    expect(asked).toEqual([]);
    await act(async () => {
      scroller().scrollLeft = 0;
    });
    // r4 has a wide cell over c0, where the keys go down.
    expect(await askedBy(() => realInput.click(cell('r3', 'c0')))).toEqual({
      // The first row held the tab stop.
      result: new Set(['r0', 'r3']),
      asked: [],
    });
    expect(await askedBy(press('{ArrowDown}'))).toEqual({
      result: new Set(['r3', 'r4']),
      asked: [],
    });
    expect(await askedBy(press('{ArrowDown}'))).toEqual({
      result: new Set(['r4', 'r5']),
      asked: [],
    });
    expect(await askedBy(press('{Shift>}{ArrowDown}{/Shift}'))).toEqual({
      result: new Set(['r5', 'r6']),
      asked: [],
    });
    expect(await askedBy(() => renderParent())).toEqual({
      result: new Set(),
      asked: [],
    });

    // A range over every row asks about the rest of them, once.
    asked.length = 0;
    await act(press('{Control>}{Shift>}{End}{/Shift}{/Control}'));
    await settle();
    expect(asked.length).toBeGreaterThan(200);
    expect(new Set(asked).size).toBe(asked.length);
    expect((await askedBy(press('{Shift>}{ArrowUp}{/Shift}'))).asked).toEqual(
      [],
    );
  });

  describe('in a `scrollToCell`', () => {
    const apiRef = createRef<CubeDataTableApi>();

    async function rowsRenderedByCall(key: string, column: string) {
      let call: Promise<boolean>;
      // Awaited outside: `act` holds the renders the call waits for.
      const result = await rowsRenderedBy(() => {
        call = apiRef.current!.scrollToCell(key, column);
      });

      expect(await call!).toBe(true);

      return result;
    }

    it('the rows its scroll brings in, once each', async () => {
      renderData({ apiRef });
      await settle();

      const before = rowKeys();
      const result = await rowsRenderedByCall('r200', 'c0');

      expect([...result]).toEqual(expect.arrayContaining(rowKeys()));
      expect(before.filter((key) => result.has(key))).toEqual([]);
      // Two more: the row window lands before the header and the pinned total
      // are cleared.
      expect(result.size).toBeLessThanOrEqual(rowKeys().length + 2);
    });

    it('no row for a cell in view', async () => {
      renderData({ apiRef });

      expect(await rowsRenderedByCall('r3', 'c1')).toEqual(new Set());

      await rowsRenderedByCall('r200', 'c0');
      expect(await rowsRenderedByCall('r199', 'c1')).toEqual(new Set());
      expect(await rowsRenderedByCall('pinnedBottom:total', 'c1')).toEqual(
        new Set(),
      );
    });

    it('every row for other columns, as a scroll does', async () => {
      renderData({ apiRef });

      expect(await rowsRenderedByCall('r3', 'c12')).toEqual(
        new Set([...rowKeys(), 'total']),
      );
    });

    it('the rows of a page it turns to', async () => {
      renderData({ apiRef, paginationMode: 'client', pageSize: 40 });

      expect(await rowsRenderedByCall('r83', 'c0')).toEqual(new Set(rowKeys()));
      expect(rowKeys()[0]).toBe('r80');
    });
  });
});
