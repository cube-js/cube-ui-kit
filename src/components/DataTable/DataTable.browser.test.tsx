import { userEvent as realInput } from 'vitest/browser';

import { act, renderWithRoot, screen, userEvent } from '../../test';
import { contrast } from '../../test/contrast';
import { Menu } from '../Menu';
import { ROW_MOVE_DURATION } from '../TableBase/use-row-move-animation';

import { DataTable } from './DataTable';

import type { CubeDataTableColumn } from './types';

interface Row {
  id: string;
  region: string;
  channel: string;
  orders: number;
  revenue: number;
  conversion: number;
}

const COLUMNS: CubeDataTableColumn<Row>[] = [
  { key: 'region', title: 'Region', minWidth: 140 },
  { key: 'channel', title: 'Channel', minWidth: 120 },
  { key: 'orders', title: 'Orders', dataType: 'number', minWidth: 110 },
  { key: 'revenue', title: 'Revenue', dataType: 'number', minWidth: 140 },
  { key: 'conversion', title: 'Conversion', dataType: 'number', minWidth: 130 },
];

const ROWS: Row[] = Array.from({ length: 240 }, (_, i) => ({
  id: `r${i}`,
  region: 'us-east-1',
  channel: 'organic',
  orders: i,
  revenue: i * 100,
  conversion: i / 1000,
}));

const grid = () => screen.getByRole('grid');
const scroller = () =>
  document.querySelector<HTMLElement>('[data-element="Scroller"]')!;

describe('DataTable layout', () => {
  it('fills a flex pane by default', async () => {
    renderWithRoot(
      <div
        data-qa="TableHost"
        style={{ display: 'flex', flexDirection: 'column', height: 420 }}
      >
        <DataTable
          qa="SizingTable"
          data={ROWS.slice(0, 4)}
          columns={COLUMNS}
          paginationMode="off"
        />
      </div>,
    );

    const frame = screen.getByTestId('SizingTable');

    await vi.waitFor(() =>
      expect(Math.round(frame.getBoundingClientRect().height)).toBe(420),
    );
  });

  it('shrink-wraps rows in auto-height mode despite a supplied height', async () => {
    renderWithRoot(
      <div
        data-qa="TableHost"
        style={{ display: 'flex', flexDirection: 'column', height: 420 }}
      >
        <DataTable
          qa="SizingTable"
          data={ROWS.slice(0, 4)}
          columns={COLUMNS}
          paginationMode="off"
          height="300px"
          isAutoHeight
        />
      </div>,
    );

    const frame = screen.getByTestId('SizingTable');

    await vi.waitFor(() =>
      expect(frame.getBoundingClientRect().height).toBeGreaterThan(0),
    );

    const frameRect = frame.getBoundingClientRect();
    const tableRect = grid().getBoundingClientRect();

    expect(frameRect.height).toBeLessThan(300);
    // The card/frame edge may contribute one border pixel; there must not be a
    // leftover flexible track below the final row.
    expect(Math.abs(frameRect.bottom - tableRect.bottom)).toBeLessThanOrEqual(
      2,
    );
  });

  it('does not overflow horizontally when the columns fit', async () => {
    renderWithRoot(
      <DataTable
        data={ROWS}
        columns={COLUMNS}
        height="420px"
        // Wide enough that every `minWidth` fits with room to spare, so any
        // horizontal overflow is the layout's own doing rather than genuinely
        // wider content.
        width="900px"
      />,
    );

    await vi.waitFor(() => expect(grid()).toBeInTheDocument());

    const sc = scroller();

    await vi.waitFor(() => expect(sc.scrollHeight).toBeGreaterThan(0));

    // The bug: the `<colgroup>` is sized against a width that includes the
    // vertical scrollbar, so the table is a scrollbar wider than the box it
    // sits in and scrolls sideways onto empty space.
    expect(sc.scrollWidth).toBe(sc.clientWidth);
  });

  it('paints the footer over the scroller where they meet', async () => {
    renderWithRoot(
      <DataTable data={ROWS} columns={COLUMNS} height="420px" width="600px" />,
    );

    const footer = await screen.findByTestId('ItemTableFooter');
    const sc = scroller();

    // Safari's scroller clip spills half a pixel onto the footer under
    // hairline borders, which Chromium does not reproduce. A real overlap
    // stands in for it: whatever paints on top there takes the hit test.
    sc.style.marginBottom = '-4px';

    const { left, top } = footer.getBoundingClientRect();

    await vi.waitFor(() =>
      expect(sc.getBoundingClientRect().bottom).toBeGreaterThan(top + 2),
    );

    expect(footer.contains(document.elementFromPoint(left + 40, top + 1))).toBe(
      true,
    );
  });

  it('still scrolls sideways when the columns genuinely do not fit', async () => {
    renderWithRoot(
      <DataTable data={ROWS} columns={COLUMNS} height="420px" width="400px" />,
    );

    await vi.waitFor(() => expect(grid()).toBeInTheDocument());

    const sc = scroller();

    // Σ minWidth is 640, so 400 has to overflow — clamping the table to the
    // client width must not come at the cost of collapsing the columns.
    await vi.waitFor(() =>
      expect(sc.scrollWidth).toBeGreaterThan(sc.clientWidth),
    );
  });
});

