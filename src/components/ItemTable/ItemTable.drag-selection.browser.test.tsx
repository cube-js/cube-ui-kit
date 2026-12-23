import { useRef, useState } from 'react';
import { isTextDropItem, useDrop } from 'react-aria';
import { isVirtualDragging } from 'react-aria/private/dnd/DragManager';
import { userEvent as realInput } from 'vitest/browser';

import { act, cleanup, renderWithRoot, screen, wait } from '../../test';
import { dragDataTransfer, fireDragEvent } from '../../test/drag';
import { Root } from '../Root/Root';
import { RowCollection } from '../TableBase/RowCollection';

import { ItemTable } from './ItemTable';

import type { Key } from '@react-types/shared';
import type { CubeItemTableProps } from './types';

/**
 * A drag of several selected rows. React Aria's drag and drop does not run in
 * jsdom: a pointer drag is a series of synthetic drag events, a keyboard drag
 * is real key presses.
 */

interface Item {
  id: Key;
  name: string;
  isFolder?: boolean;
  children?: Item[];
}

const FOLDER: Item = { id: 'f0', name: 'Reports', isFolder: true };
const report = (id: Key): Item => ({ id, name: `Row ${id}` });
const ITEMS: Item[] = [FOLDER, ...['r1', 'r2', 'r3', 'r4', 'r5'].map(report)];

const grid = () => screen.queryByRole('grid') ?? screen.getByRole('treegrid');
const body = () => grid().querySelector<HTMLElement>('tbody')!;
const row = (key: Key) =>
  grid().querySelector<HTMLTableRowElement>(
    `tbody tr[data-element="Row"][data-key="${key}"]`,
  )!;
const draggingRows = () =>
  Array.from(body().querySelectorAll('tr[data-dragging]'), (element) =>
    element.getAttribute('data-key'),
  );
const ids = (items: Item[]) => items.map((item) => item.id);

async function press(input: string) {
  await act(() => realInput.keyboard(input));
}

const at = (element: Element, part: number) => {
  const rect = element.getBoundingClientRect();

  return rect.top + rect.height * part;
};

/** Picks `key`'s row up with the pointer. */
async function startDrag(key: Key) {
  const data = dragDataTransfer();

  await act(async () =>
    fireDragEvent(row(key), 'dragstart', data, at(row(key), 0.5)),
  );
  // React Aria marks the dragged rows a frame after the drag starts.
  await vi.waitFor(() => expect(draggingRows()).not.toEqual([]));

  return data;
}

/** Drops on `key`'s row, at `part` of its height, and ends the drag. */
async function dropAt(data: DataTransfer, key: Key, source: Key, part = 0.5) {
  const y = at(row(key), part);

  await act(async () => {
    fireDragEvent(body(), 'dragenter', data, y);
    fireDragEvent(body(), 'dragover', data, y);
  });
  await act(async () => {
    fireDragEvent(body(), 'drop', data, y);
    fireDragEvent(row(source), 'dragend', data, y);
  });
}

async function endDrag(data: DataTransfer, source: Key) {
  await act(async () => fireDragEvent(row(source), 'dragend', data, 0));
}

// A keyboard drag is global: one a failed test leaves running would take the
// keys of every test after it.
afterEach(async () => {
  if (isVirtualDragging()) await press('{Escape}');
});

/** A table with a folder to drop on, and what each callback of a drag got. */
function renderFolders(props: Partial<CubeItemTableProps<Item>> = {}) {
  const seen = {
    allowed: [] as Key[][],
    drops: [] as { rows: Key[]; target: Key }[],
    selection: [] as (Key[] | 'all')[],
  };

  renderWithRoot(
    <ItemTable<Item>
      data={ITEMS}
      columns={[{ key: 'name', title: 'Name', isRowHeader: true }]}
      selectionMode="multiple"
      getItemDragInfo={(item) => ({ label: item.name })}
      dropOnRow={{
        isTarget: (item) => !!item.isFolder,
        isAllowed: (dragged) => {
          seen.allowed.push(ids(dragged));
          return true;
        },
        onDrop: (dragged, target) => {
          seen.drops.push({ rows: ids(dragged), target: target.id });
        },
      }}
      onSelectionChange={(keys) => seen.selection.push(keys)}
      {...props}
    />,
  );

  return seen;
}

