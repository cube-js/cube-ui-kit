import { createRef } from 'react';
import { userEvent as realInput } from 'vitest/browser';

import { act, renderWithRoot, screen, wait } from '../../test';
import { readWithScreenReader } from '../../test/screen-reader';
import { Menu } from '../Menu/Menu';

import { DataTable } from './DataTable';

import type {
  CubeDataTableApi,
  CubeDataTableColumn,
  CubeDataTableProps,
} from './types';

interface Row {
  id: string;
  region: string;
  [column: string]: string | Row[] | undefined;
  children?: Row[];
}

const KEYS = ['a', 'b', 'c', 'd', 'e'];

const record = (id: string, region: string, children?: Row[]): Row => ({
  id,
  region,
  ...Object.fromEntries(KEYS.map((key) => [key, `${id}.${key}`])),
  children,
});

const FLAT = [
  record('r1', 'North'),
  record('group', 'North America and Caribbean'),
  record('r2', 'North'),
  record('r3', 'North'),
];
const TREE = [
  record('group', 'North America and Caribbean', [
    record('r1', 'Canada'),
    record('r2', 'Cuba'),
  ]),
  record('other', 'Europe', [record('r3', 'France')]),
];

const spanOf = (count: number) => ({
  colSpan: ({ row }: { row: Row }) => (row.id === 'group' ? count : undefined),
});

/** Region, then a to e, 100px each, with changes by key. */
const columns = (
  changes: Record<string, Partial<CubeDataTableColumn<Row>>> = {},
): CubeDataTableColumn<Row>[] =>
  ['region', ...KEYS].map((key) => ({
    key,
    title: key.toUpperCase(),
    width: 100,
    ...changes[key],
  }));

const grid = () => screen.queryByRole('grid') ?? screen.getByRole('treegrid');
const scroller = () =>
  grid().closest<HTMLElement>('[data-element="Scroller"]')!;
const row = (key: string) =>
  grid().querySelector<HTMLTableRowElement>(`tr[data-key="${key}"]`)!;
const cell = (key: string, column: string) =>
  row(key).querySelector<HTMLTableCellElement>(`[data-key="${column}"]`)!;
const cellKeys = (key: string) =>
  Array.from(
    row(key).querySelectorAll<HTMLElement>('[data-element="Cell"]'),
    (element) => element.dataset.key,
  );
const selected = () =>
  Array.from(
    grid().querySelectorAll<HTMLElement>('[data-cell-selected]'),
    (element) => `${element.closest('tr')!.dataset.key}.${element.dataset.key}`,
  );
const header = (index: number) =>
  grid().querySelector(`th[aria-colindex="${index}"]`)!.getBoundingClientRect();

const settle = () => act(() => wait(200));
const press = (keys: string) => act(() => realInput.keyboard(keys));
const click = (key: string, column: string) =>
  act(() => realInput.click(cell(key, column)));

const renderTable = (props: Partial<CubeDataTableProps<Row>> = {}) =>
  renderWithRoot(
    <DataTable<Row>
      data={FLAT}
      columns={columns({ region: spanOf(3) })}
      width="600px"
      paginationMode="off"
      isRowMoveAnimated={false}
      {...props}
    />,
  );

/** Each cell of the row sits under the headers of the columns it covers. */
function expectAligned(key: string) {
  const cells = Array.from(
    row(key).querySelectorAll<HTMLTableCellElement>('[data-element="Cell"]'),
  );

  expect(Array.from(row(key).cells).reduce((n, c) => n + c.colSpan, 0)).toBe(
    Number(grid().getAttribute('aria-colcount')),
  );
  for (const element of cells) {
    const index = Number(element.getAttribute('aria-colindex'));
    const box = element.getBoundingClientRect();

    expect(box.left).toBeCloseTo(header(index).left, 0);
    expect(box.right).toBeCloseTo(header(index + element.colSpan - 1).right, 0);
  }
}

async function scrollTo(left: number) {
  await act(async () => {
    scroller().scrollLeft = left;
  });
  await settle();
  expect(scroller().scrollLeft).toBe(left);
}