describe('cell selection', () => {
  const cellAt = (rowIndex: number, key: string) =>
    Array.from(grid().querySelectorAll('tbody tr[data-element="Row"]'))[
      rowIndex
    ].querySelector<HTMLElement>(`[data-key="${key}"]`)!;
  const selectedCount = () =>
    grid().querySelectorAll('[data-cell-selected]').length;

  const at = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();

    return { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
  };
  const OPTS = { bubbles: true, pointerId: 1, isPrimary: true, button: 0 };

  /**
   * `pointerover`, not `pointerenter`.
   *
   * React does not listen for `pointerenter` — it is a non-bubbling event, so
   * React synthesizes `onPointerEnter` from the `pointerover`/`pointerout` pair
   * and their `relatedTarget`. A dispatched `pointerenter` reaches nothing,
   * which a real mouse move never has to worry about.
   */
  const moveOver = (from: HTMLElement | null, to: HTMLElement) => {
    if (from) {
      from.dispatchEvent(
        new PointerEvent('pointerout', {
          ...OPTS,
          ...at(from),
          relatedTarget: to,
        }),
      );
    }
    to.dispatchEvent(
      new PointerEvent('pointerover', {
        ...OPTS,
        ...at(to),
        relatedTarget: from,
      }),
    );
  };

  /**
   * A real pointer gesture — the one thing synthetic events cannot stand in for.
   *
   * The window listener that ends the drag is attached by an effect of the
   * press's render, so the press commits before anything follows it, or the
   * release arrives first and leaves the drag open for any later hover. And
   * the whole gesture runs in one task, so the real cursor, resting wherever an
   * earlier spec left it, cannot hover a cell while the button is down.
   */
  function dragFrom(
    a: HTMLElement,
    b: HTMLElement,
    init: PointerEventInit = {},
  ) {
    act(() => {
      a.dispatchEvent(
        new PointerEvent('pointerdown', { ...OPTS, ...at(a), ...init }),
      );
    });
    act(() => {
      if (b !== a) moveOver(a, b);
      window.dispatchEvent(
        new PointerEvent('pointerup', { ...OPTS, ...at(b) }),
      );
    });
  }

  it('paints the rectangle a drag sweeps out', async () => {
    renderWithRoot(
      <DataTable data={ROWS.slice(0, 4)} columns={COLUMNS} height="420px" />,
    );

    await vi.waitFor(() => expect(grid()).toBeInTheDocument());

    dragFrom(cellAt(0, 'region'), cellAt(2, 'orders'));

    // 3 rows × 3 columns (region, channel, orders) — the block, not the path.
    await vi.waitFor(() => expect(selectedCount()).toBe(9));
  });

  it('does not let a drag snap to the end by brushing a sticky total', async () => {
    const TOTAL = { ...ROWS[0], id: 'total', region: 'Total' };

    renderWithRoot(
      <DataTable
        data={ROWS.slice(0, 20)}
        columns={COLUMNS}
        pinnedBottomRows={[TOTAL]}
        height="200px"
      />,
    );

    await vi.waitFor(() => expect(grid()).toBeInTheDocument());

    const total = grid().querySelector<HTMLElement>(
      'tr[data-pinned="bottom"] [data-key="revenue"]',
    )!;

    // The total sits OVER the scrolling rows and is last in the row order, so a
    // downward drag brushes it long before the end of the data — which would
    // otherwise take everything in between.
    dragFrom(cellAt(0, 'revenue'), total);

    expect(selectedCount()).toBe(1);
  });

  it('takes the total when it is shift-clicked rather than passed through', async () => {
    const TOTAL = { ...ROWS[0], id: 'total', region: 'Total' };

    renderWithRoot(
      <DataTable
        data={ROWS.slice(0, 3)}
        columns={COLUMNS}
        pinnedBottomRows={[TOTAL]}
        height="420px"
      />,
    );

    await vi.waitFor(() => expect(grid()).toBeInTheDocument());

    const total = grid().querySelector<HTMLElement>(
      'tr[data-pinned="bottom"] [data-key="revenue"]',
    )!;
    const first = cellAt(0, 'revenue');

    // A press and release on one cell each: clicks, as far as the range is
    // concerned.
    dragFrom(first, first);
    dragFrom(total, total, { shiftKey: true });

    // 3 data rows + the total: asked for, not passed through.
    await vi.waitFor(() => expect(selectedCount()).toBe(4));
  });

  it('stops extending once the button is released', async () => {
    renderWithRoot(
      <DataTable data={ROWS.slice(0, 4)} columns={COLUMNS} height="420px" />,
    );

    await vi.waitFor(() => expect(grid()).toBeInTheDocument());

    dragFrom(cellAt(0, 'region'), cellAt(1, 'region'));
    await vi.waitFor(() => expect(selectedCount()).toBe(2));

    // A hover after mouse-up must not grow the range — the gesture is over, and
    // the release can land anywhere, which is why it is watched on the window.
    act(() => {
      moveOver(cellAt(1, 'region'), cellAt(3, 'revenue'));
    });

    expect(selectedCount()).toBe(2);
  });
});

