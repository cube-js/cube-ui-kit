import { act } from 'react';

import { renderWithRoot, screen } from '../../test';
import { Menu } from '../Menu/Menu';

import { ItemTable } from './ItemTable';

import type { CubeItemTableColumn } from './types';

/**
 * The checkbox and the row menu are pinned with the pinned columns on their
 * side, in a real browser: where a sticky cell comes to rest is invisible to
 * jsdom.
 */

type Row = Record<string, string>;

const COLUMNS: CubeItemTableColumn<Row>[] = [
  { key: 'name', title: 'Name', width: 140, pin: 'start' },
  ...Array.from({ length: 5 }, (_, i) => ({
    key: `c${i}`,
    title: `Col ${i}`,
    width: 140,
  })),
  { key: 'status', title: 'Status', width: 120, pin: 'end' },
];
const ROWS: Row[] = Array.from({ length: 10 }, (_, i) => ({
  id: `r${i}`,
  name: `Row ${i}`,
  status: 'ok',
}));

const grid = () => screen.getByRole('grid');
const scroller = () =>
  grid().closest<HTMLElement>('[data-element="Scroller"]')!;
const cells = () =>
  Array.from(
    grid().querySelectorAll<HTMLElement>(
      'tbody tr[data-element="Row"][data-key="r0"] > [data-element="Cell"]',
    ),
  );
const cell = (key: string) =>
  grid().querySelector<HTMLElement>(
    `tbody tr[data-element="Row"][data-key="r0"] > [data-key="${key}"]`,
  )!;
const bounds = (key: string) => cell(key).getBoundingClientRect();

async function scrollTo(left: number) {
  await act(async () => {
    scroller().scrollLeft = left;
  });
  await new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  );
}

describe('ItemTable structural columns with pinned columns', () => {
  it('pins the checkbox first and the row menu last, with the pinned columns', async () => {
    renderWithRoot(
      <ItemTable<Row>
        rowContextMenu
        data={ROWS}
        columns={COLUMNS}
        getRowKey={(row) => row.id}
        paginationMode="off"
        selectionMode="multiple"
        width="400px"
        height="260px"
        rowMenu={<Menu.Item key="open">Open</Menu.Item>}
      />,
    );
    await vi.waitFor(() => expect(cell('name')).toBeInTheDocument());

    const order = cells().map((td) => td.dataset.key);

    expect(order.slice(0, 2)).toEqual(['__cube-selection__', 'name']);
    expect(order.slice(-2)).toEqual(['status', '__cube-row-menu__']);
    expect(
      ['__cube-selection__', 'name', 'status', '__cube-row-menu__'].map((key) =>
        cell(key).getAttribute('aria-colindex'),
      ),
    ).toEqual(['1', '2', '8', '9']);
    // The edges stay on the innermost pinned columns.
    expect(cell('__cube-selection__')).not.toHaveAttribute('data-pin-edge');
    expect(cell('name')).toHaveAttribute('data-pin-edge');
    expect(cell('status')).toHaveAttribute('data-pin-edge');
    expect(cell('__cube-row-menu__')).not.toHaveAttribute('data-pin-edge');

    await scrollTo(100);

    await vi.waitFor(() => {
      const sc = scroller();
      const viewport = sc.getBoundingClientRect();
      const left = viewport.left + sc.clientLeft;
      const checkbox = bounds('__cube-selection__');
      const menu = bounds('__cube-row-menu__');

      expect(checkbox.left).toBeCloseTo(left, 0);
      expect(bounds('name').left).toBeCloseTo(checkbox.right, 0);
      expect(bounds('status').right).toBeCloseTo(menu.left, 0);
      // At the end edge. Headless Chromium hides scrollbars but keeps the
      // stable gutter, and an end-pinned cell reaches into it.
      expect(menu.right).toBeGreaterThanOrEqual(left + sc.clientWidth - 1);
      expect(menu.right).toBeLessThanOrEqual(viewport.right + 1);
    });
  });
});
