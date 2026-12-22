import { userEvent as realInput } from 'vitest/browser';

import { act, renderWithRoot, screen } from '../../test';

import { DataTable } from './DataTable';

import type { ComponentProps } from 'react';
import type { CubeDataTableColumn } from './types';

/**
 * Pinned rows and the columns pinned with pinned columns, in a real browser:
 * where a sticky row or cell comes to rest is invisible to jsdom.
 */

interface Row {
  id: string;
  name: string;
  value: number;
}

const COLUMNS: CubeDataTableColumn<Row>[] = [
  { key: 'name', title: 'Name', width: 190 },
  { key: 'value', title: 'Value', width: 190 },
];
const ROWS: Row[] = Array.from({ length: 60 }, (_, i) => ({
  id: `r${i}`,
  name: `Row ${i}`,
  value: i,
}));
const TOP: Row[] = [
  { id: 't1', name: 'Top 1', value: 1 },
  { id: 't2', name: 'Top 2', value: 2 },
];
const BOTTOM: Row[] = [
  { id: 'b1', name: 'Bottom 1', value: 1 },
  { id: 'b2', name: 'Bottom 2', value: 2 },
];

const grid = () => screen.queryByRole('grid') ?? screen.getByRole('treegrid');
const scroller = () =>
  grid().closest<HTMLElement>('[data-element="Scroller"]')!;
const pinnedRows = (edge: 'top' | 'bottom') =>
  Array.from(
    grid().querySelectorAll<HTMLElement>(`tr[data-pinned="${edge}"]`),
  ).map((row) => row.getBoundingClientRect());
const bodyRow = (key: string) =>
  grid().querySelector<HTMLElement>(
    `tbody tr[data-element="Row"][data-key="${key}"]`,
  );
const cell = (rowKey: string, column: string) =>
  bodyRow(rowKey)?.querySelector<HTMLElement>(`[data-key="${column}"]`) ?? null;

/** The scrollport's edges, in viewport coordinates. */
function scrollport() {
  const sc = scroller();
  const bounds = sc.getBoundingClientRect();
  const top = bounds.top + sc.clientTop;
  const left = bounds.left + sc.clientLeft;

  return { top, bottom: top + sc.clientHeight, left };
}

async function scrollTo({ top, left }: { top?: number; left?: number }) {
  await act(async () => {
    if (top != null) scroller().scrollTop = top;
    if (left != null) scroller().scrollLeft = left;
  });
  await new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  );
}

function Table(props: Partial<ComponentProps<typeof DataTable<Row>>>) {
  return (
    <>
      <button type="button">Before</button>
      <DataTable<Row>
        data={ROWS}
        columns={COLUMNS}
        getRowKey={(row) => row.id}
        paginationMode="off"
        width="400px"
        height="260px"
        {...props}
      />
    </>
  );
}

