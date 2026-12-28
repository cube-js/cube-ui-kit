import { createRef } from 'react';

import {
  act,
  fireEvent,
  renderWithRoot,
  screen,
  userEvent,
  waitFor,
} from '../../test';

import { DataTable } from './DataTable';

import type {
  CubeDataTableApi,
  CubeDataTableColumn,
  CubeDataTableColumnDefinition,
  CubeDataTableProps,
} from './types';

interface Row {
  id: string;
  region: string;
  orders: number;
}

const COLUMNS: CubeDataTableColumn<Row>[] = [
  { key: 'region', title: 'Region', isSortable: true },
  { key: 'orders', title: 'Orders', dataType: 'number', isSortable: true },
];

const ROWS: Row[] = [
  { id: 'r0', region: 'eu-west-1', orders: 30 },
  { id: 'r1', region: 'us-east-1', orders: 10 },
  { id: 'r2', region: 'eu-west-1', orders: 20 },
  { id: 'r3', region: 'us-east-1', orders: 40 },
];

const grid = () => screen.getByRole('grid');
const bodyRows = () =>
  Array.from(grid().querySelectorAll('tbody tr[data-element="Row"]'));
const cellText = (key: string) =>
  Array.from(grid().querySelectorAll(`tbody [data-key="${key}"]`)).map((cell) =>
    cell.textContent?.trim(),
  );

