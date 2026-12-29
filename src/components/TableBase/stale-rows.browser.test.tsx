import { isVirtualDragging } from 'react-aria/private/dnd/DragManager';
import { userEvent as realInput } from 'vitest/browser';

import { getI18n } from '../../i18n/instance';
import {
  act,
  cleanup,
  fireEvent,
  renderWithRoot,
  screen,
  userEvent,
  wait,
  within,
} from '../../test';
import { dragDataTransfer, fireDragEvent } from '../../test/drag';
import { DataTable } from '../DataTable/DataTable';
import { ItemTable } from '../ItemTable/ItemTable';
import { Menu } from '../Menu/Menu';

import type { ReactElement } from 'react';
import type { CubeDataTableProps } from '../DataTable/types';
import type { CubeItemTableProps } from '../ItemTable/types';
import type { CubeTableCellContext } from './types';

/**
 * A memoized row that misses an input keeps showing the old one. So each case
 * changes one input while the rows stay mounted, and compares them with the
 * same table mounted afresh. A row that reads something new gets a case here.
 *
 * In the browser suite because it runs compiled: uncompiled, the rows' inputs
 * are new on every render, so every row renders and none can be stale.
 */

interface Item {
  id: string;
  name: string;
  region: string;
  total: number;
  children?: Item[];
}

const item = (id: string, region: string, total: number): Item => ({
  id,
  name: `Name ${id}`,
  region,
  total,
});
const ITEMS = [
  item('a', 'North', 1),
  item('b', 'North', 2),
  item('c', 'South', 3),
  item('d', 'South', 4),
];
const TREE: Item[] = [
  { ...ITEMS[0], children: [item('a1', 'North', 5), item('a2', 'East', 6)] },
  { ...ITEMS[1], children: [item('b1', 'North', 7)] },
  ITEMS[2],
];
const COLUMNS = [
  { key: 'name', title: 'Name', width: 200 },
  { key: 'region', title: 'Region', width: 150 },
  { key: 'total', title: 'Total', width: 100 },
];
const getChildren = (row: Item) => row.children;
const withColumn = (index: number, change: object) =>
  COLUMNS.map((column, at) =>
    at === index ? { ...column, ...change } : column,
  );

const spanOf = (id: string, count: number) => ({
  colSpan: ({ row }: CubeTableCellContext<Item>) =>
    row.id === id ? count : undefined,
});

const menuOf = (...labels: string[]) =>
  labels.map((label) => <Menu.Item key={label}>{label}</Menu.Item>);

const settle = () => act(() => wait(60));

const IDS = ['id', 'data-collection', 'name', 'for'];
const REFERENCES = ['aria-describedby', 'aria-labelledby', 'aria-controls'];

const textOf = (ids: string) =>
  ids
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent ?? '?')
    .join(' ');

/**
 * The rows' markup, to compare across two mounts. An id differs between them,
 * so it reads as its order, and a reference to one as the text it points to.
 * Attributes are sorted: one set later comes last.
 */
function readRows() {
  const table = screen.queryByRole('grid') ?? screen.getByRole('treegrid');
  const ids = new Map<string, number>();

  const read = (element: Element, depth: number): string => {
    const attributes = Array.from(element.attributes, ({ name, value }) => {
      // Written once: a checkbox's state is its property, added below.
      if (name === 'checked') return '';
      if (REFERENCES.includes(name)) return `${name}="${textOf(value)}"`;
      if (!IDS.includes(name)) return `${name}="${value}"`;
      if (!ids.has(value)) ids.set(value, ids.size);

      return `${name}="#${ids.get(value)}"`;
    });

    if (element instanceof HTMLInputElement && element.checked) {
      attributes.push('checked');
    }

    const children = Array.from(element.childNodes, (node) =>
      node instanceof Element
        ? read(node, depth + 1)
        : `${'  '.repeat(depth + 1)}${node.textContent}`,
    );

    return [
      `${'  '.repeat(depth)}<${[element.localName, ...attributes.filter(Boolean).sort()].join(' ')}>`,
      ...children,
    ].join('\n');
  };

  return Array.from(table.querySelectorAll('tbody'), (body) =>
    read(body, 0),
  ).join('\n');
}

