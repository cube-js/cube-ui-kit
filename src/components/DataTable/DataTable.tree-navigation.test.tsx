import { act, renderWithRoot, screen, userEvent, waitFor } from '../../test';
import { startScreenReader } from '../../test/screen-reader';
import { Menu } from '../Menu';

import { DataTable } from './DataTable';

import type { CubeTableRowContext } from '../TableBase/types';
import type { CubeDataTableColumn, CubeDataTableProps } from './types';

interface Row {
  id: string;
  name: string;
  orders: number;
  revenue: number;
  children?: Row[];
}

const DATA: Row[] = [
  {
    id: 'emea',
    name: 'EMEA',
    orders: 8,
    revenue: 80,
    children: [
      { id: 'fr', name: 'France', orders: 3, revenue: 30 },
      { id: 'de', name: 'Germany', orders: 5, revenue: 50 },
    ],
  },
  {
    id: 'apac',
    name: 'APAC',
    orders: 7,
    revenue: 70,
    children: [{ id: 'jp', name: 'Japan', orders: 7, revenue: 70 }],
  },
  { id: 'other', name: 'Other', orders: 1, revenue: 10 },
];

const COLUMNS: CubeDataTableColumn<Row>[] = [
  { key: 'name', title: 'Name' },
  { key: 'orders', title: 'Orders', dataType: 'number' },
  { key: 'revenue', title: 'Revenue', dataType: 'number' },
];

const isGroup = ({ tree }: CubeTableRowContext<Row>) => !!tree?.hasChildren;

const grid = () => screen.getByRole('treegrid', { name: 'Orders' });
const row = (key: string) =>
  grid().querySelector<HTMLTableRowElement>(`tbody tr[data-key="${key}"]`)!;
const cell = (rowKey: string, columnKey: string) =>
  row(rowKey).querySelector<HTMLElement>(`[data-key="${columnKey}"]`)!;
const groupCell = (rowKey: string) =>
  row(rowKey).querySelector<HTMLElement>('td[data-full-width]')!;
const header = (key: string) =>
  grid().querySelector<HTMLElement>(`thead [data-key="${key}"]`)!;
const tabStops = () =>
  Array.from(grid().querySelectorAll<HTMLElement>('[tabindex="0"]'));
const selected = () =>
  Array.from(grid().querySelectorAll('[data-cell-selected]')).map(
    (el) => `${el.getAttribute('data-key')}@${el.textContent?.trim()}`,
  );

