import { useRef, useState } from 'react';
import { isTextDropItem, useDrop } from 'react-aria';
import { isVirtualDragging } from 'react-aria/private/dnd/DragManager';
import { cdp, userEvent as realInput } from 'vitest/browser';

import { act, render, renderWithRoot, screen, wait } from '../../test';
import { dragDataTransfer, fireDragEvent } from '../../test/drag';
import { rgbOf } from '../../test/pixels';
import { Menu } from '../Menu/Menu';
import { Root } from '../Root/Root';

import { ItemTable } from './ItemTable';

import type { ReactNode } from 'react';
import type { CubeTableCellContext } from '../TableBase/types';
import type { CubeItemTableColumn, CubeItemTableProps } from './types';

/**
 * React Aria's drag and drop, which jsdom cannot run. A pointer drag is a
 * series of synthetic drag events; a keyboard drag is real key presses.
 */

interface Item {
  id: string;
  name: string;
  isFolder?: boolean;
}

interface TreeItem extends Item {
  children?: TreeItem[];
}

interface NumericItem {
  id: number;
  name: string;
  isFolder?: boolean;
  children?: NumericItem[];
}

const ITEMS: Item[] = [
  { id: 'f0', name: 'Reports', isFolder: true },
  { id: 'r0', name: 'Revenue' },
  { id: 'r1', name: 'Churn' },
  { id: 'f1', name: 'Archive', isFolder: true },
];

const grid = () => screen.queryByRole('grid') ?? screen.getByRole('treegrid');
const body = () => grid().querySelector<HTMLElement>('tbody')!;
const row = (key: string) =>
  grid().querySelector<HTMLTableRowElement>(
    `tbody tr[data-element="Row"][data-key="${key}"]`,
  )!;

async function key(input: string) {
  await act(() => realInput.keyboard(input));
}

// A keyboard drag is global: one a failed test leaves running would take the
// keys of every test after it.
afterEach(async () => {
  if (isVirtualDragging()) await key('{Escape}');
});

const middleOf = (element: Element) => {
  const rect = element.getBoundingClientRect();

  return (rect.top + rect.bottom) / 2;
};

/** Picks `key`'s row up with the pointer. */
async function startDrag(key: string) {
  const data = dragDataTransfer();

  await act(async () =>
    fireDragEvent(row(key), 'dragstart', data, middleOf(row(key))),
  );

  return data;
}

/**
 * Moves a pointer drag over the middle of `key`'s row. The drag enters the
 * body once: a browser fires `dragenter` only when the pointer crosses into an
 * element, and React Aria reads a repeated one on the same element as a fresh
 * entry, which skips the exit from a target it can't drop on.
 */
async function dragOverRow(data: DataTransfer, key: string) {
  const y = middleOf(row(key));

  await act(async () => {
    if (!entered.has(data)) {
      entered.add(data);
      fireDragEvent(body(), 'dragenter', data, y);
    }

    fireDragEvent(body(), 'dragover', data, y);
  });
}

const entered = new WeakSet<DataTransfer>();

describe('ItemTable drop target context', () => {
  /** What each row's cell, cell styles, row props and row menu last saw. */
  function renderFolders() {
    const seen = {
      cellStyles: new Map<string, boolean | undefined>(),
      rowMenu: new Map<string, boolean | undefined>(),
    };
    const columns: CubeItemTableColumn<Item>[] = [
      {
        key: 'name',
        title: 'Name',
        isRowHeader: true,
        width: 240,
        render: (value, item, _index, ctx) => (
          <span data-qa={`cell-${item.id}`}>
            {`${String(value)}: ${String(ctx.isDropTarget)}`}
          </span>
        ),
        cellStyles: (ctx: CubeTableCellContext<Item>) => {
          seen.cellStyles.set(String(ctx.rowKey), ctx.isDropTarget);
          return undefined;
        },
      },
    ];

    renderWithRoot(
      <ItemTable<Item>
        data={ITEMS}
        columns={columns}
        rowContextMenu="context-only"
        rowMenu={(item, ctx) => {
          seen.rowMenu.set(item.id, ctx.isDropTarget);
          return <Menu.Item key="open">Open</Menu.Item>;
        }}
        getRowProps={(ctx) => ({ mods: { 'drop-hover': !!ctx.isDropTarget } })}
        dropOnRow={{ isTarget: (item) => !!item.isFolder, onDrop: () => {} }}
      />,
    );

    return seen;
  }

  const cellText = (key: string) =>
    screen.getByTestId(`cell-${key}`).textContent;
  /** The rows whose cell `render` reads `isDropTarget: true`. */
  const targets = () =>
    ITEMS.filter((item) => cellText(item.id)?.endsWith('true')).map(
      (item) => item.id,
    );

  it('marks the row a pointer drag would drop onto, and follows the pointer', async () => {
    const seen = renderFolders();

    // At rest no row is a target, and the field says so rather than being absent.
    expect(cellText('f0')).toBe('Reports: false');

    await act(() => row('r0').focus());
    const data = await startDrag('r0');

    await dragOverRow(data, 'f0');
    await vi.waitFor(() => expect(cellText('f0')).toBe('Reports: true'));
    // Unlike a keyboard drag, a pointer drag leaves focus where it was.
    expect(row('r0')).toHaveFocus();

    expect(cellText('r1')).toBe('Churn: false');
    expect(cellText('f1')).toBe('Archive: false');
    expect(row('f0')).toHaveAttribute('data-drop-hover');
    expect(row('f1')).not.toHaveAttribute('data-drop-hover');
    expect(seen.cellStyles.get('f0')).toBe(true);
    expect(seen.cellStyles.get('f1')).toBe(false);
    expect(seen.rowMenu.get('f0')).toBe(true);

    // To the other folder: the first one lets go.
    await dragOverRow(data, 'f1');
    await vi.waitFor(() => expect(cellText('f1')).toBe('Archive: true'));
    expect(cellText('f0')).toBe('Reports: false');

    // A row `isTarget` refuses is no target, so nothing is.
    await dragOverRow(data, 'r1');
    await vi.waitFor(() => expect(targets()).toEqual([]));

    await act(async () =>
      fireDragEvent(row('r0'), 'dragend', data, middleOf(row('r0'))),
    );
  });

  it('marks the row a keyboard drag would drop onto, and follows the keys', async () => {
    renderFolders();

    const highlighted = () =>
      ITEMS.filter((item) => row(item.id).hasAttribute('data-drop-target')).map(
        (item) => item.id,
      );

    await act(() => row('r0').focus());
    // Enter picks the row up on the first target below it, past the row
    // `isTarget` refuses.
    await key('{Enter}');
    await vi.waitFor(() => expect(targets()).toEqual(['f1']));
    expect(highlighted()).toEqual(['f1']);

    // On past the last target, back to the first.
    await key('{ArrowDown}');
    await vi.waitFor(() => expect(targets()).toEqual(['f0']));
    expect(highlighted()).toEqual(['f0']);

    await key('{Escape}');
    await vi.waitFor(() => expect(targets()).toEqual([]));
  });

  it('rings the row a drag would drop onto, over its cells', async () => {
    renderFolders();

    /** The ring layer over the row, which its opaque cells can't cover. */
    const ring = (key: string) => getComputedStyle(row(key), '::after');

    await act(() => row('r0').focus());
    await key('{Enter}');
    await vi.waitFor(() =>
      expect(row('f1')).toHaveAttribute('data-drop-target'),
    );

    expect(ring('f1').outlineStyle).toBe('solid');
    expect(parseFloat(ring('f1').outlineWidth)).toBeGreaterThan(0);
    expect(parseFloat(ring('f0').outlineWidth)).toBe(0);
    // Focus went to the target with the drag, so the dragged row has no ring,
    // only the thinner border of a lifted row.
    expect(parseFloat(ring('r0').outlineWidth)).toBeLessThan(
      parseFloat(ring('f1').outlineWidth),
    );
    const targetColor = ring('f1').outlineColor;
    expect(ring('r0').outlineColor).not.toBe(targetColor);

    await key('{Escape}');
    await vi.waitFor(() =>
      expect(row('f1')).not.toHaveAttribute('data-drop-target'),
    );
    expect(parseFloat(ring('f1').outlineWidth)).toBe(0);
    // Back on the dragged row: the focus ring, in another color.
    await vi.waitFor(() =>
      expect(parseFloat(ring('r0').outlineWidth)).toBeGreaterThan(0),
    );
    expect(ring('r0').outlineColor).not.toBe(targetColor);
  });
});