/** Renders `before`, then `after` over it, and `after` on its own. */
async function expectFreshRows(before: ReactElement, after: ReactElement) {
  const { rerender } = renderWithRoot(before);

  await settle();
  const old = readRows();

  rerender(after);
  await settle();
  const updated = readRows();

  cleanup();
  renderWithRoot(after);
  await settle();

  expect(updated).toBe(readRows());
  // Or the case checks nothing.
  expect(updated).not.toBe(old);
}

type ItemCase = [
  name: string,
  after: Partial<CubeItemTableProps<Item>>,
  before?: Partial<CubeItemTableProps<Item>>,
];

const SELECTS = { selectionMode: 'multiple' } as const;
const HAS_MENU = { rowMenu: () => menuOf('Open'), rowContextMenu: true };
const HAS_LINK = { rowLink: (row: Item) => `/rows/${row.id}` };
const IS_TREE = { data: TREE, getRowChildren: getChildren };
const noop = () => {};

const ITEM_CASES: ItemCase[] = [
  ['a changed record', { data: ITEMS.with(1, { ...ITEMS[1], name: 'New' }) }],
  ['a new first row', { data: [item('z', 'West', 9), ...ITEMS] }],
  ['another order', { data: ITEMS.toReversed() }],
  ['a removed last row', { data: ITEMS.slice(0, 3) }],
  ['a hidden header', { isHeaderHidden: true }],
  ['a card', { shape: 'card' }],
  ['a footer under a card', { footerStart: 'Footer' }, { shape: 'card' }],
  ['striped rows', { isStriped: true }],
  ['a page', { page: 2 }, { page: 1, pageSize: 2, pageSizeOptions: [2] }],
  ['all rows virtualized', { isVirtualized: true, height: '400px' }],

  ['selection', { ...SELECTS }],
  [
    'selected rows',
    { selectedKeys: ['b', 'c'] },
    { ...SELECTS, selectedKeys: [] },
  ],
  [
    'all selected',
    { selectedKeys: 'all' },
    { ...SELECTS, selectedKeys: ['a'] },
  ],
  [
    'rows not selectable',
    { isRowSelectable: (row) => row.id !== 'b' },
    SELECTS,
  ],
  ['disabled rows', { disabledKeys: ['b'] }, { ...SELECTS, ...HAS_MENU }],
  ['a disabled link', { disabledKeys: ['b'] }, HAS_LINK],

  ['row actions', { onRowAction: noop }],
  ['row actions beside a menu', { onRowAction: noop }, HAS_MENU],
  ['row links', HAS_LINK],
  ['other links', { rowLink: (row) => `/other/${row.id}` }, HAS_LINK],
  ['a row menu', HAS_MENU],
  [
    'a menu for some rows',
    { rowMenu: (row) => (row.id === 'b' ? null : menuOf('Open')) },
    HAS_MENU,
  ],
  ['a menu without a trigger', { rowContextMenu: 'context-only' }, HAS_MENU],
  [
    'another trigger',
    { rowMenuTriggerProps: { 'aria-label': 'More' } },
    HAS_MENU,
  ],
  [
    'a primary action',
    { primaryRowAction: (row) => <b>{row.name}</b> },
    HAS_MENU,
  ],
  [
    'another primary action',
    { primaryRowAction: (row) => <i>{row.id}</i> },
    { primaryRowAction: (row) => <b>{row.name}</b> },
  ],
  [
    'row props',
    {
      getRowProps: ({ row }) => ({
        isDimmed: row.id === 'b',
        qa: row.id,
        height: 60,
      }),
    },
  ],

  [
    'a render',
    { columns: withColumn(0, { render: (value: string) => <i>{value}</i> }) },
  ],
  [
    'a format',
    { columns: withColumn(2, { format: (value: number) => `$${value}` }) },
  ],
  [
    'cell styles',
    { columns: withColumn(1, { cellStyles: { color: '#danger' } }) },
  ],
  [
    'cell props',
    { columns: withColumn(1, { cellProps: () => ({ title: 'Cell' }) }) },
  ],
  ['a column color', { columns: withColumn(1, { color: { hue: 200 } }) }],
  ['an alignment', { columns: withColumn(1, { align: 'end' }) }],
  ['wrapped text', { columns: withColumn(1, { autoHeight: true }) }],
  ['a pinned column', { columns: withColumn(2, { pin: 'start' }) }],
  [
    'another width of a pinned column',
    {
      columns: withColumn(0, { pin: 'start', width: 250 }).map((column, at) =>
        at === 1 ? { ...column, pin: 'start' as const } : column,
      ),
    },
    {
      columns: withColumn(0, { pin: 'start' }).map((column, at) =>
        at === 1 ? { ...column, pin: 'start' as const } : column,
      ),
    },
  ],
  ['a hidden column', { columns: withColumn(2, { isHidden: true }) }],
  ['a wide cell', { columns: withColumn(0, spanOf('b', 2)) }],
  [
    'another wide cell',
    { columns: withColumn(1, spanOf('c', 2)) },
    { columns: withColumn(0, spanOf('b', 2)) },
  ],
  [
    'a wide cell of another record',
    { data: ITEMS.toReversed() },
    { columns: withColumn(0, spanOf('b', 2)) },
  ],
  [
    'another row header',
    { columns: withColumn(1, { isRowHeader: true }) },
    HAS_LINK,
  ],

  [
    'sections',
    {
      sections: [
        { key: 'North', title: 'N' },
        { key: 'South', title: 'S' },
      ],
      getSectionKey: (row) => row.region,
    },
  ],
  ['reordering', { isReorderable: true, onReorder: noop }],
  [
    'rows that do not drag',
    { isRowDraggable: (row) => row.id !== 'b' },
    { isReorderable: true, onReorder: noop },
  ],
  [
    'the count of a drag',
    { selectedKeys: ['a', 'b', 'c'] },
    {
      ...SELECTS,
      isReorderable: true,
      onReorder: noop,
      selectedKeys: ['a', 'b'],
    },
  ],

  ['a tree', IS_TREE],
  [
    'an expanded row',
    { expandedKeys: ['a'] },
    { ...IS_TREE, expandedKeys: [] },
  ],
  [
    'a collapsed row',
    { expandedKeys: ['b'] },
    { ...IS_TREE, expandedKeys: ['a', 'b'] },
  ],
  [
    'another tree column',
    { treeColumnKey: 'region' },
    { ...IS_TREE, defaultExpandedKeys: ['a'] },
  ],
  [
    'a format of the tree column',
    { columns: withColumn(0, { format: (value: string) => `X ${value}` }) },
    { ...IS_TREE, defaultExpandedKeys: ['a'] },
  ],
  [
    'a branch selected in part',
    { selectedKeys: ['a1'] },
    { ...IS_TREE, ...SELECTS, defaultExpandedKeys: ['a'], selectedKeys: [] },
  ],
  [
    'a new child',
    {
      data: TREE.with(1, {
        ...TREE[1],
        children: [...TREE[1].children!, item('b2', 'West', 8)],
      }),
    },
    { ...IS_TREE, defaultExpandedKeys: ['b'] },
  ],
];