function copyFrom(target: Element) {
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

function TreeTable(props: Partial<CubeDataTableProps<Row>>) {
  return (
    <DataTable
      data={DATA}
      columns={COLUMNS}
      rowKey="id"
      getRowChildren={(item: Row) => item.children}
      ariaLabel="Orders"
      defaultExpandedKeys={['emea', 'apac']}
      {...props}
    />
  );
}

function renderTree(props: Partial<CubeDataTableProps<Row>> = {}) {
  return renderWithRoot(<TreeTable {...props} />);
}

describe('DataTable tree navigation, on a row', () => {
  it('rests the tab stop on the first row, the grid taking none', async () => {
    renderTree();

    expect(tabStops()).toEqual([row('emea')]);
    expect(grid()).toHaveAttribute('tabindex', '-1');

    await userEvent.tab();
    expect(row('emea')).toHaveFocus();
  });

  it('moves between visible rows with the arrows, Home, End and Page', async () => {
    renderTree();

    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    expect(row('fr')).toHaveFocus();
    expect(tabStops()).toEqual([row('fr')]);

    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(row('apac')).toHaveFocus();

    await userEvent.keyboard('{ArrowUp}');
    expect(row('de')).toHaveFocus();

    await userEvent.keyboard('{End}');
    expect(row('other')).toHaveFocus();

    await userEvent.keyboard('{Home}');
    expect(row('emea')).toHaveFocus();

    await userEvent.keyboard('{Control>}{End}{/Control}');
    expect(row('other')).toHaveFocus();

    await userEvent.keyboard('{Control>}{Home}{/Control}');
    expect(row('emea')).toHaveFocus();

    // jsdom measures no rows, so a page is one row here.
    await userEvent.keyboard('{PageDown}');
    expect(row('fr')).toHaveFocus();

    await userEvent.keyboard('{PageUp}{PageUp}');
    expect(row('emea')).toHaveFocus();

    // No cell took focus or a selection on the way.
    expect(selected()).toEqual([]);
  });

  it('expands, collapses, enters a row and goes back to the parent', async () => {
    renderTree({ defaultExpandedKeys: [] });

    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    expect(row('emea')).toHaveAttribute('aria-expanded', 'true');
    expect(row('emea')).toHaveFocus();

    // Expanded: Right moves into the row's first cell, the selection with it.
    await userEvent.keyboard('{ArrowRight}');
    expect(cell('emea', 'name')).toHaveFocus();
    expect(selected()).toEqual(['name@EMEA']);
    expect(tabStops()).toEqual([cell('emea', 'name')]);

    // Left on the first cell goes back to the row.
    await userEvent.keyboard('{ArrowLeft}');
    expect(row('emea')).toHaveFocus();
    expect(tabStops()).toEqual([row('emea')]);

    // A leaf: Right enters it, Left goes to its parent.
    await userEvent.keyboard('{ArrowDown}{ArrowRight}');
    expect(cell('fr', 'name')).toHaveFocus();

    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(row('emea')).toHaveFocus();

    await userEvent.keyboard('{ArrowLeft}');
    expect(row('emea')).toHaveAttribute('aria-expanded', 'false');
    expect(row('fr')).toBeNull();

    // A collapsed root has no parent to go to.
    await userEvent.keyboard('{ArrowLeft}');
    expect(row('emea')).toHaveFocus();
  });

  it('keeps the rows’ tree semantics', async () => {
    renderTree();

    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}{ArrowLeft}{ArrowDown}');

    expect(row('fr')).toHaveFocus();
    expect(row('emea')).toHaveAttribute('aria-level', '1');
    expect(row('emea')).toHaveAttribute('aria-expanded', 'true');
    expect(row('emea')).toHaveAttribute('aria-rowindex', '2');
    expect(row('fr')).toHaveAttribute('aria-level', '2');
    expect(row('fr')).toHaveAttribute('aria-posinset', '1');
    expect(row('fr')).toHaveAttribute('aria-setsize', '2');
    expect(row('fr')).toHaveAttribute('aria-rowindex', '3');
  });

  // The virtual screen reader rebuilds its tree on every focus change, about
  // 300 ms a key here. The release job runs the suite on one busy runner,
  // where this ran past the 5 s default once (cut off at 5.2 s), against
  // 1.8 s in PR CI.
  it('reads a row its level and expanded state, and its cells after it', async () => {
    renderTree({ defaultExpandedKeys: ['emea'] });

    const reader = await startScreenReader(grid());
    const emea =
      'row, EMEA, expanded, level 1, position 1, row index 2, set size 3';

    await userEvent.tab();
    await waitFor(async () =>
      expect(await reader.lastSpokenPhrase()).toBe(emea),
    );

    // Into the row's first cell, and back out to the row.
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(async () =>
      expect(await reader.lastSpokenPhrase()).toBe(
        'gridcell, EMEA, column index 1, selected',
      ),
    );

    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(async () =>
      expect(await reader.lastSpokenPhrase()).toBe(emea),
    );

    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    await waitFor(async () =>
      expect(await reader.lastSpokenPhrase()).toBe(
        'row, APAC, not expanded, level 1, position 2, row index 5, set size 3',
      ),
    );
  }, 15_000);

  it('focuses the row whose toggle a pointer presses, at the row', async () => {
    renderTree();

    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}{ArrowRight}{ArrowRight}');
    expect(cell('fr', 'orders')).toHaveFocus();

    // Collapsing the parent of the focused cell.
    await userEvent.click(
      row('emea').querySelector('[data-element="TreeToggle"]')!,
    );
    expect(row('emea')).toHaveAttribute('aria-expanded', 'false');
    expect(row('emea')).toHaveFocus();
    expect(tabStops()).toEqual([row('emea')]);

    await userEvent.keyboard('{ArrowDown}');
    expect(row('apac')).toHaveFocus();
  });

  it('hands a removed row’s focus to the row in its place', async () => {
    const withoutFrance = DATA.map((item) =>
      item.id === 'emea'
        ? { ...item, children: item.children!.filter(({ id }) => id !== 'fr') }
        : item,
    );
    const { rerender } = renderTree();

    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    expect(row('fr')).toHaveFocus();

    rerender(<TreeTable data={withoutFrance} />);
    await waitFor(() => expect(row('de')).toHaveFocus());
    expect(tabStops()).toEqual([row('de')]);

    await userEvent.keyboard('{ArrowDown}');
    expect(row('apac')).toHaveFocus();
  });

  it('follows typeahead to the row it finds', async () => {
    renderTree();

    await userEvent.tab();
    await userEvent.keyboard('o');
    expect(row('other')).toHaveFocus();
    expect(tabStops()).toEqual([row('other')]);
  });

  it('behaves as before with navigation off', async () => {
    renderTree({ cellSelectionMode: 'none' });

    expect(cell('fr', 'name')).not.toHaveAttribute('tabindex');

    act(() => row('emea').focus());
    // Right on an expanded row goes to its first child.
    await userEvent.keyboard('{ArrowRight}');
    expect(row('fr')).toHaveFocus();
  });
});

