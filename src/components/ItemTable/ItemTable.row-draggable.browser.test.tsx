import { useState } from 'react';
import { isVirtualDragging } from 'react-aria/private/dnd/DragManager';
import { userEvent as realInput } from 'vitest/browser';

import { act, render, renderWithRoot, screen } from '../../test';
import { dragDataTransfer, fireDragEvent } from '../../test/drag';
import { Menu } from '../Menu/Menu';
import { Root } from '../Root/Root';

import { ItemTable } from './ItemTable';

import type { CubeItemTableProps } from './types';

/**
 * `isRowDraggable`: which rows a drag may pick up. React Aria's drag and drop
 * does not run in jsdom: a pointer drag is a series of synthetic drag events,
 * a keyboard drag is real key presses.
 */

interface Item {
  id: string;
  name: string;
  isFolder?: boolean;
  isFixed?: boolean;
  children?: Item[];
}

const item = (id: string, props: Partial<Item> = {}): Item => ({
  id,
  name: `Row ${id}`,
  ...props,
});
const ITEMS: Item[] = [
  item('r0'),
  item('x1', { isFixed: true }),
  item('r2'),
  item('r3'),
  item('f0', { isFolder: true, isFixed: true }),
];

const COLUMNS = [{ key: 'name', title: 'Name', isRowHeader: true }];
const isRowDraggable = (row: Item) => !row.isFixed;
const DROP_ON_FOLDERS = {
  isTarget: (row: Item) => !!row.isFolder,
  onDrop: () => {},
};

const grid = () => screen.queryByRole('grid') ?? screen.getByRole('treegrid');
const body = () => grid().querySelector<HTMLElement>('tbody')!;
const row = (key: string) =>
  grid().querySelector<HTMLTableRowElement>(
    `tbody tr[data-element="Row"][data-key="${key}"]`,
  )!;
const draggingRows = () =>
  Array.from(body().querySelectorAll('tr[data-dragging]'), (element) =>
    element.getAttribute('data-key'),
  );
const ids = (items: Item[]) => items.map(({ id }) => id);

async function press(input: string) {
  await act(() => realInput.keyboard(input));
}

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

/** Drops on the middle of `key`'s row, and ends the drag of `source`. */
async function dropOn(data: DataTransfer, key: string, source: string) {
  const y = middleOf(row(key));

  await act(async () => {
    fireDragEvent(body(), 'dragenter', data, y);
    fireDragEvent(body(), 'dragover', data, y);
  });
  // Apart, as a browser fires them: what the drop changes renders in between.
  await act(async () => fireDragEvent(body(), 'drop', data, y));
  await act(async () => {
    if (row(source)) fireDragEvent(row(source), 'dragend', data, y);
  });
}

// A keyboard drag is global: one a failed test leaves running would take the
// keys of every test after it.
afterEach(async () => {
  if (isVirtualDragging()) await press('{Escape}');
});

function renderTable(props: Partial<CubeItemTableProps<Item>> = {}) {
  renderWithRoot(
    <ItemTable<Item>
      data={ITEMS}
      columns={COLUMNS}
      isRowDraggable={isRowDraggable}
      {...props}
    />,
  );
}

const KINDS: [string, Partial<CubeItemTableProps<Item>>][] = [
  ['isReorderable', { isReorderable: true, onReorder: () => {} }],
  ['dropOnRow', { dropOnRow: DROP_ON_FOLDERS }],
  ['getRowDragData', { getRowDragData: ({ id }) => ({ 'x/id': id }) }],
];