describe('ItemTable look of a keyboard drag', () => {
  function renderRows(props: Partial<CubeItemTableProps<Item>> = {}) {
    renderWithRoot(
      <ItemTable<Item>
        isReorderable
        data={ITEMS}
        columns={[{ key: 'name', title: 'Name', isRowHeader: true }]}
        onReorder={() => {}}
        {...props}
      />,
    );
  }

  const lines = () =>
    Array.from(
      body().querySelectorAll<HTMLElement>('[data-element="DropIndicator"]'),
    );
  /** The lines a user sees, each by the row under it. */
  const visibleLines = () =>
    lines()
      .filter((line) => getComputedStyle(line).opacity !== '0')
      .map(
        (line) =>
          line.closest('tr')!.nextElementSibling?.getAttribute('data-key') ??
          'end',
      );
  /** The layer that draws a lifted row's border and shadow. */
  const layer = (key: string) => getComputedStyle(row(key), '::after');
  const cellFill = (key: string) =>
    rgbOf(
      getComputedStyle(row(key).querySelector('[data-element="Cell"]')!)
        .backgroundColor,
    );

  function expectLifted(key: string) {
    expect(getComputedStyle(row(key)).opacity).toBe('1');
    expect(layer(key).boxShadow).not.toBe('none');
    expect(layer(key).outlineStyle).toBe('solid');
    expect(parseFloat(layer(key).outlineWidth)).toBeGreaterThan(0);
  }

  function expectAtRest(key: string) {
    expect(getComputedStyle(row(key)).opacity).toBe('1');
    expect(layer(key).boxShadow).toBe('none');
    expect(parseFloat(layer(key).outlineWidth)).toBe(0);
  }

  it('shows one drop line, where Enter would drop, and keeps the rest for a screen reader', async () => {
    renderRows();

    await act(() => row('r0').focus());
    await key('{Enter}');
    await vi.waitFor(() => expect(visibleLines()).toHaveLength(1));
    const first = visibleLines();

    await key('{ArrowDown}');
    await vi.waitFor(() => expect(visibleLines()).not.toEqual(first));
    expect(visibleLines()).toHaveLength(1);

    // A position before each row, and one after the last.
    expect(lines()).toHaveLength(ITEMS.length + 1);

    for (const line of lines()) {
      expect(line.getAttribute('aria-label')).toMatch(/^Insert/);
      expect(line.closest('[aria-hidden="true"]')).toBeNull();
      expect(getComputedStyle(line).visibility).toBe('visible');
    }

    // One line: the focus outline leaves no gap around it.
    const current = lines().find((line) => line === document.activeElement)!;
    const style = getComputedStyle(current);

    expect(style.opacity).toBe('1');
    expect(style.outlineStyle).toBe('solid');
    expect(style.outlineColor).toBe(style.backgroundColor);
    expect(parseFloat(style.outlineOffset)).toBeLessThanOrEqual(0);
  });

  it('keeps the focus outline on the line in forced colors', async () => {
    await cdp().send('Emulation.setEmulatedMedia', {
      features: [{ name: 'forced-colors', value: 'active' }],
    });

    try {
      renderRows();
      await act(() => row('r0').focus());
      await key('{Enter}');
      await vi.waitFor(() => expect(visibleLines()).toHaveLength(1));

      const style = getComputedStyle(document.activeElement!);

      // It covers the line, as in the other schemes.
      expect(style.outlineStyle).toBe('solid');
      expect(parseFloat(style.outlineWidth)).toBeGreaterThan(0);
      expect(-2 * parseFloat(style.outlineOffset)).toBe(
        parseFloat(style.height),
      );
      // The border is what is left of a lifted row, thinner than a target's.
      expect(parseFloat(layer('r0').outlineWidth)).toBeGreaterThan(0);
    } finally {
      await cdp().send('Emulation.setEmulatedMedia', { features: [] });
    }
  });

  it('lifts the row picked up, until Escape', async () => {
    renderRows();

    await act(() => row('r0').focus());
    await key('{Enter}');
    await vi.waitFor(() => expect(row('r0')).toHaveAttribute('data-dragging'));
    expectLifted('r0');
    expectAtRest('r1');
    // Over its neighbours, and under the sticky header.
    expect(Number(getComputedStyle(row('r0')).zIndex)).toBeGreaterThan(
      Number(getComputedStyle(row('r1')).zIndex),
    );
    expect(Number(getComputedStyle(row('r0')).zIndex)).toBeLessThan(
      Number(getComputedStyle(grid().querySelector('thead')!).zIndex),
    );

    // It stays lifted while the target moves.
    await key('{ArrowDown}');
    expectLifted('r0');

    await key('{Escape}');
    await vi.waitFor(() =>
      expect(row('r0')).not.toHaveAttribute('data-dragging'),
    );
    expect(layer('r0').boxShadow).toBe('none');
  });

  it('takes the look away on a drop', async () => {
    renderRows();

    await act(() => row('r0').focus());
    await key('{Enter}');
    await vi.waitFor(() => expect(row('r0')).toHaveAttribute('data-dragging'));
    expectLifted('r0');

    await key('{ArrowDown}{Enter}');
    await vi.waitFor(() =>
      expect(row('r0')).not.toHaveAttribute('data-dragging'),
    );
    expect(layer('r0').boxShadow).toBe('none');
  });

  it('lifts every selected row, and paints them as the chip', async () => {
    renderRows({
      selectionMode: 'multiple',
      defaultSelectedKeys: ['r0', 'r1'],
      // No row at rest has a lifted row's fill, selected or not.
      styles: { '#row-band': '#purple' },
    });

    const probe = document.createElement('div');

    probe.style.background = 'var(--surface-color)';
    grid().parentElement!.append(probe);

    const surface = rgbOf(getComputedStyle(probe).backgroundColor);

    probe.remove();
    expect(cellFill('r0')).not.toEqual(surface);

    await act(() => row('r0').focus());
    await key('{Enter}');
    await vi.waitFor(() => expect(row('r0')).toHaveAttribute('data-dragging'));
    expectLifted('r0');
    expectLifted('r1');
    expectAtRest('f0');
    // The cells fade into the fill.
    await vi.waitFor(() =>
      expect(body().getAnimations({ subtree: true })).toHaveLength(0),
    );
    expect(cellFill('r0')).toEqual(surface);
    expect(cellFill('r1')).toEqual(surface);
    expect(cellFill('f0')).not.toEqual(surface);
  });

  it('keeps a pointer drag faded, with nothing lifted', async () => {
    renderRows();

    const data = await startDrag('r0');

    await vi.waitFor(() => expect(row('r0')).toHaveAttribute('data-dragging'));
    expect(getComputedStyle(row('r0')).opacity).toBe('0.4');
    expect(layer('r0').boxShadow).toBe('none');
    expect(parseFloat(layer('r0').outlineWidth)).toBe(0);

    await act(async () =>
      fireDragEvent(row('r0'), 'dragend', data, middleOf(row('r0'))),
    );
  });
});

