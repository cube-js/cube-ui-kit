import { cdp, userEvent as realInput } from 'vitest/browser';

import { act, renderWithRoot, screen } from '../../test';
import { nativePosition } from '../../test/touch';

import { DataTable } from './DataTable';

import type { CubeDataTableColumn, CubeDataTableProps } from './types';

/**
 * Keyboard cell navigation in a real browser: focus, scroll geometry under the
 * sticky header, pinned rows and columns, and both windows are all invisible to
 * jsdom.
 */

interface Row {
  id: string;
  [key: string]: string | number;
}

const COLUMN_COUNT = 30;
const COLUMNS: CubeDataTableColumn<Row>[] = [
  { key: 'name', title: 'Name', width: 140 },
  ...Array.from({ length: COLUMN_COUNT - 1 }, (_, index) => ({
    key: `c${index + 1}`,
    title: `Column ${index + 1}`,
    // Plain text: a number column's own cell styles keep it out of the
    // column window, which these specs need to exercise.
    width: 110,
  })),
];
const ROWS: Row[] = Array.from({ length: 200 }, (_, row) => ({
  id: `r${row}`,
  name: `Row ${row}`,
  ...Object.fromEntries(
    Array.from({ length: COLUMN_COUNT - 1 }, (_, index) => [
      `c${index + 1}`,
      row * 100 + index + 1,
    ]),
  ),
}));
const TOTAL: Row = { id: 'total', name: 'Total', c1: 1 };

const grid = () => screen.getByRole('grid');
const scroller = () => grid().parentElement!;
const row = (key: string) =>
  grid().querySelector<HTMLElement>(
    `tbody tr[data-element="Row"][data-key="${key}"]`,
  );
const cell = (key: string, column: string) =>
  row(key)?.querySelector<HTMLElement>(`[data-key="${column}"]`) ?? null;
const selectedCount = () =>
  grid().querySelectorAll('[data-cell-selected]').length;

async function key(input: string) {
  await act(() => realInput.keyboard(input));
}

async function enterTable() {
  await act(() => screen.getByRole('button', { name: 'Before' }).focus());
  await key('{Tab}');
}

function waitFrames(count: number) {
  return act(
    () =>
      new Promise<void>((resolve) => {
        const step = (left: number) =>
          left ? requestAnimationFrame(() => step(left - 1)) : resolve();

        step(count);
      }),
  );
}

async function wheelOver(element: HTMLElement, deltaY: number) {
  const bounds = element.getBoundingClientRect();
  const position = nativePosition(
    bounds.left + bounds.width / 2,
    bounds.top + bounds.height / 2,
  );

  await act(async () => {
    await cdp().send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      ...position,
    });
    await cdp().send('Input.dispatchMouseEvent', {
      type: 'mouseWheel',
      deltaX: 0,
      deltaY,
      ...position,
    });
  });
}

/**
 * The cell is fully inside the scrolling area: below the sticky header and
 * pinned top rows, above pinned bottom rows, and clear of pinned columns.
 */
function expectClear(element: HTMLElement) {
  const sc = scroller();
  const viewport = sc.getBoundingClientRect();
  const bounds = element.getBoundingClientRect();
  const head = grid().querySelector('thead')!.getBoundingClientRect();
  const pinnedBottom = grid().querySelector('tr[data-pinned="bottom"]');
  const pinnedStart = element
    .closest('tr')!
    .querySelector('[data-pin="start"][data-pin-edge]');
  const bottom = pinnedBottom
    ? pinnedBottom.getBoundingClientRect().top
    : viewport.top + sc.clientTop + sc.clientHeight;
  const left = pinnedStart
    ? pinnedStart.getBoundingClientRect().right
    : viewport.left + sc.clientLeft;

  expect(bounds.top).toBeGreaterThanOrEqual(head.bottom - 1);
  expect(bounds.bottom).toBeLessThanOrEqual(bottom + 1);
  if (!element.hasAttribute('data-pin')) {
    expect(bounds.left).toBeGreaterThanOrEqual(left - 1);
  }
  expect(bounds.right).toBeLessThanOrEqual(
    viewport.left + sc.clientLeft + sc.clientWidth + 1,
  );
}

function Table(props: Partial<CubeDataTableProps<Row>>) {
  return (
    <>
      <button type="button">Before</button>
      <DataTable
        data={ROWS}
        columns={COLUMNS}
        getRowKey={(record) => record.id}
        paginationMode="off"
        height="320px"
        width="720px"
        {...props}
      />
      <button type="button">After</button>
    </>
  );
}