describe('DataTable', () => {
  it('renders the rows', () => {
    renderWithRoot(<DataTable data={ROWS} columns={COLUMNS} />);

    expect(bodyRows()).toHaveLength(4);
    expect(grid()).toHaveAttribute('aria-colcount', '2');
  });

  it('bands rows by default', () => {
    renderWithRoot(<DataTable data={ROWS} columns={COLUMNS} />);

    // A wide analytical row is hard to read across without banding, so unlike
    // `ItemTable` this is on unless asked otherwise.
    expect(grid().querySelectorAll('tr[data-odd]').length).toBeGreaterThan(0);
  });

  it('right-aligns a number column without being told to', () => {
    renderWithRoot(<DataTable data={ROWS} columns={COLUMNS} />);

    expect(grid().querySelector('tbody [data-key="orders"]')).toHaveAttribute(
      'data-align',
      'end',
    );
    expect(grid().querySelector('tbody [data-key="region"]')).toHaveAttribute(
      'data-align',
      'start',
    );
  });

  describe('column groups', () => {
    const GROUPED_COLUMNS: CubeDataTableColumnDefinition<Row>[] = [
      { key: 'region', title: 'Region', isSortable: true },
      {
        key: 'metrics',
        title: 'Metrics',
        children: [
          {
            key: 'orders',
            title: 'Orders',
            dataType: 'number',
            isSortable: true,
          },
          {
            key: 'orders-copy',
            title: 'Orders copy',
            getValue: (row) => row.orders,
            dataType: 'number',
          },
        ],
      },
    ];

    it('renders native spanning headers and counts both header rows', () => {
      renderWithRoot(<DataTable data={ROWS} columns={GROUPED_COLUMNS} />);

      expect(grid().querySelectorAll('thead tr')).toHaveLength(2);
      expect(
        screen.getByRole('columnheader', { name: 'Metrics' }),
      ).toHaveAttribute('colspan', '2');
      expect(
        screen.getByRole('columnheader', { name: 'Metrics' }),
      ).toHaveAttribute('scope', 'colgroup');
      expect(
        screen.getByRole('columnheader', { name: /^Region/ }),
      ).toHaveAttribute('rowspan', '2');
      expect(grid()).toHaveAttribute('aria-rowcount', '6');
    });

    it('keeps sorting on the generated leaf columns', async () => {
      renderWithRoot(<DataTable data={ROWS} columns={GROUPED_COLUMNS} />);

      await userEvent.click(
        screen.getByRole('columnheader', { name: 'Orders' }),
      );

      expect(cellText('orders')).toEqual(['10', '20', '30', '40']);
    });

    it('supports nested header bands', () => {
      const columns: CubeDataTableColumnDefinition<Row>[] = [
        { key: 'region', title: 'Region' },
        {
          key: 'metrics',
          title: 'Metrics',
          children: [
            {
              key: 'volume',
              title: 'Volume',
              children: [
                { key: 'orders', title: 'Orders' },
                {
                  key: 'orders-copy',
                  title: 'Orders copy',
                  getValue: (row) => row.orders,
                },
              ],
            },
          ],
        },
      ];

      renderWithRoot(<DataTable data={ROWS} columns={columns} />);

      expect(grid().querySelectorAll('thead tr')).toHaveLength(3);
      expect(
        screen.getByRole('columnheader', { name: /^Region/ }),
      ).toHaveAttribute('rowspan', '3');
      expect(
        screen.getByRole('columnheader', { name: 'Volume' }),
      ).toHaveAttribute('colspan', '2');
    });

    it('warns and leaves grouped leaf columns out of drag reordering', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      renderWithRoot(
        <DataTable data={ROWS} columns={GROUPED_COLUMNS} isColumnReorderable />,
      );

      expect(warn).toHaveBeenCalledWith(
        'CubeUIKit:',
        'DataTable:',
        '`isColumnReorderable` is ignored when columns contain header groups.',
      );
      expect(grid().querySelector('[data-draggable]')).toBeNull();

      warn.mockRestore();
    });
  });

  describe('multi-column sorting', () => {
    it('adds a column to the sort rather than replacing it', async () => {
      const onSortsChange = vi.fn();

      renderWithRoot(
        <DataTable
          data={ROWS}
          columns={COLUMNS}
          onSortsChange={onSortsChange}
        />,
      );

      await userEvent.click(
        screen.getByRole('columnheader', { name: /Region/ }),
      );
      await userEvent.click(
        screen.getByRole('columnheader', { name: /Orders/ }),
      );

      // Both, in the order they were clicked — that order is the precedence.
      await waitFor(() =>
        expect(onSortsChange).toHaveBeenLastCalledWith([
          { columnKey: 'region', direction: 'asc' },
          { columnKey: 'orders', direction: 'asc' },
        ]),
      );
    });

    it('sorts by the second column within the first', async () => {
      renderWithRoot(
        <DataTable
          data={ROWS}
          columns={COLUMNS}
          defaultSorts={[
            { columnKey: 'region', direction: 'asc' },
            { columnKey: 'orders', direction: 'desc' },
          ]}
        />,
      );

      expect(cellText('region')).toEqual([
        'eu-west-1',
        'eu-west-1',
        'us-east-1',
        'us-east-1',
      ]);
      // Descending orders inside each region.
      expect(cellText('orders')).toEqual(['30', '20', '40', '10']);
    });

    it('cycles a column asc → desc → off without disturbing the others', async () => {
      const onSortsChange = vi.fn();

      renderWithRoot(
        <DataTable
          data={ROWS}
          columns={COLUMNS}
          defaultSorts={[{ columnKey: 'region', direction: 'asc' }]}
          onSortsChange={onSortsChange}
        />,
      );

      const orders = screen.getByRole('columnheader', { name: /Orders/ });

      await userEvent.click(orders);
      await userEvent.click(orders);
      await userEvent.click(orders);

      // Region survives all three clicks on Orders.
      await waitFor(() =>
        expect(onSortsChange).toHaveBeenLastCalledWith([
          { columnKey: 'region', direction: 'asc' },
        ]),
      );
    });

    it('marks every sorted column for assistive tech', () => {
      renderWithRoot(
        <DataTable
          data={ROWS}
          columns={COLUMNS}
          defaultSorts={[
            { columnKey: 'region', direction: 'asc' },
            { columnKey: 'orders', direction: 'desc' },
          ]}
        />,
      );

      expect(
        screen.getByRole('columnheader', { name: /Region/ }),
      ).toHaveAttribute('aria-sort', 'ascending');
      expect(
        screen.getByRole('columnheader', { name: /Orders/ }),
      ).toHaveAttribute('aria-sort', 'descending');
    });

    it('never reorders in server mode', async () => {
      const onSortsChange = vi.fn();

      renderWithRoot(
        <DataTable
          data={ROWS}
          columns={COLUMNS}
          sortMode="server"
          onSortsChange={onSortsChange}
        />,
      );

      await userEvent.click(
        screen.getByRole('columnheader', { name: /Region/ }),
      );

      expect(onSortsChange).toHaveBeenCalled();
      expect(cellText('region')[0]).toBe('eu-west-1');
    });
  });

  describe('pinned rows', () => {
    const TOTAL: Row = { id: 'total', region: 'Total', orders: 100 };

    it('renders them outside the scrolling rows', () => {
      renderWithRoot(
        <DataTable data={ROWS} columns={COLUMNS} pinnedBottomRows={[TOTAL]} />,
      );

      const pinned = grid().querySelectorAll('tr[data-pinned="bottom"]');

      expect(pinned).toHaveLength(1);
      expect(pinned[0].textContent).toContain('Total');
    });

    it('counts them as rows for assistive tech', () => {
      renderWithRoot(
        <DataTable
          data={ROWS}
          columns={COLUMNS}
          pinnedTopRows={[TOTAL]}
          pinnedBottomRows={[TOTAL]}
        />,
      );

      // 1 header + 4 body + 2 pinned.
      expect(grid()).toHaveAttribute('aria-rowcount', '7');
    });

    it('leaves them out of the sort', () => {
      renderWithRoot(
        <DataTable
          data={ROWS}
          columns={COLUMNS}
          pinnedBottomRows={[TOTAL]}
          defaultSorts={[{ columnKey: 'orders', direction: 'asc' }]}
        />,
      );

      // A total is not a row of data competing for a position.
      expect(cellText('orders')).toEqual(['10', '20', '30', '40', '100']);
    });
  });

  describe('row numbers', () => {
    it('are off unless asked for', () => {
      renderWithRoot(<DataTable data={ROWS} columns={COLUMNS} />);

      expect(grid().querySelectorAll('[data-kind="row-number"]')).toHaveLength(
        0,
      );
    });

    it('number the rows from one', () => {
      renderWithRoot(
        <DataTable showRowNumbers data={ROWS} columns={COLUMNS} />,
      );

      const numbers = Array.from(
        grid().querySelectorAll('tbody [data-kind="row-number"]'),
      ).map((cell) => cell.textContent?.trim());

      expect(numbers).toEqual(['1', '2', '3', '4']);
      expect(grid()).toHaveAttribute('aria-colcount', '3');
    });

    it('stay continuous across SERVER pages too', () => {
      renderWithRoot(
        <DataTable
          showRowNumbers
          data={ROWS.slice(0, 2)}
          columns={COLUMNS}
          paginationMode="server"
          page={3}
          pageSize={10}
          total={100}
        />,
      );

      // The server handed us page 3 of 10, so these are rows 21 and 22 — the
      // page and its size are just as known here as in client mode.
      expect(
        Array.from(
          grid().querySelectorAll('tbody [data-kind="row-number"]'),
        ).map((cell) => cell.textContent?.trim()),
      ).toEqual(['21', '22']);
    });

    it('stay continuous across pages', async () => {
      renderWithRoot(
        <DataTable
          showRowNumbers
          data={ROWS}
          columns={COLUMNS}
          defaultPageSize={2}
          autoHidePagination={false}
        />,
      );

      await userEvent.click(screen.getByRole('button', { name: 'Page 2' }));

      // Row 3 is row 3, not row 1 of page two.
      await waitFor(() =>
        expect(
          Array.from(
            grid().querySelectorAll('tbody [data-kind="row-number"]'),
          ).map((cell) => cell.textContent?.trim()),
        ).toEqual(['3', '4']),
      );
    });
  });

  it('paginates like ItemTable', async () => {
    renderWithRoot(
      <DataTable
        data={ROWS}
        columns={COLUMNS}
        defaultPageSize={2}
        autoHidePagination={false}
      />,
    );

    expect(bodyRows()).toHaveLength(2);

    await userEvent.click(screen.getByRole('button', { name: 'Page 2' }));

    await waitFor(() => expect(cellText('region')[0]).toBe('eu-west-1'));
  });

  describe('cell selection', () => {
    const cell = (rowIndex: number, key: string) =>
      Array.from(grid().querySelectorAll(`tbody tr[data-element="Row"]`))[
        rowIndex
      ].querySelector<HTMLElement>(`[data-key="${key}"]`)!;
    const selected = () =>
      Array.from(grid().querySelectorAll('[data-cell-selected]')).map(
        (el) => el.getAttribute('data-key') + '@' + el.textContent?.trim(),
      );

    it('selects the pressed cell', async () => {
      renderWithRoot(<DataTable data={ROWS} columns={COLUMNS} />);

      await userEvent.pointer({
        target: cell(1, 'orders'),
        keys: '[MouseLeft]',
      });

      expect(selected()).toEqual(['orders@10']);
    });

    describe('on touch', () => {
      const TOUCH = {
        pointerType: 'touch',
        pointerId: 2,
        isPrimary: true,
        button: 0,
        width: 10,
        height: 10,
        pressure: 0.5,
      };

      it('selects a cell on the tap', () => {
        renderWithRoot(<DataTable data={ROWS} columns={COLUMNS} />);

        fireEvent.pointerDown(cell(1, 'orders'), TOUCH);
        // Not yet: the touch may still turn into a scroll.
        expect(selected()).toEqual([]);

        fireEvent.pointerUp(cell(1, 'orders'), TOUCH);
        fireEvent.click(cell(1, 'orders'));

        expect(selected()).toEqual(['orders@10']);
      });

      it('grows the range on a tap with Shift held, as on a click', () => {
        renderWithRoot(<DataTable data={ROWS} columns={COLUMNS} />);

        fireEvent.pointerDown(cell(0, 'region'), TOUCH);
        fireEvent.click(cell(0, 'region'));
        fireEvent.pointerDown(cell(1, 'orders'), { ...TOUCH, shiftKey: true });
        fireEvent.click(cell(1, 'orders'), { shiftKey: true });

        expect(selected()).toHaveLength(4);
      });

      it('keeps selecting on a tap when a cell has an onClick of its own', () => {
        const onClick = vi.fn();

        renderWithRoot(
          <DataTable
            data={ROWS}
            columns={COLUMNS.map((column) => ({
              ...column,
              cellProps: () => ({ onClick }),
            }))}
          />,
        );

        fireEvent.pointerDown(cell(1, 'orders'), TOUCH);
        fireEvent.click(cell(1, 'orders'));

        expect(selected()).toEqual(['orders@10']);
        expect(onClick).toHaveBeenCalledTimes(1);
      });

      it('selects nothing when the touch turns into a scroll', () => {
        renderWithRoot(<DataTable data={ROWS} columns={COLUMNS} />);

        fireEvent.pointerDown(cell(1, 'orders'), TOUCH);
        // The browser takes the touch for the scroll: no click follows.
        fireEvent.pointerCancel(cell(1, 'orders'), TOUCH);
        // A click from elsewhere, such as a script's, selects nothing either.
        fireEvent.click(cell(1, 'orders'));

        expect(selected()).toEqual([]);
      });
    });

    it('keeps the range on Ctrl+click on a Mac, as on a right-click', async () => {
      const platform = vi
        .spyOn(navigator, 'platform', 'get')
        .mockReturnValue('MacIntel');
      const user = userEvent.setup();

      try {
        renderWithRoot(<DataTable data={ROWS} columns={COLUMNS} />);

        await user.pointer({ target: cell(0, 'region'), keys: '[MouseLeft]' });
        await user.keyboard('{Shift>}');
        await user.pointer({ target: cell(1, 'orders'), keys: '[MouseLeft]' });
        await user.keyboard('{/Shift}');
        await waitFor(() => expect(selected()).toHaveLength(4));

        fireEvent.pointerDown(cell(0, 'orders'), {
          button: 0,
          ctrlKey: true,
          pointerType: 'mouse',
        });

        expect(selected()).toHaveLength(4);
      } finally {
        platform.mockRestore();
      }
    });

    it('grows a rectangle on shift-click', async () => {
      const user = userEvent.setup();

      renderWithRoot(<DataTable data={ROWS} columns={COLUMNS} />);

      await user.pointer({ target: cell(0, 'region'), keys: '[MouseLeft]' });
      await user.keyboard('{Shift>}');
      await user.pointer({ target: cell(1, 'orders'), keys: '[MouseLeft]' });
      await user.keyboard('{/Shift}');

      // Both columns of both rows — the block between the two corners, not the
      // two cells that were clicked.
      await waitFor(() =>
        expect(selected()).toEqual([
          'region@eu-west-1',
          'orders@30',
          'region@us-east-1',
          'orders@10',
        ]),
      );
    });

    it('reaches a pinned total on shift-click', async () => {
      const user = userEvent.setup();
      const TOTAL: Row = { id: 'total', region: 'Total', orders: 100 };

      renderWithRoot(
        <DataTable data={ROWS} columns={COLUMNS} pinnedBottomRows={[TOTAL]} />,
      );

      const total = grid().querySelector<HTMLElement>(
        'tr[data-pinned="bottom"] [data-key="orders"]',
      )!;

      await user.pointer({ target: cell(0, 'orders'), keys: '[MouseLeft]' });
      await user.keyboard('{Shift>}');
      await user.pointer({ target: total, keys: '[MouseLeft]' });
      await user.keyboard('{/Shift}');

      // A total is a figure like any other. Selecting the column it sums and
      // then having to copy it separately is the wrong trade.
      await waitFor(() =>
        expect(
          grid().querySelectorAll('tr[data-pinned] [data-cell-selected]'),
        ).toHaveLength(1),
      );
      expect(selected()).toEqual([
        'orders@30',
        'orders@10',
        'orders@20',
        'orders@40',
        'orders@100',
      ]);
    });

    it('makes a vetoed cell inert', async () => {
      const user = userEvent.setup();
      const TOTAL: Row = { id: 'total', region: 'Total', orders: 100 };

      renderWithRoot(
        <DataTable
          data={ROWS}
          columns={COLUMNS}
          pinnedBottomRows={[TOTAL]}
          isCellSelectable={({ section, columnKey }) =>
            !(section === 'pinnedBottom' && columnKey === 'region')
          }
        />,
      );

      const label = grid().querySelector<HTMLElement>(
        'tr[data-pinned="bottom"] [data-key="region"]',
      )!;

      await user.pointer({ target: cell(1, 'region'), keys: '[MouseLeft]' });
      expect(selected()).toEqual(['region@us-east-1']);

      // Pressing it neither selects it nor disturbs the standing selection.
      await user.pointer({ target: label, keys: '[MouseLeft]' });
      expect(selected()).toEqual(['region@us-east-1']);

      // Nor can a range be extended onto it.
      await user.keyboard('{Shift>}');
      await user.pointer({ target: label, keys: '[MouseLeft]' });
      await user.keyboard('{/Shift}');
      expect(selected()).toEqual(['region@us-east-1']);
    });

    it('skips a vetoed cell inside the block but keeps its shape', async () => {
      const user = userEvent.setup();
      const TOTAL: Row = { id: 'total', region: 'Total', orders: 100 };

      renderWithRoot(
        <DataTable
          data={ROWS}
          columns={COLUMNS}
          pinnedBottomRows={[TOTAL]}
          isCellSelectable={({ section, columnKey }) =>
            !(section === 'pinnedBottom' && columnKey === 'region')
          }
        />,
      );

      const totalOrders = grid().querySelector<HTMLElement>(
        'tr[data-pinned="bottom"] [data-key="orders"]',
      )!;

      await user.pointer({ target: cell(3, 'region'), keys: '[MouseLeft]' });
      await user.keyboard('{Shift>}');
      await user.pointer({ target: totalOrders, keys: '[MouseLeft]' });
      await user.keyboard('{/Shift}');

      // The block spans both columns of both rows; the vetoed label is the one
      // cell inside it that stays dark.
      await waitFor(() =>
        expect(selected()).toEqual([
          'region@us-east-1',
          'orders@40',
          'orders@100',
        ]),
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
        totalOrders.dispatchEvent(event);
      });

      // An empty field rather than a missing one, so the paste is still a grid.
      expect(written['text/plain']).toBe('us-east-1\t40\n\t100');
    });

    it('tells the two pinned edges apart when they are the same record', async () => {
      const user = userEvent.setup();
      const TOTAL: Row = { id: 'total', region: 'Total', orders: 100 };

      renderWithRoot(
        <DataTable
          data={ROWS}
          columns={COLUMNS}
          pinnedTopRows={[TOTAL]}
          pinnedBottomRows={[TOTAL]}
        />,
      );

      const bottom = grid().querySelector<HTMLElement>(
        'tr[data-pinned="bottom"] [data-key="orders"]',
      )!;

      await user.pointer({ target: bottom, keys: '[MouseLeft]' });

      // Pinning the same record at both edges is ordinary — one `TOTALS` array
      // used twice. With a flat key space both rows answered to `total`, so
      // `indexOf` found the top one and the selection landed on the wrong row,
      // or on both.
      await waitFor(() =>
        expect(
          grid().querySelectorAll(
            'tr[data-pinned="bottom"] [data-cell-selected]',
          ),
        ).toHaveLength(1),
      );
      expect(
        grid().querySelectorAll('tr[data-pinned="top"] [data-cell-selected]'),
      ).toHaveLength(0);
    });

    it('keeps the HTML flavour intact when a value contains a tab', async () => {
      const user = userEvent.setup();
      const rows: Row[] = [{ id: 'r0', region: 'a\tb', orders: 1 }];

      renderWithRoot(<DataTable data={rows} columns={COLUMNS} />);

      const cell = grid().querySelector<HTMLElement>(
        'tbody [data-key="region"]',
      )!;

      await user.pointer({ target: cell, keys: '[MouseLeft]' });
      await user.keyboard('{Shift>}');
      await user.pointer({
        target: grid().querySelector<HTMLElement>('tbody [data-key="orders"]')!,
        keys: '[MouseLeft]',
      });
      await user.keyboard('{/Shift}');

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
        cell.dispatchEvent(event);
      });

      // The TSV has to quote it, or the paste gains a column.
      expect(written['text/plain']).toBe('"a\tb"\t1');
      // The HTML must still be two cells — it used to be built by splitting
      // that quoted TSV back apart on tabs, which tore this one in half.
      expect(written['text/html']).toBe(
        '<table><tr><td>a\tb</td><td>1</td></tr></table>',
      );
    });

    it('clears on Escape', async () => {
      const user = userEvent.setup();

      renderWithRoot(<DataTable data={ROWS} columns={COLUMNS} />);

      await user.pointer({ target: cell(1, 'orders'), keys: '[MouseLeft]' });
      expect(selected()).toHaveLength(1);

      // The press moves focus to the scroller, which is where the range's
      // shortcuts are handled — a `<td>` cannot hold focus itself.
      await user.keyboard('{Escape}');

      await waitFor(() => expect(selected()).toHaveLength(0));
    });

    it('is off when asked', async () => {
      renderWithRoot(
        <DataTable data={ROWS} columns={COLUMNS} cellSelectionMode="none" />,
      );

      await userEvent.pointer({
        target: cell(1, 'orders'),
        keys: '[MouseLeft]',
      });

      expect(selected()).toHaveLength(0);
    });

    it('copies the range as TSV', async () => {
      const user = userEvent.setup();

      renderWithRoot(<DataTable data={ROWS} columns={COLUMNS} />);

      await user.pointer({ target: cell(0, 'region'), keys: '[MouseLeft]' });
      await user.keyboard('{Shift>}');
      await user.pointer({ target: cell(1, 'orders'), keys: '[MouseLeft]' });
      await user.keyboard('{/Shift}');

      const written: Record<string, string> = {};
      const event = new Event('copy', { bubbles: true, cancelable: true });

      Object.defineProperty(event, 'clipboardData', {
        value: {
          setData: (type: string, value: string) => {
            written[type] = value;
          },
        },
      });
      await act(async () => {
        cell(0, 'region').dispatchEvent(event);
      });

      // Rows by newline, cells by tab — what a spreadsheet pastes as a grid.
      expect(written['text/plain']).toBe('eu-west-1\t30\nus-east-1\t10');
      expect(written['text/html']).toContain('<td>eu-west-1</td>');

      // Nothing on screen changes when a copy succeeds, so the count is the
      // only confirmation the right block went.
      expect(
        await screen.findByText('Copied to clipboard'),
      ).toBeInTheDocument();
      expect(await screen.findByText('4 cells copied')).toBeInTheDocument();
    });
  });

  it('numbers rows for assistive tech across the whole result', () => {
    const TOTAL: Row = { id: 'total', region: 'Total', orders: 100 };

    renderWithRoot(
      <DataTable
        data={ROWS.slice(0, 2)}
        columns={COLUMNS}
        pinnedTopRows={[TOTAL]}
        pinnedBottomRows={[TOTAL]}
        paginationMode="server"
        page={3}
        pageSize={10}
        total={100}
      />,
    );

    // 1 header + 1 pinned top + 100 body + 1 pinned bottom.
    expect(grid()).toHaveAttribute('aria-rowcount', '103');

    const indexOf = (selector: string) =>
      grid().querySelector(selector)?.getAttribute('aria-rowindex');

    // Header 1, pinned top 2, body starts after the 20 rows of pages 1–2, and
    // the pinned bottom sits past the whole body — not past this page.
    expect(indexOf('thead tr')).toBe('1');
    expect(indexOf('tr[data-pinned="top"]')).toBe('2');
    expect(indexOf('tbody tr:not([data-pinned])')).toBe('23');
    expect(indexOf('tr[data-pinned="bottom"]')).toBe('103');
  });

  it('names the section a cell was rendered in', () => {
    const TOTAL: Row = { id: 'total', region: 'Total', orders: 100 };
    const seen = new Map<string, string>();

    renderWithRoot(
      <DataTable
        data={ROWS.slice(0, 1)}
        columns={[
          {
            key: 'orders',
            title: 'Orders',
            render: (value, row, _i, ctx) => {
              // Keyed, not appended: `render` runs more than once per cell.
              seen.set(String(row.id) + ':' + ctx.section, ctx.section);

              return String(value);
            },
          },
        ]}
        pinnedTopRows={[TOTAL]}
        pinnedBottomRows={[TOTAL]}
      />,
    );

    // A `render` / `cellStyles` callback has to be able to tell a total from a
    // row of data.
    expect(new Set(seen.values())).toEqual(
      new Set(['pinnedTop', 'body', 'pinnedBottom']),
    );
  });

  it('adds resize handles by default', () => {
    renderWithRoot(<DataTable data={ROWS} columns={COLUMNS} />);

    // Unlike `ItemTable`, where resizing is opt-in: a result grid is the case
    // it exists for.
    expect(
      grid().querySelectorAll('[data-element="Resizer"]').length,
    ).toBeGreaterThan(0);
  });

  it('disables virtualization in auto-height mode', () => {
    const rows = Array.from({ length: 60 }, (_, index) => ({
      id: `row-${index}`,
      region: `region-${index}`,
      orders: index,
    }));
    const { rerender } = renderWithRoot(
      <DataTable
        data={rows}
        columns={COLUMNS}
        paginationMode="off"
        isVirtualized
      />,
    );

    expect(bodyRows().every((row) => row.hasAttribute('data-index'))).toBe(
      true,
    );

    rerender(
      <DataTable
        data={rows}
        columns={COLUMNS}
        paginationMode="off"
        isVirtualized
        isAutoHeight
      />,
    );

    expect(bodyRows()).toHaveLength(60);
    expect(bodyRows().some((row) => row.hasAttribute('data-index'))).toBe(
      false,
    );
  });
});