describe('ItemTable focus in a drag', () => {
  /** A folder table whose drops onto a folder are recorded. */
  function renderFolderTable({
    data = ITEMS,
    isTree = false,
    height,
    isVirtualized,
  }: {
    data?: TreeItem[];
    isTree?: boolean;
    height?: string;
    isVirtualized?: boolean;
  } = {}) {
    const drops: { keys: string[]; target: string }[] = [];

    renderWithRoot(
      <ItemTable<TreeItem>
        data={data}
        columns={[{ key: 'name', title: 'Name', isRowHeader: true }]}
        height={height}
        isVirtualized={isVirtualized}
        getRowChildren={isTree ? (item) => item.children : undefined}
        dropOnRow={{
          isTarget: (item) => !!item.isFolder,
          onDrop: (dragged, target) => {
            drops.push({
              keys: dragged.map((item) => item.id),
              target: target.id,
            });
          },
        }}
      />,
    );

    return drops;
  }

  /** The row a drop would land on. */
  const target = () =>
    body().querySelector<HTMLTableRowElement>('tr[data-drop-target]');

  /** Past the focus move React Aria makes 50 ms after a drop. */
  const afterDropFocus = () => act(() => wait(100));

  /** `row` is inside the scroller, and clear of its sticky header. */
  function expectInView(row: HTMLElement) {
    const scroller = row.closest<HTMLElement>('[data-element="Scroller"]')!;
    const head = scroller.querySelector('thead')!.getBoundingClientRect();
    const box = row.getBoundingClientRect();

    expect(box.top).toBeGreaterThanOrEqual(head.bottom - 1);
    expect(box.bottom).toBeLessThanOrEqual(
      scroller.getBoundingClientRect().bottom + 1,
    );
  }

  /** A tree of folders and reports keyed by numbers, as numeric ids are. */
  const NUMERIC_ITEMS: NumericItem[] = [
    {
      id: 10,
      name: 'Reports',
      isFolder: true,
      children: [{ id: 14, name: 'Forecast' }],
    },
    { id: 11, name: 'Revenue' },
    { id: 12, name: 'Churn' },
    { id: 13, name: 'Archive', isFolder: true },
  ];

  /** Moves the rows dropped on a folder into it, as a file manager does. */
  function MovingTree() {
    const [data, setData] = useState<TreeItem[]>(ITEMS);

    return (
      <ItemTable<TreeItem>
        data={data}
        columns={[{ key: 'name', title: 'Name', isRowHeader: true }]}
        getRowChildren={(item) => item.children}
        dropOnRow={{
          isTarget: (item) => !!item.isFolder,
          onDrop: (dragged, folder) => {
            const ids = new Set(dragged.map((item) => item.id));

            setData((items) =>
              items
                .filter((item) => !ids.has(item.id))
                .map((item) =>
                  item.id === folder.id
                    ? {
                        ...item,
                        children: [...(item.children ?? []), ...dragged],
                      }
                    : item,
                ),
            );
          },
        }}
      />
    );
  }

  it.each([false, true])(
    'moves focus with the target and back to the dragged row on Escape (tree: %s)',
    async (isTree) => {
      renderFolderTable({ isTree });

      await act(() => row('r0').focus());
      // The first target is the one after the row picked up, in a tree too.
      await key('{Enter}');
      await vi.waitFor(() => expect(target()).toBe(row('f1')));
      await vi.waitFor(() => expect(target()).toHaveFocus());
      // Enter drops on the focused target: it doesn't say Enter starts a drag.
      expect(target()).toHaveAccessibleDescription('');

      // On past the last target, back to the first.
      await key('{ArrowDown}');
      await vi.waitFor(() => expect(target()).toBe(row('f0')));
      await vi.waitFor(() => expect(target()).toHaveFocus());

      await key('{Escape}');
      await vi.waitFor(() => expect(row('r0')).toHaveFocus());
      expect(target()).toBeNull();
      // The tab stop came back with it.
      expect(row('r0')).toHaveAttribute('tabindex', '0');
    },
  );

  it.each([false, true])(
    'leaves focus on the row it dropped onto, as the tab stop (tree: %s)',
    async (isTree) => {
      const drops = renderFolderTable({ isTree });

      await act(() => row('r0').focus());
      await key('{Enter}');
      await vi.waitFor(() => expect(row('f1')).toHaveFocus());

      await key('{Enter}');
      await vi.waitFor(() =>
        expect(drops).toEqual([{ keys: ['r0'], target: 'f1' }]),
      );
      await afterDropFocus();
      expect(row('f1')).toHaveFocus();
      expect(row('f1')).toHaveAttribute('tabindex', '0');
      expect(row('r0')).toHaveAttribute('tabindex', '-1');
    },
  );

  it('starts a tree drag next to the row picked up, with numeric row keys', async () => {
    renderWithRoot(
      <ItemTable<NumericItem>
        data={NUMERIC_ITEMS}
        columns={[{ key: 'name', title: 'Name', isRowHeader: true }]}
        getRowChildren={(item) => item.children}
        dropOnRow={{ isTarget: (item) => !!item.isFolder, onDrop: () => {} }}
      />,
    );

    await act(() => row('11').focus());
    await key('{Enter}');
    await vi.waitFor(() => expect(target()).toBe(row('13')));
    await vi.waitFor(() => expect(target()).toHaveFocus());

    await key('{Escape}');
    await vi.waitFor(() => expect(row('11')).toHaveFocus());
  });

  /** 44 reports and a folder at the end: fewer rows than a page. */
  const LONG: TreeItem[] = [
    ...Array.from({ length: 44 }, (_, index) => ({
      id: `r${index}`,
      name: `Report ${index}`,
    })),
    { id: 'f9', name: 'Archive', isFolder: true },
  ];

  it.each([false, true])(
    'scrolls a target in to focus it, and the dragged row back on Escape (tree: %s)',
    async (isTree) => {
      renderFolderTable({
        data: LONG,
        isTree,
        height: '240px',
        isVirtualized: true,
      });

      // The virtual window hasn't mounted the folder at the end yet.
      expect(row('f9')).toBeNull();

      await act(() => row('r0').focus());
      await key('{Enter}');
      await vi.waitFor(() => expect(row('f9')).toHaveFocus());
      expectInView(row('f9'));
      // Scrolled that far, the window still holds the dragged row, apart from
      // the rows around the target.
      expect(row('r0')).not.toBeNull();
      expect(row('r5')).toBeNull();

      await key('{Escape}');
      await vi.waitFor(() => expect(row('r0')).toHaveFocus());
      expectInView(row('r0'));
      expect(row('r0')).toHaveAttribute('tabindex', '0');
    },
  );

  it('focuses the folder a pointer drop moved its row into, in a tree', async () => {
    renderWithRoot(<MovingTree />);

    await act(() => row('r0').focus());
    const data = await startDrag('r0');
    await dragOverRow(data, 'f1');
    await vi.waitFor(() => expect(target()).toBe(row('f1')));
    await act(async () => {
      fireDragEvent(body(), 'drop', data, middleOf(row('f1')));
      fireDragEvent(row('r0'), 'dragend', data, middleOf(row('r0')));
    });
    // The row went into the collapsed folder.
    await vi.waitFor(() => expect(row('r0')).toBeNull());
    await afterDropFocus();

    // React Aria focuses the row a drop lands on, in the tree's own focus, so
    // a row keeps the tab stop the dropped row had.
    expect(row('f1')).toHaveFocus();
    expect(row('f1')).toHaveAttribute('tabindex', '0');
  });

  it('drops on a target the window scrolled to', async () => {
    const drops = renderFolderTable({
      data: LONG,
      height: '240px',
      isVirtualized: true,
    });

    await act(() => row('r0').focus());
    await key('{Enter}');
    await vi.waitFor(() => expect(row('f9')).toHaveFocus());

    await key('{Enter}');
    await vi.waitFor(() =>
      expect(drops).toEqual([{ keys: ['r0'], target: 'f9' }]),
    );
    await afterDropFocus();
    expect(row('f9')).toHaveFocus();
  });
});

