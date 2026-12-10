import {
  act,
  renderWithRoot,
  screen,
  userEvent,
  waitFor,
  within,
} from '../../test';

import { DataTable } from './DataTable';

import type { CubeTableRowContext } from '../TableBase/types';
import type { CubeDataTableColumn } from './types';

interface Row {
  id: string;
  name: string;
  orders: number;
  children?: Row[];
}

const DATA: Row[] = [
  {
    id: 'emea',
    name: 'EMEA',
    orders: 8,
    children: [
      { id: 'fr', name: 'France', orders: 3 },
      { id: 'de', name: 'Germany', orders: 5 },
    ],
  },
  {
    id: 'apac',
    name: 'APAC',
    orders: 7,
    children: [{ id: 'jp', name: 'Japan', orders: 7 }],
  },
];

const COLUMNS: CubeDataTableColumn<Row>[] = [
  { key: 'name', title: 'Name' },
  { key: 'orders', title: 'Orders', dataType: 'number' },
];

const isGroup = ({ tree }: CubeTableRowContext<Row>) => !!tree?.hasChildren;

const treeProps = {
  data: DATA,
  columns: COLUMNS,
  rowKey: 'id',
  getRowChildren: (row: Row) => row.children,
  isFullWidthRow: isGroup,
  ariaLabel: 'Orders',
};

/** Flat rows: two groups, each followed by two data rows. */
const FLAT: Row[] = [
  { id: 'g1', name: 'Group one', orders: 0 },
  { id: 'a', name: 'Alpha', orders: 1 },
  { id: 'b', name: 'Beta', orders: 2 },
  { id: 'g2', name: 'Group two', orders: 0 },
  { id: 'c', name: 'Gamma', orders: 3 },
  { id: 'd', name: 'Delta', orders: 4 },
];

const isFlatGroup = ({ row }: CubeTableRowContext<Row>) =>
  row.id.startsWith('g');

const grid = () => screen.getByRole('treegrid', { name: 'Orders' });
/** Each body row's number, by row key: a row without one is left out. */
const rowNumbers = (table: HTMLElement) =>
  Object.fromEntries(
    Array.from(
      table.querySelectorAll<HTMLElement>('tbody tr[data-key]'),
      (tr) => [
        tr.getAttribute('data-key'),
        tr.querySelector('[data-kind="row-number"]')?.textContent ?? null,
      ],
    ).filter(([, number]) => number != null),
  );
const row = (key: string) =>
  grid().querySelector<HTMLTableRowElement>(`tbody tr[data-key="${key}"]`)!;
const selected = () =>
  Array.from(grid().querySelectorAll('[data-cell-selected]')).map(
    (el) => `${el.getAttribute('data-key')}@${el.textContent?.trim()}`,
  );

function copyFrom(target: HTMLElement) {
  const written: Record<string, string> = {};
  const event = new Event('copy', { bubbles: true, cancelable: true });

  Object.defineProperty(event, 'clipboardData', {
    value: {
      setData: (type: string, value: string) => {
        written[type] = value;
      },
    },
  });
  act(() => {
    target.dispatchEvent(event);
  });

  return written;
}

