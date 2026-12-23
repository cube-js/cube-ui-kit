import { act, renderWithRoot, screen } from '../../test';
import { dragDataTransfer, fireDragEvent } from '../../test/drag';
import { DataTable } from '../DataTable/DataTable';
import { ItemTable } from '../ItemTable/ItemTable';
import { ListBox } from '../ListBox/ListBox';
import { Tab, Tabs } from '../Tabs/Tabs';

import type { Key } from '@react-types/shared';
import type { ReactElement } from 'react';

/**
 * A pointer drag in a list that is scrolled. React Aria scrolls such a list by
 * itself in WebKit on a Mac, where the browser doesn't. It tells that by the
 * user agent, so Chromium runs these with Safari's.
 */

const SAFARI =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';

const range = (count: number) => Array.from({ length: count }, (_, i) => i);
const rows = (count: number) =>
  range(count).map((i) => ({ id: `r${i}`, name: `Row ${i}` }));

type OnReorder = (keys: Key[]) => void;

const tabs = (onReorder: OnReorder, size?: 'small') => (
  <div style={{ width: 360 }}>
    <Tabs
      isReorderable
      defaultActiveKey="k0"
      type={size && 'file'}
      size={size}
      onReorder={onReorder}
    >
      {range(40).map((i) => (
        <Tab key={`k${i}`} title={`Tab ${i}`} />
      ))}
    </Tabs>
  </div>
);

interface Case {
  name: string;
  isRow: boolean;
  scroll: number;
  scrollAcross?: number;
  ui: (onReorder: OnReorder) => ReactElement;
  /** The element that holds the items and takes the drop. */
  list: () => HTMLElement;
  items: string;
  scroller: string;
  /** What sits over the start of the scroller. */
  header?: () => HTMLElement;
}

const table = {
  scroller: '[data-element="Scroller"]',
  header: () => screen.getByRole('grid').querySelector('thead')!,
};
const itemTable = (count: number, isHeaderSticky = true) => ({
  ...table,
  isRow: false,
  scroll: 600,
  ui: (onReorder: OnReorder) => (
    <ItemTable
      isReorderable
      data={rows(count)}
      columns={[{ key: 'name', title: 'Name', isRowHeader: true }]}
      height="400px"
      paginationMode="off"
      isHeaderSticky={isHeaderSticky}
      onReorder={onReorder}
    />
  ),
  list: () => screen.getByRole('grid').querySelector('tbody')!,
  items: 'tr[data-element="Row"]',
});

const CASES: Case[] = [
  {
    name: 'Tabs',
    isRow: true,
    scroll: 600,
    ui: (onReorder) => tabs(onReorder),
    list: () => screen.getByRole('tablist'),
    items: '[role="tab"]',
    scroller: '[data-element="Scroll"]',
  },
  {
    // Thinner than the two edges React Aria scrolls at.
    name: 'thin strip of Tabs',
    isRow: true,
    scroll: 600,
    ui: (onReorder) => tabs(onReorder, 'small'),
    list: () => screen.getByRole('tablist'),
    items: '[role="tab"]',
    scroller: '[data-element="Scroll"]',
  },
  {
    name: 'ListBox',
    isRow: false,
    scroll: 600,
    ui: (onReorder) => (
      <ListBox
        isReorderable
        aria-label="List"
        height="300px"
        onReorder={onReorder}
      >
        {range(200).map((i) => (
          <ListBox.Item key={`k${i}`}>{`Item ${i}`}</ListBox.Item>
        ))}
      </ListBox>
    ),
    list: () => screen.getByRole('listbox'),
    items: '[role="option"]',
    scroller: '*',
  },
  { name: 'ItemTable', ...itemTable(40) },
  { name: 'windowed ItemTable', ...itemTable(200) },
  {
    name: 'ItemTable under a header that scrolls away',
    ...itemTable(40, false),
    header: undefined,
  },
  {
    name: 'ItemTable the window cuts off',
    ...itemTable(40),
    ui: (onReorder) => (
      <div style={{ paddingTop: window.innerHeight - 250 }}>
        {itemTable(40).ui(onReorder)}
      </div>
    ),
  },
  {
    // Radio tabs don't scroll by themselves.
    name: 'panel around radio Tabs',
    isRow: false,
    scroll: 600,
    ui: (onReorder) => (
      <div data-qa="panel" style={{ height: 400, overflow: 'auto' }}>
        <div style={{ height: 500 }} />
        <Tabs
          isReorderable
          defaultActiveKey="k0"
          type="radio"
          placement="left"
          onReorder={onReorder}
        >
          {range(30).map((i) => (
            <Tab key={`k${i}`} title={`Tab ${i}`} />
          ))}
        </Tabs>
        <div style={{ height: 500 }} />
      </div>
    ),
    list: () => screen.getByRole('tablist'),
    items: '[role="tab"]',
    scroller: '[data-qa="panel"]',
  },
  {
    name: 'DataTable header',
    isRow: true,
    scroll: 1200,
    scrollAcross: 200,
    ui: (onReorder) => (
      <DataTable
        isColumnReorderable
        onColumnOrderChange={onReorder}
        data={range(40).map((i) => ({ id: `r${i}` }))}
        columns={range(50).map((i) => ({
          key: `c${i}`,
          title: `Column ${i}`,
          width: 120,
        }))}
        width="360px"
        height="300px"
        paginationMode="off"
      />
    ),
    list: () => screen.getByRole('grid').querySelector('thead tr')!,
    items: 'th',
    scroller: table.scroller,
  },
];