describe('ItemTable focus after a keyboard reorder', () => {
  const scroller = () =>
    grid().closest<HTMLElement>('[data-element="Scroller"]')!;
  const order = () =>
    Array.from(
      body().querySelectorAll<HTMLElement>('tr[data-element="Row"]'),
      (element) => element.dataset.key!,
    );
  const reports = (count: number) =>
    Array.from({ length: count }, (_, i): Item => ({
      id: `r${i}`,
      name: `Report ${i}`,
    }));

  /**
   * A reorderable table. A `later` order is held back until `applyOrder`, as a
   * request would hold it, and one for `never` stays unapplied.
   */
  function renderReorderable(
    count: number,
    apply: 'now' | 'later' | 'never',
    props: Partial<CubeItemTableProps<Item>> = {},
  ) {
    const orders: Item[][] = [];
    let applyOrder = () => {};

    function Reorderable() {
      const [data, setData] = useState(() => reports(count));

      return (
        <ItemTable<Item>
          isReorderable
          data={data}
          columns={[{ key: 'name', title: 'Name', isRowHeader: true }]}
          paginationMode="off"
          onReorder={(_keys, next) => {
            orders.push(next);
            applyOrder = () => setData(next);
            if (apply === 'now') applyOrder();
          }}
          {...props}
        />
      );
    }

    renderWithRoot(<Reorderable />);

    return { orders, applyOrder: () => act(async () => applyOrder()) };
  }

  /** Picks `from`'s row up, presses `keys` and drops it. */
  async function reorder(from: string, keys: string) {
    await vi.waitFor(() => expect(row(from)).not.toBeNull());
    await act(() => row(from).focus());
    await key('{Enter}');
    await vi.waitFor(() => expect(focusedLine()).not.toBeNull());
    await key(keys);
    await vi.waitFor(() => expect(focusedLine()).not.toBeNull());
    await key('{Enter}');
    // Past the focus move React Aria makes 50 ms after a drop.
    await act(() => wait(100));
  }

  /** The drop line that has focus, where Enter would drop. */
  const focusedLine = () =>
    body().querySelector<HTMLElement>(
      '[data-element="DropIndicator"][data-drop-target]:focus',
    );

  /** `element` is inside the scroller, and clear of its sticky header. */
  function expectInView(element: HTMLElement) {
    const head = grid().querySelector('thead')!.getBoundingClientRect();
    const box = element.getBoundingClientRect();

    expect(box.top).toBeGreaterThanOrEqual(head.bottom - 2);
    expect(box.bottom).toBeLessThanOrEqual(
      scroller().getBoundingClientRect().bottom + 1,
    );
  }

  function expectFocused(key: string) {
    expect(row(key)).toHaveFocus();
    expect(row(key)).toHaveAttribute('tabindex', '0');
    expect(row(key).matches(':focus-visible')).toBe(true);
    expectInView(row(key));
  }

  it('keeps focus on the row that moved, and the arrows go on from there', async () => {
    const { orders } = renderReorderable(5, 'now');

    await reorder('r0', '{ArrowDown}');
    expect(orders).toHaveLength(1);
    expect(order()).toEqual(['r1', 'r0', 'r2', 'r3', 'r4']);
    expectFocused('r0');

    await key('{ArrowDown}');
    expect(row('r2')).toHaveFocus();
  });

  it('keeps focus on the row in its old place until a later order moves it', async () => {
    const { applyOrder } = renderReorderable(5, 'later');

    await reorder('r0', '{ArrowDown}');
    expect(order()[0]).toBe('r0');
    expectFocused('r0');

    await applyOrder();
    expect(order()).toEqual(['r1', 'r0', 'r2', 'r3', 'r4']);
    expectFocused('r0');

    await key('{ArrowDown}');
    expect(row('r2')).toHaveFocus();
  });

  it('keeps focus on the row in its old place when the order stays', async () => {
    const { orders } = renderReorderable(5, 'never');

    await reorder('r1', '{ArrowDown}');
    expect(orders).toHaveLength(1);
    expect(order()).toEqual(['r0', 'r1', 'r2', 'r3', 'r4']);
    expectFocused('r1');

    await key('{ArrowDown}');
    expect(row('r2')).toHaveFocus();
  });

  it('focuses the row picked up when the selection moves with it', async () => {
    renderReorderable(6, 'now', {
      selectionMode: 'multiple',
      defaultSelectedKeys: ['r0', 'r2', 'r3'],
    });

    await reorder('r2', '{End}');
    expect(order()).toEqual(['r1', 'r4', 'r5', 'r0', 'r2', 'r3']);
    expectFocused('r2');
  });

  it.each([
    { name: 'every row mounted', isVirtualized: false },
    { name: 'a virtual window', isVirtualized: true },
  ])(
    'follows a row whose later order takes it out of view: $name',
    async ({ isVirtualized }) => {
      const { applyOrder } = renderReorderable(40, 'later', {
        height: '240px',
        isVirtualized,
      });

      await reorder('r0', '{ArrowDown>9/}');
      expectFocused('r0');

      await applyOrder();
      await vi.waitFor(() => expectFocused('r0'));
      expect(order()[order().indexOf('r0') - 1]).toBe('r9');
    },
  );

  it.each([
    { name: 'every row mounted', isVirtualized: false },
    { name: 'a virtual window', isVirtualized: true },
  ])(
    'leaves the view to a user who scrolled before the later order: $name',
    async ({ isVirtualized }) => {
      const { applyOrder } = renderReorderable(40, 'later', {
        height: '240px',
        isVirtualized,
      });

      await reorder('r0', '{ArrowDown}');
      await act(async () => {
        scroller().scrollTop = 500;
      });
      await act(() => wait(50));
      await applyOrder();
      await act(() => wait(50));
      expect(scroller().scrollTop).toBe(500);
      expect(row('r0')).toHaveFocus();
    },
  );

  it('does not follow a row put back with Escape', async () => {
    let reverse = () => {};

    function Refreshed() {
      const [data, setData] = useState(() => reports(40));

      reverse = () => setData((items) => [...items].reverse());

      return (
        <ItemTable<Item>
          isReorderable
          data={data}
          columns={[{ key: 'name', title: 'Name', isRowHeader: true }]}
          height="240px"
          isVirtualized={false}
          paginationMode="off"
          onReorder={() => {}}
        />
      );
    }

    renderWithRoot(<Refreshed />);
    await vi.waitFor(() => expect(row('r0')).not.toBeNull());
    await act(() => row('r0').focus());
    await key('{Enter}');
    await vi.waitFor(() => expect(focusedLine()).not.toBeNull());
    await key('{Escape}');
    await vi.waitFor(() => expect(row('r0')).toHaveFocus());

    const { scrollTop } = scroller();

    await act(async () => reverse());
    await act(() => wait(50));
    expect(order().at(-1)).toBe('r0');
    expect(scroller().scrollTop).toBe(scrollTop);
  });

  it('leaves a consumer’s own animation of the row running', async () => {
    const { applyOrder } = renderReorderable(5, 'later');

    await reorder('r0', '{ArrowDown}');

    // An endless one can't be finished: trying to throws.
    const pulse = row('r0').animate([{ opacity: 1 }, { opacity: 0.5 }], {
      duration: 1000,
      iterations: Infinity,
    });

    await applyOrder();
    expectFocused('r0');
    expect(pulse.playState).toBe('running');
  });

  it('shows the drop line a key jumps to in a virtual window', async () => {
    renderReorderable(500, 'now', { height: '400px' });

    await vi.waitFor(() => expect(row('r5')).not.toBeNull());
    expect(row('r499')).toBeNull();
    await act(() => row('r5').focus());
    await key('{Enter}');
    await vi.waitFor(() => expect(focusedLine()).not.toBeNull());

    for (const [jump, target] of [
      ['{End}', 'r499'],
      ['{Home}', 'r0'],
      ['{PageDown}', 'r499'],
      ['{PageUp}', 'r0'],
    ]) {
      await key(jump);
      await vi.waitFor(() => {
        expect(focusedLine()).not.toBeNull();
        expectInView(focusedLine()!);
        expectInView(row(target));
      });
    }
  });

  it('focuses a row dropped far away in a virtual window', async () => {
    renderReorderable(500, 'now', { height: '400px' });

    await reorder('r0', '{End}');
    await vi.waitFor(() => expectFocused('r0'));
    expect(order().at(-1)).toBe('r0');

    await key('{ArrowUp}');
    expect(row('r499')).toHaveFocus();
  });

  it('waits on the table for the later order of a row outside the virtual window', async () => {
    const { applyOrder } = renderReorderable(500, 'later', {
      height: '400px',
    });

    await reorder('r0', '{End}');

    const { scrollTop } = scroller();

    expect(scrollTop).toBeGreaterThan(0);
    expect(row('r0')).toBeNull();
    expect(scroller()).toHaveFocus();
    expectInView(row('r499'));

    await applyOrder();
    expect(scroller().scrollTop).toBe(scrollTop);
    expect(scroller()).toHaveFocus();
    expect(order().at(-1)).toBe('r0');

    // The arrows go on from the rows on screen.
    await key('{ArrowDown}');
    await vi.waitFor(() =>
      expect(body().contains(document.activeElement)).toBe(true),
    );
    expectInView(document.activeElement as HTMLElement);
    expect(Math.abs(scroller().scrollTop - scrollTop)).toBeLessThan(400);
  });

  it('leaves focus alone after a pointer reorder', async () => {
    const { orders } = renderReorderable(5, 'now');

    async function dragToEnd(from: string) {
      const data = await startDrag(from);
      const y = row('r4').getBoundingClientRect().bottom - 1;

      await act(async () => {
        fireDragEvent(body(), 'dragenter', data, y);
        fireDragEvent(body(), 'dragover', data, y);
      });
      await act(async () => {
        fireDragEvent(body(), 'drop', data, y);
        fireDragEvent(row(from), 'dragend', data, y);
      });
      await act(() => wait(100));
    }

    await dragToEnd('r1');
    expect(orders).toHaveLength(1);
    expect(document.body).toHaveFocus();

    await act(() => row('r0').focus());
    await dragToEnd('r2');
    expect(orders).toHaveLength(2);
    expect(row('r0')).toHaveFocus();
  });
});

