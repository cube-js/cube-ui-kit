import { useState } from 'react';
import { isVirtualDragging } from 'react-aria/private/dnd/DragManager';
import { cdp, userEvent as realInput } from 'vitest/browser';

import { act, renderWithRoot, screen, wait } from '../../test';
import { dragDataTransfer, fireDragEvent } from '../../test/drag';

import { DataTable } from './DataTable';

/**
 * How a column drag looks. React Aria's drag and drop does not run in jsdom: a
 * keyboard drag is real key presses, a pointer drag synthetic drag events.
 */

const COLUMNS = [
  { key: 'name', title: 'Name' },
  { key: 'owner', title: 'Owner' },
  { key: 'region', title: 'Region' },
];
const DATA = [{ name: 'Revenue', owner: 'Ada', region: 'eu' }];

const header = (name: string) => screen.getByRole('columnheader', { name });
const lines = () =>
  Array.from(
    document.querySelectorAll<HTMLElement>(
      '[data-element="ColumnDropIndicator"]',
    ),
  );
const visibleLines = () =>
  lines().filter((line) => getComputedStyle(line).opacity !== '0');

async function key(input: string) {
  await act(() => realInput.keyboard(input));
}

function renderTable() {
  renderWithRoot(
    <DataTable
      isColumnReorderable
      sortMode="off"
      cellSelectionMode="none"
      columns={COLUMNS}
      data={DATA}
    />,
  );
}

async function pickUp(name: string) {
  await act(() => header(name).focus());
  await key('{Enter}');
  await vi.waitFor(() => expect(header(name)).toHaveAttribute('data-dragging'));
}

// A keyboard drag is global: one a failed test leaves running would take the
// keys of every test after it.
afterEach(async () => {
  if (isVirtualDragging()) await key('{Escape}');
});

describe('DataTable look of a column drag', () => {
  it('shows one drop line in a keyboard drag, and keeps the rest for a screen reader', async () => {
    renderTable();
    await pickUp('Owner');

    await vi.waitFor(() => expect(visibleLines()).toHaveLength(1));
    const [first] = visibleLines();

    await key('{ArrowRight}');
    await vi.waitFor(() => expect(visibleLines()[0]).not.toBe(first));
    expect(visibleLines()).toHaveLength(1);
    expect(visibleLines()[0]).toHaveFocus();

    // A position before each column, and one after the last.
    expect(lines()).toHaveLength(COLUMNS.length + 1);

    for (const line of lines()) {
      expect(line.getAttribute('aria-label')).toMatch(/^Insert/);
      expect(line.closest('[aria-hidden="true"]')).toBeNull();
      expect(getComputedStyle(line).visibility).toBe('visible');
    }

    // One line, in its own color rather than the browser's focus outline.
    const style = getComputedStyle(visibleLines()[0]);

    expect(style.outlineStyle).toBe('solid');
    expect(style.outlineColor).toBe(style.backgroundColor);
    expect(parseFloat(style.outlineOffset)).toBeLessThanOrEqual(0);
  });

  it('lifts the header picked up, until Escape', async () => {
    renderTable();

    const atRest = getComputedStyle(header('Owner')).backgroundColor;

    await pickUp('Owner');

    const style = getComputedStyle(header('Owner'));

    expect(style.opacity).toBe('1');
    expect(style.boxShadow).not.toBe('none');
    expect(style.outlineStyle).toBe('solid');
    expect(parseFloat(style.outlineWidth)).toBeGreaterThan(0);
    // The cell fades into the fill.
    await vi.waitFor(() => expect(style.backgroundColor).not.toBe(atRest));
    expect(getComputedStyle(header('Name')).boxShadow).toBe('none');

    await key('{Escape}');
    await vi.waitFor(() =>
      expect(header('Owner')).not.toHaveAttribute('data-dragging'),
    );
    expect(getComputedStyle(header('Owner')).boxShadow).toBe('none');
    await vi.waitFor(() =>
      expect(getComputedStyle(header('Owner')).backgroundColor).toBe(atRest),
    );
  });

  it('marks the lifted header in forced colors with an edge thicker than the grid’s', async () => {
    await cdp().send('Emulation.setEmulatedMedia', {
      features: [{ name: 'forced-colors', value: 'active' }],
    });

    try {
      renderTable();
      await pickUp('Owner');

      const style = getComputedStyle(header('Owner'));

      expect(style.outlineStyle).toBe('solid');
      expect(parseFloat(style.outlineWidth)).toBeGreaterThan(
        parseFloat(style.borderBottomWidth),
      );
      expect(visibleLines()).toHaveLength(1);
    } finally {
      await cdp().send('Emulation.setEmulatedMedia', { features: [] });
    }
  });

  it('keeps a pointer drag faded', async () => {
    renderTable();

    const owner = header('Owner');
    const data = dragDataTransfer();
    const y = owner.getBoundingClientRect().top + 5;

    await act(async () => fireDragEvent(owner, 'dragstart', data, y));
    await vi.waitFor(() => expect(owner).toHaveAttribute('data-dragging'));
    expect(getComputedStyle(owner).opacity).toBe('0.4');
    expect(getComputedStyle(owner).boxShadow).toBe('none');

    await act(async () => fireDragEvent(owner, 'dragend', data, y));
  });
});