/** The box around the list that scrolls. */
function boxOf({ list, scroller }: Case) {
  let box = list().parentElement!.closest<HTMLElement>(scroller)!;

  while (!/auto|scroll/.test(getComputedStyle(box).overflow))
    box = box.parentElement!;

  return box;
}

const frame = () => new Promise(requestAnimationFrame);

async function frames(count: number) {
  for (let i = 0; i < count; i++) await frame();
}

describe.each(CASES)('A pointer drag in a scrolled $name', (test) => {
  const { isRow, list, items } = test;
  const axis = isRow ? 'scrollLeft' : 'scrollTop';
  const otherAxis = isRow ? 'scrollTop' : 'scrollLeft';

  beforeEach(() => {
    if (!/Chrome/.test(navigator.userAgent)) return;

    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(SAFARI);
    // Chromium names itself here too, and only where the page is secure.
    if ('userAgentData' in navigator)
      vi.spyOn(navigator, 'userAgentData', 'get').mockReturnValue(undefined);
  });

  afterEach(() => vi.restoreAllMocks());

  /** Scrolls, and picks up the item in the middle of the view. */
  async function start() {
    const onReorder = vi.fn<OnReorder>();

    renderWithRoot(test.ui(onReorder));
    await vi.waitFor(() =>
      expect(list().querySelector(items)).toBeInTheDocument(),
    );

    const box = boxOf(test);

    // Tabs bring the selected tab into view as they mount, so scroll again
    // until it holds.
    await vi.waitFor(
      async () => {
        box[axis] = test.scroll;
        box[otherAxis] = test.scrollAcross ?? 0;
        await frames(5);
        expect(box[axis]).toBe(test.scroll);
      },
      { timeout: 5000 },
    );

    const view = box.getBoundingClientRect();
    const header = test.header?.().getBoundingClientRect().height ?? 0;
    const edges = isRow
      ? { start: view.left, end: view.right }
      : {
          start: view.top + header,
          end: Math.min(view.bottom, window.innerHeight),
        };
    const middle = (edges.start + edges.end) / 2;
    /** The item under a point, or the one before it in a gap. */
    const itemAt = (point: number) =>
      Array.from(list().querySelectorAll<HTMLElement>(items)).findLast(
        (item) => {
          const rect = item.getBoundingClientRect();

          return (isRow ? rect.left : rect.top) <= point;
        },
      )!;
    const source = itemAt(middle);
    const data = dragDataTransfer();
    // Outside `act()`, which waits for a list that scrolls every frame.
    const fire = (type: string, point: number, element = list()) => {
      const rect = list().getBoundingClientRect();

      if (isRow) {
        const y = (rect.top + rect.bottom) / 2;

        fireDragEvent(element, type, data, y, point);
      } else {
        fireDragEvent(element, type, data, point, rect.left + 20);
      }

      return frame();
    };

    await fire('dragstart', middle, source);
    // React Aria marks the dragged item a frame after the drag starts.
    await frame();
    await fire('dragenter', middle);

    /** A `dragover` a frame, as a browser fires them for a still pointer. */
    const hold = async (point: number, times = 12) => {
      for (let i = 0; i < times; i++) {
        await fire('dragover', point);
      }
    };

    return {
      box,
      edges,
      // Not where the drag entered: React Aria skips a move to the same point.
      middle: middle + 5,
      source: source.dataset.key!,
      onReorder,
      itemAt,
      fire,
      hold,
      /** Holds the pointer until the list scrolls, and returns to the middle. */
      scrollAt: async (point: number) => {
        const from = box[axis];

        for (let i = 0; i < 30 && box[axis] === from; i++) await hold(point, 1);

        const by = box[axis] - from;

        await hold(middle + 5, 2);

        const rest = box[axis];

        // At an end it would rest whatever the pointer does.
        expect(rest).toBeGreaterThan(0);
        expect(rest).toBeLessThan(
          isRow
            ? box.scrollWidth - box.clientWidth
            : box.scrollHeight - box.clientHeight,
        );
        await hold(middle + 5);
        expect(box[axis]).toBe(rest);

        return by;
      },
      end: () => fire('dragend', middle, source),
    };
  }

  it('scrolls only while the pointer is near an edge, toward it', async () => {
    const { box, edges, middle, hold, scrollAt, end } = await start();
    const across = box[otherAxis];

    await hold(middle);
    expect(box[axis]).toBe(test.scroll);
    // Outside the 20px at each edge.
    await hold(edges.end - 24);
    await hold(edges.start + 24);
    expect(box[axis]).toBe(test.scroll);

    // The nearer the edge, the faster: here 2px a frame.
    expect(await scrollAt(edges.end - 18)).toBeGreaterThan(0);
    expect(await scrollAt(edges.start + 18)).toBeLessThan(0);
    expect(box[otherAxis]).toBe(across);
    await end();
  });

  it('drops where a scroll under a still pointer left it', async () => {
    const { box, middle, source, onReorder, itemAt, fire, hold, end } =
      await start();

    await hold(middle, 2);
    box[axis] += 205;
    await frames(3);

    const target = itemAt(middle).dataset.key!;

    expect(target).not.toBe(source);
    // In `act()`: the drop reads the target React has rendered.
    await act(() => fire('dragover', middle));
    await fire('drop', middle);
    await end();
    await vi.waitFor(() => expect(onReorder).toHaveBeenCalledTimes(1));

    const [order] = onReorder.mock.calls[0];

    expect(Math.abs(order.indexOf(source) - order.indexOf(target))).toBe(1);
  });
});