function copied() {
  const written: Record<string, string> = {};
  const event = new Event('copy', { bubbles: true, cancelable: true });

  Object.defineProperty(event, 'clipboardData', {
    value: {
      setData: (type: string, value: string) => {
        written[type] = value;
      },
    },
  });
  act(() => {
    document.activeElement!.dispatchEvent(event);
  });

  return written['text/plain'];
}

describe('DataTable `colSpan`', () => {
  it('covers the columns beside it and leaves the others in place', async () => {
    renderTable({
      data: TREE,
      getRowChildren: ({ children }) => children,
      defaultExpandedKeys: ['group'],
      showRowNumbers: true,
      width: '700px',
    });
    await settle();

    expect(cellKeys('group')).toEqual([
      '__cube-row-number__',
      'region',
      'c',
      'd',
      'e',
    ]);
    expect(cell('group', 'region').colSpan).toBe(3);
    ['group', 'r1'].forEach(expectAligned);

    // The label is not cut, and the toggle and the indent stay.
    const label = cell('group', 'region').querySelector(
      '[data-qa="TextItem"]',
    )!;

    expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
    await act(() =>
      realInput.click(
        cell('group', 'region').querySelector('[data-qa="TableTreeToggle"]')!,
      ),
    );
    expect(row('r1')).toBeNull();
    expect(cell('group', 'region').colSpan).toBe(3);
  });

  it.each([
    [undefined, 1],
    [0, 1],
    [1.9, 1],
    [Number.NaN, 1],
    [2.5, 2],
    [Number.POSITIVE_INFINITY, 6],
  ])('takes %s as %i', async (count, result) => {
    renderTable({ columns: columns({ region: spanOf(count as number) }) });
    await settle();

    expect(cell('group', 'region').colSpan).toBe(result);
    expectAligned('group');
  });

  it('stops at the edge of each part of the table', async () => {
    renderTable({
      columns: columns({
        region: { pin: 'start', ...spanOf(9) },
        a: { pin: 'start' },
        b: spanOf(9),
        d: { pin: 'end', ...spanOf(9) },
        e: { pin: 'end' },
        c: { width: 700 },
      }),
      width: '640px',
    });
    await settle();

    expect(cellKeys('group')).toEqual(['region', 'b', 'd']);
    for (const left of [0, 300, 560]) {
      await scrollTo(left);
      ['group', 'r1'].forEach(expectAligned);
    }

    // The rule of each pinned part, on the side the other columns pass under.
    const shadow = (key: string, column: string) =>
      getComputedStyle(cell(key, column)).boxShadow;

    expect(shadow('group', 'region')).toBe(shadow('r1', 'a'));
    expect(shadow('group', 'd')).toBe(shadow('r1', 'd'));
    expect(shadow('group', 'd')).not.toBe('none');
  });

  it('ends as the last column does, in the corner of a card too', async () => {
    const styleOf = (key: string, column: string) => {
      const { borderRightWidth, borderBottomRightRadius } = getComputedStyle(
        cell(key, column),
      );

      return { borderRightWidth, borderBottomRightRadius };
    };
    const props = { shape: 'card' as const, width: '602px' };
    const { rerender } = renderTable({
      ...props,
      data: [FLAT[0], FLAT[1]],
      columns: columns({ d: spanOf(2) }),
    });

    await settle();
    expect(styleOf('group', 'd')).toEqual({
      borderRightWidth: '0px',
      borderBottomRightRadius: '9px',
    });

    // One cell across the row sits in both corners.
    rerender(
      <DataTable<Row>
        {...props}
        data={[FLAT[0], FLAT[1]]}
        columns={columns({ region: spanOf(6) })}
        paginationMode="off"
      />,
    );
    await settle();
    expect(styleOf('group', 'region').borderBottomRightRadius).toBe('9px');
    expect(
      getComputedStyle(cell('group', 'region')).borderBottomLeftRadius,
    ).toBe('9px');
  });

  it('counts the displayed columns as they hide and show', async () => {
    const withHidden = (isHidden: boolean) => (
      <DataTable<Row>
        data={FLAT}
        columns={columns({ region: spanOf(3), a: { isHidden } })}
        width="600px"
        paginationMode="off"
      />
    );
    const { rerender } = renderWithRoot(withHidden(false));

    await settle();
    expect(cellKeys('group')).toEqual(['region', 'c', 'd', 'e']);

    rerender(withHidden(true));
    await settle();
    expect(cellKeys('group')).toEqual(['region', 'd', 'e']);
    expectAligned('group');

    rerender(withHidden(false));
    await settle();
    expect(cellKeys('group')).toEqual(['region', 'c', 'd', 'e']);
    expectAligned('group');
  });

  it('shows a wide cell while any column it covers is in view', async () => {
    const wide = Array.from({ length: 100 }, (_, index) => ({
      key: `w${index}`,
      title: `W${index}`,
      width: 100,
      getValue: ({ id }: Row) => `${id}.${index}`,
      ...(index === 10 ? spanOf(20) : undefined),
    }));

    renderTable({ columns: wide, height: '300px', isVirtualized: true });
    await settle();

    // Before the wide cell, on its start, on its middle, on its end and past it.
    for (const left of [0, 1000, 1800, 2700, 5000]) {
      await scrollTo(left);
      expect(cell('r1', 'w50') == null).toBe(left < 5000);
      ['group', 'r1'].forEach(expectAligned);
    }

    await scrollTo(1800);
    expect(cell('r1', 'w11')).toBeNull();

    const bounds = scroller().getBoundingClientRect();

    expect(
      document
        .elementFromPoint(
          bounds.left + 300,
          row('group').getBoundingClientRect().top + 10,
        )
        ?.closest('[data-element="Cell"]'),
    ).toBe(cell('group', 'w10'));
  });

  it('ends a merged run, and is not asked about a full-width row', async () => {
    const asked = new Set<string>();
    const isMergedWithPrevious = () => true;

    renderTable({
      data: [
        record('r0', 'x'),
        ...FLAT,
        record('full', 'Full'),
        record('r4', 'x'),
      ],
      columns: columns({
        region: {
          colSpan: ({ row: { id } }) => {
            asked.add(id);

            return id === 'group' ? 3 : undefined;
          },
          isMergedWithPrevious,
        },
        b: { isMergedWithPrevious },
        d: { isMergedWithPrevious },
      }),
      isFullWidthRow: ({ row: { id } }) => id === 'full',
    });
    await settle();

    const merges = (column: string) =>
      ['r0', 'r1', 'group', 'r2', 'r3', 'r4'].map(
        (key) => cell(key, column)?.dataset.merge,
      );
    const split = ['first', 'last', undefined, 'first', 'last', undefined];

    expect(merges('region')).toEqual(split);
    expect(merges('b')).toEqual(split);
    expect(merges('d')).toEqual([
      'first',
      'middle',
      'middle',
      'middle',
      'last',
      undefined,
    ]);
    expect([...asked].toSorted()).toEqual([
      'group',
      'r0',
      'r1',
      'r2',
      'r3',
      'r4',
    ]);
  });

  it('is one stop for the arrow keys, which keep their column', async () => {
    renderTable();
    await settle();
    await click('r1', 'b');

    await press('{ArrowDown}');
    expect(cell('group', 'region')).toHaveFocus();
    expect(cell('group', 'region').tabIndex).toBe(0);
    expect(selected()).toEqual(['group.region']);

    await press('{ArrowDown}');
    expect(cell('r2', 'b')).toHaveFocus();
    await press('{ArrowUp}{ArrowUp}');
    expect(cell('r1', 'b')).toHaveFocus();

    // Left and Right leave from its ends, whatever column focus came from.
    await press('{ArrowDown}{ArrowRight}');
    expect(cell('group', 'c')).toHaveFocus();
    await press('{ArrowLeft}');
    expect(cell('group', 'region')).toHaveFocus();
    await press('{ArrowLeft}');
    expect(cell('group', 'region')).toHaveFocus();
    await press('{ArrowDown}');
    expect(cell('r2', 'region')).toHaveFocus();
    await press('{ArrowUp}{End}');
    expect(cell('group', 'e')).toHaveFocus();
    await press('{Home}');
    expect(cell('group', 'region')).toHaveFocus();
  });

  it('takes End when it covers the end of the row', async () => {
    renderTable({ columns: columns({ c: spanOf(3) }) });
    await settle();
    await click('group', 'a');

    await press('{End}');
    expect(cell('group', 'c')).toHaveFocus();
    expect(selected()).toEqual(['group.c']);
    await press('{ArrowRight}');
    expect(cell('group', 'c')).toHaveFocus();
    await press('{ArrowDown}');
    expect(cell('r2', 'e')).toHaveFocus();
  });

  it('hands a tree row its focus with Left', async () => {
    renderTable({
      data: TREE,
      getRowChildren: ({ children }) => children,
      defaultExpandedKeys: ['group'],
    });
    await settle();
    await click('group', 'region');
    await press('{ArrowLeft}');
    expect(row('group')).toHaveFocus();

    // From a column it covers too.
    await click('r1', 'b');
    await press('{ArrowUp}');
    expect(cell('group', 'region')).toHaveFocus();
    await press('{ArrowLeft}');
    expect(row('group')).toHaveFocus();
  });

  it('is in a range with its own column, and copies as one field', async () => {
    renderTable();
    await settle();

    // Down a column it covers: the range runs over the row and keeps going.
    await click('r1', 'b');
    await press('{Shift>}{ArrowDown}{/Shift}');
    expect(cell('group', 'region')).toHaveFocus();
    expect(selected()).toEqual(['r1.b']);
    await press('{Shift>}{ArrowDown}{/Shift}');
    expect(cell('r2', 'b')).toHaveFocus();
    expect(selected()).toEqual(['r1.b', 'r2.b']);
    expect(copied()).toBe('r1.b\n\nr2.b');

    // With its own column in the range, it is in too.
    await click('r1', 'region');
    await press('{Shift>}{ArrowRight}{ArrowDown}{ArrowDown}{/Shift}');
    expect(selected()).toEqual([
      'r1.region',
      'r1.a',
      'group.region',
      'r2.region',
      'r2.a',
    ]);
    expect(copied()).toBe(
      'North\tr1.a\nNorth America and Caribbean\t\nNorth\tr2.a',
    );
    expect(await screen.findByText('5 cells copied')).toBeInTheDocument();
    expect(cell('group', 'region')).toHaveAttribute('aria-selected', 'true');

    // From a column it covers, Shift+Left takes the range to its start.
    await click('r1', 'b');
    await press('{Shift>}{ArrowDown}{ArrowLeft}{/Shift}');
    expect(selected()).toEqual(['r1.region', 'r1.a', 'r1.b', 'group.region']);

    // Back onto it from the side, a range takes the whole cell.
    await click('group', 'c');
    await press('{Shift>}{ArrowLeft}{/Shift}');
    expect(selected()).toEqual(['group.region', 'group.c']);
    expect(copied()).toBe('North America and Caribbean\t\t\tgroup.c');
  });

  it('goes on from its own column after a press', async () => {
    renderTable();
    await settle();

    // It has focus already, from a column it covers.
    await click('r1', 'b');
    await press('{ArrowDown}');
    await click('group', 'region');
    await press('{ArrowDown}');
    expect(cell('r2', 'region')).toHaveFocus();

    // A range keeps the columns the press gave it.
    await click('r1', 'b');
    await press('{Shift>}{ArrowDown}{/Shift}');
    await act(() =>
      realInput.click(cell('group', 'region'), { modifiers: ['Shift'] }),
    );
    await press('{Shift>}{ArrowDown}{/Shift}');
    expect(selected()).toEqual([
      'r1.region',
      'r1.a',
      'r1.b',
      'group.region',
      'r2.region',
      'r2.a',
      'r2.b',
    ]);
  });

  it('keeps the range as its menu opens inside it', async () => {
    renderTable({ cellMenu: () => <Menu.Item key="copy">Copy</Menu.Item> });
    await settle();
    await click('r1', 'region');
    await press('{Shift>}{ArrowRight}{ArrowRight}{ArrowDown}{/Shift}');

    await act(() =>
      realInput.click(cell('group', 'region'), { button: 'right' }),
    );
    await screen.findByRole('menuitem');
    await press('{Escape}');
    await vi.waitFor(() => expect(cell('group', 'region')).toHaveFocus());
    await press('{Shift>}{ArrowDown}{/Shift}');
    expect(selected()).toEqual([
      'r1.region',
      'r1.a',
      'r1.b',
      'group.region',
      'r2.region',
      'r2.a',
      'r2.b',
    ]);
  });

  it('asks no veto about a cell it covers', async () => {
    const asked = new Set<string>();

    renderTable({
      isCellSelectable: ({ rowKey, columnKey }) => {
        asked.add(`${rowKey}.${columnKey}`);

        return !(rowKey === 'group' && columnKey === 'b');
      },
    });
    await settle();
    await click('r1', 'b');
    await press('{Shift>}{ArrowDown}{ArrowDown}{ArrowUp}{/Shift}');
    expect(selected()).toEqual(['r1.b']);
    await press('{Shift>}{ArrowDown}{/Shift}');
    expect(selected()).toEqual(['r1.b', 'r2.b']);
    expect(asked).toContain('group.region');
    expect(asked).not.toContain('group.b');
  });

  it('is dragged onto by its own column', async () => {
    const onCellRangeChange = vi.fn();

    renderTable({ onCellRangeChange });
    await settle();

    const options = { bubbles: true, pointerId: 1, isPrimary: true, button: 0 };
    const from = cell('r1', 'b');
    const group = cell('group', 'region');
    const to = cell('r2', 'c');
    const move = (source: Element, target: Element) => {
      source.dispatchEvent(
        new PointerEvent('pointerout', { ...options, relatedTarget: target }),
      );
      target.dispatchEvent(
        new PointerEvent('pointerover', { ...options, relatedTarget: source }),
      );
    };

    act(() => {
      from.dispatchEvent(new PointerEvent('pointerdown', options));
    });
    act(() => move(from, group));
    expect(onCellRangeChange).toHaveBeenLastCalledWith({
      fromRowKey: 'r1',
      toRowKey: 'group',
      fromColumnKey: 'b',
      toColumnKey: 'region',
    });
    act(() => {
      move(group, to);
      window.dispatchEvent(new PointerEvent('pointerup', options));
    });

    expect(selected()).toEqual(['r1.b', 'r1.c', 'group.c', 'r2.b', 'r2.c']);
    expect(copied()).toBe('r1.b\tr1.c\n\tgroup.c\nr2.b\tr2.c');
  });

  it('comes into view for a call to a column it covers', async () => {
    const apiRef = createRef<CubeDataTableApi>();
    const data = Array.from({ length: 200 }, (_, index) =>
      index === 150 ? FLAT[1] : record(`x${index}`, 'North'),
    );

    renderTable({
      apiRef,
      data,
      columns: columns({
        region: { width: 300 },
        a: { width: 600 },
        c: spanOf(2),
      }),
      height: '300px',
      width: '420px',
    });
    await settle();

    // Its row is not mounted at first; then it is, but scrolled out sideways.
    for (const left of [0, 0]) {
      scroller().scrollLeft = left;
      expect(await apiRef.current!.scrollToCell('group', 'd')).toBe(true);

      const bounds = scroller().getBoundingClientRect();
      const box = cell('group', 'c').getBoundingClientRect();

      expect(box.left).toBeGreaterThanOrEqual(bounds.left);
      expect(box.right).toBeLessThanOrEqual(bounds.right);
      expect(box.bottom).toBeLessThanOrEqual(bounds.bottom);
      expect(box.top).toBeGreaterThan(bounds.top);
      await act(async () => {
        scroller().scrollLeft = 0;
      });
      await settle();
    }
  });

  it('scrolls no further than the column in hand when it is too wide', async () => {
    const apiRef = createRef<CubeDataTableApi>();

    renderTable({
      apiRef,
      columns: ['region', ...KEYS].map((key) => ({
        key,
        title: key,
        width: 200,
        ...(key === 'region' ? spanOf(5) : undefined),
      })),
      width: '420px',
    });
    await settle();

    const isInView = (column: number) => {
      const bounds = scroller().getBoundingClientRect();
      const { left, right } = header(column);

      return left >= bounds.left && right <= bounds.right;
    };

    await act(() => cell('r1', 'c').focus());
    await settle();
    const { scrollLeft } = scroller();

    expect(scrollLeft).toBeGreaterThan(200);
    for (const focused of ['group.region', 'r2.c']) {
      await press('{ArrowDown}');
      await settle();
      expect(cell(...(focused.split('.') as [string, string]))).toHaveFocus();
      expect(scroller().scrollLeft).toBe(scrollLeft);
    }

    // To its own column, it scrolls to its start.
    await press('{ArrowUp}{Home}');
    await settle();
    expect(scroller().scrollLeft).toBe(0);
    expect(await apiRef.current!.scrollToCell('group', 'd')).toBe(true);
    expect(isInView(5)).toBe(true);
    expect(cell('group', 'region')).toHaveFocus();
  });

  it('is no part of a pinned row at the same index', async () => {
    renderTable({
      data: [FLAT[1], FLAT[0]],
      pinnedTopRows: [record('top', 'Top')],
      pinnedBottomRows: [record('bottom', 'Bottom')],
    });
    await settle();
    await act(() =>
      realInput.click(
        grid().querySelector('[data-pinned="top"] [data-key="region"]')!,
      ),
    );

    // Over the pinned row's own cells, then down into the wide one.
    await press('{ArrowRight}');
    expect(document.activeElement).toHaveTextContent('top.a');
    await press('{ArrowLeft}{Shift>}{ArrowRight}{ArrowDown}{/Shift}');
    expect(copied()).toBe('Top\ttop.a\nNorth America and Caribbean\t');
    await press('{Control>}{End}{/Control}{ArrowLeft}{ArrowLeft}{ArrowLeft}');
    expect(document.activeElement).toHaveTextContent('bottom.b');
  });

  it('is left from its ends in a right-to-left layout', async () => {
    renderWithRoot(
      <div dir="rtl">
        <DataTable<Row>
          data={FLAT}
          columns={columns({ a: spanOf(3) })}
          width="420px"
          paginationMode="off"
        />
      </div>,
    );
    await settle();
    await click('group', 'region');
    await press('{ArrowLeft}');
    expect(cell('group', 'a')).toHaveFocus();
    await press('{ArrowLeft}');
    expect(cell('group', 'd')).toHaveFocus();
    await press('{ArrowRight}{ArrowRight}');
    expect(cell('group', 'region')).toHaveFocus();
  });

  it("gives its label back to a width: 'content' column when it goes", async () => {
    const table = (count: number) => (
      <DataTable<Row>
        data={FLAT}
        columns={columns({ region: { width: 'content', ...spanOf(count) } })}
        width="700px"
        paginationMode="off"
      />
    );
    const { rerender } = renderWithRoot(table(3));

    await settle();
    const { width } = header(1);

    rerender(table(1));
    await settle();
    expect(header(1).width).toBeGreaterThan(width + 50);
  });

  it('has nothing to copy where it covers the whole range', async () => {
    renderTable({
      selectedCellRange: {
        fromRowKey: 'group',
        toRowKey: 'group',
        fromColumnKey: 'a',
        toColumnKey: 'b',
      },
    });
    await settle();
    await act(() => cell('group', 'region').focus());
    expect(selected()).toEqual([]);
    expect(copied()).toBeUndefined();
  });

  it('is announced once, with each value in its own column', async () => {
    renderTable({ cellSelectionMode: 'none' });
    await settle();

    const spoken = (await readWithScreenReader(grid())).filter((phrase) =>
      phrase.startsWith('gridcell'),
    );

    expect(spoken.filter((phrase) => phrase.includes('Caribbean'))).toEqual([
      'gridcell, North America and Caribbean, column index 1, column span 3',
    ]);
    expect(spoken).toContain('gridcell, group.c, column index 4');
    expect(spoken.join()).not.toMatch(/group\.[ab]/);
  });
});