describe('row move animation', () => {
  const ORDERS: CubeDataTableColumn<Row>[] = [
    { key: 'orders', title: 'Orders', isSortable: true },
  ];
  const rows = () =>
    Array.from(
      scroller().querySelectorAll<HTMLElement>('tr[data-element="Row"]'),
    );
  const slides = () =>
    rows().flatMap((row) =>
      row
        .getAnimations()
        .filter((animation) => !(animation instanceof CSSTransition)),
    );
  /** Where each row paints, by key: its slide's offset is in the bounds. */
  const paintedTops = () =>
    Object.fromEntries(
      rows().map((row) => [
        row.dataset.key!,
        Math.round(row.getBoundingClientRect().top),
      ]),
    );
  const holdSlidesAt = (progress: number) => {
    for (const slide of slides()) {
      slide.pause();
      slide.currentTime = progress * ROW_MOVE_DURATION;
    }
  };

  /** `ROWS` is ascending already, so only the second click moves the rows. */
  async function sortDescending() {
    const header = grid().querySelector<HTMLElement>('thead th')!;

    await userEvent.click(header);
    await userEvent.click(header);
  }

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('slides each row from where it was to its new place', async () => {
    renderWithRoot(
      <DataTable data={ROWS.slice(0, 6)} columns={ORDERS} height="420px" />,
    );
    const before = paintedTops();

    await sortDescending();

    holdSlidesAt(0);
    expect(paintedTops()).toEqual(before);

    holdSlidesAt(0.3);
    const midway = paintedTops();

    for (const slide of slides()) slide.finish();
    const after = paintedTops();

    expect(after.r0).toBe(before.r5);
    expect(after.r5).toBe(before.r0);
    expect(midway.r0).toBeGreaterThan(before.r0);
    expect(midway.r0).toBeLessThan(after.r0);
  });

  it('keeps sliding through a render, and leaves nothing behind', async () => {
    const table = (ariaLabel: string) => (
      <DataTable
        ariaLabel={ariaLabel}
        data={ROWS.slice(0, 6)}
        columns={ORDERS}
        height="420px"
      />
    );
    const { rerender } = renderWithRoot(table('Before'));

    await sortDescending();
    const playing = slides();
    expect(playing).toHaveLength(6);

    rerender(table('After'));
    expect(grid()).toHaveAccessibleName('After');
    expect(slides()).toEqual(playing);

    await vi.waitFor(() => expect(slides()).toHaveLength(0));
    expect(rows().every((row) => !row.getAttribute('style'))).toBe(true);
  });

  it('slides rows a virtual window swaps in and out over the edge they cross', async () => {
    renderWithRoot(
      <DataTable
        isVirtualized
        data={ROWS}
        columns={ORDERS}
        paginationMode="off"
        height="420px"
      />,
    );
    await vi.waitFor(() => expect(rows().length).toBeGreaterThan(5));
    const before = paintedTops();
    const bottom = scroller().getBoundingClientRect().bottom;

    await sortDescending();
    holdSlidesAt(0);

    // The new window starts below the edge, and the old one where it was.
    const start = paintedTops();
    expect(start.r239).toBeGreaterThanOrEqual(Math.floor(bottom) - 1);
    expect(start.r0).toBe(before.r0);
    expect(start.r1).toBe(before.r1);

    // The old rows are paint only: out of the grid, of focus and of what a
    // screen reader hears.
    const layer = scroller().querySelector<HTMLElement>('table[aria-hidden]')!;
    expect(layer).toHaveProperty('inert', true);
    expect(grid()).not.toBe(layer);
    expect(grid().querySelector('[data-key="r0"]')).toBeNull();

    holdSlidesAt(0.999);
    const end = paintedTops();
    expect(end.r239).toBe(before.r0);
    expect(end.r0).toBeGreaterThanOrEqual(Math.floor(bottom) - 1);

    // The old rows go when their slide ends, however late it started.
    await new Promise((resolve) => setTimeout(resolve, 2 * ROW_MOVE_DURATION));
    expect(layer.isConnected).toBe(true);
    for (const slide of slides()) slide.finish();
    await vi.waitFor(() => expect(layer.isConnected).toBe(false));
  });

  it('drops the old rows of a slide that another sort replaces', async () => {
    renderWithRoot(
      <DataTable
        isVirtualized
        data={ROWS}
        columns={ORDERS}
        paginationMode="off"
        height="420px"
      />,
    );
    await vi.waitFor(() => expect(rows().length).toBeGreaterThan(5));

    await sortDescending();
    holdSlidesAt(0);
    await userEvent.click(grid().querySelector<HTMLElement>('thead th')!);
    holdSlidesAt(0);

    expect(scroller().querySelectorAll('table[inert]')).toHaveLength(1);
  });

  it('does not slide the old rows over a skeleton', async () => {
    const table = (data: Row[], isLoading: boolean) => (
      <DataTable
        isVirtualized
        data={data}
        columns={ORDERS}
        isLoading={isLoading}
        loadingIndicator="skeleton"
        paginationMode="off"
        height="420px"
      />
    );
    const { rerender } = renderWithRoot(table(ROWS, false));

    await vi.waitFor(() => expect(rows().length).toBeGreaterThan(5));
    rerender(table([...ROWS].reverse(), true));

    expect(slides()).toHaveLength(0);
  });

  it('slides rows over the top edge when they come from or go above it', async () => {
    renderWithRoot(
      <DataTable
        isVirtualized
        data={ROWS}
        columns={ORDERS}
        paginationMode="off"
        height="420px"
      />,
    );
    await vi.waitFor(() => expect(rows().length).toBeGreaterThan(5));
    await act(async () => {
      scroller().scrollTop = 200 * rows()[1].offsetHeight;
    });
    await vi.waitFor(() => expect(paintedTops()).toHaveProperty('r205'));
    const before = paintedTops();
    const edge = grid().querySelector('thead')!.getBoundingClientRect().bottom;

    await sortDescending();
    holdSlidesAt(0);

    // r205 was in view; r34 takes its place, from far above.
    const start = paintedTops();
    expect(start.r205).toBe(before.r205);
    expect(start.r34).toBeLessThan(edge);

    holdSlidesAt(0.999);
    const end = paintedTops();
    expect(end.r34).toBe(before.r205);
    expect(end.r205).toBeLessThan(edge);
  });

  it('slides only the rows in view of a long table with no height', async () => {
    renderWithRoot(
      <DataTable
        isAutoHeight
        data={ROWS}
        columns={ORDERS}
        paginationMode="off"
      />,
    );
    await vi.waitFor(() => expect(rows()).toHaveLength(240));

    await sortDescending();

    const inView = Math.ceil(window.innerHeight / rows()[0].offsetHeight);
    expect(slides().length).toBeGreaterThan(0);
    // Those that come into view, and those that leave it.
    expect(slides().length).toBeLessThanOrEqual(2 * (inView + 1));
  });

  it('does not slide rows while a virtual window scrolls', async () => {
    renderWithRoot(
      <DataTable
        isVirtualized
        data={ROWS}
        columns={ORDERS}
        paginationMode="off"
        height="420px"
      />,
    );
    await vi.waitFor(() => expect(rows().length).toBeGreaterThan(5));
    const animate = vi.spyOn(Element.prototype, 'animate');

    act(() => {
      scroller().scrollTop = 100 * rows()[1].offsetHeight;
    });
    await vi.waitFor(() =>
      expect(grid().querySelector('[data-key="r100"]')).not.toBeNull(),
    );

    expect(animate).not.toHaveBeenCalled();
  });

  // NOTE: there is deliberately no "does not animate on mount" test here.
  // Every version I wrote passed with the guard removed as well — in this
  // harness the first commit that has a `<tbody>` already has its column widths
  // resolved, so the mount moves no offsets and there is nothing to catch. A
  // test that cannot fail is worse than none: it reads as coverage. The
  // relayout case below exercises the same guard and does fail without it.

  it('does not animate a relayout that leaves the order alone', async () => {
    const LONG = Array.from({ length: 8 }, (_, i) => ({
      ...ROWS[i],
      region: `${'a very long region label '.repeat(4)}${i}`,
    }));

    renderWithRoot(
      <DataTable
        data={LONG}
        columns={[
          // Wrapping is what makes a relayout move row offsets at all: with
          // `table-layout: fixed` and no wrapping, narrowing changes column
          // widths and nothing else, so there is no movement to animate and
          // nothing to catch.
          { key: 'region', title: 'Region', autoHeight: true },
          { key: 'orders', title: 'Orders', dataType: 'number' },
        ]}
        height="300px"
        width="700px"
      />,
    );

    await vi.waitFor(() => expect(grid()).toBeInTheDocument());
    const animate = vi.spyOn(Element.prototype, 'animate');
    const root = grid().closest('[data-qa="DataTable"]') as HTMLElement;
    const second = rows()[1];
    const offsetBefore = second.offsetTop;

    root.style.width = '360px';

    // The premise: offsets really do move. Without this the assertion below
    // passes whether or not the guard does anything.
    await vi.waitFor(() => expect(second.offsetTop).not.toBe(offsetBefore));
    expect(animate).not.toHaveBeenCalled();
  });

  it('does not animate a page turn, only a reorder', async () => {
    renderWithRoot(
      <DataTable
        data={ROWS.slice(0, 12)}
        columns={[{ key: 'orders', title: 'Orders' }]}
        defaultPageSize={6}
        autoHidePagination={false}
        height="420px"
      />,
    );

    await vi.waitFor(() => expect(grid()).toBeInTheDocument());

    const pageTwo = await vi.waitFor(() => {
      const button = Array.from(
        document.querySelectorAll<HTMLElement>('button'),
      ).find((b) => b.textContent?.trim() === '2');

      expect(button).toBeTruthy();

      return button!;
    });
    const animate = vi.spyOn(Element.prototype, 'animate');

    await userEvent.click(pageTwo);

    // Different rows, not moved ones — sliding them around would read as noise.
    await vi.waitFor(() => expect(rows()[0].dataset.key).toBe('r6'));
    expect(animate).not.toHaveBeenCalled();
  });
});

