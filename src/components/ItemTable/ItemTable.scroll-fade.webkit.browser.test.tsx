import { act, renderWithRoot, screen } from '../../test';

import { ItemTable } from './ItemTable';

import type { CubeItemTableColumn, CubeItemTableProps } from './types';

/**
 * The fade on a side with columns to scroll to. Runs in Chromium and WebKit:
 * its place depends on how each engine sizes a sticky grid item, and where the
 * scroll ends on the room each gives the scrollbar.
 */

type Row = Record<string, string>;

const COLUMNS: CubeItemTableColumn<Row>[] = Array.from(
  { length: 6 },
  (_, i) => ({ key: `c${i}`, title: `Col ${i}`, width: 140 }),
);
const ROWS: Row[] = Array.from({ length: 3 }, (_, i) => ({
  id: `r${i}`,
  ...Object.fromEntries(COLUMNS.map(({ key }) => [key, `${key} ${i}`])),
}));

const scroller = () =>
  screen.getByRole('grid').closest<HTMLElement>('[data-element="Scroller"]')!;
const fade = (side: 'start' | 'end') =>
  getComputedStyle(scroller(), side === 'start' ? '::before' : '::after');
const opacities = () => [
  Number(fade('start').opacity),
  Number(fade('end').opacity),
];

const table = (props?: Partial<CubeItemTableProps<Row>>) => (
  <ItemTable<Row>
    data={ROWS}
    columns={COLUMNS}
    width="400px"
    height="300px"
    paginationMode="off"
    {...props}
  />
);
const renderTable = (props?: Partial<CubeItemTableProps<Row>>) =>
  renderWithRoot(table(props));
const expectNoFade = () =>
  vi.waitFor(() => {
    expect(fade('start').display).toBe('none');
    expect(fade('end').display).toBe('none');
  });

async function scrollTo(left: number) {
  await act(async () => {
    scroller().scrollLeft = left;
  });
}

describe('ItemTable scroll fade', () => {
  it('fades each side that has columns to scroll to, and only those', async () => {
    renderTable();

    await vi.waitFor(() => expect(opacities()).toEqual([0, 1]));

    await scrollTo(200);
    await vi.waitFor(() => expect(opacities()).toEqual([1, 1]));

    await scrollTo(scroller().scrollWidth);
    await vi.waitFor(() => expect(opacities()).toEqual([1, 0]));

    await scrollTo(0);
    await vi.waitFor(() => expect(opacities()).toEqual([0, 1]));
  });

  it('has no fade when every column fits', async () => {
    renderTable({ columns: COLUMNS.slice(0, 2) });

    await vi.waitFor(() => expect(scroller().clientWidth).toBeGreaterThan(300));
    await expectNoFade();
  });

  it('follows the columns that replace a skeleton', async () => {
    const { rerender } = renderTable({ columns: [], isLoading: true });

    rerender(table());
    await vi.waitFor(() => expect(opacities()).toEqual([0, 1]));

    rerender(table({ columns: COLUMNS.slice(0, 2) }));
    await expectNoFade();

    rerender(table());
    await vi.waitFor(() => {
      expect(fade('end').display).toBe('block');
      expect(opacities()).toEqual([0, 1]);
    });
  });

  it('goes while a load dims the table', async () => {
    const { rerender } = renderTable({ loadingIndicator: 'overlay' });

    await vi.waitFor(() => expect(fade('end').display).toBe('block'));

    rerender(table({ loadingIndicator: 'overlay', isLoading: true }));
    await expectNoFade();
  });

  it('leaves pinned columns with little room between them uncovered', async () => {
    renderTable({
      columns: [
        { ...COLUMNS[0], pin: 'start', width: 220 },
        ...COLUMNS.slice(1, 5),
        { ...COLUMNS[5], pin: 'end', width: 140 },
      ],
    });
    await vi.waitFor(() =>
      expect(scroller().parentElement).toHaveAttribute('data-more-end'),
    );

    await expectNoFade();
  });

  it('leaves section captions, which hold still while it scrolls, uncovered', async () => {
    renderTable({
      sections: [
        { key: 'a', title: 'First' },
        { key: 'b', title: 'Second' },
      ],
      getSectionKey: (row) => (row.id === 'r0' ? 'a' : 'b'),
    });
    await scrollTo(200);

    await vi.waitFor(() =>
      expect(scroller().parentElement).toHaveAttribute('data-more-start'),
    );
    await expectNoFade();
  });

  it('sits beside the pinned columns, over the header and the rows only', async () => {
    renderTable({
      columns: [
        { ...COLUMNS[0], pin: 'start', width: 120 },
        ...COLUMNS.slice(1, 5),
        { ...COLUMNS[5], pin: 'end', width: 90 },
      ],
    });
    await vi.waitFor(() => expect(fade('end').display).toBe('block'));

    expect(fade('start').left).toBe('120px');
    expect(fade('end').right).toBe('90px');

    // The rows end well above the frame's bottom, and so does the fade.
    const table = screen.getByRole('grid').getBoundingClientRect();

    expect(table.height).toBeLessThan(scroller().clientHeight - 50);
    expect(parseFloat(fade('start').height)).toBeCloseTo(table.height, 0);
    expect(parseFloat(fade('end').height)).toBeCloseTo(table.height, 0);
  });
});
