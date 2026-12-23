import { useState } from 'react';

import { act, cleanup, renderWithRoot, screen } from '../../test';
import { dragDataTransfer, fireDragEvent } from '../../test/drag';
import { RowCollection } from '../TableBase/RowCollection';

import { ItemTable } from './ItemTable';

import type { Key } from '@react-types/shared';
import type { CubeItemTableProps } from './types';

/**
 * A pointer drag in a table that mounts only the rows near the view, and in
 * one that scrolls. jsdom has neither layout nor React Aria's drag and drop.
 */

interface Item {
  id: Key;
  name: string;
}

const items = (count: number, id: (index: number) => Key = (i) => `r${i}`) =>
  Array.from({ length: count }, (_, i): Item => ({
    id: id(i),
    name: `Row ${i}`,
  }));

const grid = () => screen.queryByRole('grid') ?? screen.getByRole('treegrid');
const body = () => grid().querySelector<HTMLElement>('tbody')!;
const scroller = () =>
  grid().closest<HTMLElement>('[data-element="Scroller"]')!;
const row = (key: Key) =>
  body().querySelector<HTMLTableRowElement>(
    `tr[data-element="Row"][data-key="${key}"]`,
  )!;
const rowKeys = () =>
  Array.from(
    body().querySelectorAll<HTMLElement>('tr[data-element="Row"]'),
    (element) => element.dataset.key!,
  );
const targets = () =>
  Array.from(
    body().querySelectorAll<HTMLElement>('tr[data-drop-target]'),
    (element) => element.dataset.key,
  );
const at = (key: Key, part = 0.5) => {
  const rect = row(key).getBoundingClientRect();

  return rect.top + rect.height * part;
};

/** Scrolls the table and waits for its window to follow. */
async function scrollTo(top: number) {
  await act(async () => {
    scroller().scrollTop = top;
  });
  await vi.waitFor(() => {
    const view = scroller().getBoundingClientRect();
    const middle = (view.top + view.bottom) / 2;

    expect(scroller().scrollTop).toBe(top);
    expect(
      rowKeys().some((key) => {
        const rect = row(key).getBoundingClientRect();

        return rect.top <= middle && rect.bottom >= middle;
      }),
    ).toBe(true);
  });
}

/** The row under the middle of the view, clear of the header. */
function rowInView() {
  const view = scroller().getBoundingClientRect();
  const middle = (view.top + view.bottom) / 2;

  return rowKeys().find((key) => {
    const rect = row(key).getBoundingClientRect();

    return rect.top <= middle && rect.bottom > middle;
  })!;
}

/** Picks `key`'s row up with the pointer and brings it over the table. */
async function startDrag(key: Key) {
  const data = dragDataTransfer();
  const source = row(key);
  const y = at(key);

  await act(async () => fireDragEvent(source, 'dragstart', data, y));
  // React Aria marks the dragged rows a frame after the drag starts.
  await vi.waitFor(() => expect(source).toHaveAttribute('data-dragging'));
  await act(async () => fireDragEvent(body(), 'dragenter', data, y));

  return {
    move: (y: number) =>
      act(async () => fireDragEvent(body(), 'dragover', data, y)),
    drop: async (y: number) => {
      await act(async () => fireDragEvent(body(), 'drop', data, y));
      await act(async () => fireDragEvent(row(key), 'dragend', data, y));
    },
    cancel: () => act(async () => fireDragEvent(row(key), 'dragend', data, 0)),
  };
}

const COLUMNS = [{ key: 'name', title: 'Name', isRowHeader: true }];

/** A table whose rows all take a drop, and the drops it got. */
function renderTargets(data: Item[], props: Partial<CubeItemTableProps<Item>>) {
  const drops: { rows: Key[]; target: Key }[] = [];

  renderWithRoot(
    <ItemTable<Item>
      data={data}
      columns={COLUMNS}
      height="400px"
      paginationMode="off"
      dropOnRow={{
        isTarget: () => true,
        onDrop: (dragged, target) => {
          drops.push({ rows: dragged.map(({ id }) => id), target: target.id });
        },
      }}
      {...props}
    />,
  );

  return drops;
}

/** A reorderable table, and each order it reported. */
function renderReorderable(
  data: Item[],
  props: Partial<CubeItemTableProps<Item>> = {},
) {
  const orders: Key[][] = [];

  function Reorderable() {
    const [rows, setRows] = useState(data);

    return (
      <ItemTable<Item>
        isReorderable
        data={rows}
        columns={COLUMNS}
        height="400px"
        paginationMode="off"
        onReorder={(_keys, next) => {
          orders.push(next.map(({ id }) => id));
          setRows(next);
        }}
        {...props}
      />
    );
  }

  renderWithRoot(<Reorderable />);

  return orders;
}

/** `keys` with `moved` taken out and put back right after or before `target`. */
function moved(
  keys: Key[],
  moving: Key[],
  target: Key,
  side: 'before' | 'after',
) {
  const rest = keys.filter((key) => !moving.includes(key));

  rest.splice(rest.indexOf(target) + (side === 'after' ? 1 : 0), 0, ...moving);

  return rest;
}

