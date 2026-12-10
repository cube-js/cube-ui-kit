import { act, renderWithRoot, screen, userEvent, waitFor } from '../../test';

import { DataTable } from './DataTable';

import type { CubeDataTableColumn } from './types';

interface Row {
  id: number;
  region: string;
  country: string;
  orders: number;
}

const ROWS: Row[] = [
  { id: 1, region: 'EMEA', country: 'France', orders: 3 },
  { id: 2, region: 'EMEA', country: 'Germany', orders: 5 },
  { id: 3, region: 'EMEA', country: 'Italy', orders: 1 },
  { id: 4, region: 'APAC', country: 'Japan', orders: 7 },
  { id: 5, region: 'AMER', country: 'Canada', orders: 2 },
];

const sameRegion = (row: Row, previous: Row) => row.region === previous.region;

const COLUMNS: CubeDataTableColumn<Row>[] = [
  {
    key: 'region',
    title: 'Region',
    isSortable: true,
    isMergedWithPrevious: sameRegion,
  },
  { key: 'country', title: 'Country', isSortable: true },
  { key: 'orders', title: 'Orders', dataType: 'number', isSortable: true },
];

const grid = () => screen.getByRole('grid');
const regionCells = () =>
  Array.from(
    grid().querySelectorAll<HTMLElement>(
      'tbody tr[data-element="Row"] [data-key="region"]',
    ),
  );
const merges = () =>
  regionCells().map((cell) => cell.getAttribute('data-merge'));
const bands = () => regionCells().map((cell) => cell.hasAttribute('data-odd'));
const shown = () =>
  regionCells().map(
    (cell) => cell.querySelector('[data-qa="TextItem"]')?.textContent ?? '',
  );

describe('DataTable merged cells', () => {
  it('marks where each cell sits in its run', () => {
    renderWithRoot(<DataTable data={ROWS} columns={COLUMNS} rowKey="id" />);

    expect(merges()).toEqual(['first', 'middle', 'last', null, null]);
    // Only the merging column.
    expect(grid().querySelector('[data-key="country"][data-merge]')).toBeNull();
  });

  it('shows the value once and keeps every value in the cell', () => {
    renderWithRoot(<DataTable data={ROWS} columns={COLUMNS} rowKey="id" />);

    expect(shown()).toEqual(['EMEA', '', '', 'APAC', 'AMER']);
    // Off screen, not removed.
    expect(regionCells().map((cell) => cell.textContent)).toEqual([
      'EMEA',
      'EMEA',
      'EMEA',
      'APAC',
      'AMER',
    ]);
  });

  it('bands a continuing cell with the first row of its run', () => {
    renderWithRoot(<DataTable data={ROWS} columns={COLUMNS} rowKey="id" />);

    // Rows 1 and 3 are odd; the run starting at row 0 keeps row 0's band.
    expect(bands()).toEqual([false, false, false, true, false]);
    expect(
      grid().querySelectorAll('tbody tr[data-element="Row"]')[1],
    ).toHaveAttribute('data-odd');
  });

  it('compares rows in display order, after sorting', async () => {
    renderWithRoot(<DataTable data={ROWS} columns={COLUMNS} rowKey="id" />);

    await userEvent.click(screen.getByRole('columnheader', { name: /Orders/ }));

    // 1 Italy, 2 Canada, 3 France, 5 Germany, 7 Japan: the EMEA rows are no
    // longer neighbours, so only France and Germany merge.
    await waitFor(() =>
      expect(shown()).toEqual(['EMEA', 'AMER', 'EMEA', '', 'APAC']),
    );
    expect(merges()).toEqual([null, null, 'first', 'last', null]);
  });

  it('copies each row its own value', async () => {
    const user = userEvent.setup();

    renderWithRoot(<DataTable data={ROWS} columns={COLUMNS} rowKey="id" />);

    const [first, , third] = regionCells();

    await user.pointer({ target: first, keys: '[MouseLeft]' });
    await user.keyboard('{Shift>}');
    await user.pointer({ target: third, keys: '[MouseLeft]' });
    await user.keyboard('{/Shift}');

    await waitFor(() =>
      expect(grid().querySelectorAll('[data-cell-selected]')).toHaveLength(3),
    );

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
      third.dispatchEvent(event);
    });

    expect(written['text/plain']).toBe('EMEA\nEMEA\nEMEA');
  });

  it('ends a run at a full-width row', () => {
    const rows: Row[] = [
      { id: 1, region: 'EMEA', country: 'France', orders: 3 },
      { id: 2, region: 'EMEA', country: 'EMEA total', orders: 3 },
      { id: 3, region: 'EMEA', country: 'Germany', orders: 5 },
      { id: 4, region: 'EMEA', country: 'Italy', orders: 1 },
    ];

    renderWithRoot(
      <DataTable
        data={rows}
        columns={COLUMNS}
        rowKey="id"
        isFullWidthRow={({ row }) => row.id === 2}
      />,
    );

    // Row 2 spans the table, so it has no region cell, and row 3 starts over.
    expect(merges()).toEqual([null, 'first', 'last']);
    expect(shown()).toEqual(['EMEA', 'EMEA', '']);
  });

  it('never merges a pinned row', () => {
    const total: Row = { id: 9, region: 'AMER', country: 'All', orders: 18 };

    renderWithRoot(
      <DataTable
        data={ROWS}
        columns={COLUMNS}
        rowKey="id"
        pinnedBottomRows={[total]}
      />,
    );

    expect(
      grid().querySelector('tr[data-pinned="bottom"] [data-key="region"]'),
    ).not.toHaveAttribute('data-merge');
  });
});