/**
 * The auto-hidden `⋮` trigger.
 *
 * `realInput`, not the `userEvent` the rest of this file uses: that one is
 * `@testing-library/user-event`, which dispatches synthetic events and so never
 * produces a CSS `:hover`. Reveal here is driven by `:hover` on the `<th>`, so a
 * synthetic hover reports the trigger as permanently invisible and every
 * assertion below passes for the wrong reason.
 */
describe('DataTable column menu visibility', () => {
  const MENU_COLUMNS: CubeDataTableColumn<Row>[] = COLUMNS.map((column) =>
    column.key === 'region'
      ? {
          ...column,
          title: 'Conversion rate by region',
          width: 130,
          isSortable: true,
          header: { menu: <Menu.Item key="pin">Pin column</Menu.Item> },
        }
      : column,
  );

  function mount() {
    renderWithRoot(
      <>
        {/* Somewhere to park the pointer that is not the table. */}
        <div id="away" style={{ height: 40 }}>
          away
        </div>
        <DataTable
          data={ROWS}
          columns={MENU_COLUMNS}
          height="420px"
          width="600px"
        />
      </>,
    );

    return vi.waitFor(() => {
      const cell = grid().querySelector<HTMLElement>(
        'thead [data-key="region"]',
      )!;

      expect(cell).toBeTruthy();

      return {
        cell,
        away: document.getElementById('away')!,
        slot: cell.querySelector<HTMLElement>('[data-element="Actions"]')!,
        label: cell.querySelector<HTMLElement>('[data-element="Label"]')!,
      };
    });
  }

  const opacity = (el: HTMLElement) => Number(getComputedStyle(el).opacity);

  it('hides the trigger at rest and reveals it on hover', async () => {
    const { cell, away, slot } = await mount();

    await realInput.hover(away);
    await vi.waitFor(() => expect(opacity(slot)).toBe(0));

    // The actions read the header cell's hover through `@parent(…, >)`.
    // Pinned here because the whole menu is undiscoverable if it ever stops
    // resolving — and because a synthetic hover cannot see it, so nothing in
    // the jsdom suite can.
    await realInput.hover(cell);
    await vi.waitFor(() => expect(opacity(slot)).toBe(1));
  });

  it('does not reflow the header label when the trigger appears', async () => {
    const { cell, away, label } = await mount();

    await realInput.hover(away);
    await vi.waitFor(() =>
      expect(
        opacity(cell.querySelector<HTMLElement>('[data-element="Actions"]')!),
      ).toBe(0),
    );

    const atRest = label.getBoundingClientRect().width;

    // Cut at rest already, with the actions' width taken out of its room.
    expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);

    await realInput.hover(cell);
    await new Promise((resolve) => setTimeout(resolve, 300));

    // In a start-aligned column the actions keep their width while hidden,
    // so only the opacity moves. A zone that grew on hover would re-truncate
    // this label — the header text shifting under the cursor as it arrives.
    // (An end-aligned column's do grow: see ItemTable's browser spec.)
    expect(label.getBoundingClientRect().width).toBe(atRest);
  });

  it('keeps the cell lit and the trigger visible while its menu is open', async () => {
    const { cell, away, slot } = await mount();

    await realInput.hover(away);
    await vi.waitFor(() => expect(opacity(slot)).toBe(0));

    // The interaction paint is mixed into the base, so it shows up in
    // `background-color`.
    const restFill = getComputedStyle(cell).backgroundColor;

    await realInput.hover(cell);
    await realInput.click(
      screen.getByRole('button', {
        name: 'Column menu Conversion rate by region',
      }),
    );
    await screen.findByRole('menuitem', { name: 'Pin column' });

    // Pointer away, menu still open.
    await realInput.hover(away);
    await new Promise((resolve) => setTimeout(resolve, 300));

    // The `⋮` stays put because `MenuTrigger` marks the trigger pressed while
    // open, which `Item`'s `@interacted` alias picks up through `data-pressed`.
    expect(opacity(slot)).toBe(1);
    // And the cell is lit by its open menu, from `menu-open` in
    // `HeaderCell.fill` — an open popover hanging off an unlit column reads as
    // detached from it.
    expect(getComputedStyle(cell).backgroundColor).not.toBe(restFill);
  });
});