const itemTable = (props: Partial<CubeItemTableProps<Item>>) => (
  <ItemTable<Item>
    data={ITEMS}
    columns={COLUMNS}
    isRowMoveAnimated={false}
    {...props}
  />
);

// A keyboard drag is global: one a failed test leaves running would take the
// keys of every test after it.
afterEach(async () => {
  if (isVirtualDragging()) await act(() => realInput.keyboard('{Escape}'));
});

describe('ItemTable rows after a change', () => {
  it.each(ITEM_CASES)('show %s', async (_, after, before = {}) => {
    await expectFreshRows(
      itemTable(before),
      itemTable({ ...before, ...after }),
    );
  });

  it('show another reason a checkbox is off', async () => {
    const withReason = (selectionTooltip: string) =>
      itemTable({ ...SELECTS, isRowSelectable: () => false, selectionTooltip });
    const { rerender } = renderWithRoot(withReason('Old reason'));

    await settle();
    rerender(withReason('New reason'));

    const [header, inert] = screen.getAllByRole('checkbox');

    // React Aria opens no tooltip on a page's first hover.
    await act(() => realInput.hover(header));
    await act(() => realInput.hover(inert));
    // Not by role: a role query walks the whole table on every retry.
    await vi.waitFor(() =>
      expect(document.querySelector('[role="tooltip"]')).toHaveTextContent(
        'New reason',
      ),
    );
  });

  it('drag by the name of another tree column', async () => {
    const tree = { ...IS_TREE, getRowDragData: () => ({ kind: 'row' }) };
    const { rerender } = renderWithRoot(itemTable(tree));

    await settle();
    rerender(itemTable({ ...tree, treeColumnKey: 'region' }));
    await settle();

    const source = document.querySelector('tr[data-key="c"]')!;
    const data = dragDataTransfer();

    await act(async () => fireDragEvent(source, 'dragstart', data, 0));
    expect(data.getData('text/plain')).toBe('South');
    await act(async () => fireDragEvent(source, 'dragend', data, 0));
  });

  it('drag by the text of another format', async () => {
    const list = { isReorderable: true, onReorder: noop };
    const format = (value: string) => `X ${value}`;
    const { rerender } = renderWithRoot(itemTable(list));

    await settle();
    rerender(itemTable({ ...list, columns: withColumn(0, { format }) }));
    await settle();

    const source = document.querySelector('tr[data-key="c"]')!;
    const data = dragDataTransfer();

    await act(async () => fireDragEvent(source, 'dragstart', data, 0));
    expect(data.getData('text/plain')).toBe('X Name c');
    await act(async () => fireDragEvent(source, 'dragend', data, 0));
  });

  it('say the text of another format when Alt+Arrow moves a row', async () => {
    const list = { isReorderable: true, onReorder: noop };
    const format = (value: string) => `X ${value}`;
    const { rerender } = renderWithRoot(itemTable(list));

    await settle();
    rerender(itemTable({ ...list, columns: withColumn(0, { format }) }));
    await settle();
    await act(() =>
      document.querySelector<HTMLElement>('tr[data-key="a"]')!.focus(),
    );
    await act(() => realInput.keyboard('{Alt>}{ArrowDown}{/Alt}'));

    await vi.waitFor(() =>
      expect(document.querySelector('[data-live-announcer]')).toHaveTextContent(
        'Moved X Name a after X Name b',
      ),
    );
  });

  const dropped = vi.fn();

  it.each<[string, Partial<CubeItemTableProps<Item>>, string, string[]]>([
    [
      'a list',
      { isReorderable: true, onReorder: (keys) => dropped(keys) },
      'Insert between X Name b and X Name c',
      ['b', 'a', 'c', 'd'],
    ],
    [
      'a tree',
      {
        ...IS_TREE,
        dropOnRow: {
          isTarget: () => true,
          onDrop: ([row], target) => dropped([row.id, target.id]),
        },
      },
      // Its target is a row, which has no line and keeps its own name.
      'X Name c',
      ['a', 'c'],
    ],
  ])(
    'keep the drag of %s running under another format',
    async (_, props, target, result) => {
      const withPrefix = (prefix: string) =>
        itemTable({
          ...props,
          columns: withColumn(0, {
            format: (value: string) => `${prefix}${value}`,
          }),
        });
      const { rerender } = renderWithRoot(withPrefix(''));

      dropped.mockClear();
      await settle();
      await act(() =>
        document.querySelector<HTMLElement>('tr[data-key="a"]')!.focus(),
      );
      // A key first, or React Aria starts the drag for a pointer.
      await act(() => realInput.keyboard('{ArrowDown}{ArrowUp}{Enter}'));
      await settle();
      await act(() => realInput.keyboard('{ArrowDown}'));
      expect(isVirtualDragging()).toBe(true);

      rerender(withPrefix('X '));
      await settle();
      expect(isVirtualDragging()).toBe(true);
      expect(document.activeElement?.getAttribute('aria-label')).toBe(target);

      await act(() => realInput.keyboard('{Enter}'));
      await settle();
      expect(isVirtualDragging()).toBe(false);
      expect(dropped).toHaveBeenCalledExactlyOnceWith(result);
    },
  );

  it('drag by their own names once a tree turns into a longer list', async () => {
    const getRowDragData = () => ({ kind: 'row' });
    const { rerender } = renderWithRoot(
      itemTable({ ...IS_TREE, data: [TREE[0]], getRowDragData }),
    );

    await settle();
    rerender(itemTable({ data: ITEMS.toReversed(), getRowDragData }));
    await settle();

    for (const { id, name } of ITEMS) {
      const source = document.querySelector(`tr[data-key="${id}"]`)!;
      const data = dragDataTransfer();

      await act(async () => fireDragEvent(source, 'dragstart', data, 0));
      expect(data.getData('text/plain')).toBe(name);
      await act(async () => fireDragEvent(source, 'dragend', data, 0));
    }
  });

  it('show the row a drop would land on', async () => {
    const isTarget: boolean[][] = [];
    const render = (_: unknown, row: Item, index: number, ctx: any) => {
      (isTarget[index] ??= []).push(ctx.isDropTarget);

      return row.name;
    };

    renderWithRoot(
      itemTable({
        columns: withColumn(0, { render }),
        dropOnRow: { isTarget: () => true, onDrop: noop },
      }),
    );
    await settle();

    const body = screen.getByRole('grid').querySelector('tbody')!;
    const [source, , target] = body.querySelectorAll('tr');
    const { top, height } = target.getBoundingClientRect();
    const data = dragDataTransfer();

    await act(async () => fireDragEvent(source, 'dragstart', data, 0));
    await act(async () => {
      fireDragEvent(body, 'dragenter', data, top + height / 2);
      fireDragEvent(body, 'dragover', data, top + height / 2);
    });
    await vi.waitFor(() => expect(target).toHaveAttribute('data-drop-target'));
    expect(isTarget.map((calls) => calls.at(-1))).toEqual([
      false,
      false,
      true,
      false,
    ]);

    await act(async () => {
      fireDragEvent(body, 'drop', data, top + height / 2);
      fireDragEvent(source, 'dragend', data, 0);
    });
    await vi.waitFor(() => expect(isTarget[2].at(-1)).toBe(false));
  });

  it('show another language', async () => {
    const i18n = getI18n();
    const { language } = i18n;
    const table = itemTable({ ...IS_TREE, ...SELECTS, ...HAS_MENU });

    onTestFinished(async () => {
      await i18n.changeLanguage(language);
    });
    renderWithRoot(table);
    await settle();
    await act(() => i18n.changeLanguage('de-DE'));
    await settle();
    const updated = readRows();

    cleanup();
    renderWithRoot(table);
    await settle();

    expect(updated).toBe(readRows());
    expect(updated).not.toContain('Select row');
  });
});