describe('DataTable keyboard cell navigation', () => {
  it('enters at the first cell, draws a focus ring and leaves in one Tab', async () => {
    renderWithRoot(<Table />);
    await vi.waitFor(() => expect(cell('r0', 'name')).toBeInTheDocument());

    await enterTable();
    expect(cell('r0', 'name')).toHaveFocus();

    await key('{ArrowRight}');
    const active = cell('r0', 'c1')!;

    expect(active).toHaveFocus();
    expect(active.matches(':focus-visible')).toBe(true);
    expect(getComputedStyle(active).boxShadow).not.toBe('none');
    expect(getComputedStyle(active).outlineStyle).toBe('none');

    // One stop for the whole grid: the headers and their resize handles are
    // reached with the arrows, not with Tab.
    await key('{Tab}');
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();

    await key('{Shift>}{Tab}{/Shift}');
    expect(cell('r0', 'c1')).toHaveFocus();
  });

  it('builds a range with Shift and the arrows', async () => {
    renderWithRoot(<Table />);
    await vi.waitFor(() => expect(cell('r0', 'name')).toBeInTheDocument());

    await enterTable();
    await key('{Shift>}{ArrowDown}{ArrowDown}{ArrowRight}{/Shift}');

    expect(cell('r2', 'c1')).toHaveFocus();
    // 3 rows × 2 columns.
    expect(selectedCount()).toBe(6);
  });

  it('reaches an unmounted row and keeps it clear of the header and pinned rows', async () => {
    renderWithRoot(<Table isVirtualized pinnedBottomRows={[TOTAL]} />);
    await vi.waitFor(() => expect(cell('r0', 'name')).toBeInTheDocument());
    expect(row('r150')).toBeNull();

    await enterTable();
    await key('{PageDown}');
    await vi.waitFor(() =>
      expect(document.activeElement?.closest('tr')?.dataset.key).not.toBe('r0'),
    );
    expectClear(document.activeElement as HTMLElement);

    // The last body row, above the pinned total.
    await key('{Control>}{End}{/Control}{ArrowUp}{Home}');
    await vi.waitFor(() => expect(cell('r199', 'name')).toHaveFocus());
    expectClear(cell('r199', 'name')!);

    await key('{Control>}{Home}{/Control}{ArrowDown}');
    await vi.waitFor(() => expect(cell('r1', 'name')).toHaveFocus());
    expectClear(cell('r1', 'name')!);
  });

  it('reaches a column the column window has not mounted', async () => {
    renderWithRoot(<Table />);
    await vi.waitFor(() => expect(cell('r0', 'name')).toBeInTheDocument());
    // Body column windowing leaves the far columns out of the DOM.
    expect(cell('r0', `c${COLUMN_COUNT - 1}`)).toBeNull();

    await enterTable();
    await key('{End}');

    await vi.waitFor(() =>
      expect(cell('r0', `c${COLUMN_COUNT - 1}`)).toHaveFocus(),
    );

    const sc = scroller();

    // Scrolled to the end. (Chromium stops the stable vertical gutter's width
    // short of `scrollWidth - clientWidth`, so the end is measured against the
    // border box.)
    expect(sc.scrollLeft).toBeGreaterThanOrEqual(
      sc.scrollWidth - sc.offsetWidth,
    );

    await key('{ArrowLeft}{ArrowLeft}');
    await vi.waitFor(() =>
      expect(cell('r0', `c${COLUMN_COUNT - 3}`)).toHaveFocus(),
    );
    expectClear(cell('r0', `c${COLUMN_COUNT - 3}`)!);

    await key('{Home}');
    await vi.waitFor(() => expect(cell('r0', 'name')).toHaveFocus());
    expect(sc.scrollLeft).toBe(0);
  });

  it('moves in display order past a pinned column and clears it', async () => {
    renderWithRoot(
      <Table
        columns={[
          COLUMNS[1],
          { ...COLUMNS[0], pin: 'start' },
          ...COLUMNS.slice(2),
        ]}
      />,
    );
    await vi.waitFor(() => expect(cell('r0', 'name')).toBeInTheDocument());

    // The pinned column comes first on screen, whatever its source order.
    await enterTable();
    expect(cell('r0', 'name')).toHaveFocus();

    await key('{ArrowRight}');
    expect(cell('r0', 'c1')).toHaveFocus();

    // Scroll far right, then come back: c1 has slid under the pinned column
    // and must come out from under it.
    await key('{End}');
    await vi.waitFor(() =>
      expect(cell('r0', `c${COLUMN_COUNT - 1}`)).toHaveFocus(),
    );
    await key('{Home}{ArrowRight}');
    await vi.waitFor(() => expect(cell('r0', 'c1')).toHaveFocus());
    expectClear(cell('r0', 'c1')!);
  });

  it('keeps the active cell when the virtual window unmounts it', async () => {
    renderWithRoot(<Table isVirtualized />);
    await vi.waitFor(() => expect(cell('r0', 'name')).toBeInTheDocument());

    await enterTable();
    await key('{ArrowDown}{ArrowDown}');
    expect(cell('r2', 'name')).toHaveFocus();

    const sc = scroller();

    await wheelOver(sc, 3000);
    await vi.waitFor(() => expect(row('r2')).toBeNull());
    // Focus parks on the scroller without pulling the scroll back.
    await vi.waitFor(() => expect(sc).toHaveFocus());
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 200)));
    expect(sc.scrollTop).toBeGreaterThan(1000);

    // The next key moves from the active cell, which scrolls back into view.
    await key('{ArrowDown}');
    await vi.waitFor(() => expect(cell('r3', 'name')).toHaveFocus());
    expectClear(cell('r3', 'name')!);
  });

  it('tabs back in at the active cell after the window moved away', async () => {
    renderWithRoot(<Table isVirtualized />);
    await vi.waitFor(() => expect(cell('r0', 'name')).toBeInTheDocument());

    await enterTable();
    await key('{ArrowDown}');
    await act(() => screen.getByRole('button', { name: 'After' }).focus());
    await wheelOver(scroller(), 3000);
    await vi.waitFor(() => expect(row('r1')).toBeNull());

    await key('{Shift>}{Tab}{/Shift}');
    await vi.waitFor(() => expect(cell('r1', 'name')).toHaveFocus());
  });
});