describe('DataTable tree navigation, on a cell', () => {
  it('moves between cells as a flat table does', async () => {
    renderTree();

    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}{End}');
    expect(cell('emea', 'revenue')).toHaveFocus();

    await userEvent.keyboard('{ArrowDown}{ArrowLeft}');
    expect(cell('fr', 'orders')).toHaveFocus();
    expect(selected()).toEqual(['orders@3']);

    await userEvent.keyboard('{Control>}{End}{/Control}');
    expect(cell('other', 'revenue')).toHaveFocus();

    await userEvent.keyboard('{Control>}{Home}{/Control}');
    expect(header('name')).not.toHaveFocus();
    expect(cell('emea', 'name')).toHaveFocus();

    // Up from the first row reaches the header, as in a flat table.
    await userEvent.keyboard('{ArrowUp}');
    expect(header('name')).toHaveFocus();

    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(cell('fr', 'name')).toHaveFocus();

    await userEvent.keyboard('{PageDown}');
    expect(cell('de', 'name')).toHaveFocus();
  });

  it('extends a range with Shift, never to the row', async () => {
    renderTree();

    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}{ArrowRight}');
    await userEvent.keyboard('{Shift>}{ArrowDown}{ArrowRight}{/Shift}');

    expect(cell('de', 'orders')).toHaveFocus();
    expect(selected()).toEqual([
      'name@France',
      'orders@3',
      'name@Germany',
      'orders@5',
    ]);

    await userEvent.keyboard('{Shift>}{ArrowLeft}{ArrowLeft}{/Shift}');
    expect(cell('de', 'name')).toHaveFocus();
    expect(selected()).toEqual(['name@France', 'name@Germany']);
  });

  it('opens the cell menu with Shift+F10 on a cell, and nothing on a row', async () => {
    const cellMenu = vi.fn(() => <Menu.Item key="copy">Copy value</Menu.Item>);

    renderTree({ cellMenu });

    await userEvent.tab();
    await userEvent.keyboard('{Shift>}{F10}{/Shift}{ContextMenu}');
    expect(row('emea')).toHaveFocus();
    expect(cellMenu).not.toHaveBeenCalled();

    await userEvent.keyboard('{ArrowDown}{ArrowRight}{Shift>}{F10}{/Shift}');
    await screen.findByRole('menuitem', { name: 'Copy value' });
    expect(cellMenu).toHaveBeenLastCalledWith(
      expect.objectContaining({ rowKey: 'fr', columnKey: 'name' }),
    );
  });

  it('navigates without selection for a cell menu', async () => {
    const cellMenu = vi.fn(() => <Menu.Item key="copy">Copy value</Menu.Item>);

    renderTree({ cellMenu, cellSelectionMode: 'none' });

    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}{ArrowRight}{ArrowRight}');
    expect(cell('fr', 'orders')).toHaveFocus();
    expect(selected()).toEqual([]);

    await userEvent.keyboard('{ContextMenu}');
    await screen.findByRole('menuitem', { name: 'Copy value' });
    expect(cellMenu).toHaveBeenLastCalledWith(
      expect.objectContaining({ rowKey: 'fr', columnKey: 'orders' }),
    );
  });

  it('moves through a pinned row, which has no row position', async () => {
    const total: Row = { id: 'total', name: 'Total', orders: 16, revenue: 160 };

    renderTree({ pinnedBottomRows: [total] });

    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}{Control>}{End}{/Control}');

    const pinned = grid().querySelector<HTMLElement>(
      'tr[data-pinned="bottom"] [data-key="revenue"]',
    )!;

    expect(pinned).toHaveFocus();

    await userEvent.keyboard('{Home}{ArrowLeft}');
    expect(
      grid().querySelector('tr[data-pinned="bottom"] [data-key="name"]'),
    ).toHaveFocus();

    await userEvent.keyboard('{ArrowUp}{ArrowLeft}');
    expect(row('other')).toHaveFocus();
  });
});