describe('DataTable rowSize', () => {
  /** The effective row-height token, after the state maps have been resolved. */
  const rowHeight = () =>
    getComputedStyle(grid()).getPropertyValue('--row-height').trim();
  const headerHeight = () =>
    getComputedStyle(grid()).getPropertyValue('--header-height').trim();

  it('leaves the height to `size` when unset', () => {
    renderWithRoot(<DataTable data={ROWS} columns={COLUMNS} />);

    // `size` defaults to `small`, whose row step is `$size-md` — 32px. `rowSize`
    // is a named override, not a new default, so an unset one changes nothing.
    expect(rowHeight()).toBe('var(--size-md)');
  });

  it.each([
    ['small', 'sm'],
    ['medium', 'md'],
    ['large', 'lg'],
  ] as const)('maps %s onto $size-%s', (rowSize, step) => {
    renderWithRoot(
      <DataTable data={ROWS} columns={COLUMNS} rowSize={rowSize} />,
    );

    // The token rather than a literal, so the height follows the size scale
    // instead of freezing today's pixel value.
    expect(rowHeight()).toBe(`var(--size-${step})`);
  });

  it('overrides the height `size` would have given', () => {
    renderWithRoot(
      <DataTable data={ROWS} columns={COLUMNS} size="large" rowSize="medium" />,
    );

    // `size="large"` alone is `$size-xl`; `rowSize` has to win, or the prop is
    // decorative on any table that also sets `size`.
    expect(rowHeight()).toBe('var(--size-md)');
  });

  it('lets an exact rowHeight win over the named step', () => {
    renderWithRoot(
      <DataTable
        data={ROWS}
        columns={COLUMNS}
        rowSize="small"
        rowHeight={52}
      />,
    );

    expect(rowHeight()).toBe('52px');
  });

  it('moves the rows without moving the header', () => {
    const { unmount } = renderWithRoot(
      <DataTable data={ROWS} columns={COLUMNS} />,
    );
    const before = headerHeight();

    unmount();
    renderWithRoot(<DataTable data={ROWS} columns={COLUMNS} rowSize="large" />);

    // The header answers to `size`, which is the whole reason `rowSize` exists
    // as its own prop rather than being folded into it.
    expect(rowHeight()).toBe('var(--size-lg)');
    expect(headerHeight()).toBe(before);
  });
});

