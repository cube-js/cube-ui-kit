import { useVirtualizer } from '@tanstack/react-virtual';
import { StrictMode, useState } from 'react';

import {
  act,
  fireEvent,
  renderWithRoot,
  screen,
  userEvent,
  waitFor,
} from '../../test';
import { startScreenReader } from '../../test/screen-reader';
import { Menu } from '../Menu';

import { DataTable } from './DataTable';

import type { Key } from '@react-types/shared';
import type { CubeTableCellMenuContext } from '../TableBase/types';
import type { CubeDataTableColumn, CubeDataTableProps } from './types';

interface Row {
  id: string;
  region: string;
  orders: number;
  revenue: number;
}

const COLUMNS: CubeDataTableColumn<Row>[] = [
  { key: 'region', title: 'Region', isSortable: true },
  { key: 'orders', title: 'Orders', dataType: 'number' },
  { key: 'revenue', title: 'Revenue', dataType: 'number' },
];

const ROWS: Row[] = [
  { id: 'r0', region: 'eu-west-1', orders: 30, revenue: 300 },
  { id: 'r1', region: 'us-east-1', orders: 10, revenue: 100 },
  { id: 'r2', region: 'eu-west-2', orders: 20, revenue: 200 },
];

// A real secondary click: a menu key's echo `contextmenu` carries button 0.
const RIGHT = { button: 2 };

const TOTAL: Row = { id: 'total', region: 'Total', orders: 60, revenue: 600 };

const grid = () => screen.getByRole('grid');
const bodyRows = () =>
  Array.from(
    grid().querySelectorAll<HTMLElement>(
      'tbody tr[data-element="Row"]:not([data-pinned])',
    ),
  );
const cell = (rowIndex: number, key: string) =>
  bodyRows()[rowIndex].querySelector<HTMLElement>(`[data-key="${key}"]`)!;
const header = (key: string) =>
  grid().querySelector<HTMLElement>(`thead [data-key="${key}"]`)!;
const selected = () =>
  Array.from(grid().querySelectorAll('[data-cell-selected]')).map(
    (el) => el.getAttribute('data-key') + '@' + el.textContent?.trim(),
  );
const tabStops = () =>
  Array.from(grid().querySelectorAll<HTMLElement>('[tabindex="0"]')).filter(
    (el) => el.matches('td, th'),
  );

function renderTable(props: Partial<CubeDataTableProps<Row>> = {}) {
  return renderWithRoot(
    <DataTable
      data={ROWS}
      columns={COLUMNS}
      getRowKey={(row) => row.id}
      {...props}
    />,
  );
}