describe('DataTable tree navigation over group rows', () => {
  const renderGrouped = (props: Partial<CubeDataTableProps<Row>> = {}) =>
    renderTree({ isFullWidthRow: isGroup, ...props });

  it('stops on a group row’s one cell and returns to the column', async () => {
    renderGrouped();

    await userEvent.tab();
    expect(row('emea')).toHaveFocus();

    // An expanded group row: Right enters its spanning cell.
    await userEvent.keyboard('{ArrowRight}');
    expect(groupCell('emea')).toHaveFocus();
    expect(selected()).toEqual([]);

    // Across its one cell there is nowhere to go.
    await userEvent.keyboard('{ArrowRight}{End}{Home}');
    expect(groupCell('emea')).toHaveFocus();

    await userEvent.keyboard('{ArrowDown}{End}');
    expect(cell('fr', 'revenue')).toHaveFocus();

    // Up through the group row and the header, and back to the column.
    await userEvent.keyboard('{ArrowUp}');
    expect(groupCell('emea')).toHaveFocus();

    await userEvent.keyboard('{ArrowUp}');
    expect(header('revenue')).toHaveFocus();

    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(groupCell('apac')).toHaveFocus();

    await userEvent.keyboard('{ArrowDown}');
    expect(cell('jp', 'revenue')).toHaveFocus();

    // Left on a group row's cell goes to its row, a row like any other.
    await userEvent.keyboard('{ArrowUp}{ArrowLeft}');
    expect(row('apac')).toHaveFocus();

    await userEvent.keyboard('{ArrowUp}');
    expect(row('de')).toHaveFocus();
  });

  it('skips group rows in Shift ranges and the copy', async () => {
    renderGrouped();

    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}{ArrowDown}{ArrowRight}');
    expect(cell('fr', 'orders')).toHaveFocus();

    await userEvent.keyboard('{Shift>}{ArrowDown}{ArrowDown}{/Shift}');
    expect(cell('jp', 'orders')).toHaveFocus();
    expect(selected()).toEqual(['orders@3', 'orders@5', 'orders@7']);
    expect(groupCell('apac')).not.toHaveAttribute('aria-selected');

    expect(copyFrom(document.activeElement!)['text/plain']).toBe('3\n5\n7');
  });

  it('starts no range from a group row’s cell', async () => {
    renderGrouped();

    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}{Shift>}{ArrowDown}{/Shift}');

    expect(cell('fr', 'name')).toHaveFocus();
    expect(selected()).toEqual([]);
  });

  it('opens no cell menu on a group row’s cell', async () => {
    const cellMenu = vi.fn(() => <Menu.Item key="copy">Copy value</Menu.Item>);

    renderGrouped({ cellMenu });

    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}{Shift>}{F10}{/Shift}{ContextMenu}');
    expect(groupCell('emea')).toHaveFocus();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(cellMenu).not.toHaveBeenCalled();
  });
});
