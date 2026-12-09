import { renderWithRoot, screen, waitFor } from '../../test';
import {
  centerOf,
  expectMenuClearOfFinger,
  tapAt,
  touchHold,
  touchMove,
  useTouchEmulation,
} from '../../test/touch';
import { Menu } from '../Menu/Menu';

import { DataTable } from './DataTable';

import type { CubeDataTableColumn } from './types';

interface Row {
  id: string;
  region: string;
  orders: number;
}

const ROWS: Row[] = Array.from({ length: 40 }, (_, index) => ({
  id: `r${index}`,
  region: `region-${index}`,
  orders: index * 10,
}));

const COLUMNS: CubeDataTableColumn<Row>[] = [
  { key: 'region', title: 'Region' },
  { key: 'orders', title: 'Orders', dataType: 'number' },
];

/**
 * A touch selects a cell on the tap, once it is known not to be a scroll, so
 * swiping through a result grid leaves the selection alone.
 */
describe('DataTable cell selection on a touch screen', () => {
  useTouchEmulation();

  const grid = () => screen.getByRole('grid');
  const cell = (rowIndex: number, key: string) =>
    Array.from(grid().querySelectorAll('tbody tr[data-element="Row"]'))[
      rowIndex
    ].querySelector<HTMLElement>(`[data-key="${key}"]`)!;
  const selected = () =>
    Array.from(grid().querySelectorAll('[data-cell-selected]')).map((element) =>
      element.getAttribute('data-key'),
    );

  it('selects a cell on the tap', async () => {
    renderWithRoot(<DataTable data={ROWS} columns={COLUMNS} height="300px" />);

    await tapAt(centerOf(cell(1, 'orders')));

    await waitFor(() => expect(selected()).toEqual(['orders']));
  });

  it('selects nothing when a touch that starts on a cell scrolls the grid', async () => {
    renderWithRoot(<DataTable data={ROWS} columns={COLUMNS} height="300px" />);

    const scroller = grid().parentElement!;
    const start = centerOf(cell(3, 'orders'));

    await touchHold(start, 20, async () => {
      for (let step = 1; step <= 6; step++) {
        await touchMove({ x: start.x, y: start.y - step * 20 });
      }
    });

    await waitFor(() => expect(scroller.scrollTop).toBeGreaterThan(0));
    expect(selected()).toEqual([]);
  });
});

/**
 * A cell's menu on a touch screen: a long press opens it clear of the finger,
 * and a tap on the selected cell opens it, as a click does. iOS fires no
 * `contextmenu` on a long press, and Chromium's touch emulation none either,
 * so these specs see only the one the table fires itself.
 */
describe('DataTable cell menu on a touch screen', () => {
  useTouchEmulation();

  const grid = () => screen.getByRole('grid');
  const cell = (rowIndex: number, key: string) =>
    Array.from(grid().querySelectorAll('tbody tr[data-element="Row"]'))[
      rowIndex
    ].querySelector<HTMLElement>(`[data-key="${key}"]`)!;
  const ITEMS = <Menu.Item key="copy">Copy value</Menu.Item>;

  function renderTable() {
    renderWithRoot(
      // Room above the table for a long press's menu.
      <div style={{ paddingTop: 200 }}>
        <DataTable
          data={ROWS}
          columns={COLUMNS}
          height="300px"
          cellMenu={() => ITEMS}
        />
      </div>,
    );
  }

  it('opens above the finger on a long press', async () => {
    renderTable();

    const point = centerOf(cell(1, 'orders'));

    await touchHold(point, 700);

    await screen.findByRole('menu', {}, { timeout: 2000 });
    await expectMenuClearOfFinger(point);
  });

  it('opens on a tap on the selected cell, not on the tap that selects it', async () => {
    renderTable();

    await tapAt(centerOf(cell(1, 'orders')));
    await waitFor(() =>
      expect(grid().querySelectorAll('[data-cell-selected]')).toHaveLength(1),
    );
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await tapAt(centerOf(cell(1, 'orders')));
    await screen.findByRole('menu', {}, { timeout: 2000 });
  });
});
