import { setInteractionModality } from '@react-aria/interactions';
import { createRef, useEffect, useState } from 'react';
import { cdp, userEvent as realInput } from 'vitest/browser';

import { act, renderWithRoot, screen, wait } from '../../test';
import { colorDistance, rgbOf, screenshotPixels } from '../../test/pixels';
import { nativePosition } from '../../test/touch';
import { Menu } from '../Menu/Menu';
import { SCROLL_FADE_WIDTH } from '../TableBase/row-reveal';

import { DataTable } from './DataTable';

import type {
  CubeDataTableApi,
  CubeDataTableColumn,
  CubeDataTableProps,
} from './types';

/**
 * Keyboard cell navigation and the cell menu in a real browser: focus, scroll
 * geometry under the sticky header, pinned rows and columns, both windows, and
 * where a menu opens are all invisible to jsdom.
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

const grid = () => screen.queryByRole('grid') ?? screen.getByRole('treegrid');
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
 * pinned top rows, above pinned bottom rows, and clear of pinned columns and
 * of the fade on a side with more to scroll to. A tree row and a full-width
 * cell span the table, so only their top and bottom are checked.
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
  if (element.tagName === 'TR' || element.hasAttribute('data-full-width'))
    return;

  const right = viewport.left + sc.clientLeft + sc.clientWidth;

  if (element.hasAttribute('data-pin')) {
    expect(bounds.right).toBeLessThanOrEqual(right + 1);
    return;
  }

  const isAtStart = sc.scrollLeft === 0;
  // The border box, as in the scroll to the last column below.
  const isAtEnd = sc.scrollLeft >= sc.scrollWidth - sc.offsetWidth;

  expect(bounds.left).toBeGreaterThanOrEqual(
    left + (isAtStart ? 0 : SCROLL_FADE_WIDTH) - 1,
  );
  expect(bounds.right).toBeLessThanOrEqual(
    right - (isAtEnd ? 0 : SCROLL_FADE_WIDTH) + 1,
  );
}

/**
 * Whether the ring of focus parked on the scroller shows, read from the
 * screen 1px inside the scroller's top and start edges: over the sticky
 * header, and over the first column's cells.
 */
async function expectParkedRing(isShown: boolean) {
  const sc = scroller();
  const { left, top, width, height } = sc.getBoundingClientRect();
  const points = [
    [width / 2, 1],
    [1, height / 2],
  ] as const;
  const pixel = await screenshotPixels(sc);
  const focus = rgbOf(getComputedStyle(sc).getPropertyValue('--focus-color'));

  // The points are over what the ring must paint above (the ring itself
  // takes no pointer, so it is not what they hit).
  const [head, body] = points.map(([x, y]) =>
    document.elementFromPoint(left + x, top + y),
  );

  expect(head?.closest('thead')).not.toBeNull();
  expect(body?.closest('tbody')).not.toBeNull();

  for (const [x, y] of points) {
    if (isShown) expect(colorDistance(pixel(x, y), focus)).toBeLessThan(16);
    else expect(colorDistance(pixel(x, y), focus)).toBeGreaterThan(48);
  }
}

/**
 * Presses a key within the current task, which real input can't time. Returns
 * whether the grid took it.
 */
function press(init: KeyboardEventInit) {
  const event = new KeyboardEvent('keydown', {
    bubbles: true,
    cancelable: true,
    ...init,
  });

  document.activeElement!.dispatchEvent(event);

  return event.defaultPrevented;
}

/**
 * Moves from `from` to the last column of the row above the last, and presses
 * Home after `from` has left the page but before the far cell takes focus: the
 * moment a quick key falls into. The columns render first when the move starts
 * at rest, and the rows when the table is still scrolling. Returns whether the
 * grid took the Home key.
 */
async function pressHomeWhileFarCellMounts(
  from: HTMLElement,
  isScrolling: boolean,
) {
  await waitForScrollRest();

  const isHomeTaken = new Promise<boolean>((resolve) => {
    const pressHome = () => resolve(press({ key: 'Home' }));
    const observer = new MutationObserver(() => {
      if (from.isConnected) return;
      observer.disconnect();
      // The rows render inside the scroll event. A frame callback runs once
      // that event is over, and before any render it left for later.
      if (isScrolling) requestAnimationFrame(pressHome);
      else pressHome();
    });

    observer.observe(grid(), { childList: true, subtree: true });
  });

  if (isScrolling) scroller().dispatchEvent(new Event('scroll'));
  press({ key: 'End', ctrlKey: true });
  // React renders a key's move in a microtask.
  await Promise.resolve();
  press({ key: 'ArrowUp' });

  return isHomeTaken;
}

/** Past the 150ms the virtualizer counts as scrolling after the last event. */
function waitForScrollRest() {
  return act(() => new Promise<void>((resolve) => setTimeout(resolve, 200)));
}