describe('ItemTable isRowDraggable', () => {
  it.each(KINDS)('leaves a row out of %s', async (_, kind) => {
    renderTable(kind);

    expect(row('r0')).toHaveAttribute('draggable', 'true');
    expect(getComputedStyle(row('r0')).cursor).toBe('grab');
    expect(row('x1')).not.toHaveAttribute('draggable');
    expect(getComputedStyle(row('x1')).cursor).not.toBe('grab');

    await act(() => row('x1').focus());
    await press('{ArrowUp}{ArrowDown}');
    expect(row('x1')).toHaveFocus();
    await vi.waitFor(() =>
      expect(row('r0')).toHaveAccessibleDescription(
        'Press Enter to start dragging.',
      ),
    );
    expect(row('x1')).toHaveAccessibleDescription('');

    await press('{Enter}');
    expect(isVirtualDragging()).toBe(false);
    await press('{Alt>}{Enter}{/Alt}');
    expect(isVirtualDragging()).toBe(false);
  });

  it('turns no drag on by itself', () => {
    renderTable();

    expect(row('r0')).not.toHaveAttribute('draggable');
  });

  it('shows no grab cursor on a disabled row', () => {
    renderTable({
      isReorderable: true,
      isRowDraggable: undefined,
      disabledKeys: ['r2'],
    });

    expect(getComputedStyle(row('x1')).cursor).toBe('grab');
    expect(getComputedStyle(row('r2')).cursor).not.toBe('grab');
  });

  it('keeps the link, the menu and the selection of a row that does not drag', async () => {
    const navigate = vi.fn();
    const onSelectionChange = vi.fn();

    render(
      <Root navigation={{ useHref: String, useNavigate: () => navigate }}>
        <ItemTable<Item>
          data={ITEMS}
          columns={COLUMNS}
          isRowDraggable={isRowDraggable}
          dropOnRow={DROP_ON_FOLDERS}
          rowLink={({ id }) => `/items/${id}`}
          rowMenu={<Menu.Item key="open">Open</Menu.Item>}
          rowContextMenu
          selectionMode="multiple"
          onSelectionChange={onSelectionChange}
        />
      </Root>,
    );

    await act(() => row('x1').focus());
    await press('{Enter}');
    await vi.waitFor(() => expect(navigate).toHaveBeenCalledOnce());
    expect(navigate.mock.calls[0][0]).toBe('/items/x1');

    await act(() => realInput.click(row('x1')));
    expect(navigate).toHaveBeenCalledTimes(2);

    await press(' ');
    expect(onSelectionChange.mock.lastCall?.[0]).toEqual(['x1']);

    await press('{Shift>}{F10}{/Shift}');
    await vi.waitFor(() =>
      expect(screen.getByRole('menuitem', { name: 'Open' })).toBeVisible(),
    );
    await press('{Escape}');
    await vi.waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
  });

  it.each([
    ['flat table', undefined],
    ['tree', () => undefined],
  ])(
    'does nothing on Alt+Enter on a row with a link that does not drag, in a %s',
    async (_, getRowChildren) => {
      const clicks: string[] = [];
      const navigate = vi.fn();
      const record = (event: MouseEvent) => {
        clicks.push((event.target as Element).tagName);
        event.preventDefault();
      };

      render(
        <Root navigation={{ useHref: String, useNavigate: () => navigate }}>
          <ItemTable<Item>
            data={ITEMS}
            columns={COLUMNS}
            isRowDraggable={isRowDraggable}
            dropOnRow={DROP_ON_FOLDERS}
            getRowChildren={getRowChildren}
            rowLink={({ id }) => `/items/${id}`}
          />
        </Root>,
      );
      window.addEventListener('click', record);

      try {
        await act(() => row('x1').focus());
        await press('{Alt>}{Enter}{/Alt}');
        // An Alt+click skips the app's router and loads the whole page.
        expect(clicks).toEqual([]);
        expect(navigate).not.toHaveBeenCalled();
      } finally {
        window.removeEventListener('click', record);
      }
    },
  );

  it('stays where it is on Alt+Arrow, and lets other rows past', async () => {
    const orders: string[] = [];

    renderTable({
      isReorderable: true,
      onReorder: (keys) => orders.push(keys.join()),
    });

    await act(() => row('x1').focus());
    await press('{Alt>}{ArrowDown}{/Alt}');
    expect(orders).toEqual([]);

    await act(() => row('r0').focus());
    await press('{Alt>}{ArrowDown}{/Alt}');
    expect(orders).toEqual(['x1,r0,r2,r3,f0']);

    const data = await startDrag('r2');
    const { top } = row('r0').getBoundingClientRect();

    await act(async () => {
      fireDragEvent(body(), 'dragenter', data, top + 2);
      fireDragEvent(body(), 'dragover', data, top + 2);
    });
    await act(async () => {
      fireDragEvent(body(), 'drop', data, top + 2);
      fireDragEvent(row('r2'), 'dragend', data, top + 2);
    });
    await vi.waitFor(() => expect(orders[1]).toBe('r2,r0,x1,r3,f0'));
  });

  it('takes a drop, and starts no drag with the pointer', async () => {
    const drops: string[] = [];

    renderTable({
      dropOnRow: {
        ...DROP_ON_FOLDERS,
        onDrop: (dragged, target) => {
          drops.push(`${ids(dragged).join()} on ${target.id}`);
        },
      },
    });

    await startDrag('x1');
    expect(draggingRows()).toEqual([]);

    const data = await startDrag('r0');

    await vi.waitFor(() => expect(draggingRows()).toEqual(['r0']));
    await dropOn(data, 'f0', 'r0');
    await vi.waitFor(() => expect(drops).toEqual(['r0 on f0']));
  });

  it('ends a drag whose drop turns the row’s dragging off', async () => {
    /** Holds a moved row in place until the server answers, as a page may. */
    function Moving() {
      const [moving, setMoving] = useState<string[]>([]);

      return (
        <ItemTable<Item>
          data={ITEMS}
          columns={COLUMNS}
          isRowDraggable={({ id }) => !moving.includes(id)}
          dropOnRow={{
            ...DROP_ON_FOLDERS,
            onDrop: (dragged) => setMoving(ids(dragged)),
          }}
        />
      );
    }

    renderWithRoot(<Moving />);

    const data = await startDrag('r0');

    await vi.waitFor(() => expect(draggingRows()).toEqual(['r0']));
    await dropOn(data, 'f0', 'r0');
    await vi.waitFor(() => expect(draggingRows()).toEqual([]));
    await vi.waitFor(() => expect(row('r0')).not.toHaveAttribute('draggable'));
  });
});