/**
 * Per-column tints, in the only tier that can see paint.
 *
 * The three things Cube Cloud's ag-grid version gets wrong are the three things
 * asserted here: banding survives inside a tinted column, the fill stays opaque
 * so a pinned column still occludes, and the text clears WCAG AA in every
 * scheme rather than only the one it was picked in.
 */
describe('DataTable column colors', () => {
  const TINTED: CubeDataTableColumn<Row>[] = [
    { key: 'region', title: 'Region', minWidth: 140 },
    { key: 'orders', title: 'Orders', dataType: 'number', minWidth: 110 },
    {
      key: 'revenue',
      title: 'Revenue',
      dataType: 'number',
      minWidth: 140,
      color: '#0ea5e9',
    },
  ];

  const TOTAL = { ...ROWS[0], id: 'total', region: 'Total' };

  /**
   * Any computed color string → non-premultiplied sRGB bytes plus alpha.
   *
   * Never parse the string by hand here. A computed color serializes in
   * whatever space it was authored in — the palette is OKLCH, so these come
   * back as `oklch(...)` / `oklab(...)`, and reading the first three numbers as
   * 0-255 channels turns a legible pair into a contrast of 1.0. Canvas makes
   * the browser do the conversion, whatever the syntax.
   */
  function srgb(color: string): [number, number, number, number] {
    const canvas = document.createElement('canvas');

    canvas.width = canvas.height = 1;

    const context = canvas.getContext('2d')!;

    context.clearRect(0, 0, 1, 1);
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);

    const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;

    return [r, g, b, a / 255];
  }

  const cellsOf = (key: string) =>
    Array.from(
      grid().querySelectorAll<HTMLElement>(
        `tbody tr[data-element="Row"]:not([data-pinned]) [data-key="${key}"]`,
      ),
    );

  async function mount() {
    renderWithRoot(
      <DataTable
        data={ROWS.slice(0, 4)}
        columns={TINTED}
        pinnedBottomRows={[TOTAL]}
        height="420px"
        width="600px"
      />,
    );

    await vi.waitFor(() =>
      expect(cellsOf('revenue').length).toBeGreaterThan(1),
    );
  }

  it('keeps the row banding inside a tinted column', async () => {
    await mount();

    const tinted = cellsOf('revenue');
    const plain = cellsOf('orders');

    const evenFill = getComputedStyle(tinted[0]).backgroundColor;
    const oddFill = getComputedStyle(tinted[1]).backgroundColor;

    // The assertion Cloud fails: there a per-column background wins outright over
    // the banding fill, so the stripe vanishes in that column. Here the tint
    // carries its own band.
    expect(oddFill).not.toBe(evenFill);
    // And it is genuinely a tint, not the neutral row colour.
    expect(evenFill).not.toBe(getComputedStyle(plain[0]).backgroundColor);
    expect(oddFill).not.toBe(getComputedStyle(plain[1]).backgroundColor);
  });

  it('paints an opaque fill, so a pinned tinted column still occludes', async () => {
    await mount();

    for (const cell of cellsOf('revenue').slice(0, 2)) {
      const fill = getComputedStyle(cell).backgroundColor;

      // Alpha of exactly 1, read through the browser rather than matched
      // against `rgb(`/`rgba(` — the computed value serializes in the space the
      // token was authored in, which for this palette is OKLCH. A translucent
      // fill would let scrolling cells show through a sticky column.
      expect(srgb(fill)[3]).toBe(1);
    }
  });

  it.each([
    ['light', {}],
    ['dark', { scheme: 'dark' }],
    ['high contrast', { contrast: 'high' }],
    ['dark high contrast', { scheme: 'dark', contrast: 'high' }],
  ] as const)('clears WCAG AA in %s', async (_name, attrs) => {
    const root = document.documentElement;

    Object.assign(root.dataset, attrs);

    try {
      await mount();

      const header = grid().querySelector<HTMLElement>(
        'thead [data-key="revenue"]',
      )!;
      const [even, odd] = cellsOf('revenue');

      // Both bands and the header. Glaze re-solves the tone per scheme against a
      // real contrast floor, which is exactly what a hex pair picked once in
      // light mode cannot do.
      for (const element of [even, odd, header]) {
        const style = getComputedStyle(element);

        expect(
          contrast(style.color, style.backgroundColor),
        ).toBeGreaterThanOrEqual(4.5);
      }
    } finally {
      delete root.dataset.scheme;
      delete root.dataset.contrast;
    }
  });

  it('still shows hover and cell selection over a tint', async () => {
    await mount();

    const [even] = cellsOf('revenue');
    const rest = getComputedStyle(even).backgroundColor;

    await realInput.hover(even);
    await vi.waitFor(() =>
      // The tint is pre-composed into the cell's BASE, which leaves the mix's
      // other color free for the interaction paint. Mixing the tint in as the
      // overlay instead would have displaced this.
      expect(getComputedStyle(even).backgroundColor).not.toBe(rest),
    );
  });
});