describe('DataTable full-width rows', () => {
  it('renders a group row as one gridcell across every column', () => {
    renderWithRoot(<DataTable {...treeProps} defaultExpandedKeys={['emea']} />);

    const cells = within(row('emea')).getAllByRole('gridcell');

    expect(cells).toHaveLength(1);
    expect(cells[0]).toHaveAttribute('aria-colindex', '1');
    expect(cells[0]).toHaveAttribute('aria-colspan', '2');
    expect(cells[0]).toHaveAttribute('colspan', '2');
    expect(grid()).toHaveAttribute('aria-colcount', '2');
    expect(row('emea')).toHaveAttribute('data-full-width');

    // A leaf keeps its ordinary cells.
    expect(within(row('fr')).getAllByRole('gridcell')).toHaveLength(2);
  });

  it('numbers data rows only, and spans a group row over the numbers', () => {
    renderWithRoot(
      <DataTable
        {...treeProps}
        showRowNumbers
        defaultExpandedKeys={['emea', 'apac']}
      />,
    );

    // Two group rows among five: the data rows count on without them.
    expect(rowNumbers(grid())).toEqual({ fr: '1', de: '2', jp: '3' });
    expect(grid()).toHaveAttribute('aria-colcount', '3');

    for (const key of ['emea', 'apac']) {
      const cells = within(row(key)).getAllByRole('gridcell');

      expect(cells).toHaveLength(1);
      expect(cells[0]).toHaveAttribute('data-full-width');
      expect(cells[0]).toHaveAttribute('aria-colindex', '1');
      expect(cells[0]).toHaveAttribute('aria-colspan', '3');
      expect(cells[0]).toHaveAttribute('colspan', '3');
    }

    // `aria-rowindex` keeps counting every row, group rows included.
    expect(
      ['emea', 'fr', 'de', 'apac', 'jp'].map((key) =>
        row(key).getAttribute('aria-rowindex'),
      ),
    ).toEqual(['2', '3', '4', '5', '6']);
  });

  it('numbers data rows without gaps beside a pinned column', () => {
    renderWithRoot(
      <DataTable
        {...treeProps}
        columns={[{ ...COLUMNS[0], pin: 'start' }, COLUMNS[1]]}
        showRowNumbers
        defaultExpandedKeys={['emea', 'apac']}
      />,
    );

    expect(rowNumbers(grid())).toEqual({ fr: '1', de: '2', jp: '3' });

    const cells = within(row('emea')).getAllByRole('gridcell');

    expect(cells).toHaveLength(1);
    expect(cells[0]).toHaveAttribute('aria-colindex', '1');
    expect(cells[0]).toHaveAttribute('aria-colspan', '3');
  });

  it('carries the count over the data rows of earlier client pages', () => {
    renderWithRoot(
      <DataTable
        data={FLAT}
        columns={COLUMNS}
        rowKey="id"
        showRowNumbers
        isFullWidthRow={isFlatGroup}
        paginationMode="client"
        defaultPageSize={3}
        defaultPage={2}
        ariaLabel="Orders"
      />,
    );

    // Page 1 holds a group row and two data rows.
    expect(rowNumbers(screen.getByRole('grid'))).toEqual({ c: '3', d: '4' });
  });

  it('carries the count over the visible data rows of earlier tree pages', () => {
    const { unmount } = renderWithRoot(
      <DataTable
        {...treeProps}
        showRowNumbers
        paginationMode="client"
        defaultPageSize={1}
        defaultPage={2}
        defaultExpandedKeys={['emea', 'apac']}
      />,
    );

    expect(rowNumbers(grid())).toEqual({ jp: '3' });
    unmount();

    // A collapsed group on an earlier page leaves its children out.
    renderWithRoot(
      <DataTable
        {...treeProps}
        showRowNumbers
        paginationMode="client"
        defaultPageSize={1}
        defaultPage={2}
        defaultExpandedKeys={['apac']}
      />,
    );

    expect(rowNumbers(grid())).toEqual({ jp: '1' });
  });

  it('counts every earlier row on a server page', () => {
    renderWithRoot(
      <DataTable
        data={FLAT.slice(3)}
        columns={COLUMNS}
        rowKey="id"
        showRowNumbers
        isFullWidthRow={isFlatGroup}
        paginationMode="server"
        page={2}
        pageSize={3}
        total={FLAT.length}
        ariaLabel="Orders"
      />,
    );

    // The earlier page is not loaded, so its group row counts as a row.
    expect(rowNumbers(screen.getByRole('grid'))).toEqual({ c: '4', d: '5' });
  });

  it('keeps the tree semantics and holds the tree column content', () => {
    renderWithRoot(<DataTable {...treeProps} defaultExpandedKeys={['emea']} />);

    expect(row('emea')).toHaveAttribute('aria-level', '1');
    expect(row('emea')).toHaveAttribute('aria-expanded', 'true');
    expect(row('apac')).toHaveAttribute('aria-expanded', 'false');

    const content = row('emea').querySelector(
      '[data-element="FullWidthLabel"] [data-element="TreeContent"]',
    );

    expect(content).toHaveTextContent('EMEA');
    expect(
      within(row('emea')).getByRole('button', { name: 'Collapse EMEA' }),
    ).toBeInTheDocument();
    // The other columns' values are not in it.
    expect(row('emea')).not.toHaveTextContent('8');
  });

  it('expands and collapses with the toggle and the arrow keys', async () => {
    renderWithRoot(<DataTable {...treeProps} />);

    await userEvent.click(
      within(row('apac')).getByRole('button', { name: 'Expand APAC' }),
    );
    await waitFor(() => expect(row('jp')).toBeInTheDocument());

    act(() => row('emea').focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(row('emea')).toHaveAttribute('aria-expanded', 'true');
    expect(row('fr')).toBeInTheDocument();

    await userEvent.keyboard('{ArrowLeft}');
    expect(row('emea')).toHaveAttribute('aria-expanded', 'false');
    expect(row('fr')).toBeNull();
  });

  it('asks with the row context and never asks a pinned row', () => {
    const isFullWidthRow = vi.fn(isGroup);
    const total: Row = { id: 'total', name: 'Total', orders: 15 };

    renderWithRoot(
      <DataTable
        {...treeProps}
        defaultExpandedKeys={['emea']}
        pinnedBottomRows={[total]}
        isFullWidthRow={isFullWidthRow}
      />,
    );

    const contexts = isFullWidthRow.mock.calls.map(([ctx]) => ctx);

    expect(contexts.some((ctx) => ctx.row === total)).toBe(false);
    expect(contexts).toContainEqual(
      expect.objectContaining({
        rowKey: 'emea',
        rowIndex: 0,
        section: 'body',
        tree: {
          level: 0,
          parentKey: null,
          hasChildren: true,
          isExpanded: true,
        },
      }),
    );
    expect(contexts).toContainEqual(
      expect.objectContaining({
        rowKey: 'de',
        rowIndex: 2,
        tree: expect.objectContaining({ level: 1, parentKey: 'emea' }),
      }),
    );
    expect(
      grid().querySelector('tr[data-pinned="bottom"] [data-full-width]'),
    ).toBeNull();
  });

  it('truncates the label of an autoHeight tree column', () => {
    renderWithRoot(
      <DataTable
        {...treeProps}
        columns={[{ ...COLUMNS[0], autoHeight: true }, COLUMNS[1]]}
        defaultExpandedKeys={['emea']}
      />,
    );

    // One line with an ellipsis and a tooltip, as the row is one line tall.
    expect(within(row('emea')).getByTestId('TextItem')).toHaveTextContent(
      'EMEA',
    );
    // A leaf keeps the column's wrapping text.
    expect(
      within(
        row('fr').querySelector<HTMLElement>('[data-key="name"]')!,
      ).queryByTestId('TextItem'),
    ).not.toBeInTheDocument();
  });

  it('holds the first visible column without a tree', () => {
    const rows: Row[] = [
      { id: 'g', name: 'Group', orders: 0 },
      { id: 'a', name: 'Alpha', orders: 1 },
    ];

    renderWithRoot(
      <DataTable
        data={rows}
        columns={COLUMNS}
        rowKey="id"
        showRowNumbers
        isFullWidthRow={({ row }) => row.id === 'g'}
      />,
    );

    const groupRow = screen
      .getByRole('grid')
      .querySelector<HTMLElement>('tbody tr[data-key="g"]')!;
    const cell = groupRow.querySelector('[data-full-width]');

    // The row number is structural, so the label comes from `name`.
    expect(cell).toHaveTextContent(/^Group$/);
    expect(cell).toHaveAttribute('aria-colspan', '3');
  });

  it('steps a range over a group row and copies only the values', async () => {
    const user = userEvent.setup();

    renderWithRoot(
      <DataTable {...treeProps} defaultExpandedKeys={['emea', 'apac']} />,
    );

    const from = row('de').querySelector<HTMLElement>('[data-key="name"]')!;
    const to = row('jp').querySelector<HTMLElement>('[data-key="orders"]')!;

    await user.pointer({ target: from, keys: '[MouseLeft]' });
    await user.keyboard('{Shift>}');
    await user.pointer({ target: to, keys: '[MouseLeft]' });
    await user.keyboard('{/Shift}');

    await waitFor(() =>
      expect(selected()).toEqual([
        'name@Germany',
        'orders@5',
        'name@Japan',
        'orders@7',
      ]),
    );
    expect(row('apac').querySelector('[data-cell-selected]')).toBeNull();

    expect(copyFrom(to)['text/plain']).toBe('Germany\t5\nJapan\t7');
  });

  it('copies a value derived from the row index as it shows', async () => {
    const user = userEvent.setup();
    const total: Row = { id: 'total', name: 'Total', orders: 15 };

    renderWithRoot(
      <DataTable
        {...treeProps}
        columns={[
          ...COLUMNS,
          {
            key: 'position',
            title: 'Position',
            getValue: (_row: Row, rowIndex: number) => rowIndex + 1,
          },
        ]}
        defaultExpandedKeys={['emea', 'apac']}
        pinnedTopRows={[total]}
      />,
    );

    const pinned = grid().querySelector<HTMLElement>(
      'tr[data-pinned="top"] [data-key="position"]',
    )!;
    const to = row('jp').querySelector<HTMLElement>('[data-key="position"]')!;

    await user.pointer({ target: pinned, keys: '[MouseLeft]' });
    await user.keyboard('{Shift>}');
    await user.pointer({ target: to, keys: '[MouseLeft]' });
    await user.keyboard('{/Shift}');

    await waitFor(() =>
      expect(grid().querySelectorAll('[data-cell-selected]')).toHaveLength(4),
    );

    const shown = Array.from(
      grid().querySelectorAll('[data-key="position"][data-cell-selected]'),
    ).map((cell) => cell.textContent);

    // The pinned row and the rows below each group keep their own index.
    expect(shown).toEqual(['1', '2', '3', '5']);
    expect(copyFrom(to)['text/plain']).toBe(shown.join('\n'));
  });

  it('does not start a range from a group row', async () => {
    renderWithRoot(<DataTable {...treeProps} defaultExpandedKeys={['emea']} />);

    await userEvent.pointer({
      target: within(row('emea')).getByRole('gridcell'),
      keys: '[MouseLeft]',
    });

    expect(selected()).toEqual([]);
  });

  it('tells a body cell from a pinned one when group rows are skipped', async () => {
    const isCellSelectable = vi.fn(() => true);
    const total: Row = { id: 'total', name: 'Total', orders: 15 };

    renderWithRoot(
      <DataTable
        {...treeProps}
        defaultExpandedKeys={['emea']}
        pinnedBottomRows={[total]}
        isCellSelectable={isCellSelectable}
      />,
    );

    await userEvent.pointer({
      target: row('de').querySelector<HTMLElement>('[data-key="orders"]')!,
      keys: '[MouseLeft]',
    });
    await userEvent.pointer({
      target: grid().querySelector<HTMLElement>(
        'tr[data-pinned="bottom"] [data-key="orders"]',
      )!,
      keys: '[MouseLeft]',
    });

    expect(isCellSelectable).toHaveBeenCalledWith(
      expect.objectContaining({ rowKey: 'de', section: 'body' }),
    );
    expect(isCellSelectable).toHaveBeenCalledWith(
      expect.objectContaining({ row: total, section: 'pinnedBottom' }),
    );
    expect(isCellSelectable).not.toHaveBeenCalledWith(
      expect.objectContaining({ rowKey: 'apac' }),
    );
  });
});
