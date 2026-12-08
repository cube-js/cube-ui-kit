import { renderWithRoot, screen, userEvent } from '../../test';

import { DataTable } from './DataTable';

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
    document.activeElement!.dispatchEvent(event);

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

    field.focus();
    await userEvent.keyboard('{ArrowDown}');

    expect(field).toHaveFocus();
  });
});