type DataCase = [
  name: string,
  after: Partial<CubeDataTableProps<Item>>,
  before?: Partial<CubeDataTableProps<Item>>,
];

const MERGED = {
  columns: withColumn(1, {
    isMergedWithPrevious: (row: Item, previous: Item) =>
      row.region === previous.region,
  }),
};
const TOTAL = [item('total', 'All', 10)];
const range = (from: string, to: string, columns = ['region', 'total']) => ({
  fromRowKey: from,
  toRowKey: to,
  fromColumnKey: columns[0],
  toColumnKey: columns[1],
});

const DATA_CASES: DataCase[] = [
  ['no stripes', { isStriped: false }],
  ['row numbers', { showRowNumbers: true }],
  [
    'row numbers of a page',
    { page: 2 },
    { showRowNumbers: true, page: 1, pageSize: 2, pageSizeOptions: [2] },
  ],
  [
    'a full-width row',
    { isFullWidthRow: ({ row }) => row.id === 'b' },
    { showRowNumbers: true },
  ],
  ['merged cells', MERGED],
  [
    'another run',
    { data: ITEMS.with(1, { ...ITEMS[1], region: 'South' }) },
    MERGED,
  ],
  [
    'a run that grew below',
    { data: [...ITEMS, item('e', 'South', 5)] },
    MERGED,
  ],
  ['a wide cell', { columns: withColumn(0, spanOf('b', 2)) }],
  [
    'another wide cell',
    { columns: withColumn(1, spanOf('c', 2)) },
    { columns: withColumn(0, spanOf('b', 2)) },
  ],
  [
    'a wide cell that follows its branch',
    { expandedKeys: ['a'] },
    {
      ...IS_TREE,
      expandedKeys: [],
      columns: withColumn(0, {
        colSpan: ({ tree }: CubeTableCellContext<Item>) =>
          tree?.isExpanded ? 2 : undefined,
      }),
    },
  ],
  [
    'a wide cell that a full-width row takes over',
    { isFullWidthRow: ({ row }) => row.id === 'b' },
    { columns: withColumn(0, spanOf('b', 2)) },
  ],
  ['pinned rows', { pinnedTopRows: TOTAL, pinnedBottomRows: TOTAL }],
  [
    'a changed pinned row',
    { pinnedBottomRows: [item('total', 'All', 20)] },
    { pinnedBottomRows: TOTAL },
  ],
  ['a pinned row under a card', { pinnedBottomRows: TOTAL }, { shape: 'card' }],
  [
    'another column order',
    { columnOrder: ['total', 'name', 'region'] },
    { columnOrder: ['name', 'region', 'total'], isColumnReorderable: true },
  ],

  ['no cell selection', { cellSelectionMode: 'none' }],
  [
    'a cell range',
    { selectedCellRange: range('b', 'c') },
    { selectedCellRange: null },
  ],
  [
    'a grown range',
    { selectedCellRange: range('a', 'd', ['name', 'total']) },
    { selectedCellRange: range('b', 'c') },
  ],
  [
    'a range in a pinned row',
    { selectedCellRange: range('d', 'pinnedBottom:total') },
    { pinnedBottomRows: TOTAL, selectedCellRange: range('d', 'd') },
  ],
  [
    'cells not selectable',
    {
      isCellSelectable: ({ row, columnKey }) =>
        row.id !== 'b' || columnKey !== 'total',
    },
    { selectedCellRange: null },
  ],
  ['a cell menu', { cellMenu: () => menuOf('Copy') }],
  [
    'a cell menu without selection',
    { cellMenu: () => menuOf('Copy') },
    { cellSelectionMode: 'none' },
  ],

  [
    'an expanded row',
    { expandedKeys: ['a'] },
    { ...IS_TREE, expandedKeys: [] },
  ],
  [
    'full-width branches',
    { isFullWidthRow: ({ tree }) => !!tree?.hasChildren },
    { ...IS_TREE, expandedKeys: ['a'] },
  ],
  [
    'a range in a tree',
    { selectedCellRange: range('a1', 'a2') },
    { ...IS_TREE, expandedKeys: ['a'], selectedCellRange: null },
  ],
];