describe('ItemTable rows dragged out of the table', () => {
  const ROW_TYPE = 'application/x-item-id';

  /** What one drop handed the target: each item's id, and whether it kept
   * its text. */
  type Drop = { ids: string[]; hasText: boolean[] };

  /** A drop target outside the table that takes only this table's rows. */
  function PathFolder({ onDrop }: { onDrop: (drop: Drop) => void }) {
    const ref = useRef<HTMLDivElement>(null);
    const { dropProps, isDropTarget } = useDrop({
      ref,
      getDropOperation: (types) => (types.has(ROW_TYPE) ? 'move' : 'cancel'),
      async onDrop(event) {
        const items = event.items.filter(isTextDropItem);

        onDrop({
          ids: await Promise.all(items.map((item) => item.getText(ROW_TYPE))),
          hasText: items.map((item) => item.types.has('text/plain')),
        });
      },
    });

    return (
      <div
        {...dropProps}
        ref={ref}
        role="button"
        tabIndex={0}
        data-qa="path"
        data-target={isDropTarget || undefined}
      >
        Home
      </div>
    );
  }

  function renderDraggable(onRowAction?: (item: Item) => void) {
    const drops: Drop[] = [];

    renderWithRoot(
      <>
        <PathFolder onDrop={(drop) => drops.push(drop)} />
        <ItemTable<Item>
          data={ITEMS}
          columns={[{ key: 'name', title: 'Name', isRowHeader: true }]}
          // The id names the row where its text could repeat.
          getRowDragData={(item) => ({ [ROW_TYPE]: item.id })}
          onRowAction={onRowAction}
        />
      </>,
    );

    return drops;
  }

  it('hands a pointer drop target the row it got, and keeps its text', async () => {
    const drops = renderDraggable();
    const path = screen.getByTestId('path');

    // `getRowDragData` alone makes the rows draggable.
    expect(row('r0')).toHaveAttribute('draggable', 'true');

    const data = await startDrag('r0');

    await act(async () => {
      fireDragEvent(path, 'dragenter', data, middleOf(path));
      fireDragEvent(path, 'dragover', data, middleOf(path));
    });
    await vi.waitFor(() => expect(path).toHaveAttribute('data-target'));

    await act(async () => fireDragEvent(path, 'drop', data, middleOf(path)));
    await act(async () =>
      fireDragEvent(row('r0'), 'dragend', data, middleOf(row('r0'))),
    );

    await vi.waitFor(() =>
      expect(drops).toEqual([{ ids: ['r0'], hasText: [true] }]),
    );
  });

  it('hands a keyboard drop target the row it got', async () => {
    const drops = renderDraggable();

    await act(() => row('r1').focus());
    // Enter picks the row up; the table takes no drop, so the first target
    // is the one outside it.
    await key('{Enter}');
    await vi.waitFor(() =>
      expect(screen.getByTestId('path')).toHaveAttribute('data-target'),
    );

    await key('{Enter}');
    await vi.waitFor(() =>
      expect(drops).toEqual([{ ids: ['r1'], hasText: [true] }]),
    );
  });

  it('opens a row with an action on Enter, and picks it up on Alt+Enter', async () => {
    const opened: string[] = [];
    const drops = renderDraggable((item) => opened.push(item.id));
    const path = screen.getByTestId('path');

    await act(() => row('r1').focus());
    // The row's action keeps Enter, as React Aria's `hasAction` does.
    await key('{Enter}');
    await vi.waitFor(() => expect(opened).toEqual(['r1']));
    expect(path).not.toHaveAttribute('data-target');

    await key('{Alt>}{Enter}{/Alt}');
    await vi.waitFor(() => expect(path).toHaveAttribute('data-target'));
    expect(opened).toEqual(['r1']);

    await key('{Enter}');
    await vi.waitFor(() =>
      expect(drops).toEqual([{ ids: ['r1'], hasText: [true] }]),
    );
    expect(opened).toEqual(['r1']);
  });

  /**
   * A draggable table whose rows link or act, with a router and an action
   * that record what Enter opened.
   */
  function renderOpenable(
    kind: 'link' | 'action',
    data: TreeItem[],
    isTree = false,
  ) {
    const navigate = vi.fn();
    const onRowAction = vi.fn();

    render(
      <Root navigation={{ useHref: String, useNavigate: () => navigate }}>
        <PathFolder onDrop={() => {}} />
        <ItemTable<TreeItem>
          data={data}
          columns={[{ key: 'name', title: 'Name', isRowHeader: true }]}
          getRowDragData={(item) => ({ [ROW_TYPE]: item.id })}
          rowLink={kind === 'link' ? (item) => `/items/${item.id}` : undefined}
          onRowAction={kind === 'action' ? onRowAction : undefined}
          getRowChildren={isTree ? (item) => item.children : undefined}
        />
      </Root>,
    );

    return { navigate, onRowAction };
  }

  it('opens a link row on Enter without picking it up, and names Alt+Enter', async () => {
    const { navigate } = renderOpenable('link', ITEMS);
    const path = screen.getByTestId('path');

    await act(() => row('r1').focus());
    // The table opens the link with a click, which no longer reads as a
    // screen reader's click that starts a drag.
    await key('{Enter}');
    await vi.waitFor(() => expect(navigate).toHaveBeenCalledOnce());
    expect(navigate.mock.calls[0][0]).toBe('/items/r1');
    expect(path).not.toHaveAttribute('data-target');
    expect(row('r1')).not.toHaveAttribute('data-dragging');
    // React Aria's own description, as in a table that selects.
    await vi.waitFor(() =>
      expect(row('r1')).toHaveAccessibleDescription(
        'Press Alt + Enter to start dragging.',
      ),
    );

    await key('{Alt>}{Enter}{/Alt}');
    await vi.waitFor(() => expect(path).toHaveAttribute('data-target'));
    expect(navigate).toHaveBeenCalledOnce();

    await key('{Escape}');
    await vi.waitFor(() => expect(path).not.toHaveAttribute('data-target'));
  });

  it.each(['link', 'action'] as const)(
    "opens a tree row's %s on Enter and a screen reader click, and picks it up on Alt+Enter",
    async (kind) => {
      const { navigate, onRowAction } = renderOpenable(
        kind,
        [
          {
            id: 'f0',
            name: 'Reports',
            children: [{ id: 'r0', name: 'Revenue' }],
          },
        ],
        true,
      );
      const path = screen.getByTestId('path');
      const opened = kind === 'link' ? navigate : onRowAction;

      // React Aria reads a click with `detail: 0` as a screen reader's: it
      // opens the row and starts no drag.
      await act(async () =>
        (
          row('f0').querySelector('[data-element="RowLink"]') ?? row('f0')
        ).dispatchEvent(
          new MouseEvent('click', { bubbles: true, cancelable: true }),
        ),
      );
      expect(opened).toHaveBeenCalledOnce();
      expect(row('f0')).not.toHaveAttribute('data-dragging');
      expect(path).not.toHaveAttribute('data-target');

      // Enter opens a tree row too, so Alt+Enter picks it up.
      await act(() => row('f0').focus());
      await key('{Enter}');
      await vi.waitFor(() => expect(opened).toHaveBeenCalledTimes(2));
      expect(path).not.toHaveAttribute('data-target');
      await vi.waitFor(() =>
        expect(row('f0')).toHaveAccessibleDescription(
          'Press Alt + Enter to start dragging.',
        ),
      );

      await key('{Alt>}{Enter}{/Alt}');
      await vi.waitFor(() => expect(path).toHaveAttribute('data-target'));
      expect(opened).toHaveBeenCalledTimes(2);

      await key('{Escape}');
      await vi.waitFor(() => expect(path).not.toHaveAttribute('data-target'));
    },
  );
});