describe('ItemTable isRowDraggable in a selection', () => {
  it('leaves the rows that do not drag behind, and out of the count', async () => {
    const drops: string[] = [];
    const setDragImage = vi.spyOn(DataTransfer.prototype, 'setDragImage');

    renderTable({
      selectionMode: 'multiple',
      defaultSelectedKeys: ['r0', 'x1', 'r2'],
      getItemDragInfo: ({ name }) => ({ label: name }),
      dropOnRow: {
        ...DROP_ON_FOLDERS,
        onDrop: (dragged) => {
          drops.push(ids(dragged).join());
        },
      },
    });

    try {
      const data = await startDrag('r2');

      await vi.waitFor(() => expect(draggingRows()).toEqual(['r0', 'r2']));
      expect(
        setDragImage.mock.calls.map(([element]) => element.textContent),
      ).toEqual(['2 items']);
      await dropOn(data, 'f0', 'r2');
      await vi.waitFor(() => expect(drops).toEqual(['r0,r2']));
    } finally {
      setDragImage.mockRestore();
    }

    await act(() => row('r2').focus());
    await press('{ArrowUp}');
    await vi.waitFor(() =>
      expect(row('r2')).toHaveAccessibleDescription(
        'Press Enter to drag 2 selected items.',
      ),
    );
    expect(row('x1')).toHaveAccessibleDescription('');
  });

  it('drags a selected child whose selected parent does not drag', async () => {
    renderTable({
      data: [
        item('p', { isFixed: true, children: [item('c0'), item('c1')] }),
        item('q', { children: [item('d0', { isFixed: true })] }),
      ],
      getRowChildren: ({ children }) => children,
      defaultExpandedKeys: ['p', 'q'],
      selectionMode: 'multiple',
      treeSelectionBehavior: 'independent',
      defaultSelectedKeys: ['p', 'c0', 'q', 'd0'],
      dropOnRow: DROP_ON_FOLDERS,
    });

    const data = await startDrag('c0');

    // `d0` goes with its parent, so it isn't a row of its own.
    await vi.waitFor(() => expect(draggingRows()).toEqual(['c0', 'q']));
    await act(async () => fireDragEvent(row('c0'), 'dragend', data, 0));
  });
});

/**
 * `isRowDraggable` is asked about the rows on screen, not the whole list.
 * Nothing renders differently when that breaks, so only the calls show it.
 */
describe('ItemTable isRowDraggable work', () => {
  /** Calls of one parent render that passes a new function, as inline ones are. */
  async function countCalls(length: number, selected = 0) {
    const data = Array.from({ length }, (_, index) => item(`r${index}`));
    const selectedKeys = ids(data.slice(0, selected));
    const calls: string[] = [];
    const table = () => (
      <Root>
        <ItemTable<Item>
          isReorderable
          isVirtualized
          data={data}
          columns={COLUMNS}
          height="300px"
          paginationMode="off"
          selectionMode="multiple"
          selectedKeys={selectedKeys}
          isRowDraggable={({ id }) => {
            calls.push(id);
            return true;
          }}
          onReorder={() => {}}
        />
      </Root>
    );
    const { rerender, unmount } = render(table());

    await vi.waitFor(() => expect(row('r1')).not.toBeNull());
    await act(() => new Promise((resolve) => setTimeout(resolve, 100)));

    const mounted = body().querySelectorAll('tr[data-element="Row"]').length;

    calls.length = 0;
    rerender(table());

    const result = { mounted, calls: calls.length };

    unmount();

    return result;
  }

  it('asks once per mounted row in a parent render, however long the list', async () => {
    const short = await countCalls(200);
    const long = await countCalls(500);

    expect(short.calls).toBeGreaterThan(0);
    expect(short.calls).toBe(short.mounted);
    expect(long.calls).toBe(short.calls);
  });

  it('asks about the selected rows too, whose count it needs, and no others', async () => {
    const { calls, mounted } = await countCalls(500, 40);

    expect(calls).toBe(mounted + 40);
  });
});