/**
 * Column `cellStyles` against the table's own cell paint, in the tier that runs
 * the cascade. The table paints cells through a long sub-element chain, so a
 * column's class only wins because its rule is built to outrank that chain —
 * jsdom can show the rule exists, not that it wins.
 */
describe('DataTable column cellStyles cascade', () => {
  const TOTAL = { ...ROWS[0], id: 'total', region: 'Total' };

  /** The computed value of `color: <token>`, read off a bare element. */
  function tokenColor(token: string): string {
    const probe = document.createElement('span');

    probe.style.color = `var(--${token}-color)`;
    document.body.appendChild(probe);

    try {
      return getComputedStyle(probe).color;
    } finally {
      probe.remove();
    }
  }

  const colorOf = (selector: string) =>
    getComputedStyle(grid().querySelector<HTMLElement>(selector)!).color;
  const body = (key: string) =>
    `tbody tr[data-element="Row"]:not([data-pinned]) [data-key="${key}"]`;
  const total = (key: string) => `tr[data-pinned="bottom"] [data-key="${key}"]`;

  it('beats the default cell colour, a tint and the table-level cellStyles', async () => {
    renderWithRoot(
      <DataTable
        data={ROWS.slice(0, 3)}
        pinnedBottomRows={[TOTAL]}
        cellStyles={{ color: '#success-text' }}
        columns={[
          { key: 'region', title: 'Region' },
          {
            key: 'channel',
            title: 'Channel',
            cellStyles: { color: '#danger-text' },
          },
          {
            key: 'orders',
            title: 'Orders',
            dataType: 'number',
            // Cloud's CSV preview: dim only the pinned "…" row.
            cellStyles: (ctx) =>
              ctx.section === 'pinnedBottom'
                ? { color: '#surface-text-soft-2' }
                : undefined,
          },
          {
            key: 'revenue',
            title: 'Revenue',
            dataType: 'number',
            color: '#0ea5e9',
            cellStyles: { color: '#danger-text' },
          },
        ]}
        height="420px"
        width="800px"
      />,
    );

    await vi.waitFor(() =>
      expect(grid().querySelector(total('orders'))).not.toBeNull(),
    );

    const danger = tokenColor('danger-text');
    const success = tokenColor('success-text');
    const soft = tokenColor('surface-text-soft-2');

    // The three are distinct, or the assertions below prove nothing.
    expect(new Set([danger, success, soft]).size).toBe(3);

    // The table-level slot still reaches a column with no styles of its own…
    expect(colorOf(body('region'))).toBe(success);
    // …and a column's own styles win over it, over the table's default paint
    // and over the column's tint.
    expect(colorOf(body('channel'))).toBe(danger);
    expect(colorOf(body('revenue'))).toBe(danger);

    // The function form, on a number column, only where it returned styles.
    expect(colorOf(total('orders'))).toBe(soft);
    expect(colorOf(body('orders'))).toBe(success);
    expect(
      getComputedStyle(grid().querySelector(total('orders'))!)
        .fontVariantNumeric,
    ).toBe('tabular-nums');
  });
});