/** The text of the drag preview, which React Aria mounts to snapshot it. */
async function previewDuring(run: () => Promise<unknown>) {
  const setDragImage = vi.spyOn(DataTransfer.prototype, 'setDragImage');

  try {
    await run();

    return setDragImage.mock.calls.map(([element]) => element.textContent);
  } finally {
    setDragImage.mockRestore();
  }
}

describe('ItemTable drag of a selection', () => {
  it('drags every selected row with the pointer, in the table’s order', async () => {
    const seen = renderFolders({ defaultSelectedKeys: ['r4', 'r2', 'r3'] });
    let data!: DataTransfer;

    const previews = await previewDuring(async () => {
      data = await startDrag('r3');
    });

    expect(draggingRows()).toEqual(['r2', 'r3', 'r4']);
    expect(previews).toEqual(['3 items']);

    await dropAt(data, 'f0', 'r3');
    await vi.waitFor(() =>
      expect(seen.drops).toEqual([{ rows: ['r2', 'r3', 'r4'], target: 'f0' }]),
    );
    expect(new Set(seen.allowed.map(String))).toEqual(new Set(['r2,r3,r4']));
  });

  it('drags every selected row with the keyboard, and says how many', async () => {
    const seen = renderFolders({ defaultSelectedKeys: ['r2', 'r3', 'r4'] });

    await act(() => row('r3').focus());
    await press('{ArrowDown}{ArrowUp}');
    await vi.waitFor(() =>
      expect(row('r3')).toHaveAccessibleDescription(
        'Press Enter to drag 3 selected items.',
      ),
    );
    expect(row('r1')).toHaveAccessibleDescription(
      'Press Enter to start dragging.',
    );

    await press('{Enter}');
    await vi.waitFor(() => expect(row('f0')).toHaveFocus());
    expect(draggingRows()).toEqual(['r2', 'r3', 'r4']);

    await press('{Enter}');
    await vi.waitFor(() =>
      expect(seen.drops).toEqual([{ rows: ['r2', 'r3', 'r4'], target: 'f0' }]),
    );
  });

  it('drags a row outside the selection alone, and keeps the selection', async () => {
    const seen = renderFolders({ defaultSelectedKeys: ['r2', 'r3'] });
    const data = await startDrag('r5');

    expect(draggingRows()).toEqual(['r5']);

    await dropAt(data, 'f0', 'r5');
    await vi.waitFor(() =>
      expect(seen.drops).toEqual([{ rows: ['r5'], target: 'f0' }]),
    );
    expect(seen.selection).toEqual([]);
    expect(row('r2')).toHaveAttribute('aria-selected', 'true');
  });

  it('leaves behind a selected row that is disabled, on another page or hidden by a search', async () => {
    renderFolders({
      defaultSelectedKeys: ['r1', 'r2', 'r3', 'r5'],
      disabledKeys: ['r2'],
      pageSize: 5,
      pageSizeOptions: [5],
    });

    const paged = await startDrag('r3');

    // `r5` is on the second page, `r2` is disabled.
    expect(draggingRows()).toEqual(['r1', 'r3']);
    await endDrag(paged, 'r3');
    cleanup();

    renderFolders({
      defaultSelectedKeys: ['r1', 'r2', 'r3'],
      isSearchable: true,
      defaultSearchValue: 'row',
      searchFilter: (item) => item.id !== 'r2',
    });

    const searched = await startDrag('r3');

    expect(draggingRows()).toEqual(['r1', 'r3']);
    await endDrag(searched, 'r3');
  });

  it('counts a select-all as the rows on the page', async () => {
    const seen = renderFolders({
      selectedKeys: 'all',
      isRowSelectable: (item) => !item.isFolder && item.id !== 'r4',
    });
    const data = await startDrag('r1');

    expect(draggingRows()).toEqual(['r1', 'r2', 'r3', 'r5']);
    await dropAt(data, 'f0', 'r1');
    await vi.waitFor(() =>
      expect(seen.drops[0]?.rows).toEqual(['r1', 'r2', 'r3', 'r5']),
    );
  });

  it('is no target for its own selection, folder included', async () => {
    const seen = renderFolders({ defaultSelectedKeys: ['f0', 'r1'] });
    const data = await startDrag('r1');

    await act(async () => {
      const y = at(row('f0'), 0.5);

      fireDragEvent(body(), 'dragenter', data, y);
      fireDragEvent(body(), 'dragover', data, y);
    });
    expect(row('f0')).not.toHaveAttribute('data-drop-target');
    // Refused before the consumer is asked.
    expect(seen.allowed).toEqual([]);

    await dropAt(data, 'f0', 'r1');
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(seen.drops).toEqual([]);
  });

  it('hands every selected row to a target outside the table', async () => {
    const ROW_TYPE = 'application/x-item-id';
    const drops: string[][] = [];

    function Outside() {
      const ref = useRef<HTMLDivElement>(null);
      const { dropProps } = useDrop({
        ref,
        async onDrop(event) {
          drops.push(
            await Promise.all(
              event.items
                .filter(isTextDropItem)
                .map((item) => item.getText(ROW_TYPE)),
            ),
          );
        },
      });

      return (
        <div {...dropProps} ref={ref} data-qa="outside">
          Home
        </div>
      );
    }

    renderWithRoot(
      <>
        <Outside />
        <ItemTable<Item>
          data={ITEMS}
          columns={[{ key: 'name', title: 'Name', isRowHeader: true }]}
          selectionMode="multiple"
          defaultSelectedKeys={['r3', 'r1']}
          getRowDragData={(item) => ({ [ROW_TYPE]: String(item.id) })}
        />
      </>,
    );

    const outside = screen.getByTestId('outside');
    const data = await startDrag('r1');

    await act(async () => {
      fireDragEvent(outside, 'dragenter', data, at(outside, 0.5));
      fireDragEvent(outside, 'dragover', data, at(outside, 0.5));
      fireDragEvent(outside, 'drop', data, at(outside, 0.5));
    });
    await endDrag(data, 'r1');
    await vi.waitFor(() => expect(drops).toEqual([['r1', 'r3']]));
  });

  describe('in a tree', () => {
    const TREE: Item[] = [
      { id: 'a', name: 'A', children: [report('a1'), report('a2')] },
      { id: 'b', name: 'B', children: [report('b1'), report('b2')] },
      { ...FOLDER, children: [report('f1')] },
    ];
    const tree: Partial<CubeItemTableProps<Item>> = {
      data: TREE,
      getRowChildren: (item) => item.children,
      defaultExpandedKeys: ['a'],
    };

    it.each(['a', 'a1'])(
      'moves a selected parent once, with its children, from %s',
      async (grabbed) => {
        const seen = renderFolders({
          ...tree,
          treeSelectionBehavior: 'independent',
          // `b1` is under a collapsed parent that isn't selected.
          defaultSelectedKeys: ['a1', 'a', 'b1'],
        });
        const data = await startDrag(grabbed);

        expect(draggingRows()).toEqual(['a']);
        await dropAt(data, 'f0', grabbed);
        await vi.waitFor(() =>
          expect(seen.drops).toEqual([{ rows: ['a'], target: 'f0' }]),
        );
      },
    );

    it('moves the parent when a cascade checks every child', async () => {
      const seen = renderFolders({
        ...tree,
        defaultSelectedKeys: ['a1', 'a2', 'b1'],
      });
      const data = await startDrag('a2');

      expect(draggingRows()).toEqual(['a']);
      await dropAt(data, 'f0', 'a2');
      await vi.waitFor(() =>
        expect(seen.drops).toEqual([{ rows: ['a'], target: 'f0' }]),
      );
    });
  });

  describe('in a searched tree', () => {
    const TREE: Item[] = [
      { id: 'a', name: 'A', children: [report('a1'), report('a2')] },
      FOLDER,
    ];

    function renderSearched(props: Partial<CubeItemTableProps<Item>>) {
      return renderFolders({
        data: TREE,
        getRowChildren: (item) => item.children,
        isSearchable: true,
        defaultSearchValue: 'x',
        // `a2` is hidden, so `a` reads as checked for `a1` alone.
        searchFilter: (item) => item.id === 'a1' || item.id === 'f0',
        ...props,
      });
    }

    it('leaves a hidden row behind with its parent, whose checkbox is checked', async () => {
      const seen = renderSearched({ defaultSelectedKeys: ['a1'] });
      const data = await startDrag('a1');

      expect(row('a')).toHaveAttribute('aria-selected', 'true');
      expect(draggingRows()).toEqual(['a1']);
      await dropAt(data, 'f0', 'a1');
      await vi.waitFor(() =>
        expect(seen.drops).toEqual([{ rows: ['a1'], target: 'f0' }]),
      );
    });

    it('drags that parent alone when it is the row grabbed', async () => {
      renderSearched({ defaultSelectedKeys: ['a1'] });

      const data = await startDrag('a');

      expect(draggingRows()).toEqual(['a']);
      await endDrag(data, 'a');
    });

    it.each<[string, Partial<CubeItemTableProps<Item>>]>([
      ['is selected too', { defaultSelectedKeys: ['a1', 'a2'] }],
      [
        'can’t be selected',
        {
          defaultSelectedKeys: ['a1'],
          isRowSelectable: (item) => item.id !== 'a2',
        },
      ],
      [
        'is a branch with every child selected',
        {
          defaultSelectedKeys: ['a1', 'a21', 'a22'],
          data: [
            {
              id: 'a',
              name: 'A',
              children: [
                report('a1'),
                { ...report('a2'), children: ['a21', 'a22'].map(report) },
              ],
            },
            FOLDER,
          ],
        },
      ],
    ])('moves the parent when the hidden row %s', async (_name, props) => {
      renderSearched(props);

      const data = await startDrag('a1');

      expect(draggingRows()).toEqual(['a']);
      await endDrag(data, 'a1');
    });
  });

  it('moves a checked parent whole, a disabled child included', async () => {
    renderFolders({
      data: [
        { id: 'a', name: 'A', children: ['a1', 'a2'].map(report) },
        FOLDER,
      ],
      getRowChildren: (item) => item.children,
      defaultExpandedKeys: ['a'],
      defaultSelectedKeys: ['a1'],
      disabledKeys: ['a2'],
    });

    const data = await startDrag('a1');

    expect(draggingRows()).toEqual(['a']);
    await endDrag(data, 'a1');
  });

  it('works the dragged rows out once while isAllowed refuses targets', async () => {
    const asked: Item[][] = [];

    renderFolders({
      data: [
        ...['r1', 'r2'].map(report),
        ...['f1', 'f2', 'f3'].map((id) => ({ ...FOLDER, id })),
      ],
      defaultSelectedKeys: ['r1', 'r2'],
      dropOnRow: {
        isTarget: (item) => !!item.isFolder,
        isAllowed: (dragged, target) => {
          asked.push(dragged);
          return target.id === 'f3';
        },
        onDrop: () => {},
      },
    });

    await act(() => row('r1').focus());
    await press('{Enter}');
    await vi.waitFor(() => expect(row('f3')).toHaveFocus());

    expect(asked.length).toBeGreaterThanOrEqual(3);
    expect(new Set(asked).size).toBe(1);
  });

  describe('reordering', () => {
    function Reorderable({
      data,
      selected,
      onOrder,
    }: {
      data: Item[];
      selected?: Key[];
      onOrder: (rows: Key[]) => void;
    }) {
      const [rows, setRows] = useState(data);

      return (
        <ItemTable<Item>
          isReorderable
          data={rows}
          columns={[{ key: 'name', title: 'Name', isRowHeader: true }]}
          selectionMode="multiple"
          defaultSelectedKeys={selected}
          onReorder={(_keys, next) => {
            onOrder(ids(next));
            setRows(next);
          }}
        />
      );
    }

    const NUMBERS = [1, 2, 3, 4, 5].map(report);

    it.each([
      {
        name: 'one row',
        selected: [],
        grab: 1,
        to: 3,
        part: 0.9,
        order: '23145',
      },
      {
        name: 'below',
        selected: [1, 3],
        grab: 3,
        to: 4,
        part: 0.9,
        order: '24135',
      },
      {
        name: 'above',
        selected: [3, 5],
        grab: 5,
        to: 1,
        part: 0.1,
        order: '35124',
      },
      {
        name: 'onto itself',
        selected: [2, 4],
        grab: 2,
        to: 4,
        part: 0.9,
        order: '13245',
      },
    ])(
      'keeps the rows’ order with numeric keys: $name',
      async ({ selected, grab, to, part, order }) => {
        const onOrder = vi.fn();

        renderWithRoot(
          <Reorderable data={NUMBERS} selected={selected} onOrder={onOrder} />,
        );

        const data = await startDrag(grab);

        await dropAt(data, to, grab, part);
        await vi.waitFor(() => expect(onOrder).toHaveBeenCalledTimes(1));
        expect(onOrder.mock.calls[0][0].join('')).toBe(order);
      },
    );

    it('moves the focused row alone on Alt+Arrow', async () => {
      const onOrder = vi.fn();

      renderWithRoot(
        <Reorderable data={NUMBERS} selected={[1, 2]} onOrder={onOrder} />,
      );
      await act(() => row(2).focus());
      await press('{Alt>}{ArrowDown}{/Alt}');
      await vi.waitFor(() =>
        expect(onOrder).toHaveBeenCalledExactlyOnceWith([1, 3, 2, 4, 5]),
      );
    });
  });
});