describe('DataTable sort indicator', () => {
  const SORTABLE = COLUMNS.map((column) => ({ ...column, isSortable: true }));
  const glyph = () => {
    const svg = grid().querySelector(
      'thead [data-key="region"] [data-element="SortIndicator"] svg',
    );

    return svg?.getAttribute('class')?.match(/tabler-icon-[\w-]+/)?.[0] ?? null;
  };

  it.each([
    [null, 'tabler-icon-arrow-up'],
    ['asc', 'tabler-icon-arrow-up'],
    ['desc', 'tabler-icon-arrow-down'],
  ] as const)('renders %s as %s', (direction, expected) => {
    renderWithRoot(
      <DataTable
        data={ROWS}
        columns={SORTABLE}
        sorts={direction ? [{ columnKey: 'region', direction }] : []}
      />,
    );

    // The real down glyph for `desc`, not the up one flipped with `scale`. An
    // asymmetric icon would come out subtly wrong under a flip, and the unsorted
    // hint shows UP because that is what the first press gives.
    expect(glyph()).toBe(expected);
  });
});

// jsdom has no layout, so a cell counts as in view once it is mounted, as in a
// consumer's own tests. The scrolling is in the cell navigation browser spec.
describe('DataTable scrollToCell', () => {
  const MANY: Row[] = Array.from({ length: 30 }, (_, index) => ({
    id: `r${index}`,
    region: 'eu-west-1',
    orders: 100 - index,
  }));
  const apiRef = createRef<CubeDataTableApi>();

  /** Starts a call, lets its renders land, and gives what it says. */
  async function scrollTo(rowKey: string | number, columnKey: string) {
    let call: Promise<boolean>;

    act(() => {
      call = apiRef.current!.scrollToCell(rowKey, columnKey);
    });

    return call!;
  }

  const renderTable = (props: Partial<CubeDataTableProps<Row>> = {}) =>
    renderWithRoot(
      <DataTable apiRef={apiRef} data={MANY} columns={COLUMNS} {...props} />,
    );

  it('finds a cell on the page, a pinned one included', async () => {
    renderTable({
      columns: [{ ...COLUMNS[0], pin: 'start' }, COLUMNS[1]],
      pinnedBottomRows: [{ id: 'total', region: 'Total', orders: 1 }],
    });

    expect(await scrollTo('r20', 'orders')).toBe(true);
    expect(await scrollTo('pinnedBottom:total', 'orders')).toBe(true);
    expect(await scrollTo('total', 'orders')).toBe(false);
  });

  it('turns to the row’s page after the table’s own sorting', async () => {
    const onPageChange = vi.fn();

    renderTable({
      pageSize: 10,
      defaultSorts: [{ columnKey: 'orders', direction: 'asc' }],
      onPageChange,
    });

    // Ascending orders run from r29 down to r0.
    expect(await scrollTo('r5', 'orders')).toBe(true);
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(3);
    expect(cellText('orders')).toContain('95');
  });

  it('looks a row up by its index on the page, as it is keyed', async () => {
    renderTable({
      pageSize: 10,
      getRowKey: (row, index) => `${row.orders}-${index}`,
    });

    expect(await scrollTo('75-5', 'orders')).toBe(true);
    expect(cellText('orders')).toContain('75');
  });

  it.each<[string, Partial<CubeDataTableProps<Row>>, string, string]>([
    ['a row that is not in the data', {}, 'r99', 'orders'],
    ['a column that is not in the table', {}, 'r1', 'missing'],
    [
      'a hidden column',
      { columns: [COLUMNS[0], { ...COLUMNS[1], isHidden: true }] },
      'r1',
      'orders',
    ],
    [
      'the row-number column',
      { showRowNumbers: true },
      'r1',
      '__cube-row-number__',
    ],
    [
      'a row on another server page',
      { paginationMode: 'server', total: 90, pageSize: 30 },
      'r40',
      'orders',
    ],
    ['rows an error replaces', { error: 'Failed' }, 'r1', 'orders'],
    [
      'rows a skeleton replaces',
      { isLoading: true, loadingIndicator: 'skeleton', pageSize: 10 },
      'r20',
      'orders',
    ],
  ])('says no for %s, and asks for nothing', async (_, props, key, column) => {
    const onPageChange = vi.fn();

    renderTable({ onPageChange, ...props });

    expect(await scrollTo(key, column)).toBe(false);
    expect(onPageChange).not.toHaveBeenCalled();
  });

  it('finds a tree row only under expanded parents', async () => {
    const children = new Map([
      ['r25', [{ id: 'child', region: 'eu', orders: 1 }]],
      ['child', [{ id: 'grandchild', region: 'eu', orders: 2 }]],
    ]);
    const onExpand = vi.fn();

    renderTable({
      pageSize: 10,
      getRowChildren: (row) => children.get(row.id),
      defaultExpandedKeys: ['r25'],
      onExpand,
    });

    expect(await scrollTo('grandchild', 'orders')).toBe(false);
    expect(screen.getByText('100')).toBeInTheDocument();
    expect(await scrollTo('child', 'orders')).toBe(true);
    expect(screen.getByText('75')).toBeInTheDocument();
    expect(onExpand).not.toHaveBeenCalled();
  });

  it('keeps one object while mounted and leaves `ref` the root', () => {
    const ref = createRef<HTMLDivElement>();
    const table = (
      <DataTable ref={ref} apiRef={apiRef} data={MANY} columns={COLUMNS} />
    );
    const { rerender, unmount } = renderWithRoot(table);
    const api = apiRef.current;

    rerender(
      <DataTable ref={ref} apiRef={apiRef} data={ROWS} columns={COLUMNS} />,
    );
    expect(apiRef.current).toBe(api);
    expect(ref.current).toHaveAttribute('data-qa', 'DataTable');

    unmount();
    expect(apiRef.current).toBeNull();
  });
});