describe('DataTable cell navigation', () => {
  it('gives the grid one tab stop, on the first body cell', () => {
    renderTable();

    expect(tabStops()).toEqual([cell(0, 'region')]);
    // A sortable header joins the roving model instead of keeping its own.
    expect(header('region')).toHaveAttribute('tabindex', '-1');
  });

  it('enters on Tab and moves with the arrows, the selection following', async () => {
    renderTable();

    await userEvent.tab();
    expect(cell(0, 'region')).toHaveFocus();

    await userEvent.keyboard('{ArrowDown}');
    expect(cell(1, 'region')).toHaveFocus();
    expect(selected()).toEqual(['region@us-east-1']);

    await userEvent.keyboard('{ArrowRight}');
    expect(cell(1, 'orders')).toHaveFocus();
    expect(selected()).toEqual(['orders@10']);
    // The tab stop moved with it.
    expect(tabStops()).toEqual([cell(1, 'orders')]);

    await userEvent.keyboard('{ArrowLeft}{ArrowUp}');
    expect(cell(0, 'region')).toHaveFocus();
  });

  it('stops at the edges', async () => {
    renderTable({ isHeaderHidden: true });

    await userEvent.tab();
    await userEvent.keyboard('{ArrowLeft}{ArrowUp}');
    expect(cell(0, 'region')).toHaveFocus();

    await userEvent.keyboard('{End}{ArrowRight}');
    expect(cell(0, 'revenue')).toHaveFocus();
  });

  it('goes to the row ends with Home and End, and the grid ends with Ctrl', async () => {
    renderTable();

    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}{End}');
    expect(cell(1, 'revenue')).toHaveFocus();

    await userEvent.keyboard('{Home}');
    expect(cell(1, 'region')).toHaveFocus();

    await userEvent.keyboard('{Control>}{End}{/Control}');
    expect(cell(2, 'revenue')).toHaveFocus();

    await userEvent.keyboard('{Control>}{Home}{/Control}');
    expect(cell(0, 'region')).toHaveFocus();
  });

  it('copies a range built from the keyboard', async () => {
    renderTable();

    await userEvent.tab();
    await userEvent.keyboard('{Shift>}{ArrowDown}{ArrowRight}{/Shift}');

    const written: Record<string, string> = {};
    const event = new Event('copy', { bubbles: true, cancelable: true });

    Object.defineProperty(event, 'clipboardData', {
      value: {
        setData: (type: string, value: string) => {
          written[type] = value;
        },
      },
    });
    // The event the browser fires for Cmd/Ctrl+C, at the focused cell.
    act(() => {
      document.activeElement!.dispatchEvent(event);
    });

    expect(written['text/plain']).toBe('eu-west-1\t30\nus-east-1\t10');
  });

  it('extends the range with Shift in range mode', async () => {
    renderTable();

    await userEvent.tab();
    await userEvent.keyboard('{Shift>}{ArrowDown}{ArrowRight}{/Shift}');

    expect(cell(1, 'orders')).toHaveFocus();
    expect(selected()).toEqual([
      'region@eu-west-1',
      'orders@30',
      'region@us-east-1',
      'orders@10',
    ]);

    // Escape still clears it, and focus stays on the cell.
    await userEvent.keyboard('{Escape}');
    expect(selected()).toEqual([]);
    expect(cell(1, 'orders')).toHaveFocus();
  });

  it.each([
    [
      'a drag',
      async (user: ReturnType<typeof userEvent.setup>) => {
        await user.pointer([
          { keys: '[MouseLeft>]', target: cell(0, 'region') },
          { target: cell(1, 'orders') },
          { keys: '[/MouseLeft]' },
        ]);
      },
    ],
    [
      'a Shift-click',
      async (user: ReturnType<typeof userEvent.setup>) => {
        await user.pointer({ target: cell(0, 'region'), keys: '[MouseLeft]' });
        await user.keyboard('{Shift>}');
        await user.pointer({ target: cell(1, 'orders'), keys: '[MouseLeft]' });
        await user.keyboard('{/Shift}');
      },
    ],
  ])('grows a range built by %s from its far corner', async (_, build) => {
    const user = userEvent.setup();

    renderTable();
    await build(user);

    expect(selected()).toHaveLength(4);
    // Focus is the far corner, so Shift and an arrow move that corner.
    expect(cell(1, 'orders')).toHaveFocus();

    await user.keyboard('{Shift>}{ArrowRight}{/Shift}');
    expect(cell(1, 'revenue')).toHaveFocus();
    expect(selected()).toHaveLength(6);
  });

  it('moves one cell at a time with Shift in cell mode', async () => {
    renderTable({ cellSelectionMode: 'cell' });

    await userEvent.tab();
    await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');

    expect(cell(1, 'region')).toHaveFocus();
    expect(selected()).toEqual(['region@us-east-1']);
  });

  it('reaches the header row with Arrow Up and keeps its sort', async () => {
    const onSortsChange = vi.fn();

    renderTable({ onSortsChange });

    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}{ArrowUp}{ArrowUp}');
    expect(header('region')).toHaveFocus();
    expect(tabStops()).toEqual([header('region')]);
    // A header is not data: the range stays where it was.
    expect(selected()).toEqual(['region@eu-west-1']);

    await userEvent.keyboard('{Enter}');
    expect(onSortsChange).toHaveBeenCalled();

    await userEvent.keyboard('{ArrowRight}{ArrowDown}');
    expect(cell(0, 'orders')).toHaveFocus();
  });

  it('moves through pinned rows in display order', async () => {
    renderTable({ pinnedBottomRows: [TOTAL] });

    await userEvent.tab();
    await userEvent.keyboard('{Control>}{End}{/Control}');

    const total = grid().querySelector<HTMLElement>(
      'tr[data-pinned="bottom"] [data-key="revenue"]',
    )!;

    expect(total).toHaveFocus();

    await userEvent.keyboard('{ArrowUp}');
    expect(cell(2, 'revenue')).toHaveFocus();
  });

  it('skips the row-number column', async () => {
    renderTable({ showRowNumbers: true });

    await userEvent.tab();
    expect(cell(0, 'region')).toHaveFocus();

    await userEvent.keyboard('{ArrowLeft}');
    expect(cell(0, 'region')).toHaveFocus();
  });

  it('focuses a vetoed cell without leaving a stale range behind it', async () => {
    renderTable({
      isCellSelectable: ({ columnKey }) => columnKey !== 'orders',
    });

    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');

    expect(cell(0, 'orders')).toHaveFocus();
    expect(selected()).toEqual([]);
  });

  it('enters at the last active cell after a press', async () => {
    renderTable();

    await userEvent.click(cell(2, 'orders'));
    expect(cell(2, 'orders')).toHaveFocus();
    expect(tabStops()).toEqual([cell(2, 'orders')]);

    await userEvent.keyboard('{ArrowUp}');
    expect(cell(1, 'orders')).toHaveFocus();
  });

  it('keeps the active cell while the skeleton stands in for the body', async () => {
    const table = (isLoading: boolean) => (
      <DataTable
        data={ROWS}
        columns={COLUMNS}
        getRowKey={(row) => row.id}
        isLoading={isLoading}
        loadingIndicator="skeleton"
      />
    );
    const { rerender } = renderWithRoot(table(false));

    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}{ArrowRight}');
    expect(cell(1, 'orders')).toHaveFocus();

    // A reload: focus parks on the grid, which holds the tab stop, and a key
    // pressed meanwhile moves nothing: no header cell takes over.
    rerender(table(true));
    await waitFor(() => expect(grid().parentElement).toHaveFocus());
    expect(tabStops()).toEqual([]);
    expect(grid().parentElement).toHaveAttribute('tabindex', '0');

    await userEvent.keyboard('{ArrowDown}');
    expect(grid().parentElement).toHaveFocus();

    // The place comes back with the rows.
    rerender(table(false));
    expect(tabStops()).toEqual([cell(1, 'orders')]);

    await userEvent.keyboard('{ArrowDown}');
    expect(cell(2, 'orders')).toHaveFocus();
  });

  it('follows the cell that took over from a removed one by identity', async () => {
    function Refreshed() {
      const [rows, setRows] = useState(() =>
        Array.from({ length: 8 }, (_, index) => ({
          ...ROWS[0],
          id: `r${index}`,
          orders: index,
        })),
      );

      return (
        <>
          <DataTable
            data={rows}
            columns={COLUMNS}
            getRowKey={(row) => row.id}
          />
          <button
            type="button"
            onClick={() =>
              setRows((all) => all.filter((row) => row.id !== 'r4'))
            }
          >
            Drop r4
          </button>
          <button
            type="button"
            onClick={() =>
              setRows((all) => [
                { ...ROWS[0], id: 'x1', orders: -1 },
                { ...ROWS[0], id: 'x2', orders: -2 },
                ...all,
              ])
            }
          >
            Add two
          </button>
        </>
      );
    }

    renderWithRoot(
      <StrictMode>
        <Refreshed />
      </StrictMode>,
    );

    await userEvent.tab();
    await userEvent.keyboard(
      '{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowRight}',
    );
    expect(cell(4, 'orders')).toHaveFocus();

    // Focus outside the grid while r4 goes: r5, now in its place, is the stop.
    await userEvent.click(screen.getByRole('button', { name: 'Drop r4' }));
    expect(tabStops()).toEqual([cell(4, 'orders')]);
    expect(cell(4, 'orders')).toHaveTextContent('5');

    // Rows added above move the stop with r5, not to the row at its index.
    await userEvent.click(screen.getByRole('button', { name: 'Add two' }));
    expect(tabStops()).toEqual([cell(6, 'orders')]);
    expect(cell(6, 'orders')).toHaveTextContent('5');
  });

  it('tells a screen reader which cells are selected', async () => {
    renderTable();

    const reader = await startScreenReader();

    await userEvent.tab();
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');

    await waitFor(async () =>
      expect(await reader.lastSpokenPhrase()).toBe(
        'gridcell, 30, column index 2, selected',
      ),
    );
    expect(grid()).toHaveAttribute('aria-multiselectable', 'true');
    expect(cell(1, 'orders')).toHaveAttribute('aria-selected', 'false');
  });

  it('is multiselectable only in range mode', () => {
    renderTable({ cellSelectionMode: 'cell' });

    expect(grid()).not.toHaveAttribute('aria-multiselectable');
    expect(cell(0, 'region')).toHaveAttribute('aria-selected', 'false');
  });

  it('says a cell is selectable in the render that turns selection on', () => {
    const { rerender } = renderTable({ cellSelectionMode: 'none' });

    expect(cell(0, 'orders')).not.toHaveAttribute('aria-selected');

    rerender(
      <DataTable
        data={ROWS}
        columns={COLUMNS}
        getRowKey={(row) => row.id}
        cellSelectionMode="range"
      />,
    );
    expect(cell(0, 'orders')).toHaveAttribute('aria-selected', 'false');
  });

  it('keeps Space from scrolling the grid, but not from a field in a cell', async () => {
    renderTable({
      columns: [
        {
          ...COLUMNS[0],
          render: (_value, row) => <input aria-label={`Edit ${row.id}`} />,
        },
        ...COLUMNS.slice(1),
      ],
    });

    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');

    expect(fireEvent.keyDown(cell(0, 'orders'), { key: ' ' })).toBe(false);
    expect(
      fireEvent.keyDown(screen.getByRole('textbox', { name: 'Edit r0' }), {
        key: ' ',
      }),
    ).toBe(true);
  });

  it('ignores arrows from a header outside the keyboard order', async () => {
    renderTable({ showRowNumbers: true });

    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    expect(selected()).toEqual(['region@us-east-1']);

    const rowNumbers = grid().querySelector<HTMLElement>(
      'thead [data-kind="row-number"]',
    )!;

    rowNumbers.focus();
    await userEvent.keyboard('{ArrowDown}');

    expect(rowNumbers).toHaveFocus();
    expect(selected()).toEqual(['region@us-east-1']);
  });

  it('changes nothing with cellSelectionMode="none"', async () => {
    renderTable({ cellSelectionMode: 'none' });

    expect(tabStops()).toEqual([header('region')]);
    expect(cell(0, 'region')).not.toHaveAttribute('tabindex');
  });

  it('leaves the keys of a control inside a cell to it', async () => {
    renderTable({
      columns: [
        {
          ...COLUMNS[0],
          render: (_value, row) => <input aria-label={`Edit ${row.id}`} />,
        },
        ...COLUMNS.slice(1),
      ],
    });

    const field = screen.getByRole('textbox', { name: 'Edit r0' });

    act(() => field.focus());
    await userEvent.keyboard('{ArrowDown}');

    expect(field).toHaveFocus();
  });
});

