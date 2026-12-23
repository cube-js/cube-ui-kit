import { isVirtualDragging } from 'react-aria/private/dnd/DragManager';
import { cdp, userEvent as realInput } from 'vitest/browser';

import { act, renderWithRoot, screen } from '../../test';
import { dragDataTransfer, fireDragEvent } from '../../test/drag';
import { rgbOf } from '../../test/pixels';
import { DataTable } from '../DataTable/DataTable';
import { ItemTable } from '../ItemTable/ItemTable';
import { ListBox } from '../ListBox/ListBox';
import { Tab, Tabs } from '../Tabs/Tabs';

import type { ReactElement } from 'react';

/**
 * The line where a drop would land, in forced colors. They repaint every
 * background with the page's own, which hides a line painted by its fill.
 */

const COLUMNS = ['One', 'Two', 'Three'].map((title) => ({ key: title, title }));

function tabs(placement: 'top' | 'left') {
  return (
    <Tabs
      isReorderable
      placement={placement}
      defaultActiveKey="Two"
      onReorder={() => {}}
    >
      <Tab key="One" title="One" />
      <Tab key="Two" title="Two" />
      <Tab key="Three" title="Three" />
    </Tabs>
  );
}

const LIST = (
  <ListBox isReorderable aria-label="Numbers" onReorder={() => {}}>
    <ListBox.Item key="One">One</ListBox.Item>
    <ListBox.Item key="Two">Two</ListBox.Item>
    <ListBox.Item key="Three">Three</ListBox.Item>
  </ListBox>
);

const option = (name: string) => screen.getByRole('option', { name });
const tab = (name: string) => screen.getByRole('tab', { name });

const CASES: [string, ReactElement, (name: string) => HTMLElement][] = [
  ['ListBox', LIST, option],
  ['Tabs', tabs('top'), tab],
  ['Tabs on the left', tabs('left'), tab],
  [
    'ItemTable rows',
    <ItemTable
      key="table"
      isReorderable
      columns={[{ key: 'id', title: 'Name', isRowHeader: true }]}
      data={[{ id: 'One' }, { id: 'Two' }, { id: 'Three' }]}
      onReorder={() => {}}
    />,
    (name) => screen.getByRole('row', { name }),
  ],
  [
    'DataTable columns',
    <DataTable
      key="table"
      isColumnReorderable
      columns={COLUMNS}
      data={[{ One: 1, Two: 2, Three: 3 }]}
    />,
    (name) => screen.getByRole('columnheader', { name }),
  ],
];

/** The lines a user sees: opaque, and not in the page's own color. */
function visibleLines() {
  const page = rgbOf('Canvas').join();

  return Array.from(
    document.querySelectorAll<HTMLElement>('[data-drop-target]'),
  ).filter((target) => {
    const line = target.querySelector('[data-element="Indicator"]') ?? target;

    return (
      getComputedStyle(target).opacity === '1' &&
      rgbOf(getComputedStyle(line).backgroundColor).join() !== page
    );
  });
}

describe('Drop line in forced colors', () => {
  beforeEach(async () => {
    await cdp().send('Emulation.setEmulatedMedia', {
      features: [{ name: 'forced-colors', value: 'active' }],
    });
  });

  afterEach(async () => {
    // A keyboard drag is global: one a failed test leaves running would take
    // the keys of every test after it.
    if (isVirtualDragging()) await act(() => realInput.keyboard('{Escape}'));
    await cdp().send('Emulation.setEmulatedMedia', { features: [] });
  });

  it.each(CASES)('shows in a pointer drag: %s', async (_name, ui, item) => {
    renderWithRoot(ui);

    const source = item('Three');
    const target = item('One');
    const data = dragDataTransfer();
    const y = target.getBoundingClientRect().top + 3;

    await act(async () => fireDragEvent(source, 'dragstart', data, y));
    await act(async () => {
      fireDragEvent(target, 'dragenter', data, y);
      fireDragEvent(target, 'dragover', data, y);
    });
    await vi.waitFor(() => expect(visibleLines().length).toBeGreaterThan(0));

    await act(async () => {
      fireDragEvent(target, 'drop', data, y);
      fireDragEvent(source, 'dragend', data, y);
    });
    await vi.waitFor(() => expect(visibleLines()).toEqual([]));
  });

  it('shows in a keyboard drag of a ListBox option', async () => {
    renderWithRoot(LIST);

    await act(() => option('One').focus());
    await act(() => realInput.keyboard('{Enter}'));
    await vi.waitFor(() => expect(visibleLines().length).toBeGreaterThan(0));
  });
});