const STRINGS = items(200);
const NUMBERS = items(200, (i) => i + 1000);
const ids = (data: Item[]) => data.map(({ id }) => id);

describe('ItemTable pointer drag in a windowed table', () => {
  it.each([
    { name: 'text ids', data: STRINGS },
    { name: 'numeric ids', data: NUMBERS },
  ])(
    'drops on the row under the pointer, at the top and further down: $name',
    async ({ data }) => {
      const drops = renderTargets(data, {});
      const [, first, , , , sixth] = ids(data);

      await vi.waitFor(() => expect(row(sixth)).not.toBeNull());
      expect(rowKeys().length).toBeLessThan(data.length);

      const near = await startDrag(first);

      await near.move(at(sixth));
      expect(targets()).toEqual([String(sixth)]);
      await near.drop(at(sixth));
      await vi.waitFor(() =>
        expect(drops).toEqual([{ rows: [first], target: sixth }]),
      );

      // The dragged row scrolls out of the window, which keeps it mounted.
      const far = await startDrag(first);

      await scrollTo(4000);

      const target = rowInView();

      expect(rowKeys()).not.toContain(String(sixth));
      await far.move(at(target));
      expect(targets()).toEqual([target]);
      await far.drop(at(target));
      await vi.waitFor(() => expect(drops).toHaveLength(2));
      expect(drops[1].rows).toEqual([first]);
      expect(String(drops[1].target)).toBe(target);
    },
  );

  it.each([
    { name: 'text ids', data: STRINGS },
    { name: 'numeric ids', data: NUMBERS },
  ])(
    'reorders to the place under the pointer, at the top and further down: $name',
    async ({ data }) => {
      const orders = renderReorderable(data);
      const [, first, , , , sixth] = ids(data);

      await vi.waitFor(() => expect(row(sixth)).not.toBeNull());

      const near = await startDrag(first);

      await near.move(at(sixth, 0.8));
      await near.drop(at(sixth, 0.8));
      await vi.waitFor(() =>
        expect(orders).toEqual([moved(ids(data), [first], sixth, 'after')]),
      );

      const far = await startDrag(sixth);

      await scrollTo(4000);

      const target = rowInView();
      const key = ids(data).find((id) => String(id) === target)!;

      await far.move(at(target, 0.2));
      await far.drop(at(target, 0.2));
      await vi.waitFor(() => expect(orders).toHaveLength(2));
      expect(orders[1]).toEqual(moved(orders[0], [sixth], key, 'before'));
    },
  );

  it('drags a selection whose other rows are not mounted', async () => {
    const selectedKeys = ['r1', 'r3', 'r100', 'r199'];
    const orders = renderReorderable(STRINGS, {
      selectionMode: 'multiple',
      defaultSelectedKeys: selectedKeys,
    });

    await vi.waitFor(() => expect(row('r3')).not.toBeNull());
    expect(row('r100')).toBeNull();

    const drag = await startDrag('r3');

    await drag.move(at('r6', 0.8));
    await drag.drop(at('r6', 0.8));
    await vi.waitFor(() =>
      expect(orders).toEqual([
        moved(ids(STRINGS), selectedKeys, 'r6', 'after'),
      ]),
    );
  });

  it.each([40, 200])(
    'drops before the first row and after the last, %i rows',
    async (count) => {
      const data = items(count);
      const last = `r${count - 1}`;
      const orders = renderReorderable(data);

      await vi.waitFor(() => expect(row('r2')).not.toBeNull());

      const up = await startDrag('r2');
      const top = at('r0', 0) + 1;

      await up.move(top);
      await up.drop(top);
      await vi.waitFor(() =>
        expect(orders).toEqual([moved(ids(data), ['r2'], 'r0', 'before')]),
      );

      const down = await startDrag('r0');

      await act(async () => {
        scroller().scrollTop = scroller().scrollHeight;
      });
      await vi.waitFor(() => expect(row(last)).not.toBeNull());
      await vi.waitFor(() =>
        expect(at(last, 1)).toBeLessThanOrEqual(
          scroller().getBoundingClientRect().bottom + 1,
        ),
      );

      const bottom = at(last, 1) - 1;

      await down.move(bottom);
      await down.drop(bottom);
      await vi.waitFor(() => expect(orders).toHaveLength(2));
      expect(orders[1]).toEqual(moved(orders[0], ['r0'], last, 'after'));
    },
  );

  it.each([40, 200])(
    'takes a row whose id is a column key as a target, %i rows',
    async (count) => {
      const data = items(count, (i) => (i === 5 ? 'name' : `r${i}`));
      const drops = renderTargets(data, {});

      await vi.waitFor(() => expect(row('name')).not.toBeNull());

      const drag = await startDrag('r1');

      await drag.move(at('name'));
      expect(targets()).toEqual(['name']);
      await drag.drop(at('name'));
      await vi.waitFor(() =>
        expect(drops).toEqual([{ rows: ['r1'], target: 'name' }]),
      );
    },
  );

  it('drops on a row of a windowed tree', async () => {
    const drops = renderTargets(STRINGS, { getRowChildren: () => undefined });

    await vi.waitFor(() => expect(row('r5')).not.toBeNull());

    const drag = await startDrag('r1');

    await scrollTo(4000);

    const target = rowInView();

    await drag.move(at(target));
    expect(targets()).toEqual([target]);
    await drag.drop(at(target));
    await vi.waitFor(() => expect(drops).toEqual([{ rows: ['r1'], target }]));
  });

  // React Aria skips a `dragover` at the point of the last one.
  it('follows a scroll under a still pointer', async () => {
    const drops = renderTargets(items(40), {});

    await vi.waitFor(() => expect(row('r8')).not.toBeNull());

    const drag = await startDrag('r1');
    const y = at('r5');

    await drag.move(y);
    expect(targets()).toEqual(['r5']);

    await act(async () => {
      scroller().scrollTop = at('r10') - y;
    });
    await vi.waitFor(() => expect(Math.abs(at('r10') - y)).toBeLessThan(2));
    await drag.move(y);
    expect(targets()).toEqual(['r10']);
    await drag.drop(y);
    await vi.waitFor(() =>
      expect(drops).toEqual([{ rows: ['r1'], target: 'r10' }]),
    );
  });

  it('follows a scroll of what is around the table', async () => {
    renderWithRoot(
      <div data-qa="panel" style={{ height: 300, overflow: 'auto' }}>
        <ItemTable<Item>
          data={items(40)}
          columns={COLUMNS}
          height="400px"
          paginationMode="off"
          dropOnRow={{ isTarget: () => true, onDrop: () => {} }}
        />
      </div>,
    );
    await vi.waitFor(() => expect(row('r5')).not.toBeNull());

    const drag = await startDrag('r1');
    const y = at('r4');

    await drag.move(y);
    expect(targets()).toEqual(['r4']);

    await act(async () => {
      screen.getByTestId('panel').scrollTop = at('r5') - y;
    });
    await drag.move(y);
    expect(targets()).toEqual(['r5']);
    await drag.cancel();
  });

  // React Aria waits for every element the drag entered to report that it
  // left, which a row that a scroll unmounted never does.
  it('lets go of its target when the drag leaves after a scroll', async () => {
    renderTargets(STRINGS, {});
    await vi.waitFor(() => expect(row('r5')).not.toBeNull());

    const data = dragDataTransfer();
    const source = row('r1');
    const near = row('r5');
    const fire = (element: Element, type: string, y: number) =>
      act(async () => fireDragEvent(element, type, data, y));

    await fire(source, 'dragstart', at('r1'));
    await fire(near, 'dragenter', at('r5'));
    await fire(near, 'dragover', at('r5'));
    expect(targets()).toEqual(['r5']);

    await scrollTo(4000);
    expect(near.isConnected).toBe(false);

    const key = rowInView();

    await fire(row(key), 'dragenter', at(key));
    await fire(row(key), 'dragover', at(key));
    expect(targets()).toEqual([key]);

    await fire(row(key), 'dragleave', at(key));
    expect(targets()).toEqual([]);
    await fire(source, 'dragend', 0);
  });

  it('keeps a drag over it from a drop zone around it', async () => {
    const onDragOver = vi.fn();

    renderWithRoot(
      <div onDragOver={onDragOver}>
        <ItemTable<Item>
          isReorderable
          data={items(5)}
          columns={COLUMNS}
          onReorder={() => {}}
        />
      </div>,
    );
    await vi.waitFor(() => expect(row('r3')).not.toBeNull());

    const drag = await startDrag('r1');

    await drag.move(at('r3'));
    await drag.cancel();
    expect(onDragOver).not.toHaveBeenCalled();
  });

  /**
   * A gate on work, never on time: a pointer move used to look up every row
   * of the table.
   */
  it('looks up as many rows per pointer move with 500 rows as with 200', async () => {
    async function lookupsPerMove(count: number) {
      renderReorderable(items(count));
      await vi.waitFor(() => expect(row('r5')).not.toBeNull());

      const drag = await startDrag('r1');

      await drag.move(at('r5', 0.7));

      const mounted = rowKeys().length;
      const lookups = vi.spyOn(RowCollection.prototype, 'getItem');

      // Over the same half of the row, so the move renders nothing.
      await drag.move(at('r5', 0.8));

      const calls = lookups.mock.calls.length;

      lookups.mockRestore();
      await drag.cancel();

      return { mounted, lookups: calls };
    }

    const few = await lookupsPerMove(200);

    cleanup();

    const many = await lookupsPerMove(500);

    expect(few.lookups).toBeGreaterThan(0);
    expect(many).toEqual(few);
  });
});