const dataTable = (props: Partial<CubeDataTableProps<Item>>) => (
  <DataTable<Item>
    data={ITEMS}
    columns={COLUMNS}
    isRowMoveAnimated={false}
    {...props}
  />
);

it('keeps a cell inert when `isCellSelectable` gives no answer', async () => {
  renderWithRoot(
    dataTable({ isCellSelectable: () => undefined as unknown as boolean }),
  );
  await settle();

  for (const cell of screen.getAllByRole('gridcell'))
    expect(cell).not.toHaveAttribute('aria-selected');
});

it('takes a column named like a property of every object', async () => {
  renderWithRoot(
    dataTable({
      columns: [
        { key: 'constructor', title: 'Class', getValue: () => 'Value' },
      ],
    }),
  );
  await settle();

  expect(screen.getAllByText('Value')).toHaveLength(ITEMS.length);
});

describe('DataTable rows after a change', () => {
  it.each(DATA_CASES)('show %s', async (_, after, before = {}) => {
    await expectFreshRows(
      dataTable(before),
      dataTable({ ...before, ...after }),
    );
  });
});

/**
 * A row that didn't render keeps the handlers of its last render, so they have
 * to run the table's latest code.
 */
describe('A row that did not render', () => {
  const row = (key: string) =>
    screen
      .getByRole('grid')
      .querySelector<HTMLElement>(`tbody tr[data-key="${key}"]`)!;
  const checkbox = (key: string) => row(key).querySelector('input')!;

  it('runs the latest callbacks', async () => {
    const first = vi.fn();
    const second = vi.fn();
    const withCallback = (callback: (...args: any[]) => void) =>
      itemTable({
        ...HAS_MENU,
        onRowAction: callback,
        onRowMenuAction: callback,
      });
    const { rerender } = renderWithRoot(withCallback(first));

    await settle();
    rerender(withCallback(second));
    await userEvent.click(row('b'));
    expect(second).toHaveBeenLastCalledWith(ITEMS[1], 'b');

    await userEvent.click(within(row('b')).getByRole('button'));
    await userEvent.click(await screen.findByRole('menuitem'));
    expect(second).toHaveBeenLastCalledWith('Open', ITEMS[1], 'b');
    expect(first).not.toHaveBeenCalled();
  });

  it('extends and toggles the latest selection', async () => {
    const onSelectionChange = vi.fn();

    renderWithRoot(itemTable({ ...SELECTS, onSelectionChange }));
    await settle();
    await act(async () => checkbox('a').click());
    await act(async () => checkbox('d').click());
    expect(onSelectionChange.mock.lastCall![0]).toEqual(['a', 'd']);

    // From the last pressed row, over rows that never rendered since.
    await act(async () => {
      checkbox('b').dispatchEvent(
        new MouseEvent('click', { bubbles: true, shiftKey: true }),
      );
    });
    expect(new Set(onSelectionChange.mock.lastCall![0])).toEqual(
      new Set(['a', 'b', 'c', 'd']),
    );
  });

  it('drags the latest selection', async () => {
    renderWithRoot(
      itemTable({
        ...SELECTS,
        isReorderable: true,
        onReorder: noop,
        defaultSelectedKeys: ['a', 'b'],
      }),
    );
    await settle();
    await act(async () => checkbox('d').click());

    const data = dragDataTransfer();

    await act(async () => fireDragEvent(row('a'), 'dragstart', data, 0));
    await vi.waitFor(() =>
      expect(
        ['a', 'b', 'c', 'd'].filter((key) =>
          row(key).matches('[data-dragging]'),
        ),
      ).toEqual(['a', 'b', 'd']),
    );
    await act(async () => fireDragEvent(row('a'), 'dragend', data, 0));
  });

  it('opens a cell menu for the latest range', async () => {
    const cellMenu = vi.fn((_: { range?: object }) => menuOf('Copy'));
    const cell = (key: string) =>
      row(key).querySelector<HTMLElement>('[data-key="total"]')!;

    renderWithRoot(dataTable({ cellMenu }));
    await settle();
    await userEvent.click(cell('a'));
    fireEvent.pointerDown(cell('c'), { button: 0, shiftKey: true });
    fireEvent.pointerUp(cell('c'));
    fireEvent.contextMenu(cell('b'));

    expect(cellMenu.mock.lastCall![0].range).toEqual(
      range('a', 'c', ['total', 'total']),
    );
  });

  it('extends the latest cell range', async () => {
    const onCellRangeChange = vi.fn();
    const cell = (key: string) =>
      row(key).querySelector<HTMLElement>('[data-key="total"]')!;

    renderWithRoot(dataTable({ onCellRangeChange }));
    await settle();
    await userEvent.click(cell('a'));
    await userEvent.click(cell('b'));
    await userEvent.keyboard('{Shift>}');
    fireEvent.pointerDown(cell('d'), { button: 0, shiftKey: true });
    fireEvent.pointerUp(cell('d'));
    await userEvent.keyboard('{/Shift}');

    expect(onCellRangeChange).toHaveBeenLastCalledWith(
      range('b', 'd', ['total', 'total']),
    );
  });
});