/** Until 200ms pass with no scroll, however long the rows take to measure. */
async function waitForScrollEnd() {
  let top: number;

  do {
    top = scroller().scrollTop;
    await waitForScrollRest();
  } while (scroller().scrollTop !== top);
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
    expect(getComputedStyle(active).outlineStyle).toBe('solid');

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

  it.each([
    ['at rest', false],
    ['mid-scroll', true],
  ])(
    'takes a key pressed while a far cell scrolls in, %s',
    async (_, isScrolling) => {
      renderWithRoot(<Table isVirtualized />);
      await vi.waitFor(() => expect(cell('r0', 'name')).toBeInTheDocument());

      await enterTable();
      await key('{ArrowRight}');
      expect(cell('r0', 'c1')).toHaveFocus();

      expect(
        await pressHomeWhileFarCellMounts(cell('r0', 'c1')!, isScrolling),
      ).toBe(true);

      // Settled there: no late render takes the cell away again.
      await vi.waitFor(() => expect(cell('r198', 'name')).toHaveFocus());
      await waitForScrollRest();
      expect(cell('r198', 'name')).toHaveFocus();
      expectClear(cell('r198', 'name')!);
    },
  );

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

    // Scrolled to the end. (Playwright's headless `--hide-scrollbars` leaves
    // zero-thickness scrollbars in the stable gutter, so the scroll stops the
    // gutter's width short of `scrollWidth - clientWidth`, and the end is
    // measured against the border box.)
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

  it.each([
    ['wider than the room, clear of the fade', 410, 320],
    ['too wide to clear both fades, in the middle', 410, 200],
    ['at the pinned column where no fade has room', 200, 320],
  ])('starts a cell %s', async (_, width, cellWidth) => {
    renderWithRoot(
      <Table
        width={`${width}px`}
        columns={[
          { ...COLUMNS[0], width: 150, pin: 'start' },
          COLUMNS[1],
          { ...COLUMNS[2], width: cellWidth },
          ...COLUMNS.slice(3),
        ]}
      />,
    );
    await vi.waitFor(() => expect(cell('r0', 'name')).toBeInTheDocument());

    await enterTable();
    await key('{ArrowRight}{ArrowRight}');
    expect(cell('r0', 'c2')).toHaveFocus();

    // Its start, where its text begins, comes out from under the pinned
    // column, and from under the fade beside it as far as it can.
    const room = scroller().clientWidth - 150;
    const fade = room < 2 * SCROLL_FADE_WIDTH ? 0 : SCROLL_FADE_WIDTH;
    const clearance = room < cellWidth ? fade : (room - cellWidth) / 2;

    expect(cell('r0', 'c2')!.getBoundingClientRect().left).toBeCloseTo(
      cell('r0', 'name')!.getBoundingClientRect().right + clearance,
      0,
    );
  });

  it('keeps the active cell when the virtual window unmounts it', async () => {
    renderWithRoot(
      <Table
        isVirtualized
        columns={[{ ...COLUMNS[0], pin: 'start' }, ...COLUMNS.slice(1)]}
      />,
    );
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
    // Parked focus is the grid's only focus, so it shows a ring, above the
    // sticky header and the pinned column too. The scroller draws none of its
    // own: the browser's `outline: auto`, clipped by the frame, shipped as a
    // stray line above the footer.
    expect(sc.matches(':focus-visible')).toBe(true);
    expect(getComputedStyle(sc).outlineStyle).toBe('none');
    await expectParkedRing(true);

    // The next key moves from the active cell, which scrolls back into view.
    await key('{ArrowDown}');
    await vi.waitFor(() => expect(cell('r3', 'name')).toHaveFocus());
    expectClear(cell('r3', 'name')!);
  });

  it('keeps Space from scrolling the grid away from the active cell', async () => {
    renderWithRoot(<Table isVirtualized />);
    await vi.waitFor(() => expect(cell('r0', 'name')).toBeInTheDocument());

    await enterTable();
    await key('{ArrowDown}');
    await key(' ');
    await waitFrames(2);

    expect(scroller().scrollTop).toBe(0);
    expect(cell('r1', 'name')).toHaveFocus();
    // The cell draws the ring, not the scroller around it.
    await expectParkedRing(false);
  });

  it('scrolls the container around an auto-height table to the active cell', async () => {
    renderWithRoot(
      <div data-qa="Container" style={{ height: 300, overflow: 'auto' }}>
        <Table isAutoHeight data={ROWS.slice(0, 30)} height={undefined} />
      </div>,
    );
    await vi.waitFor(() => expect(cell('r0', 'name')).toBeInTheDocument());
    const container = screen.getByTestId('Container');

    await enterTable();
    expect(cell('r0', 'name')).toHaveFocus();

    for (let index = 1; index <= 12; index++) {
      const previousScroll = container.scrollTop;

      await key('{ArrowDown}');

      const active = cell(`r${index}`, 'name')!;
      const bounds = active.getBoundingClientRect();
      const port = container.getBoundingClientRect();

      expect(active).toHaveFocus();
      expect(bounds.top).toBeGreaterThan(port.top - 1);
      expect(bounds.bottom).toBeLessThan(port.bottom + 1);
      // The least distance: one row at most.
      expect(
        Math.abs(container.scrollTop - previousScroll),
      ).toBeLessThanOrEqual(bounds.height + 1);
    }
  });

  it('does not pull focus back once the user has left the grid', async () => {
    renderWithRoot(
      <>
        <Table isVirtualized />
        <p>Outside the grid</p>
      </>,
    );
    await vi.waitFor(() => expect(cell('r2', 'name')).toBeInTheDocument());

    await act(() => realInput.click(cell('r2', 'name')!));
    expect(cell('r2', 'name')).toHaveFocus();

    // Not focusable: focus falls to the body, the cell stays mounted.
    await act(() => realInput.click(screen.getByText('Outside the grid')));
    expect(document.activeElement).toBe(document.body);

    await wheelOver(scroller(), 3000);
    await vi.waitFor(() => expect(row('r2')).toBeNull());
    await waitFrames(3);

    expect(document.activeElement).toBe(document.body);
  });

  it('does not pull focus back after it left from a control inside a cell', async () => {
    renderWithRoot(
      <>
        <Table
          isVirtualized
          columns={[
            COLUMNS[0],
            {
              ...COLUMNS[1],
              render: (_value, record) => (
                <button type="button">Open {record.id}</button>
              ),
            },
            ...COLUMNS.slice(2),
          ]}
        />
        <p>Outside the grid</p>
      </>,
    );
    await vi.waitFor(() => expect(cell('r2', 'c1')).toBeInTheDocument());

    await act(() => screen.getByRole('button', { name: 'Open r2' }).focus());
    await act(() => realInput.click(screen.getByText('Outside the grid')));
    expect(document.activeElement).toBe(document.body);

    await wheelOver(scroller(), 3000);
    await vi.waitFor(() => expect(row('r2')).toBeNull());
    await waitFrames(3);

    expect(document.activeElement).toBe(document.body);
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

  it('brings the active cell out from under the header and a pinned column when Tab returns', async () => {
    renderWithRoot(
      <Table
        columns={[{ ...COLUMNS[0], pin: 'start' }, ...COLUMNS.slice(1)]}
      />,
    );
    await vi.waitFor(() => expect(cell('r0', 'name')).toBeInTheDocument());

    await enterTable();
    await key('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowRight}');
    const target = cell('r3', 'c1')!;

    expect(target).toHaveFocus();
    await key('{Tab}');

    // A sliver of the cell left showing past the sticky header and the
    // pinned column.
    const head = grid().querySelector('thead')!.getBoundingClientRect();
    const pinned = cell('r3', 'name')!.getBoundingClientRect();
    const bounds = target.getBoundingClientRect();

    await act(() =>
      scroller().scrollBy({
        top: bounds.bottom - head.bottom - 2,
        left: bounds.right - pinned.right - 30,
      }),
    );
    await waitFrames(2);
    expect(target.getBoundingClientRect().top).toBeLessThan(head.bottom - 1);
    expect(target.getBoundingClientRect().left).toBeLessThan(pinned.right - 1);

    await key('{Shift>}{Tab}{/Shift}');
    expect(target).toHaveFocus();
    expectClear(target);
  });

  it('keeps the focus ring in forced colors', async () => {
    await cdp().send('Emulation.setEmulatedMedia', {
      features: [{ name: 'forced-colors', value: 'active' }],
    });

    try {
      renderWithRoot(<Table />);
      await vi.waitFor(() => expect(cell('r0', 'name')).toBeInTheDocument());
      expect(matchMedia('(forced-colors: active)').matches).toBe(true);

      await enterTable();
      // Forced colors drop every shadow, so the ring has to be an outline.
      expect(getComputedStyle(cell('r0', 'name')!).outlineStyle).toBe('solid');

      await key('{ArrowUp}');
      const header = grid().querySelector<HTMLElement>(
        'thead [data-key="name"]',
      )!;

      expect(header).toHaveFocus();
      expect(getComputedStyle(header).outlineStyle).toBe('solid');
    } finally {
      await cdp().send('Emulation.setEmulatedMedia', { features: [] });
    }
  });
});

describe('DataTable keyboard cell navigation over rows of very different heights', () => {
  // From about 145px to 520px tall, against an estimate of one line: the rows
  // measured on the way move the scroller far past where a move aimed.
  const SENTENCE =
    'A long sentence that wraps over many lines in one narrow column. ';
  const TALL_ROWS = ROWS.map((record, index) => ({
    ...record,
    c1: SENTENCE.repeat(1 + (index % 4)),
  }));
  const TALL_COLUMNS = COLUMNS.map((column) =>
    column.key === 'c1' ? { ...column, autoHeight: true } : column,
  );
  const LAST_COLUMN = `c${COLUMN_COUNT - 1}`;
  const ROOT: Row = { ...ROWS[0], id: 'root', name: 'Root' };

  function TallTable({
    isTree,
    ...props
  }: Partial<CubeDataTableProps<Row>> & { isTree: boolean }) {
    return (
      <Table
        isVirtualized
        columns={TALL_COLUMNS}
        data={isTree ? [ROOT] : TALL_ROWS}
        getRowChildren={
          isTree
            ? (record) => (record.id === 'root' ? TALL_ROWS : undefined)
            : undefined
        }
        defaultExpandedKeys={isTree ? ['root'] : undefined}
        {...props}
      />
    );
  }

  /**
   * The element's row is clear of the header and the pinned rows, or starts
   * right under the header when it is taller than the room between them. Only
   * vertically: with headless Chromium's hidden scrollbars, the last column
   * reaches into the gutter.
   */
  function expectRowInView(element: HTMLElement) {
    const target = element.closest('tr')!;
    const sc = scroller();
    const head = grid().querySelector('thead')!.getBoundingClientRect();
    const pinned = grid().querySelector('tr[data-pinned="bottom"]');
    const bottom =
      pinned?.getBoundingClientRect().top ??
      sc.getBoundingClientRect().top + sc.clientTop + sc.clientHeight;
    const bounds = target.getBoundingClientRect();

    if (bounds.height > bottom - head.bottom)
      expect(Math.abs(bounds.top - head.bottom)).toBeLessThanOrEqual(1);
    else expectClear(target);
  }

  async function expectEndsOn(getElement: () => HTMLElement | null) {
    await waitForScrollEnd();
    expect(getElement()).toHaveFocus();
    expectRowInView(getElement()!);
  }

  it.each([
    ['a flat table', false],
    ['a tree', true],
  ])('ends every move on its cell in %s', async (_, isTree) => {
    renderWithRoot(<TallTable isTree={isTree} pinnedBottomRows={[TOTAL]} />);
    await vi.waitFor(() => expect(cell('r0', 'name')).toBeInTheDocument());

    await enterTable();
    if (isTree) await key('{ArrowRight}');

    // The pinned total is the last row: Up from it goes to the last body row.
    await key('{Control>}{End}{/Control}{ArrowUp}');
    await expectEndsOn(() => cell('r199', LAST_COLUMN));

    await key('{PageUp}');
    await expectEndsOn(() => cell('r198', LAST_COLUMN));

    await key('{ArrowUp}');
    await expectEndsOn(() => cell('r197', LAST_COLUMN));

    await key('{Control>}{Home}{/Control}');
    await expectEndsOn(() => cell(isTree ? 'root' : 'r0', 'name'));

    await key('{PageDown}');
    await waitForScrollEnd();
    expect(cell(isTree ? 'root' : 'r0', 'name')).not.toHaveFocus();
    expect(document.activeElement).toBe(
      document.activeElement!.closest('td, th'),
    );
    expectRowInView(document.activeElement as HTMLElement);
  });

  it('ends a far move on its row in a tree', async () => {
    renderWithRoot(<TallTable isTree />);
    await vi.waitFor(() => expect(row('root')).toBeInTheDocument());

    await enterTable();
    expect(row('root')).toHaveFocus();

    await key('{Control>}{End}{/Control}');
    await expectEndsOn(() => row('r199'));
  });

  it.each([
    ['a flat table', false],
    ['a tree', true],
  ])(
    'leaves a pointer scroll alone right after a move in %s',
    async (_, isTree) => {
      renderWithRoot(<TallTable isTree={isTree} overscan={0} />);
      await vi.waitFor(() => expect(cell('r0', 'name')).toBeInTheDocument());

      await enterTable();
      if (isTree) await key('{ArrowRight}');
      await key('{Control>}{End}{/Control}');
      await expectEndsOn(() => cell('r199', LAST_COLUMN));

      // Two quick moves, then a scroll before the table comes to rest.
      await key('{ArrowUp}{ArrowUp}');
      const sc = scroller();

      await wheelOver(sc, -3000);
      await vi.waitFor(() => expect(row('r197')).toBeNull());
      await waitForScrollEnd();

      expect(row('r197')).toBeNull();
      expect(sc).toHaveFocus();
      expect(sc.scrollHeight - sc.clientHeight - sc.scrollTop).toBeGreaterThan(
        2000,
      );

      // The next key moves on from the active cell.
      await key('{ArrowUp}');
      await expectEndsOn(() => cell('r196', LAST_COLUMN));
    },
  );

  it('leaves a scroll alone in the frame after quick moves', async () => {
    renderWithRoot(<TallTable isTree={false} overscan={0} />);
    await vi.waitFor(() => expect(cell('r0', 'name')).toBeInTheDocument());

    const sc = scroller();

    await act(() => {
      sc.scrollTop = 4009;
    });
    await waitForScrollEnd();

    const { left, top } = sc.getBoundingClientRect();
    const start = document
      .elementFromPoint(left + 20, top + 200)!
      .closest<HTMLElement>('td')!;

    await act(() => start.focus({ preventScroll: true }));
    // In one go, a key per frame and then the scroll, before the virtualizer
    // has read where the last move left the scroller.
    await act(async () => {
      for (let move = 0; move < 6; move++) {
        press({ key: 'ArrowDown' });
        await new Promise(requestAnimationFrame);
      }
      sc.scrollTop -= 1800;
    });
    await waitForScrollEnd();

    expect(sc).toHaveFocus();
    // No mounted cell holds the tab stop: the scroll went where it was sent.
    expect(grid().querySelector('td[tabindex="0"]')).toBeNull();
  });

  it('leaves a scroll alone after a move that rendered nothing', async () => {
    renderWithRoot(<TallTable isTree={false} overscan={0} />);
    await vi.waitFor(() => expect(cell('r0', 'name')).toBeInTheDocument());

    const sc = scroller();
    const edge = () => sc.getBoundingClientRect().top + sc.clientHeight;

    // Past rows no one has measured, which a scroll back will measure, to a
    // one-sentence row, which fits the body, with a row before it. Which one
    // comes up depends on the font.
    let next: HTMLElement | undefined;

    for (let step = 0; step < 20 && !next; step++) {
      await act(() => {
        sc.scrollTop = Math.max(4000, sc.scrollTop + 100);
      });
      await waitForScrollEnd();
      next = Array.from(
        grid().querySelectorAll<HTMLElement>(
          'tbody tr[data-element="Row"][data-key]',
        ),
      ).find(
        (element, index) =>
          index > 0 && Number(element.dataset.key!.slice(1)) % 4 === 0,
      );
    }

    const nextKey = next!.dataset.key!;
    const startKey = `r${Number(nextKey.slice(1)) - 1}`;

    // Cut 12px off its end, once the rows measured on the way have settled.
    for (let step = 0; step < 4; step++) {
      await act(() => {
        sc.scrollTop +=
          row(nextKey)!.getBoundingClientRect().bottom - edge() - 12;
      });
      await waitForScrollEnd();
    }
    expect(row(nextKey)!.getBoundingClientRect().bottom - edge()).toBeCloseTo(
      12,
      0,
    );

    // As a pointer press focuses it, which leaves the scroll where it is.
    setInteractionModality('pointer');
    await act(() => cell(startKey, 'name')!.focus({ preventScroll: true }));
    await act(async () => {
      // Already scrolling, so the move's own scroll event renders nothing.
      sc.scrollTop -= 1;
      await new Promise(requestAnimationFrame);
      press({ key: 'ArrowDown' });
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      expect(cell(nextKey, 'name')).toHaveFocus();
      sc.scrollTop -= 1800;
    });
    await waitForScrollEnd();

    expect(sc).toHaveFocus();
    expect(grid().querySelector('td[tabindex="0"]')).toBeNull();
  });
});

describe('DataTable keyboard cell navigation over full-width rows', () => {
  // A full-width group row above every four data rows: g0, r1–r4, g5, …
  const GROUPED = ROWS.map((record, index) =>
    index % 5 === 0
      ? { ...record, id: `g${index}`, name: `Group ${index}` }
      : record,
  );

  function GroupedTable() {
    return (
      <Table
        isVirtualized
        data={GROUPED}
        isFullWidthRow={({ row: record }) => record.id.startsWith('g')}
      />
    );
  }

  /** The first and last body rows wholly on screen, by their row index. */
  function visibleRowRange() {
    const sc = scroller();
    const head = grid().querySelector('thead')!.getBoundingClientRect();
    const bottom =
      sc.getBoundingClientRect().top + sc.clientTop + sc.clientHeight;
    const indices = Array.from(
      grid().querySelectorAll<HTMLElement>('tbody tr[data-row-index]'),
    )
      .filter((tr) => {
        const bounds = tr.getBoundingClientRect();

        return bounds.top >= head.bottom - 1 && bounds.bottom <= bottom + 1;
      })
      .map((tr) => Number(tr.dataset.rowIndex));

    return [Math.min(...indices), Math.max(...indices)] as const;
  }

  const groupCell = (key: string) =>
    row(key)?.querySelector<HTMLElement>('td[data-full-width]') ?? null;

  it('stops on them with the arrows, also past the virtual window', async () => {
    renderWithRoot(<GroupedTable />);
    await vi.waitFor(() => expect(cell('r1', 'name')).toBeInTheDocument());

    // The first row is a full-width one: Tab enters on its one cell.
    await enterTable();
    expect(groupCell('g0')).toHaveFocus();

    await key('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(groupCell('g5')).toHaveFocus();
    expectClear(groupCell('g5')!);

    await key('{ArrowDown}');
    expect(cell('r6', 'name')).toHaveFocus();
    expectClear(cell('r6', 'name')!);

    await key('{ArrowUp}'.repeat(7));
    expect(grid().querySelector('thead [data-key="name"]')).toHaveFocus();

    // Forty full-width rows sit above the last data row, more than the
    // window's overscan: it is scrolled to by its own item.
    await key('{Control>}{End}{/Control}{Home}');
    await vi.waitFor(() => expect(cell('r199', 'name')).toHaveFocus());
    expectClear(cell('r199', 'name')!);

    await key('{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}');
    await vi.waitFor(() => expect(groupCell('g195')).toHaveFocus());
    expectClear(groupCell('g195')!);

    await key('{ArrowUp}');
    await vi.waitFor(() => expect(cell('r194', 'name')).toHaveFocus());
    expectClear(cell('r194', 'name')!);
  });

  it('pages by the rows on screen, full-width ones counted', async () => {
    renderWithRoot(<GroupedTable />);
    await vi.waitFor(() => expect(cell('r1', 'name')).toBeInTheDocument());

    await enterTable();

    let [, lastSeen] = visibleRowRange();

    // Each page starts at most one row past the last one shown, so no row is
    // scrolled past unseen.
    for (let page = 0; page < 3; page++) {
      const from = document.activeElement;

      await key('{PageDown}');
      await vi.waitFor(() => expect(document.activeElement).not.toBe(from));
      expectClear(document.activeElement as HTMLElement);

      const [first, last] = visibleRowRange();

      expect(first).toBeLessThanOrEqual(lastSeen + 1);
      lastSeen = last;
    }
  });
});

describe('DataTable keyboard navigation in a virtualized tree', () => {
  // One root with 120 children, then 20 roots with three each: 201 rows,
  // all expanded.
  const values = (index: number) =>
    Object.fromEntries(
      Array.from({ length: COLUMN_COUNT - 1 }, (_, column) => [
        `c${column + 1}`,
        index * 100 + column + 1,
      ]),
    );
  const leaf = (id: string, index: number): Row => ({
    id,
    name: `Item ${id}`,
    ...values(index),
  });
  const CHILDREN = new Map<string, Row[]>([
    [
      'big',
      Array.from({ length: 120 }, (_, child) => leaf(`big-${child}`, child)),
    ],
    ...Array.from({ length: 20 }, (_, group): [string, Row[]] => [
      `g${group}`,
      Array.from({ length: 3 }, (_, child) =>
        leaf(`g${group}-${child}`, group * 3 + child),
      ),
    ]),
  ]);
  const ROOTS: Row[] = [...CHILDREN.keys()].map((id, index) => ({
    id,
    name: `Group ${id}`,
    ...values(index),
  }));

  function TreeTable(props: Partial<CubeDataTableProps<Row>>) {
    return (
      <Table
        isVirtualized
        data={ROOTS}
        getRowChildren={(record) => CHILDREN.get(record.id)}
        defaultExpandedKeys={[...CHILDREN.keys()]}
        columns={[
          { ...COLUMNS[0], pin: 'start' },
          ...COLUMNS.slice(1, -1),
          { ...COLUMNS[COLUMN_COUNT - 1], pin: 'end' },
        ]}
        {...props}
      />
    );
  }

  const bodyRows = () =>
    Array.from(
      grid().querySelectorAll<HTMLElement>(
        'tbody tr[data-element="Row"][data-key]',
      ),
    );

  /**
   * Focus stays put, with nothing pulling it back to an earlier row, and its
   * row is on screen. Under Playwright's headless `--hide-scrollbars`, the
   * scrollbars in the stable gutter have no thickness and a pinned end cell
   * reaches into the gutter, so only its row is checked there.
   */
  async function expectSettledOn(element: HTMLElement) {
    await waitFrames(4);
    expect(element).toHaveFocus();
    expectClear(
      element.getAttribute('data-pin') === 'end'
        ? element.closest('tr')!
        : element,
    );
  }

  it('reaches unmounted rows from a row', async () => {
    renderWithRoot(<TreeTable />);
    await vi.waitFor(() => expect(row('big')).toBeInTheDocument());

    await enterTable();
    expect(row('big')).toHaveFocus();

    await key('{Control>}{End}{/Control}');
    await vi.waitFor(() => expect(row('g19-2')).toHaveFocus());
    await expectSettledOn(row('g19-2')!);

    await key('{Control>}{Home}{/Control}');
    await vi.waitFor(() => expect(row('big')).toHaveFocus());

    // Page down until the root has left the window.
    for (let page = 0; page < 20 && row('big'); page++) {
      const from = document.activeElement;

      await key('{PageDown}');
      await vi.waitFor(() => expect(document.activeElement).not.toBe(from));
      expectClear(document.activeElement as HTMLElement);
    }
    expect(row('big')).toBeNull();

    // Left on a leaf goes to its parent, scrolled back in.
    await key('{ArrowLeft}');
    await vi.waitFor(() => expect(row('big')).toHaveFocus());
    await expectSettledOn(row('big')!);

    // Right on an expanded row enters its first cell, in the pinned column.
    await key('{ArrowRight}');
    expect(cell('big', 'name')).toHaveFocus();
  });

  it('pages its rows alike with and without cell navigation, between pinned rows', async () => {
    async function pages(props: Partial<CubeDataTableProps<Row>>) {
      const { unmount } = renderWithRoot(
        <TreeTable
          pinnedTopRows={[{ id: 'top', name: 'Top' }]}
          pinnedBottomRows={[TOTAL]}
          {...props}
        />,
      );

      await vi.waitFor(() => expect(row('big')).toBeInTheDocument());
      await act(() => row('big')!.focus());

      const reached: (string | undefined)[] = [];

      for (const name of ['{PageDown}', '{PageDown}', '{PageUp}']) {
        await key(name);
        await waitForScrollEnd();

        const active = document.activeElement as HTMLElement;

        expect(active.tagName).toBe('TR');
        expectClear(active);
        reached.push(active.dataset.key);
      }
      unmount();

      return reached;
    }

    const withCells = await pages({});

    // A page on, another, and back: not the last row, or the first.
    expect(withCells[0]).toBe(withCells[2]);
    expect(withCells[0]).not.toBe('big');
    expect(withCells[1]).not.toBe('g19-2');
    expect(await pages({ cellSelectionMode: 'none' })).toEqual(withCells);
  });

  it('rings a focused row as it does a cell, over its pinned cells and in forced colors', async () => {
    const ringWidth = (element: HTMLElement) =>
      getComputedStyle(element, '::after').outlineWidth;

    renderWithRoot(<TreeTable />);
    await vi.waitFor(() => expect(row('big')).toBeInTheDocument());

    await enterTable();
    const focused = row('big')!;

    expect(focused).toHaveFocus();
    expect(focused.matches(':focus-visible')).toBe(true);

    // Read from the screen, 1px inside the row: its top edge over a
    // scrolling cell, and its start edge over the pinned cell, which would
    // paint over an outline on the `<tr>` itself.
    const sc = scroller();
    const view = sc.getBoundingClientRect();
    const bounds = focused.getBoundingClientRect();
    const top = bounds.top - view.top;
    const pixel = await screenshotPixels(sc);
    const focus = rgbOf(getComputedStyle(sc).getPropertyValue('--focus-color'));

    expect(
      document
        .elementFromPoint(bounds.left + 1, bounds.top + bounds.height / 2)
        ?.closest('[data-pin="start"]'),
    ).not.toBeNull();
    expect(colorDistance(pixel(view.width / 2, top + 1), focus)).toBeLessThan(
      16,
    );
    expect(
      colorDistance(
        pixel(bounds.left - view.left + 1, top + bounds.height / 2),
        focus,
      ),
    ).toBeLessThan(16);

    // A cell takes the ring over; the row's goes.
    await key('{ArrowRight}');
    expect(cell('big', 'name')).toHaveFocus();
    expect(ringWidth(focused)).toBe('0px');

    await cdp().send('Emulation.setEmulatedMedia', {
      features: [{ name: 'forced-colors', value: 'active' }],
    });

    try {
      expect(matchMedia('(forced-colors: active)').matches).toBe(true);
      // Forced colors paint a transparent outline, so a resting row must
      // draw none at all.
      expect(ringWidth(focused)).toBe('0px');

      // They also drop the focus fill, which leaves the ring to mark the row.
      await key('{ArrowLeft}');
      expect(focused).toHaveFocus();
      expect(getComputedStyle(focused, '::after').outlineStyle).toBe('solid');
      expect(ringWidth(focused)).not.toBe('0px');
    } finally {
      await cdp().send('Emulation.setEmulatedMedia', { features: [] });
    }
  });

  it('reaches unmounted rows and columns from a cell, and hands back to the row', async () => {
    renderWithRoot(<TreeTable />);
    await vi.waitFor(() => expect(row('big')).toBeInTheDocument());

    await enterTable();
    await key('{ArrowDown}{ArrowRight}');
    expect(cell('big-0', 'name')).toHaveFocus();

    // The pinned end column, then the column the window has not mounted
    // beside it.
    await key('{End}');
    const last = `c${COLUMN_COUNT - 1}`;
    const beforeLast = `c${COLUMN_COUNT - 2}`;

    await vi.waitFor(() => expect(cell('big-0', last)).toHaveFocus());
    await key('{ArrowLeft}');
    await vi.waitFor(() => expect(cell('big-0', beforeLast)).toHaveFocus());
    await expectSettledOn(cell('big-0', beforeLast)!);

    await key('{Control>}{End}{/Control}');
    await vi.waitFor(() => expect(cell('g19-2', last)).toHaveFocus());
    await expectSettledOn(cell('g19-2', last)!);

    await key('{PageUp}');
    await vi.waitFor(() => expect(cell('g19-2', last)).not.toHaveFocus());
    await expectSettledOn(document.activeElement as HTMLElement);

    // Home, then Left on the first cell: back to its row.
    const pagedTo = document.activeElement!.closest('tr')!.dataset.key!;

    await key('{Home}{ArrowLeft}');
    expect(row(pagedTo)).toHaveFocus();
    await expectSettledOn(row(pagedTo)!);

    await key('{Control>}{Home}{/Control}');
    await vi.waitFor(() => expect(row('big')).toHaveFocus());

    await key('{ArrowRight}{ArrowRight}');
    expect(cell('big', 'c1')).toHaveFocus();

    await key('{Control>}{End}{/Control}{Home}');
    await vi.waitFor(() => expect(cell('g19-2', 'name')).toHaveFocus());
    await expectSettledOn(cell('g19-2', 'name')!);
  });

  it.each([
    ['at rest', false],
    ['mid-scroll', true],
  ])(
    'takes a key pressed while a far cell scrolls in, %s',
    async (_, isScrolling) => {
      renderWithRoot(<TreeTable columns={COLUMNS} />);
      await vi.waitFor(() => expect(row('big')).toBeInTheDocument());

      await enterTable();
      await key('{ArrowRight}{ArrowRight}');
      expect(cell('big', 'c1')).toHaveFocus();

      expect(
        await pressHomeWhileFarCellMounts(cell('big', 'c1')!, isScrolling),
      ).toBe(true);
      await vi.waitFor(() => expect(cell('g19-1', 'name')).toHaveFocus());
      await waitForScrollRest();
      await expectSettledOn(cell('g19-1', 'name')!);
    },
  );

  it('parks a row’s focus when the window unmounts it, and takes none back once it left', async () => {
    renderWithRoot(<TreeTable />);
    await vi.waitFor(() => expect(row('big')).toBeInTheDocument());

    await enterTable();
    await key('{ArrowDown}');
    expect(row('big-0')).toHaveFocus();

    const sc = scroller();

    await wheelOver(sc, 3000);
    await vi.waitFor(() => expect(row('big-0')).toBeNull());
    await vi.waitFor(() => expect(sc).toHaveFocus());

    // The next key brings focus back to the row, scrolled in.
    await key('{ArrowDown}');
    await vi.waitFor(() => expect(row('big-0')).toHaveFocus());
    await expectSettledOn(row('big-0')!);

    // Focus that left the grid stays out when the row mounts again.
    await wheelOver(sc, 3000);
    await vi.waitFor(() => expect(sc).toHaveFocus());

    const after = screen.getByRole('button', { name: 'After' });

    await act(() => after.focus());
    await act(() => {
      sc.scrollTop = 0;
    });
    await vi.waitFor(() => expect(row('big-0')).toBeInTheDocument());
    await waitFrames(4);
    expect(after).toHaveFocus();
  });

  it('keeps a row the arrows reach clear of the header, one row per press, with navigation off', async () => {
    renderWithRoot(<TreeTable cellSelectionMode="none" />);
    await vi.waitFor(() => expect(row('big')).toBeInTheDocument());

    const sc = scroller();
    const head = () => grid().querySelector('thead')!.getBoundingClientRect();
    const bottom = () =>
      sc.getBoundingClientRect().top + sc.clientTop + sc.clientHeight;

    // Each press scrolls at most the row it moves to: never the browser's
    // centring of a row below the edge.
    async function press(input: string) {
      const from = document.activeElement;
      const scrolledFrom = sc.scrollTop;

      await key(input);
      await vi.waitFor(() => expect(document.activeElement).not.toBe(from));
      await waitFrames(2);

      const active = document.activeElement as HTMLElement;

      expectClear(active);
      expect(Math.abs(sc.scrollTop - scrolledFrom)).toBeLessThanOrEqual(
        active.getBoundingClientRect().height + 1,
      );
    }

    await act(() => {
      sc.scrollTop = 2000;
    });
    await waitFrames(4);

    // Up from the first row below the header, whose previous row is under it.
    const first = bodyRows().find(
      (element) => element.getBoundingClientRect().top >= head().bottom - 0.5,
    )!;

    await act(() => first.focus({ preventScroll: true }));
    for (let step = 0; step < 3; step++) await press('{ArrowUp}');

    // Down from the last row above the scroller's bottom edge, past it more
    // than once.
    const last = bodyRows()
      .reverse()
      .find(
        (element) => element.getBoundingClientRect().bottom <= bottom() + 0.5,
      )!;

    await act(() => last.focus({ preventScroll: true }));
    for (let step = 0; step < 5; step++) await press('{ArrowDown}');
  });

  it('reveals a row that takes focus once it mounts, with navigation off', async () => {
    renderWithRoot(<TreeTable cellSelectionMode="none" overscan={0} />);
    await vi.waitFor(() => expect(row('big')).toBeInTheDocument());

    const sc = scroller();
    const head = () => grid().querySelector('thead')!.getBoundingClientRect();
    const bottom = () =>
      sc.getBoundingClientRect().top + sc.clientTop + sc.clientHeight;
    const keyBeside = (element: HTMLElement, offset: number) => {
      const rows = bodyRows();

      return rows[rows.indexOf(element) + offset].dataset.key!;
    };

    /** Scrolls by `step` until the window unmounts `beside`, but not `from`. */
    async function scrollUntilUnmounted(
      from: string,
      beside: string,
      step: number,
    ) {
      for (let tries = 0; tries < 40 && row(beside); tries++) {
        await act(() => {
          sc.scrollTop += step;
        });
        await waitFrames(2);
      }
      expect(row(beside)).toBeNull();
      expect(row(from)).not.toBeNull();
    }

    await act(() => {
      sc.scrollTop = 2000;
    });
    await waitFrames(4);

    // Down from the last row the window mounts: its next row mounts only
    // once the table scrolls to it, and lands at the bottom edge, not centred.
    const down = bodyRows().find(
      (element) => element.getBoundingClientRect().top >= head().bottom - 0.5,
    )!;
    const downKey = down.dataset.key!;
    const below = keyBeside(down, 1);

    await act(() => down.focus({ preventScroll: true }));
    await scrollUntilUnmounted(downKey, below, -8);
    await key('{ArrowDown}');
    await vi.waitFor(() => expect(row(below)).toHaveFocus());
    await waitFrames(4);
    expect(row(below)).toHaveFocus();
    expectClear(row(below)!);
    expect(
      bottom() - row(below)!.getBoundingClientRect().bottom,
    ).toBeLessThanOrEqual(1);

    // Up from the first row the window mounts: its previous row lands below
    // the sticky header.
    const up = bodyRows().find(
      (element) => element.getBoundingClientRect().top >= head().bottom - 0.5,
    )!;
    const upKey = up.dataset.key!;
    const above = keyBeside(up, -1);

    await act(() => up.focus({ preventScroll: true }));
    await scrollUntilUnmounted(upKey, above, 8);
    await key('{ArrowUp}');
    await vi.waitFor(() => expect(row(above)).toHaveFocus());
    await waitFrames(4);
    expect(row(above)).toHaveFocus();
    expectClear(row(above)!);
  });

  describe('right to left', () => {
    function RtlTreeTable(props: Partial<CubeDataTableProps<Row>>) {
      return (
        <div dir="rtl">
          <TreeTable {...props} />
        </div>
      );
    }

    it('enters and expands with Left, and leaves and collapses with Right', async () => {
      renderWithRoot(<RtlTreeTable />);
      await vi.waitFor(() => expect(row('big')).toBeInTheDocument());

      await enterTable();
      expect(row('big')).toHaveFocus();

      // Left, the way the cells read, enters the row's first cell, and Right
      // goes back out to the row.
      await key('{ArrowLeft}');
      expect(cell('big', 'name')).toHaveFocus();
      await key('{ArrowLeft}');
      expect(cell('big', 'c1')).toHaveFocus();
      await key('{ArrowRight}{ArrowRight}');
      expect(row('big')).toHaveFocus();

      await key('{ArrowRight}');
      expect(row('big')).toHaveAttribute('aria-expanded', 'false');
      await key('{ArrowLeft}');
      expect(row('big')).toHaveAttribute('aria-expanded', 'true');
      expect(row('big')).toHaveFocus();

      // Right on a leaf goes to its parent.
      await key('{ArrowDown}{ArrowRight}');
      expect(row('big')).toHaveFocus();
    });

    it('expands with Left and collapses with Right with navigation off', async () => {
      renderWithRoot(<RtlTreeTable cellSelectionMode="none" />);
      await vi.waitFor(() => expect(row('big')).toBeInTheDocument());

      await act(() => row('big')!.focus());

      // Left on an expanded row goes to its first child, and on a leaf does
      // nothing.
      await key('{ArrowLeft}');
      expect(row('big-0')).toHaveFocus();
      await key('{ArrowLeft}');
      expect(row('big-0')).toHaveFocus();

      // Right goes to the parent, then collapses it.
      await key('{ArrowRight}');
      expect(row('big')).toHaveFocus();
      await key('{ArrowRight}');
      expect(row('big')).toHaveAttribute('aria-expanded', 'false');
      await key('{ArrowLeft}');
      expect(row('big')).toHaveAttribute('aria-expanded', 'true');
    });
  });
});

describe('DataTable cell menu', () => {
  const ITEMS = (
    <>
      <Menu.Item key="copy">Copy value</Menu.Item>
      <Menu.Item key="filter">Filter by value</Menu.Item>
    </>
  );

  function MenuTable(props: Partial<CubeDataTableProps<Row>>) {
    return (
      <Table columns={COLUMNS.slice(0, 4)} cellMenu={() => ITEMS} {...props} />
    );
  }

  const popover = () => screen.getByTestId('Popover').getBoundingClientRect();

  async function rightClick(element: HTMLElement, x?: number, y?: number) {
    await act(() =>
      realInput.click(element, {
        button: 'right',
        ...(x != null && y != null ? { position: { x, y } } : {}),
      }),
    );
  }

  it('opens at the pointer on a right-click, and a press elsewhere closes it', async () => {
    renderWithRoot(<MenuTable />);
    await vi.waitFor(() => expect(cell('r1', 'c1')).toBeInTheDocument());

    const target = cell('r1', 'c1')!;
    const bounds = target.getBoundingClientRect();

    await rightClick(target, 10, 10);
    await screen.findByRole('menuitem', { name: 'Copy value' });

    await vi.waitFor(() => {
      const rect = popover();

      expect(Math.abs(rect.left - (bounds.left + 10))).toBeLessThan(16);
      expect(Math.abs(rect.top - (bounds.top + 10))).toBeLessThan(16);
    });

    await act(() =>
      realInput.click(screen.getByRole('button', { name: 'Before' })),
    );
    await vi.waitFor(() =>
      expect(screen.queryByRole('menu')).not.toBeInTheDocument(),
    );
  });

  it('keeps the range on a right-click inside it', async () => {
    renderWithRoot(<MenuTable />);
    await vi.waitFor(() => expect(cell('r1', 'c1')).toBeInTheDocument());

    await enterTable();
    await key('{Shift>}{ArrowDown}{ArrowRight}{/Shift}');
    expect(selectedCount()).toBe(4);

    await rightClick(cell('r0', 'c1')!);
    await screen.findByRole('menuitem', { name: 'Copy value' });
    expect(selectedCount()).toBe(4);
  });

  it('opens on a click on the selected cell', async () => {
    renderWithRoot(<MenuTable />);
    await vi.waitFor(() => expect(cell('r1', 'c1')).toBeInTheDocument());

    await act(() => realInput.click(cell('r1', 'c1')!));
    expect(selectedCount()).toBe(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await act(() => realInput.click(cell('r1', 'c1')!));
    await screen.findByRole('menuitem', { name: 'Copy value' });
  });

  it.each([
    ['Shift+F10', '{Shift>}{F10}{/Shift}'],
    ['the Menu key', '{ContextMenu}'],
  ])(
    'opens at the cell with %s, and focus returns on Escape',
    async (_, keys) => {
      renderWithRoot(<MenuTable />);
      await vi.waitFor(() => expect(cell('r1', 'c1')).toBeInTheDocument());

      await enterTable();
      await key('{ArrowDown}{ArrowRight}');
      await key(keys);

      await vi.waitFor(() =>
        expect(
          screen.getByRole('menuitem', { name: 'Copy value' }),
        ).toHaveFocus(),
      );

      const bounds = cell('r1', 'c1')!.getBoundingClientRect();
      const rect = popover();

      // Anchored to the cell: overlapping it across, and next to it down.
      expect(rect.left).toBeLessThan(bounds.right);
      expect(rect.right).toBeGreaterThan(bounds.left);
      expect(
        Math.min(
          Math.abs(rect.top - bounds.bottom),
          Math.abs(rect.bottom - bounds.top),
        ),
      ).toBeLessThan(16);
      // Only one menu: the key's own `contextmenu` opened nothing over it.
      expect(screen.getAllByRole('menu')).toHaveLength(1);

      await key('{Escape}');
      await vi.waitFor(() =>
        expect(screen.queryByRole('menu')).not.toBeInTheDocument(),
      );
      expect(cell('r1', 'c1')).toHaveFocus();
    },
  );

  it('brings parked focus back to the active cell on Shift+F10, and the next press opens its menu', async () => {
    renderWithRoot(<MenuTable isVirtualized />);
    await vi.waitFor(() => expect(cell('r1', 'c1')).toBeInTheDocument());

    await enterTable();
    await key('{ArrowDown}{ArrowDown}{ArrowRight}');
    await wheelOver(scroller(), 3000);
    await vi.waitFor(() => expect(row('r2')).toBeNull());
    await vi.waitFor(() => expect(scroller()).toHaveFocus());

    await key('{Shift>}{F10}{/Shift}');
    await vi.waitFor(() => expect(cell('r2', 'c1')).toHaveFocus());
    expectClear(cell('r2', 'c1')!);
    // Neither a menu of the table's nor the key's own `contextmenu`.
    await waitFrames(2);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await key('{Shift>}{F10}{/Shift}');
    await vi.waitFor(() =>
      expect(
        screen.getByRole('menuitem', { name: 'Copy value' }),
      ).toHaveFocus(),
    );
  });

  it('leaves the table where a scroll that closed a keyboard-opened menu put it', async () => {
    // Not windowed, so the cell is still there to take focus back.
    renderWithRoot(<MenuTable isVirtualized={false} />);
    await vi.waitFor(() => expect(cell('r1', 'c1')).toBeInTheDocument());

    await enterTable();
    await key('{ArrowDown}{ArrowRight}{Shift>}{F10}{/Shift}');
    await vi.waitFor(() =>
      expect(
        screen.getByRole('menuitem', { name: 'Copy value' }),
      ).toHaveFocus(),
    );

    await act(() => scroller().scrollTo({ top: 400 }));
    await vi.waitFor(() =>
      expect(screen.queryByRole('menu')).not.toBeInTheDocument(),
    );
    await vi.waitFor(() => expect(cell('r1', 'c1')).toHaveFocus());
    await waitFrames(2);

    expect(scroller().scrollTop).toBe(400);
  });

  it('closes when the table scrolls', async () => {
    renderWithRoot(<MenuTable />);
    await vi.waitFor(() => expect(cell('r1', 'c1')).toBeInTheDocument());

    await rightClick(cell('r1', 'c1')!);
    await screen.findByRole('menuitem', { name: 'Copy value' });
    await waitFrames(2);

    await act(() => scroller().scrollTo({ top: 200 }));
    await vi.waitFor(() =>
      expect(screen.queryByRole('menu')).not.toBeInTheDocument(),
    );
  });

  it('leaves selected text to the browser’s menu', async () => {
    renderWithRoot(<MenuTable />);
    await vi.waitFor(() => expect(cell('r1', 'name')).toBeInTheDocument());

    const target = cell('r1', 'name')!;
    const label = target.querySelector('[data-qa="TextItem"]') ?? target;

    await act(() => {
      const range = document.createRange();

      range.selectNodeContents(label);
      document.getSelection()!.removeAllRanges();
      document.getSelection()!.addRange(range);
    });

    await rightClick(target);
    await waitFrames(2);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});

describe('DataTable scrollToCell', () => {
  const SENTENCE =
    'A long sentence that wraps over many lines in one narrow column. ';
  /** A windowed table with something stuck to every edge. */
  const PINNED: Partial<CubeDataTableProps<Row>> = {
    isVirtualized: true,
    columns: [
      { ...COLUMNS[0], pin: 'start' },
      ...COLUMNS.slice(1, -1),
      { ...COLUMNS[COLUMN_COUNT - 1], pin: 'end' },
    ],
    pinnedTopRows: [{ id: 'top', name: 'Top' }],
    pinnedBottomRows: [TOTAL],
  };
  const apiRef = createRef<CubeDataTableApi>();

  const scrollTo = (rowKey: string, columnKey: string) =>
    apiRef.current!.scrollToCell(rowKey, columnKey);

  /** What a call says, or `pending` when it says nothing for a while. */
  const outcomeOf = (call: Promise<boolean>, time = 5000) =>
    Promise.race([call, wait(time).then(() => 'pending')]);

  /** Clear of the top pinned rows too, which `expectClear` leaves out. */
  function expectInView(element: HTMLElement | null) {
    expect(element).toBeInTheDocument();
    expectClear(element!);

    const pinned = grid().querySelector('tr[data-pinned="top"]');

    if (pinned && !element!.closest('[data-pinned]'))
      expect(element!.getBoundingClientRect().top).toBeGreaterThanOrEqual(
        pinned.getBoundingClientRect().bottom - 1,
      );
  }

  /** In view when the call says so, and still there once the table rests. */
  async function expectReached(rowKey: string, columnKey: string) {
    expect(await outcomeOf(scrollTo(rowKey, columnKey))).toBe(true);
    expectInView(cell(rowKey, columnKey));
    await waitForScrollEnd();
    expectInView(cell(rowKey, columnKey));
  }

  async function renderTable(
    props: Partial<CubeDataTableProps<Row>> = {},
    firstRow = 'r0',
  ) {
    const result = renderWithRoot(<Table apiRef={apiRef} {...props} />);

    await vi.waitFor(() => expect(row(firstRow)).toBeInTheDocument());
    await waitForScrollRest();

    return result;
  }

  it('brings an unmounted row and column clear of everything pinned', async () => {
    await renderTable(PINNED);
    expect(cell('r150', 'c20')).toBeNull();

    await expectReached('r150', 'c20');
    await expectReached('r3', 'c2');
    await expectReached('r3', 'c27');
    await expectReached('r199', 'c1');
    await expectReached('r0', 'c14');
  });

  it('scrolls only sideways for a pinned row, and only down for a pinned column', async () => {
    await renderTable(PINNED);

    expect(await outcomeOf(scrollTo('pinnedBottom:total', 'c20'))).toBe(true);
    expect(scroller().scrollTop).toBe(0);
    expect(scroller().scrollLeft).toBeGreaterThan(0);

    const { scrollLeft } = scroller();

    await expectReached('r150', 'name');
    expect(scroller().scrollLeft).toBe(scrollLeft);
  });

  it('leaves a cell in view where it is', async () => {
    await renderTable(PINNED);
    await expectReached('r150', 'c20');

    const { scrollTop, scrollLeft } = scroller();

    expect(await outcomeOf(scrollTo('r149', 'c20'))).toBe(true);
    expect(scroller()).toMatchObject({ scrollTop, scrollLeft });
  });

  it('ends on the cell over rows of very different heights', async () => {
    await renderTable({
      ...PINNED,
      overscan: 0,
      height: '700px',
      data: ROWS.map((record, index) => ({
        ...record,
        c1: SENTENCE.repeat(1 + (index % 4)),
      })),
      columns: PINNED.columns!.map((column) =>
        column.key === 'c1' ? { ...column, autoHeight: true } : column,
      ),
    });

    for (const key of ['r150', 'r40', 'r199', 'r97', 'r0', 'r3'])
      await expectReached(key, 'c20');
  });

  it('scrolls what holds a table with no height of its own', async () => {
    renderWithRoot(
      <div
        data-qa="Panel"
        style={{ height: 300, overflow: 'auto', scrollBehavior: 'smooth' }}
      >
        <Table isAutoHeight apiRef={apiRef} height={undefined} />
      </div>,
    );
    await vi.waitFor(() => expect(row('r0')).toBeInTheDocument());

    expect(await outcomeOf(scrollTo('r150', 'c20'))).toBe(true);

    const panel = screen.getByTestId('Panel').getBoundingClientRect();
    const bounds = cell('r150', 'c20')!.getBoundingClientRect();

    expect(bounds.top).toBeGreaterThanOrEqual(panel.top - 1);
    expect(bounds.bottom).toBeLessThanOrEqual(panel.bottom + 1);
  });

  it.each([
    ['client-sorted rows', {}],
    ['rows with no window', { isVirtualized: false }],
  ])('turns to the page of a row, in %s', async (_, props) => {
    const onPageChange = vi.fn();

    await renderTable(
      {
        paginationMode: 'client',
        pageSize: 60,
        sortMode: 'client',
        defaultSorts: [{ columnKey: 'c1', direction: 'desc' }],
        onPageChange,
        ...props,
      },
      'r199',
    );
    // The bottom of a long page, before a page of 20 rows.
    await act(async () => {
      scroller().scrollTop = scroller().scrollHeight;
    });

    // Sorted from r199 down: r5 is on the last page.
    await expectReached('r5', 'c20');
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(4);
    await expectReached('r130', 'c3');
    expect(onPageChange).toHaveBeenLastCalledWith(2);
  });

  it('waits for a controlled page that follows some renders later', async () => {
    function Paged() {
      const [page, setPage] = useState(1);

      return (
        <Table
          apiRef={apiRef}
          paginationMode="client"
          pageSize={50}
          page={page}
          onPageChange={(next) => void wait(100).then(() => setPage(next))}
        />
      );
    }

    renderWithRoot(<Paged />);
    await vi.waitFor(() => expect(row('r0')).toBeInTheDocument());
    await expectReached('r120', 'c20');
  });

  it('waits for a page its owner never turns until something ends the call', async () => {
    const onPageChange = vi.fn();

    await renderTable({
      paginationMode: 'client',
      pageSize: 50,
      page: 1,
      onPageChange,
    });

    const ignored = scrollTo('r120', 'c1');

    expect(await outcomeOf(ignored, 500)).toBe('pending');
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(3);

    const newer = scrollTo('r130', 'c1');

    expect(await outcomeOf(ignored)).toBe(false);
    expect(await outcomeOf(newer, 500)).toBe('pending');
    await wheelOver(scroller(), 100);
    expect(await outcomeOf(newer)).toBe(false);
  });

  it('gives up when another page is turned to instead', async () => {
    function Paged() {
      const [page, setPage] = useState(1);

      return (
        <Table
          apiRef={apiRef}
          paginationMode="client"
          pageSize={50}
          page={page}
          onPageChange={() => setPage(2)}
        />
      );
    }

    renderWithRoot(<Paged />);
    await vi.waitFor(() => expect(row('r0')).toBeInTheDocument());
    expect(await outcomeOf(scrollTo('r120', 'c1'))).toBe(false);
  });

  it('reaches a tree row on another page and a full-width row', async () => {
    const roots = ROWS.slice(0, 100);
    const children = new Map(
      roots.map((root) => [
        root.id,
        [1, 2].map((index) => ({ ...root, id: `${root.id}-${index}` })),
      ]),
    );

    await renderTable({
      data: roots,
      getRowChildren: (record) => children.get(record.id),
      defaultExpandedKeys: roots.slice(0, 80).map((root) => root.id),
      isFullWidthRow: ({ tree }) => !!tree?.hasChildren,
      paginationMode: 'client',
      pageSize: 30,
    });

    await expectReached('r70-2', 'c20');
    expect(await outcomeOf(scrollTo('r65', 'c20'))).toBe(true);
    expectClear(row('r65')!.querySelector<HTMLElement>('td[data-full-width]')!);

    // Under a collapsed parent: nothing expands, and no page turns.
    expect(await outcomeOf(scrollTo('r95-1', 'c20'))).toBe(false);
    expect(row('r65')).toBeInTheDocument();
    expect(await outcomeOf(scrollTo('r95', 'c20'))).toBe(true);
  });

  it('leaves focus outside the table and the range alone', async () => {
    const onCellRangeChange = vi.fn();

    await renderTable({ onCellRangeChange });
    await act(() => realInput.click(cell('r2', 'c1')!));
    onCellRangeChange.mockClear();

    const before = screen.getByRole('button', { name: 'Before' });

    await act(() => before.focus());
    await expectReached('r150', 'c20');
    expect(before).toHaveFocus();

    await expectReached('r2', 'c1');
    expect(selectedCount()).toBe(1);
    expect(cell('r2', 'c1')).toHaveAttribute('data-cell-selected');
    expect(onCellRangeChange).not.toHaveBeenCalled();
  });

  it('keeps the active cell of a table it scrolls away from', async () => {
    await renderTable();
    await enterTable();
    await key('{ArrowRight}');

    await expectReached('r150', 'c20');
    expect(scroller()).toHaveFocus();

    await key('{ArrowDown}');
    await vi.waitFor(() => expect(cell('r1', 'c1')).toHaveFocus());
  });

  it('works with cell selection off', async () => {
    await renderTable({ ...PINNED, cellSelectionMode: 'none' });
    await expectReached('r150', 'c20');
  });

  it('answers each of two calls in a row', async () => {
    await renderTable(PINNED);

    const calls = [scrollTo('r150', 'c20'), scrollTo('r60', 'c5')];

    expect(await outcomeOf(calls[1])).toBe(true);
    expect(await calls[0]).toBe(false);
    expectInView(cell('r60', 'c5'));
    await waitForScrollEnd();
    expectInView(cell('r60', 'c5'));
  });

  it.each([
    [
      'a scroll of the user’s, which stays',
      () => {
        scroller().scrollTop = 1200;
      },
    ],
    [
      'a sideways one',
      () => {
        scroller().scrollLeft = 400;
      },
    ],
  ])('ends with %s', async (_, scroll) => {
    await renderTable(PINNED);

    const call = scrollTo('r150', 'c20');

    scroll();

    const { scrollTop, scrollLeft } = scroller();

    expect(await outcomeOf(call)).toBe(false);
    await waitForScrollEnd();
    expect(scroller()).toMatchObject({ scrollTop, scrollLeft });
  });

  it('ends with a key that moves the active cell', async () => {
    await renderTable();
    await enterTable();

    const call = scrollTo('r150', 'c20');

    press({ key: 'ArrowDown' });
    expect(await outcomeOf(call)).toBe(false);
    await waitForScrollEnd();
    expect(cell('r1', 'name')).toHaveFocus();
    expectClear(cell('r1', 'name')!);
  });

  it('ends with the table', async () => {
    const { unmount } = await renderTable(PINNED);
    const api = apiRef.current!;
    const call = scrollTo('r150', 'c20');

    unmount();
    expect(await outcomeOf(call)).toBe(false);
    expect(apiRef.current).toBeNull();
    expect(await outcomeOf(api.scrollToCell('r1', 'c1'))).toBe(false);
  });

  it.each([
    ['a windowed table', PINNED],
    ['a table with no window', { ...PINNED, isVirtualized: false }],
  ])('waits in a hidden tab for the size of %s', async (_, props) => {
    renderWithRoot(
      <div data-qa="Tab" style={{ display: 'none' }}>
        <Table apiRef={apiRef} {...props} />
      </div>,
    );
    await vi.waitFor(() => expect(apiRef.current).not.toBeNull());

    const call = scrollTo('r150', 'c20');

    expect(await outcomeOf(call, 500)).toBe('pending');
    screen.getByTestId('Tab').style.display = '';
    expect(await outcomeOf(call)).toBe(true);
    expectInView(cell('r150', 'c20'));
    await waitForScrollEnd();
    expectInView(cell('r150', 'c20'));
  });

  it('waits for a height while the width is known', async () => {
    await renderTable({ isVirtualized: false, height: '0px' });
    await vi.waitFor(() => expect(scroller().clientHeight).toBe(0));

    const call = scrollTo('r150', 'c20');

    expect(await outcomeOf(call, 500)).toBe('pending');
    grid().closest<HTMLElement>('[data-qa="DataTable"]')!.style.height =
      '320px';
    expect(await outcomeOf(call)).toBe(true);
    expectInView(cell('r150', 'c20'));
  });

  it('takes a call from the effect that mounts the table', async () => {
    let call: Promise<boolean>;

    function Page() {
      useEffect(() => {
        call = scrollTo('r150', 'c20');
      }, []);

      return (
        <Table
          {...PINNED}
          apiRef={apiRef}
          columns={PINNED.columns!.map((column) => ({
            ...column,
            width: 'content' as const,
          }))}
        />
      );
    }

    renderWithRoot(<Page />);
    expect(await outcomeOf(call!)).toBe(true);
    expectInView(cell('r150', 'c20'));
    await waitForScrollEnd();
    expectInView(cell('r150', 'c20'));
  });

  it('measures a row that slides after a sort at its new place', async () => {
    await renderTable({
      data: ROWS.slice(0, 20),
      isVirtualized: false,
      columns: COLUMNS.map((column) => ({ ...column, isSortable: true })),
      defaultSorts: [{ columnKey: 'c1', direction: 'asc' }],
    });
    await act(() =>
      realInput.click(screen.getByRole('columnheader', { name: 'Column 1' })),
    );

    // Sliding from a place in view to one below the edge.
    const animations = row('r5')!.getAnimations();

    expect(animations.map(({ id }) => id)).toContain('row-move');
    for (const animation of animations) animation.currentTime = 0;
    await expectReached('r5', 'c1');
  });

  it('answers after the table moved in the page, which resets its scroll', async () => {
    const { container } = await renderTable(PINNED);

    for (const [key, column] of [
      ['r0', 'c1'],
      ['pinnedBottom:total', 'c1'],
      ['r100', 'c20'],
    ]) {
      await expectReached('r150', 'c1');
      container.append(document.querySelector('[data-qa="DataTable"]')!);
      expect(scroller().scrollTop).toBe(0);
      expect(await outcomeOf(scrollTo(key, column))).toBe(true);
    }
    expectInView(cell('r100', 'c20'));
  });

  it('answers when the table moves in the page while it waits for one', async () => {
    let turn: () => void;

    function Paged() {
      const [page, setPage] = useState(1);

      return (
        <Table
          {...PINNED}
          apiRef={apiRef}
          paginationMode="client"
          page={page}
          onPageChange={(next) => {
            turn = () => setPage(next);
          }}
        />
      );
    }

    const { container } = renderWithRoot(<Paged />);

    await vi.waitFor(() => expect(row('r0')).toBeInTheDocument());
    await expectReached('r90', 'c1');

    const call = scrollTo('r100', 'c1');

    await waitForScrollRest();
    container.append(document.querySelector('[data-qa="DataTable"]')!);
    await waitForScrollRest();
    turn!();
    expect(await outcomeOf(call)).toBe(true);
    expectInView(cell('r100', 'c1'));
  });

  it('reaches a cell in a page that makes every scroll smooth', async () => {
    renderWithRoot(
      <>
        <style>{'* { scroll-behavior: smooth }'}</style>
        <Table {...PINNED} apiRef={apiRef} />
      </>,
    );
    await vi.waitFor(() => expect(row('r0')).toBeInTheDocument());
    await expectReached('r150', 'c20');
    await expectReached('r3', 'c2');
    expect(getComputedStyle(scroller()).scrollBehavior).toBe('smooth');
  });

  it('goes on when the table grows and the browser pulls its scroll back', async () => {
    let grow: () => void;

    function Page() {
      const [isWide, setIsWide] = useState(false);

      grow = () => setIsWide(true);

      return (
        <Table
          {...PINNED}
          apiRef={apiRef}
          width={isWide ? '720px' : '500px'}
          height={isWide ? '420px' : '320px'}
        />
      );
    }

    renderWithRoot(<Page />);
    await vi.waitFor(() => expect(row('r0')).toBeInTheDocument());
    await expectReached('r199', 'c28');

    const { scrollTop, scrollLeft } = scroller();

    grow!();
    expect(await outcomeOf(scrollTo('r150', 'c27'))).toBe(true);
    expect(scroller().scrollLeft).toBeLessThan(scrollLeft);
    expect(scroller().scrollTop).toBeLessThan(scrollTop);
    expectInView(cell('r150', 'c27'));
  });

  it('waits for a page while a row above the window grows', async () => {
    function Paged() {
      const [page, setPage] = useState(1);

      return (
        <Table
          isVirtualized
          apiRef={apiRef}
          paginationMode="client"
          page={page}
          onPageChange={(next) => void wait(300).then(() => setPage(next))}
        />
      );
    }

    renderWithRoot(<Paged />);
    await vi.waitFor(() => expect(row('r0')).toBeInTheDocument());
    await expectReached('r50', 'c1');

    const call = scrollTo('r150', 'c20');
    const above = Array.from(
      grid().querySelectorAll<HTMLElement>('tbody tr[data-key]'),
    )[2];
    const { scrollTop } = scroller();

    above.style.height = '90px';
    await vi.waitFor(() =>
      expect(scroller().scrollTop).toBeGreaterThan(scrollTop),
    );
    expect(await outcomeOf(call)).toBe(true);
    expectInView(cell('r150', 'c20'));
  });
});