/**
 * React Aria asks which rows a drag would take on every render of every row,
 * and checks them all for every drop indicator of a keyboard drag. Neither
 * renders anything more, so only the lookups show when they grow with the
 * selection.
 */
describe('ItemTable work with many rows selected', () => {
  const MANY = Array.from({ length: 300 }, (_, index) => report(`r${index}`));

  /** Collection lookups of a parent render, and of one keyboard drag step. */
  async function countLookups(selectedKeys: Key[]) {
    const columns = [{ key: 'name', title: 'Name', isRowHeader: true }];
    const table = (height: string) => (
      <Root>
        <ItemTable<Item>
          isReorderable
          isVirtualized
          data={MANY}
          columns={columns}
          height={height}
          paginationMode="off"
          selectionMode="multiple"
          selectedKeys={selectedKeys}
          onReorder={() => {}}
        />
      </Root>
    );
    const { rerender, unmount } = renderWithRoot(table('300px'));

    await vi.waitFor(() => expect(row('r1')).not.toBeNull());
    await act(() => row('r1').focus());

    const lookups = vi.spyOn(RowCollection.prototype, 'getItem');

    /** Waits out a scroll, whose end renders the rows once more. */
    async function atRest() {
      let before;

      do {
        before = lookups.mock.calls.length;
        await act(() => wait(250));
      } while (lookups.mock.calls.length !== before);
    }

    rerender(table('301px'));
    const render = lookups.mock.calls.length;

    await press('{Enter}');
    // The drag starts after the last selected row, where the window scrolls.
    await vi.waitFor(() =>
      expect(document.activeElement).toHaveAttribute('data-drop-target'),
    );
    expect(row('r249')).not.toBeNull();
    await atRest();
    lookups.mockClear();
    await press('{ArrowDown}');
    await atRest();
    const step = lookups.mock.calls.length;

    await press('{Escape}');
    lookups.mockRestore();
    unmount();

    return { render, step };
  }

  it('looks up no more rows than with a few selected', async () => {
    // The same last row, so that both drags have the same rows mounted.
    const few = await countLookups(['r0', 'r1', 'r249']);
    const many = await countLookups(ids(MANY.slice(0, 250)));

    expect(few.render).toBeGreaterThan(0);
    expect(few.step).toBeGreaterThan(0);
    // Less than one walk over the selection apart.
    expect(many.render - few.render).toBeLessThan(200);
    expect(many.step - few.step).toBeLessThan(200);
  });
});