describe('DataTable pinned rows', () => {
  it('stacks several pinned rows on each edge', async () => {
    renderWithRoot(<Table pinnedTopRows={TOP} pinnedBottomRows={BOTTOM} />);
    await vi.waitFor(() => expect(pinnedRows('top')).toHaveLength(2));

    await scrollTo({ top: 600 });

    await vi.waitFor(() => {
      const port = scrollport();
      const head = grid().querySelector('thead')!.getBoundingClientRect();
      const [top1, top2] = pinnedRows('top');
      const [bottom1, bottom2] = pinnedRows('bottom');

      // Under the header, in order, each below the one before it.
      expect(top1.top).toBeCloseTo(head.bottom, 0);
      expect(top2.top).toBeCloseTo(top1.bottom, 0);
      // At the bottom edge, in order, each above the one after it.
      expect(bottom2.bottom).toBeCloseTo(port.bottom, 0);
      expect(bottom1.bottom).toBeCloseTo(bottom2.top, 0);
    });
  });

  it('stacks by rendered height, so a taller pinned row pushes the next one', async () => {
    renderWithRoot(
      <Table
        columns={[{ ...COLUMNS[0], autoHeight: true }, COLUMNS[1]]}
        pinnedTopRows={[
          {
            id: 't1',
            name: 'A total whose label wraps onto several lines in its column',
            value: 1,
          },
          TOP[1],
        ]}
      />,
    );
    await vi.waitFor(() => expect(pinnedRows('top')).toHaveLength(2));

    await scrollTo({ top: 600 });

    await vi.waitFor(() => {
      const [top1, top2] = pinnedRows('top');

      expect(top1.height).toBeGreaterThan(top2.height * 1.5);
      expect(top2.top).toBeCloseTo(top1.bottom, 0);
    });
  });

  it('sticks pinned-top rows to the top edge when the header is hidden', async () => {
    renderWithRoot(<Table isHeaderHidden pinnedTopRows={TOP.slice(0, 1)} />);
    await vi.waitFor(() => expect(pinnedRows('top')).toHaveLength(1));

    await scrollTo({ top: 600 });

    await vi.waitFor(() =>
      expect(pinnedRows('top')[0].top).toBeCloseTo(scrollport().top, 0),
    );
  });

  it('scrolls the active cell clear of every pinned row', async () => {
    renderWithRoot(
      <Table height="320px" pinnedTopRows={TOP} pinnedBottomRows={BOTTOM} />,
    );
    await vi.waitFor(() => expect(cell('r0', 'name')).toBeInTheDocument());

    await act(() => screen.getByRole('button', { name: 'Before' }).focus());
    // Tab lands on the first pinned-top row; four rows down is r2.
    await act(() => realInput.keyboard('{Tab}'));
    await vi.waitFor(() =>
      expect(document.activeElement).toHaveTextContent('Top 1'),
    );
    await act(() =>
      realInput.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}'),
    );
    await vi.waitFor(() => expect(cell('r2', 'name')).toHaveFocus());

    // The next row slides under the second pinned-top row.
    const port = scrollport();
    const head = grid().querySelector('thead')!.getBoundingClientRect();
    const [top1] = pinnedRows('top');

    await scrollTo({
      top:
        scroller().scrollTop +
        bodyRow('r3')!.getBoundingClientRect().top -
        (head.bottom + top1.height + 4),
    });
    expect(bodyRow('r3')!.getBoundingClientRect().top).toBeLessThan(
      pinnedRows('top')[1].bottom,
    );

    await act(() => realInput.keyboard('{ArrowDown}'));
    await vi.waitFor(() => expect(cell('r3', 'name')).toHaveFocus());
    expect(cell('r3', 'name')!.getBoundingClientRect().top).toBeGreaterThan(
      pinnedRows('top')[1].bottom - 1,
    );

    // The last body row lands above both pinned-bottom rows.
    await act(() =>
      realInput.keyboard('{Control>}{End}{/Control}{ArrowUp}{ArrowUp}{Home}'),
    );
    await vi.waitFor(() => expect(cell('r59', 'name')).toHaveFocus());
    expect(cell('r59', 'name')!.getBoundingClientRect().bottom).toBeLessThan(
      pinnedRows('bottom')[0].top + 1,
    );
    expect(pinnedRows('bottom')[1].bottom).toBeCloseTo(port.bottom, 0);
  });

  it('scrolls a focused tree row clear of every pinned row with navigation off', async () => {
    renderWithRoot(
      <Table
        height="320px"
        // No resize handles, so Tab goes straight to the first row.
        columns={COLUMNS.map((column) => ({ ...column, isResizable: false }))}
        cellSelectionMode="none"
        getRowChildren={() => undefined}
        pinnedTopRows={TOP}
        pinnedBottomRows={BOTTOM}
      />,
    );
    await vi.waitFor(() => expect(bodyRow('r0')).toBeInTheDocument());

    /** The focused row sits between the pinned-top and pinned-bottom rows. */
    function expectClearOfPinnedRows(key: string) {
      const bounds = bodyRow(key)!.getBoundingClientRect();

      expect(bounds.top).toBeGreaterThan(pinnedRows('top')[1].bottom - 1);
      expect(bounds.bottom).toBeLessThan(pinnedRows('bottom')[0].top + 1);
    }

    await act(() => screen.getByRole('button', { name: 'Before' }).focus());
    await act(() => realInput.keyboard('{Tab}'));
    await vi.waitFor(() => expect(bodyRow('r0')).toHaveFocus());

    // Down past the pinned-bottom rows, one row per press.
    for (let index = 1; index <= 8; index++) {
      await act(() => realInput.keyboard('{ArrowDown}'));
      await vi.waitFor(() => expect(bodyRow(`r${index}`)).toHaveFocus());
      expectClearOfPinnedRows(`r${index}`);
    }

    // Up onto a row that slid under the pinned-top rows.
    const head = grid().querySelector('thead')!.getBoundingClientRect();

    await scrollTo({
      top:
        scroller().scrollTop +
        bodyRow('r7')!.getBoundingClientRect().top -
        (head.bottom + pinnedRows('top')[0].height + 4),
    });
    expect(bodyRow('r7')!.getBoundingClientRect().top).toBeLessThan(
      pinnedRows('top')[1].bottom,
    );

    await act(() => realInput.keyboard('{ArrowUp}'));
    await vi.waitFor(() => expect(bodyRow('r7')).toHaveFocus());
    expectClearOfPinnedRows('r7');
  });
});

describe('DataTable row numbers with a pinned column', () => {
  const columns: CubeDataTableColumn<Row>[] = [
    { key: 'name', title: 'Name', width: 140, pin: 'start' },
    ...Array.from({ length: 6 }, (_, i) => ({
      key: `c${i}`,
      title: `Col ${i}`,
      width: 140,
    })),
  ];

  it('pins the row numbers first, with the pinned column after them', async () => {
    renderWithRoot(<Table showRowNumbers columns={columns} />);
    await vi.waitFor(() => expect(cell('r0', 'name')).toBeInTheDocument());

    const number = () =>
      bodyRow('r0')!.querySelector<HTMLElement>('[data-kind="row-number"]')!;
    const header = Array.from(
      grid().querySelectorAll<HTMLElement>('thead th'),
    ).map((th) => th.dataset.key);

    expect(header.slice(0, 3)).toEqual(['__cube-row-number__', 'name', 'c0']);
    expect(number()).toHaveAttribute('aria-colindex', '1');
    expect(cell('r0', 'name')).toHaveAttribute('aria-colindex', '2');
    // The edge stays on the innermost pinned column.
    expect(number()).not.toHaveAttribute('data-pin-edge');
    expect(cell('r0', 'name')).toHaveAttribute('data-pin-edge');

    await scrollTo({ left: 100 });

    await vi.waitFor(() => {
      const { left } = scrollport();
      const numberBounds = number().getBoundingClientRect();

      expect(numberBounds.left).toBeCloseTo(left, 0);
      expect(cell('r0', 'name')!.getBoundingClientRect().left).toBeCloseTo(
        numberBounds.right,
        0,
      );
    });
  });
});