describe('DataTable column drag after a mouse click', () => {
  it('starts Alt+Enter at the first position, and the arrows move it', async () => {
    renderWithRoot(
      <DataTable
        isColumnReorderable
        cellSelectionMode="none"
        columns={COLUMNS.map((column) => ({ ...column, isSortable: true }))}
        data={DATA}
      />,
    );

    // A click sorts, so Enter is taken and Alt+Enter picks the header up.
    await act(() => realInput.click(header('Owner')));
    await vi.waitFor(() =>
      expect(header('Owner')).toHaveAttribute('aria-sort', 'ascending'),
    );
    await act(() => header('Owner').focus());
    // Alt let go after the drag started, as a person does it: letting go counts
    // as keyboard use, so before React Aria's first frame it hides the bug.
    await key('{Alt>}{Enter}');
    await act(() => wait(100));
    await key('{/Alt}');
    await vi.waitFor(() => expect(visibleLines()).toHaveLength(1));

    const [first] = visibleLines();

    expect(first).toHaveFocus();
    await key('{ArrowRight}');
    await vi.waitFor(() => expect(visibleLines()[0]).not.toBe(first));
    expect(visibleLines()[0]).toHaveFocus();
  });
});

describe('DataTable focus after a keyboard column reorder', () => {
  const order = () =>
    screen.getAllByRole('columnheader').map((cell) => cell.dataset.key);

  /** An order `later` is held back until `applyOrder`, as a request would. */
  function renderReorderable(apply: 'now' | 'later' | 'never') {
    const orders: string[][] = [];
    let applyOrder = () => {};

    function Reorderable() {
      const [columnOrder, setColumnOrder] = useState<string[]>();

      return (
        <DataTable
          isColumnReorderable
          sortMode="off"
          cellSelectionMode="none"
          columns={COLUMNS}
          data={DATA}
          columnOrder={columnOrder ?? COLUMNS.map((column) => column.key)}
          onColumnOrderChange={(next) => {
            orders.push(next);
            applyOrder = () => setColumnOrder(next);
            if (apply === 'now') applyOrder();
          }}
        />
      );
    }

    renderWithRoot(<Reorderable />);

    return { orders, applyOrder: () => act(async () => applyOrder()) };
  }

  /** Picks the first column up and drops it after the second. */
  async function reorder() {
    await pickUp('Name');
    await key('{ArrowRight}');
    await key('{Enter}');
    // Past the focus move React Aria makes 50 ms after a drop.
    await act(() => wait(100));
  }

  it.each(['now', 'later', 'never'] as const)(
    'keeps focus on the header that moved, with the new order applied %s',
    async (apply) => {
      const { orders, applyOrder } = renderReorderable(apply);

      await reorder();
      expect(orders).toHaveLength(1);
      expect(header('Name')).toHaveFocus();
      expect(header('Name').matches(':focus-visible')).toBe(true);
      expect(order()[0]).toBe(apply === 'now' ? orders[0][0] : 'name');

      if (apply === 'later') {
        await applyOrder();
        expect(order()).toEqual(orders[0]);
        expect(header('Name')).toHaveFocus();
      }

      // The same column can be picked up again.
      await key('{Enter}');
      await vi.waitFor(() =>
        expect(header('Name')).toHaveAttribute('data-dragging'),
      );
    },
  );

  it('brings a header into view when a later order moves it, clear of the pinned columns', async () => {
    const wide = Array.from({ length: 12 }, (_, i) => ({
      key: `c${i}`,
      title: `Column ${i}`,
      width: 150,
      ...(i === 0 && { pin: 'start' as const }),
    }));
    let applyOrder = () => {};

    function Wide() {
      const [columnOrder, setColumnOrder] = useState(
        wide.map((column) => column.key),
      );

      return (
        <div style={{ width: 600 }}>
          <DataTable
            isColumnReorderable
            sortMode="off"
            cellSelectionMode="none"
            columns={wide}
            data={[{ c1: 'a' }]}
            columnOrder={columnOrder}
            onColumnOrderChange={(next) => {
              applyOrder = () => setColumnOrder(next);
            }}
          />
        </div>
      );
    }

    renderWithRoot(<Wide />);
    await pickUp('Column 1');
    await key('{ArrowRight>7/}{Enter}');
    await act(() => wait(100));
    await act(async () => applyOrder());

    const cell = header('Column 1');
    const pinned = header('Column 0').getBoundingClientRect();
    const view = cell
      .closest('[data-element="Scroller"]')!
      .getBoundingClientRect();

    expect(order().indexOf('c1')).toBeGreaterThan(6);
    expect(cell).toHaveFocus();
    expect(cell.getBoundingClientRect().left).toBeGreaterThanOrEqual(
      pinned.right - 1,
    );
    expect(cell.getBoundingClientRect().right).toBeLessThanOrEqual(
      view.right + 1,
    );
  });
});
