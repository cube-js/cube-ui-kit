import { Profiler, useState } from 'react';

import {
  act,
  renderWithRoot,
  screen,
  userEvent,
  wait,
  waitFor,
} from '../../test';
import { startScreenReader } from '../../test/screen-reader';
import { DataTable } from '../DataTable/DataTable';
import { ItemTable } from '../ItemTable/ItemTable';
import { ListBox } from '../ListBox/ListBox';
import { Tab, Tabs } from '../Tabs/Tabs';

import type { Key } from '@react-types/shared';
import type { ReactElement } from 'react';

/**
 * What a screen reader says about a move with Alt and an arrow, and what the
 * move costs, in each component that reorders.
 */

const NAMES: Record<string, string> = { a: 'Alpha', b: 'Beta', c: 'Gamma' };

interface Case {
  name: string;
  ui: (order: string[], onReorder: (order: Key[]) => void) => ReactElement;
  item: (name: string) => HTMLElement;
  back: string;
  forward: string;
  /** React commits per move, the new order's own one included. */
  commits: number;
}

const CASES: Case[] = [
  {
    name: 'Tabs',
    ui: (order, onReorder) => (
      <Tabs
        isReorderable
        defaultActiveKey="a"
        keyOrder={order}
        onReorder={onReorder}
      >
        {Object.entries(NAMES).map(([key, name]) => (
          <Tab key={key} title={name} />
        ))}
      </Tabs>
    ),
    item: (name) => screen.getByRole('tab', { name }),
    back: 'ArrowLeft',
    forward: 'ArrowRight',
    commits: 4,
  },
  {
    name: 'ListBox',
    ui: (order, onReorder) => (
      <ListBox isReorderable aria-label="List" onReorder={onReorder}>
        {order.map((key) => (
          <ListBox.Item key={key}>{NAMES[key]}</ListBox.Item>
        ))}
      </ListBox>
    ),
    item: (name) => screen.getByRole('option', { name }),
    back: 'ArrowUp',
    forward: 'ArrowDown',
    commits: 1,
  },
  {
    name: 'ItemTable',
    ui: (order, onReorder) => (
      <ItemTable
        isReorderable
        data={order.map((id) => ({ id, name: NAMES[id] }))}
        columns={[{ key: 'name', title: 'Name', isRowHeader: true }]}
        onReorder={onReorder}
      />
    ),
    item: (name) => screen.getByRole('row', { name }),
    back: 'ArrowUp',
    forward: 'ArrowDown',
    commits: 1,
  },
  {
    name: 'DataTable',
    ui: (order, onReorder) => (
      <DataTable
        isColumnReorderable
        sortMode="off"
        data={[{ id: 'r0' }]}
        columns={Object.entries(NAMES).map(([key, title]) => ({ key, title }))}
        columnOrder={order}
        onColumnOrderChange={onReorder}
      />
    ),
    item: (name) => screen.getByRole('columnheader', { name }),
    back: 'ArrowLeft',
    forward: 'ArrowRight',
    commits: 1,
  },
];

describe.each(CASES)('An Alt+Arrow move in $name', (test) => {
  const { item, back, forward } = test;

  function start() {
    const onReorder = vi.fn();
    let commits = 0;

    function Reorderable() {
      const [order, setOrder] = useState(Object.keys(NAMES));

      return test.ui(order, (next) => {
        onReorder(next);
        setOrder(next.map(String));
      });
    }

    renderWithRoot(
      <Profiler id="moves" onRender={() => commits++}>
        <Reorderable />
      </Profiler>,
    );

    return { onReorder, commits: () => commits };
  }

  const move = (key: string) => userEvent.keyboard(`{Alt>}{${key}}{/Alt}`);

  it('is announced with the item it passed, unless nothing moves', async () => {
    const { onReorder } = start();
    const reader = await startScreenReader();
    const announced = async () =>
      (await reader.spokenPhraseLog()).filter((phrase) =>
        phrase.startsWith('polite: '),
      );

    await act(async () => item('Alpha').focus());
    await move(forward);
    await waitFor(async () =>
      expect(await announced()).toEqual(['polite: Moved Alpha after Beta']),
    );

    await act(async () => item('Alpha').focus());
    await move(back);
    await waitFor(async () =>
      expect(await announced()).toEqual([
        'polite: Moved Alpha after Beta',
        'polite: Moved Alpha before Beta',
      ]),
    );

    // At the start already.
    await act(async () => item('Alpha').focus());
    await move(back);
    await act(() => wait(50));
    expect(await announced()).toHaveLength(2);
    expect(onReorder).toHaveBeenCalledTimes(2);
  });

  it('renders no more for the announcement', async () => {
    const { onReorder, commits } = start();

    await act(async () => item('Alpha').focus());
    await act(() => wait(200));

    const before = commits();

    await move(forward);
    await act(() => wait(200));
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(commits() - before).toBeLessThanOrEqual(test.commits);
  });
});

it('announces rows with number keys by their names', async () => {
  renderWithRoot(
    <ItemTable
      isReorderable
      data={[
        { id: 1, name: 'Alpha' },
        { id: 2, name: 'Beta' },
      ]}
      columns={[{ key: 'name', title: 'Name', isRowHeader: true }]}
      onReorder={() => {}}
    />,
  );

  const reader = await startScreenReader();

  await act(async () => screen.getByRole('row', { name: 'Alpha' }).focus());
  await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
  await waitFor(async () =>
    expect(await reader.spokenPhraseLog()).toContain(
      'polite: Moved Alpha after Beta',
    ),
  );
});