describe('DataTable cell menu', () => {
  const MENU_ITEMS = (
    <>
      <Menu.Item key="copy">Copy value</Menu.Item>
      <Menu.Item key="filter">Filter by value</Menu.Item>
    </>
  );

  function renderWithMenu(props: Partial<CubeDataTableProps<Row>> = {}) {
    const cellMenu = vi.fn((ctx: CubeTableCellMenuContext<Row>) =>
      ctx.columnKey === 'revenue' ? null : MENU_ITEMS,
    );
    const onCellMenuAction = vi.fn();

    const result = renderTable({ cellMenu, onCellMenuAction, ...props });

    return { ...result, cellMenu, onCellMenuAction };
  }

  const menuItem = (name: string) => screen.findByRole('menuitem', { name });

  it('opens on a right-click and reports the action with the cell', async () => {
    const { onCellMenuAction } = renderWithMenu();

    fireEvent.contextMenu(cell(1, 'orders'), RIGHT);
    await userEvent.click(await menuItem('Filter by value'));

    expect(onCellMenuAction).toHaveBeenCalledWith(
      'filter',
      expect.objectContaining({
        rowKey: 'r1',
        columnKey: 'orders',
        section: 'body',
        row: ROWS[1],
      }),
    );
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('selects the cell a right-click lands on outside the range', async () => {
    const { cellMenu } = renderWithMenu();

    fireEvent.contextMenu(cell(1, 'orders'), RIGHT);
    await menuItem('Copy value');

    expect(selected()).toEqual(['orders@10']);
    // One selected cell is the cell itself, not a range to act on.
    expect(cellMenu.mock.lastCall?.[0]).toMatchObject({ columnKey: 'orders' });
    expect(cellMenu.mock.lastCall?.[0].range).toBeUndefined();
  });

  it('keeps the range on a right-click inside it', async () => {
    const user = userEvent.setup();
    const { cellMenu } = renderWithMenu();

    // Shift-click grows the range to two rows and two columns.
    await user.pointer({ target: cell(1, 'orders'), keys: '[MouseLeft]' });
    await user.keyboard('{Shift>}');
    await user.pointer({ target: cell(0, 'region'), keys: '[MouseLeft]' });
    await user.keyboard('{/Shift}');

    fireEvent.contextMenu(cell(0, 'orders'), RIGHT);
    await menuItem('Copy value');

    expect(selected()).toHaveLength(4);
    expect(cellMenu).toHaveBeenLastCalledWith(
      expect.objectContaining({
        columnKey: 'orders',
        range: expect.objectContaining({
          fromColumnKey: 'orders',
          toColumnKey: 'region',
        }),
      }),
    );
  });

  it('opens on a click on the selected cell, not on the click that selects it', async () => {
    renderWithMenu();

    await userEvent.click(cell(1, 'orders'));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(selected()).toEqual(['orders@10']);

    await userEvent.click(cell(1, 'orders'));
    await menuItem('Copy value');
  });

  it('opens on Ctrl+click on a Mac and keeps the range', async () => {
    const platform = vi
      .spyOn(navigator, 'platform', 'get')
      .mockReturnValue('MacIntel');

    try {
      renderWithMenu();

      await userEvent.tab();
      await userEvent.keyboard('{Shift>}{ArrowDown}{ArrowRight}{/Shift}');
      expect(selected()).toHaveLength(4);

      // A Mac browser sends Ctrl+click as a primary press and a `contextmenu`.
      fireEvent.pointerDown(cell(0, 'orders'), {
        button: 0,
        ctrlKey: true,
        pointerType: 'mouse',
      });
      fireEvent.contextMenu(cell(0, 'orders'), { ctrlKey: true });

      await menuItem('Copy value');
      expect(selected()).toHaveLength(4);
    } finally {
      platform.mockRestore();
    }
  });

  it('opens with Shift+F10 and the Menu key on the focused cell', async () => {
    const { cellMenu } = renderWithMenu();

    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}{Shift>}{F10}{/Shift}');
    await menuItem('Copy value');
    expect(cellMenu.mock.lastCall?.[0]).toMatchObject({
      row: ROWS[1],
      rowKey: 'r1',
      rowIndex: 1,
      columnKey: 'region',
      section: 'body',
    });
    expect(cellMenu.mock.lastCall?.[0].range).toBeUndefined();

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(cell(1, 'region')).toHaveFocus();

    await userEvent.keyboard('{ContextMenu}');
    await menuItem('Copy value');
  });

  function RemovableTable({
    data: initial = ROWS,
    ...props
  }: Partial<CubeDataTableProps<Row>>) {
    const [data, setData] = useState(initial);

    return (
      <DataTable
        data={data}
        columns={COLUMNS}
        getRowKey={(row) => row.id}
        cellMenu={() => <Menu.Item key="exclude">Exclude row</Menu.Item>}
        onCellMenuAction={(_, { rowKey }) =>
          setData((rows) => rows.filter((row) => row.id !== rowKey))
        }
        {...props}
      />
    );
  }

  async function excludeFromKeyboard() {
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');
    const item = await menuItem('Exclude row');

    await waitFor(() => expect(item).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await waitFor(() =>
      expect(screen.queryByRole('menu')).not.toBeInTheDocument(),
    );
  }

  it('hands focus to the cell in its place when an action removes its row', async () => {
    renderWithRoot(<RemovableTable />);

    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}{ArrowRight}');
    await excludeFromKeyboard();

    // The next row moved up into the removed one's place, and keeps the column.
    await waitFor(() => expect(cell(1, 'orders')).toHaveFocus());
    expect(cell(1, 'orders')).toHaveTextContent('20');
    expect(tabStops()).toEqual([cell(1, 'orders')]);

    await userEvent.keyboard('{ArrowRight}');
    expect(cell(1, 'revenue')).toHaveFocus();
  });

  it('hands focus to the row now in its place after earlier rows went', async () => {
    function Refreshed() {
      const [rows, setRows] = useState(() =>
        Array.from({ length: 8 }, (_, index) => ({
          ...ROWS[0],
          id: `r${index}`,
          orders: index,
        })),
      );
      const remove = (key: Key) =>
        setRows((all) => all.filter((row) => row.id !== key));

      return (
        <>
          <button type="button" onClick={() => remove('r0')}>
            Refresh
          </button>
          <DataTable
            data={rows}
            columns={COLUMNS}
            getRowKey={(row) => row.id}
            cellMenu={() => <Menu.Item key="exclude">Exclude row</Menu.Item>}
            onCellMenuAction={(_, { rowKey }) => remove(rowKey)}
          />
        </>
      );
    }

    renderWithRoot(<Refreshed />);

    await userEvent.tab();
    await userEvent.tab();
    await userEvent.keyboard(
      '{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowRight}',
    );
    expect(cell(4, 'orders')).toHaveFocus();

    // A refresh removes a row above it, focus staying on the same cell.
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(cell(3, 'orders')).toHaveTextContent('4');
    expect(cell(3, 'orders')).toHaveFocus();

    await excludeFromKeyboard();

    // r5 moved up into r4's place: not r6, at the index r4 was focused at.
    await waitFor(() => expect(cell(3, 'orders')).toHaveFocus());
    expect(cell(3, 'orders')).toHaveTextContent('5');
  });

  it('parks focus on the grid when an action removes the last cell', async () => {
    renderWithRoot(<RemovableTable data={ROWS.slice(0, 1)} isHeaderHidden />);

    await userEvent.tab();
    await excludeFromKeyboard();

    // Its ring is paint, which the browser suite checks.
    await waitFor(() => expect(grid().parentElement).toHaveFocus());
  });

  it('moves between cells and opens the menu with selection off', async () => {
    const { cellMenu } = renderWithMenu({ cellSelectionMode: 'none' });

    // One roving tab stop, as with selection on.
    expect(tabStops()).toEqual([cell(0, 'region')]);

    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}{ArrowRight}');
    expect(cell(1, 'orders')).toHaveFocus();
    // Focus moves alone: nothing is selected or announced as selectable.
    expect(selected()).toEqual([]);
    expect(cell(1, 'orders')).not.toHaveAttribute('aria-selected');
    expect(grid()).not.toHaveAttribute('aria-multiselectable');

    await userEvent.keyboard('{Shift>}{F10}{/Shift}');
    await menuItem('Copy value');
    expect(cellMenu.mock.lastCall?.[0]).toMatchObject({
      rowKey: 'r1',
      columnKey: 'orders',
    });
  });

  it('opens nothing for a cell whose menu is null', async () => {
    renderWithMenu();

    const event = fireEvent.contextMenu(cell(0, 'revenue'), RIGHT);

    // Not prevented: the browser's own menu shows instead.
    expect(event).toBe(true);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('leaves a link in a cell to the browser', () => {
    renderWithMenu({
      columns: [
        {
          ...COLUMNS[0],
          render: (_value, row) => (
            <a href={`/regions/${row.id}`}>{row.region}</a>
          ),
        },
        ...COLUMNS.slice(1),
      ],
    });

    const event = fireEvent.contextMenu(
      screen.getByRole('link', { name: 'eu-west-1' }),
      RIGHT,
    );

    expect(event).toBe(true);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('marks body cells as long-press menu targets only with a cell menu', () => {
    const { unmount } = renderWithMenu();

    expect(cell(0, 'region')).toHaveAttribute('data-context-menu');
    unmount();

    renderTable();
    expect(cell(0, 'region')).not.toHaveAttribute('data-context-menu');
  });
});

describe('DataTable cell navigation over full-width rows', () => {
  // Groups of two data rows, each under a full-width row: g0, r1, r2, g3, …
  const GROUPED: Row[] = Array.from({ length: 30 }, (_, index) =>
    index % 3 === 0
      ? { id: `g${index}`, region: `Group ${index}`, orders: 0, revenue: 0 }
      : {
          id: `r${index}`,
          region: `region-${index}`,
          orders: index,
          revenue: index * 10,
        },
  );

  const isGroup = ({ row }: { row: Row }) => row.id.startsWith('g');
  const cellOf = (rowKey: string, key: string) =>
    grid().querySelector<HTMLElement>(
      `tbody tr[data-key="${rowKey}"] [data-key="${key}"]`,
    )!;
  const groupCell = (rowKey: string) =>
    grid().querySelector<HTMLElement>(
      `tbody tr[data-key="${rowKey}"] [data-full-width]`,
    )!;

  const defaultVirtualizer = vi.mocked(useVirtualizer).getMockImplementation();
  let windowStart = 0;
  let getOffsetForIndex: ReturnType<typeof vi.fn>;

  // A window of ten rows from `windowStart`, as a real virtualizer renders
  // once the table has scrolled: a full-width row above shifts every data
  // row's place in the row order away from its virtual item.
  beforeEach(() => {
    windowStart = 0;
    getOffsetForIndex = vi.fn((index: number) => [index * 40, 'start']);

    vi.mocked(useVirtualizer).mockImplementation(
      ({ count = 0, getItemKey }: any) =>
        ({
          getVirtualItems: () =>
            Array.from(
              { length: Math.max(Math.min(count - windowStart, 10), 0) },
              (_, offset) => {
                const index = windowStart + offset;

                return {
                  index,
                  key: getItemKey(index),
                  start: index * 40,
                  size: 40,
                  end: (index + 1) * 40,
                };
              },
            ),
          getTotalSize: () => count * 40,
          getOffsetForIndex,
          scrollToOffset: vi.fn(),
          scrollToIndex: vi.fn(),
          measure: vi.fn(),
          measureElement: vi.fn(),
        }) as any,
    );
  });

  afterEach(() => {
    vi.mocked(useVirtualizer).mockImplementation(defaultVirtualizer!);
  });

  function renderGrouped(props: Partial<CubeDataTableProps<Row>> = {}) {
    return renderTable({
      data: GROUPED,
      isFullWidthRow: isGroup,
      isVirtualized: true,
      ...props,
    });
  }

  it('enters on Tab at a full-width first row, which selects nothing', async () => {
    renderGrouped();

    expect(tabStops()).toEqual([groupCell('g0')]);
    expect(groupCell('g3')).toHaveAttribute('tabindex', '-1');

    await userEvent.tab();
    expect(groupCell('g0')).toHaveFocus();
    expect(selected()).toEqual([]);

    // The spanning cell is one cell: across the row there is nowhere to go.
    await userEvent.keyboard('{ArrowRight}{End}{ArrowLeft}{Home}');
    expect(groupCell('g0')).toHaveFocus();

    await userEvent.keyboard('{ArrowDown}');
    expect(cellOf('r1', 'region')).toHaveFocus();
    expect(selected()).toEqual(['region@region-1']);
  });

  it('stands the scroller in for a full-width tab stop out of the window', async () => {
    // Scrolled one row: the full-width first row has left the window.
    windowStart = 1;
    renderGrouped();

    expect(tabStops()).toEqual([]);
    expect(grid().parentElement).toHaveAttribute('tabindex', '0');

    // Tab scrolls to it by its own virtual item.
    await userEvent.tab();
    expect(getOffsetForIndex).toHaveBeenLastCalledWith(0, 'auto');
  });

  it('stops on a full-width row with the arrows and Page, and keeps the column', async () => {
    windowStart = 20;
    renderGrouped();

    await userEvent.click(cellOf('r22', 'orders'));
    expect(tabStops()).toEqual([cellOf('r22', 'orders')]);

    await userEvent.keyboard('{ArrowDown}');
    expect(cellOf('r23', 'orders')).toHaveFocus();

    // Landing on the full-width row leaves no range behind.
    await userEvent.keyboard('{ArrowDown}');
    expect(groupCell('g24')).toHaveFocus();
    expect(tabStops()).toEqual([groupCell('g24')]);
    expect(selected()).toEqual([]);

    // Leaving it returns to the column focus came from.
    await userEvent.keyboard('{ArrowDown}');
    expect(cellOf('r25', 'orders')).toHaveFocus();
    expect(selected()).toEqual(['orders@25']);

    await userEvent.keyboard('{ArrowUp}{ArrowUp}');
    expect(cellOf('r23', 'orders')).toHaveFocus();

    // jsdom measures no rows, so a page is one line on screen here, and a
    // full-width row is one of the lines.
    await userEvent.keyboard('{PageDown}');
    expect(groupCell('g24')).toHaveFocus();

    await userEvent.keyboard('{PageDown}');
    expect(cellOf('r25', 'orders')).toHaveFocus();

    await userEvent.keyboard('{Control>}{End}{/Control}');
    expect(cellOf('r29', 'revenue')).toHaveFocus();

    // The first row is full-width and out of the window: scrolled to by its
    // own item.
    await userEvent.keyboard('{Control>}{Home}{/Control}');
    expect(getOffsetForIndex).toHaveBeenLastCalledWith(0, 'auto');
  });

  it('starts no range from a full-width row, and grows one from the cell below', async () => {
    windowStart = 20;
    renderGrouped();

    await userEvent.click(cellOf('r23', 'region'));
    await userEvent.keyboard('{ArrowDown}');
    expect(groupCell('g24')).toHaveFocus();

    await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
    expect(cellOf('r25', 'region')).toHaveFocus();
    expect(selected()).toEqual([]);

    await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
    expect(selected()).toEqual(['region@region-25', 'region@region-26']);
  });

  it('stops a Shift page short of a full-width row', async () => {
    windowStart = 20;
    renderGrouped();

    await userEvent.click(cellOf('r23', 'orders'));
    // A page of one line lands on the full-width row: the range stays put.
    await userEvent.keyboard('{Shift>}{PageDown}{/Shift}');
    expect(cellOf('r23', 'orders')).toHaveFocus();
    expect(selected()).toEqual(['orders@23']);

    await userEvent.keyboard('{Shift>}{Control>}{End}{/Control}{/Shift}');
    expect(cellOf('r29', 'revenue')).toHaveFocus();
    expect(selected()).toHaveLength(2 * 5);
  });

  it('extends a range with Shift over a full-width row, as a drag does', async () => {
    windowStart = 20;
    renderGrouped();

    await userEvent.click(cellOf('r23', 'region'));
    await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');

    expect(cellOf('r25', 'region')).toHaveFocus();
    expect(selected()).toEqual(['region@region-23', 'region@region-25']);
    expect(groupCell('g24')).not.toHaveAttribute('data-cell-selected');
    expect(groupCell('g24')).not.toHaveAttribute('aria-selected');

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
      document.activeElement!.dispatchEvent(event);
    });

    expect(written['text/plain']).toBe('region-23\nregion-25');
  });

  it('opens the cell menu on a data cell, and nothing on a full-width one', async () => {
    windowStart = 20;
    const cellMenu = vi.fn(() => <Menu.Item key="copy">Copy value</Menu.Item>);

    renderGrouped({ cellMenu });

    await userEvent.click(cellOf('r23', 'region'));
    await userEvent.keyboard('{ArrowDown}{Shift>}{F10}{/Shift}{ContextMenu}');
    expect(groupCell('g24')).toHaveFocus();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(cellMenu).not.toHaveBeenCalled();

    await userEvent.keyboard('{ArrowDown}{Shift>}{F10}{/Shift}');
    await screen.findByRole('menuitem', { name: 'Copy value' });
    expect(cellMenu).toHaveBeenLastCalledWith(
      expect.objectContaining({ rowKey: 'r25', columnKey: 'region' }),
    );
  });

  // The virtual screen reader rebuilds its tree on every focus change. Under
  // the whole suite's load this ran past the 5 s default once (cut off at
  // 5.4 s), against 1.5 s alone; the release job runs that suite on one runner.
  it('reads a full-width row its label as focus arrives', async () => {
    // Few rows: the reader rebuilds its tree on every change.
    renderTable({ data: GROUPED.slice(0, 5), isFullWidthRow: isGroup });

    const reader = await startScreenReader(grid());

    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');

    await waitFor(async () =>
      expect(await reader.lastSpokenPhrase()).toBe(
        'gridcell, Group 3, column index 1, column span 3',
      ),
    );
  }, 15_000);
});