/**
 * `rowSize` in the only tier that can measure a rendered row.
 *
 * jsdom can assert which token won, but every element there is zero-sized, so it
 * cannot tell whether `$size-sm` actually lands as 28px of row.
 */
describe('DataTable rowSize', () => {
  const rowPx = () =>
    Math.round(
      grid()
        .querySelector<HTMLElement>(
          'tbody tr[data-element="Row"]:not([data-pinned]) td',
        )!
        .getBoundingClientRect().height,
    );
  const headerPx = () =>
    Math.round(
      grid()
        .querySelector<HTMLElement>('thead th[data-element="HeaderCell"]')!
        .getBoundingClientRect().height,
    );

  async function mount(props: Record<string, any>) {
    renderWithRoot(
      <DataTable
        data={ROWS.slice(0, 5)}
        columns={COLUMNS}
        height="300px"
        width="700px"
        paginationMode="off"
        {...props}
      />,
    );

    await vi.waitFor(() => expect(rowPx()).toBeGreaterThan(0));
  }

  // The separator is added on top of the content box — see `CELL_STYLES.height`,
  // where a cell is `($row-height + 1bw)`.
  it.each([
    ['small', 29],
    ['medium', 33],
    ['large', 41],
  ] as const)(
    'renders %s rows at %spx including the separator',
    async (rowSize, expected) => {
      await mount({ rowSize });

      expect(rowPx()).toBe(expected);
    },
  );

  it('leaves the header where `size` put it', async () => {
    await mount({});

    const before = headerPx();

    document.body.innerHTML = '';
    await mount({ rowSize: 'large' });

    expect(rowPx()).toBe(41);
    expect(headerPx()).toBe(before);
  });
});

/**
 * Resizing moves one divider.
 *
 * Browser tier because it is entirely about resolved widths, which jsdom reports
 * as zero. Driven from the keyboard: `useMove` implements both halves of the
 * interaction, and the arrow path is deterministic where a synthetic pointer
 * drag is not.
 */