describe('ItemTable keyboard drag that nothing can take', () => {
  const ROW_TYPE = 'application/x-item-id';

  /** A React Aria drop target outside the table. */
  function Outside({ tabIndex }: { tabIndex?: number }) {
    const ref = useRef<HTMLDivElement>(null);
    const { dropProps, isDropTarget } = useDrop({
      ref,
      getDropOperation: (types) => (types.has(ROW_TYPE) ? 'move' : 'cancel'),
    });

    return (
      <div
        {...dropProps}
        ref={ref}
        role="group"
        aria-label="Home"
        tabIndex={tabIndex}
        data-qa="outside"
        data-target={isDropTarget || undefined}
      >
        Home
      </div>
    );
  }

  const NO_TARGET = { isTarget: () => false, onDrop: () => {} };
  const getRowDragData = (item: Item) => ({ [ROW_TYPE]: item.id });

  function renderTable(
    props: Partial<CubeItemTableProps<Item>> = {},
    outside: ReactNode = null,
  ) {
    renderWithRoot(
      <>
        {outside}
        <ItemTable<Item>
          data={ITEMS}
          columns={[{ key: 'name', title: 'Name', isRowHeader: true }]}
          dropOnRow={NO_TARGET}
          {...props}
        />
      </>,
    );
  }

  /** Past the frame where React Aria looks for the first target. */
  const frames = () => act(() => wait(100));

  /** The drag is over, and the keys belong to the table again. */
  async function expectEnded(from: string, next: string) {
    await frames();
    expect(isVirtualDragging()).toBe(false);
    expect(row(from)).not.toHaveAttribute('data-dragging');
    expect(row(from)).toHaveFocus();

    await key('{ArrowDown}');
    expect(row(next)).toHaveFocus();
  }

  it.each<[string, Partial<CubeItemTableProps<Item>>]>([
    ['no row is a target', {}],
    [
      'isAllowed refuses every target',
      {
        dropOnRow: {
          isTarget: (item) => !!item.isFolder,
          isAllowed: () => false,
          onDrop: () => {},
        },
      },
    ],
    ['rows carry data no target reads', { getRowDragData }],
    [
      'rows only drag out, with nothing to take them',
      { dropOnRow: undefined, getRowDragData },
    ],
  ])('ends at once when %s', async (_, props) => {
    renderTable(props);

    await act(() => row('r0').focus());
    await key('{Enter}');
    await expectEnded('r0', 'r1');
    expect(document.body).toHaveTextContent('Drop canceled.');
  });

  it('ends in a tree too', async () => {
    renderTable({
      data: [{ id: 'f0', name: 'Reports' }, ...ITEMS.slice(1)],
      getRowChildren: () => undefined,
    });

    await act(() => row('r0').focus());
    await key('{Enter}');
    await expectEnded('r0', 'r1');
  });

  it('ends again on the next try, and starts once a row takes it', async () => {
    let isTarget = false;

    renderTable({
      dropOnRow: {
        isTarget: (item) => isTarget && !!item.isFolder,
        onDrop: () => {},
      },
    });

    await act(() => row('r0').focus());
    await key('{Enter}');
    await expectEnded('r0', 'r1');

    isTarget = true;
    await key('{Enter}');
    await vi.waitFor(() => expect(row('f1')).toHaveFocus());
    await frames();
    expect(row('r1')).toHaveAttribute('data-dragging');
    await key('{Escape}');

    isTarget = false;
    await vi.waitFor(() => expect(row('r1')).toHaveFocus());
    await key('{Enter}');
    await expectEnded('r1', 'f1');
  });

  it('ends when the only target is one that can’t take focus', async () => {
    renderTable({ getRowDragData }, <Outside />);

    await act(() => row('r0').focus());
    await key('{Enter}');
    await expectEnded('r0', 'r1');
  });

  it('goes to a target outside the table', async () => {
    renderTable({ getRowDragData }, <Outside tabIndex={0} />);

    await act(() => row('r0').focus());
    await key('{Enter}');
    await vi.waitFor(() =>
      expect(screen.getByTestId('outside')).toHaveAttribute('data-target'),
    );
    await frames();
    expect(row('r0')).toHaveAttribute('data-dragging');
  });

  it('leaves a pointer drag alone, after a key press too', async () => {
    renderTable();

    await act(() => row('r0').focus());
    await key('{ArrowDown}');

    const data = await startDrag('r1');

    expect(row('r1')).toHaveFocus();
    await frames();
    expect(row('r1')).toHaveAttribute('data-dragging');
    await act(async () =>
      fireDragEvent(row('r1'), 'dragend', data, middleOf(row('r1'))),
    );
    expect(row('r1')).not.toHaveAttribute('data-dragging');
  });

  it('leaves a drag that a screen reader’s click starts alone', async () => {
    renderTable();

    await act(() => row('r0').focus());
    await act(async () =>
      row('r0').dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true }),
      ),
    );
    await frames();
    expect(isVirtualDragging()).toBe(true);
    expect(row('r0')).toHaveAttribute('data-dragging');
  });

  it('asks isTarget once per row to pick a row up', async () => {
    const isTarget = vi.fn(() => false);

    renderTable({
      data: Array.from({ length: 300 }, (_, index) => ({
        id: `r${index}`,
        name: `Row ${index}`,
      })),
      dropOnRow: { isTarget, onDrop: () => {} },
      height: '300px',
      isVirtualized: true,
      paginationMode: 'off',
    });

    await act(() => row('r0').focus());
    isTarget.mockClear();
    await key('{Enter}');
    await frames();
    expect(isTarget.mock.calls.length).toBeGreaterThan(0);
    expect(isTarget.mock.calls.length).toBeLessThanOrEqual(300);
    expect(isVirtualDragging()).toBe(false);
  });
});