describe('DataTable column resize', () => {
  const RESIZE_COLUMNS: CubeDataTableColumn<Row>[] = [
    { key: 'region', title: 'Region', minWidth: 100 },
    { key: 'channel', title: 'Channel', minWidth: 100 },
    { key: 'orders', title: 'Orders', minWidth: 100 },
    { key: 'revenue', title: 'Revenue', minWidth: 100 },
  ];

  const widths = () =>
    Object.fromEntries(
      Array.from(
        grid().querySelectorAll<HTMLElement>(
          'thead th[data-element="HeaderCell"]',
        ),
      ).map((th) => [
        th.getAttribute('data-key'),
        Math.round(th.getBoundingClientRect().width),
      ]),
    );

  it('changes only the dragged column, not its neighbours', async () => {
    renderWithRoot(
      <DataTable
        data={ROWS.slice(0, 3)}
        columns={RESIZE_COLUMNS}
        width="800px"
        height="200px"
        paginationMode="off"
      />,
    );

    await vi.waitFor(() => expect(widths().region).toBeGreaterThan(0));

    const before = widths();
    const resizer = grid().querySelector<HTMLElement>(
      'thead [data-key="channel"] [data-element="Resizer"]',
    )!;

    resizer.focus();

    for (let i = 0; i < 8; i++) {
      resizer.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
      );
      resizer.dispatchEvent(
        new KeyboardEvent('keyup', { key: 'ArrowRight', bubbles: true }),
      );
    }

    await vi.waitFor(() =>
      expect(widths().channel).toBeGreaterThan(before.channel),
    );

    const after = widths();

    // `region` is BEFORE the handle. It moving at all is the bug: every column
    // without an explicit width is `flex: 1`, so making only the dragged one
    // fixed re-split the leftover across all the others. Measured before the
    // fix: +8 on `channel` took 3px off each of the other three.
    expect(after.region).toBe(before.region);

    // Within a pixel for the columns after it, not equal: the freeze turns
    // 197.5px columns into whole ones and keeps their edges in place, so one of
    // them comes out 197.
    for (const key of ['orders', 'revenue']) {
      expect(Math.abs(after[key] - before[key])).toBeLessThanOrEqual(1);
    }
  });
});

/**
 * The sort-direction hint.
 *
 * Browser tier with `realInput`: the hint is driven by CSS `:hover` on the header
 * cell, and `@testing-library/user-event` dispatches synthetic events that never
 * produce one — so nothing in the jsdom suite can see this.
 */
describe('DataTable sort hint', () => {
  const SORTABLE = COLUMNS.map((column) => ({ ...column, isSortable: true }));

  function mount(extra: Record<string, any> = {}) {
    renderWithRoot(
      <>
        <div id="away" style={{ height: 40 }}>
          away
        </div>
        <DataTable
          data={ROWS.slice(0, 5)}
          columns={SORTABLE}
          height="240px"
          width="800px"
          paginationMode="off"
          {...extra}
        />
      </>,
    );

    return vi.waitFor(() => {
      const header = grid().querySelector<HTMLElement>(
        'thead [data-key="channel"]',
      )!;

      expect(header).toBeTruthy();

      return {
        header,
        away: document.getElementById('away')!,
        indicator: header.querySelector<HTMLElement>(
          '[data-element="SortIndicator"]',
        )!,
      };
    });
  }

  const opacity = (el: HTMLElement) => Number(getComputedStyle(el).opacity);

  it('previews the arrow on hover and solidifies it once sorted', async () => {
    const { header, away, indicator } = await mount();

    await realInput.hover(away);
    await vi.waitFor(() => expect(opacity(indicator)).toBe(0));

    // Hovering a sortable-but-unsorted header shows what pressing it would do.
    await realInput.hover(header);
    await vi.waitFor(() => expect(opacity(indicator)).toBeCloseTo(0.4, 2));

    // Pressing it commits, and the arrow goes solid — and stays solid with the
    // pointer moved away, which is the difference between a hint and a state.
    await realInput.click(header);
    await realInput.hover(away);

    await vi.waitFor(() => expect(opacity(indicator)).toBe(1));
  });

  it('keeps a sortable header’s fill on hover: the arrow is the hint', async () => {
    const { header, away, indicator } = await mount();

    await realInput.hover(away);
    await vi.waitFor(() => expect(opacity(indicator)).toBe(0));
    const restFill = getComputedStyle(header).backgroundColor;

    await realInput.hover(header);
    await vi.waitFor(() => expect(opacity(indicator)).toBeCloseTo(0.4, 2));

    expect(getComputedStyle(header).backgroundColor).toBe(restFill);
  });

  it('leaves a non-sortable header without a hint', async () => {
    const { header, away } = await mount({ columns: COLUMNS });

    // No indicator at all when the column cannot sort — the hint must not become
    // a reason to render one.
    expect(header.querySelector('[data-element="SortIndicator"]')).toBeNull();

    await realInput.hover(header);
    expect(
      getComputedStyle(header).getPropertyValue('--sort-hint').trim(),
    ).toBe('0');
    await realInput.hover(away);
  });
});