/**
 * React Aria moves a new keyboard drag to its first target only when the last
 * input was the keyboard, and outside macOS a key pressed with Alt isn't one.
 */
describe('ItemTable Alt+Enter after a mouse click', () => {
  function renderOpenable(
    kind: 'link' | 'action',
    isTarget: (item: Item) => boolean,
  ) {
    const opened = vi.fn();

    render(
      <Root navigation={{ useHref: String, useNavigate: () => opened }}>
        <ItemTable<Item>
          data={ITEMS}
          columns={[{ key: 'name', title: 'Name', isRowHeader: true }]}
          rowLink={kind === 'link' ? (item) => `/items/${item.id}` : undefined}
          onRowAction={kind === 'action' ? opened : undefined}
          dropOnRow={{ isTarget, onDrop: () => {} }}
        />
      </Root>,
    );

    return opened;
  }

  const target = () => body().querySelector('tr[data-drop-target]');

  /**
   * Alt+Enter as a person presses it, with Alt let go after the drag started.
   * Letting go of Alt does count as keyboard use, so one that comes before
   * React Aria's first frame hides the bug.
   */
  async function pressAltEnter() {
    await key('{Alt>}{Enter}');
    await act(() => wait(100));
    await key('{/Alt}');
  }

  /** Clicks the row, which opens it, and leaves focus on it. */
  async function clickRow(rowKey: string, opened: ReturnType<typeof vi.fn>) {
    await act(() => realInput.click(row(rowKey)));
    expect(opened).toHaveBeenCalledOnce();
    await act(() => row(rowKey).focus());
  }

  it.each(['link', 'action'] as const)(
    'starts at the first target, and the arrows move it, on a row with a %s',
    async (kind) => {
      const opened = renderOpenable(kind, (item) => !!item.isFolder);

      await clickRow('r0', opened);
      await pressAltEnter();
      await vi.waitFor(() => expect(target()).toBe(row('f1')));
      expect(row('f1')).toHaveFocus();

      await key('{ArrowDown}');
      await vi.waitFor(() => expect(target()).toBe(row('f0')));
      expect(opened).toHaveBeenCalledOnce();
    },
  );

  it.each(['link', 'action'] as const)(
    'ends at once on a row with a %s when nothing takes it',
    async (kind) => {
      const opened = renderOpenable(kind, () => false);

      await clickRow('r0', opened);
      await pressAltEnter();
      expect(isVirtualDragging()).toBe(false);
      expect(row('r0')).not.toHaveAttribute('data-dragging');
      expect(document.body).toHaveTextContent('Drop canceled.');

      await key('{ArrowDown}');
      expect(row('r1')).toHaveFocus();
      expect(opened).toHaveBeenCalledOnce();
    },
  );
});
