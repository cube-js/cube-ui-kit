import { act, renderWithRoot, screen, userEvent } from '../../test';

import { DataTable } from './DataTable';

import type { CubeTableRowContext } from '../TableBase/types';
import type { CubeDataTableColumn } from './types';

interface Row {
  id: string;
  name: string;
  [metric: string]: string | number | Row[] | undefined;
  children?: Row[];
}

const METRICS = Array.from({ length: 8 }, (_, index) => `m${index}`);

const leaf = (id: string, name: string, base = 0): Row => ({
  id,
  name,
  ...Object.fromEntries(METRICS.map((metric, index) => [metric, base + index])),
});

const DATA: Row[] = [
  {
    ...leaf('emea', 'Europe, the Middle East and Africa'),
    children: [leaf('fr', 'France', 10), leaf('de', 'Germany', 20)],
  },
  {
    ...leaf('apac', 'Asia Pacific'),
    children: [leaf('jp', 'Japan', 30), leaf('kr', 'Korea', 40)],
  },
];

const COLUMNS: CubeDataTableColumn<Row>[] = [
  { key: 'name', title: 'Name', width: 140, pin: 'start' },
  ...METRICS.map<CubeDataTableColumn<Row>>((key) => ({
    key,
    title: key.toUpperCase(),
    dataType: 'number',
    width: 120,
  })),
];

const isGroup = ({ tree }: CubeTableRowContext<Row>) => !!tree?.hasChildren;

const grid = () => screen.getByRole('treegrid');
const scroller = () =>
  document.querySelector<HTMLElement>('[data-element="Scroller"]')!;
const row = (key: string) =>
  grid().querySelector<HTMLTableRowElement>(`tbody tr[data-key="${key}"]`);
const cellOf = (key: string, column: string) =>
  row(key)!.querySelector<HTMLElement>(`[data-key="${column}"]`)!;
const fullWidthCell = (key: string) =>
  row(key)!.querySelector<HTMLElement>('[data-full-width]')!;
const label = (key: string) =>
  row(key)!.querySelector<HTMLElement>('[data-element="FullWidthLabel"]')!;

async function scrollTo(left: number) {
  const element = scroller();

  await act(() => {
    element.scrollLeft = left;
    element.dispatchEvent(new Event('scroll'));
  });
  await vi.waitFor(() =>
    expect(element.scrollLeft).toBeGreaterThan(Math.min(left, 1) - 1),
  );
}

describe('DataTable full-width rows', () => {
  it('spans pinned and scrolling columns and keeps the label in view', async () => {
    renderWithRoot(
      <DataTable
        data={DATA}
        columns={COLUMNS}
        rowKey="id"
        getRowChildren={(item) => item.children}
        defaultExpandedKeys={['emea']}
        isFullWidthRow={isGroup}
        width="420px"
        paginationMode="off"
        isAutoHeight
      />,
    );

    await vi.waitFor(() =>
      expect(scroller().scrollWidth).toBeGreaterThan(scroller().clientWidth),
    );

    const cell = fullWidthCell('emea');
    const tableWidth = grid().getBoundingClientRect().width;

    expect(Math.abs(cell.getBoundingClientRect().width - tableWidth)).toBe(0);
    // The label is not cut at the pinned column's 140px.
    expect(label('emea').getBoundingClientRect().width).toBeGreaterThan(140);

    // Same height as a leaf row: the cell keeps the row height.
    expect(row('emea')!.getBoundingClientRect().height).toBe(
      row('fr')!.getBoundingClientRect().height,
    );

    await scrollTo(400);
    await vi.waitFor(() => expect(scroller().scrollLeft).toBeGreaterThan(300));

    const bounds = scroller().getBoundingClientRect();
    const labelBox = label('emea').getBoundingClientRect();

    expect(labelBox.left).toBeGreaterThanOrEqual(bounds.left);
    expect(labelBox.right).toBeLessThanOrEqual(bounds.right);
    expect(
      row('emea')!
        .querySelector<HTMLElement>('[data-qa="TableTreeToggle"]')!
        .getBoundingClientRect().left,
    ).toBeGreaterThanOrEqual(bounds.left);
    // The leaf rows' pinned column still holds at the start.
    expect(cellOf('fr', 'name').getBoundingClientRect().left).toBeCloseTo(
      bounds.left,
      0,
    );
  });

  it('spans the row number and ends a long label at the scrollport', async () => {
    const data = [
      {
        ...DATA[0],
        name: 'Europe, the Middle East and Africa, with every market it reports',
      },
      DATA[1],
    ];

    renderWithRoot(
      <DataTable
        data={data}
        // Unpinned, so the row number leads the row.
        columns={COLUMNS.map((column) => ({ ...column, pin: undefined }))}
        rowKey="id"
        getRowChildren={(item) => item.children}
        defaultExpandedKeys={['emea']}
        isFullWidthRow={isGroup}
        showRowNumbers
        width="420px"
        paginationMode="off"
        isAutoHeight
      />,
    );

    await vi.waitFor(() =>
      expect(scroller().scrollWidth).toBeGreaterThan(scroller().clientWidth),
    );

    const tableBox = grid().getBoundingClientRect();
    const cellBox = fullWidthCell('emea').getBoundingClientRect();

    // The group row has no number; the data rows count from 1.
    expect(
      row('emea')!.querySelector('[data-kind="row-number"]'),
    ).not.toBeInTheDocument();
    expect(cellOf('fr', '__cube-row-number__')).toHaveTextContent(/^1$/);
    expect(cellBox.left).toBeCloseTo(tableBox.left, 0);
    expect(cellBox.right).toBeCloseTo(tableBox.right, 0);

    // Before any scroll, the label ends inside the scrollport, with an
    // ellipsis where the text is cut.
    const bounds = scroller().getBoundingClientRect();
    const labelBox = label('emea').getBoundingClientRect();
    const text = label('emea').querySelector<HTMLElement>(
      '[data-qa="TextItem"]',
    )!;

    expect(labelBox.left).toBeGreaterThanOrEqual(bounds.left);
    expect(labelBox.right).toBeLessThanOrEqual(bounds.right);
    expect(text.scrollWidth).toBeGreaterThan(text.clientWidth);
    expect(getComputedStyle(text).textOverflow).toBe('ellipsis');
    expect(text.getBoundingClientRect().right).toBeLessThanOrEqual(
      bounds.right,
    );
  });

  it('keeps the label in view past the 1000-column cap', async () => {
    const columns = Array.from({ length: 1100 }, (_, index) => ({
      key: `c${index}`,
      title: `Column ${index}`,
      width: 100,
    }));

    renderWithRoot(
      <DataTable
        data={[
          { id: 'group', c0: 'Group' },
          { id: 'value', c0: 'Value' },
        ]}
        columns={columns}
        rowKey="id"
        isFullWidthRow={({ row: item }) => item.id === 'group'}
        width="420px"
        paginationMode="off"
        isAutoHeight
      />,
    );

    const groupRow = () =>
      screen
        .getByRole('grid')
        .querySelector<HTMLTableRowElement>('tbody tr[data-key="group"]')!;

    await vi.waitFor(() => expect(groupRow()).toBeInTheDocument());

    const cells = Array.from(groupRow().cells);

    expect(cells.reduce((sum, item) => sum + item.colSpan, 0)).toBe(1100);
    expect(cells.every((item) => item.colSpan <= 1000)).toBe(true);
    expect(groupRow().querySelectorAll('[role="gridcell"]')).toHaveLength(1);
    expect(cells[0]).toHaveAttribute('aria-colspan', '1100');

    await scrollTo(scroller().scrollWidth);
    await vi.waitFor(() =>
      expect(scroller().scrollLeft).toBeGreaterThan(100000),
    );

    const bounds = scroller().getBoundingClientRect();
    const labelBox = groupRow()
      .querySelector<HTMLElement>('[data-element="FullWidthLabel"]')!
      .getBoundingClientRect();

    expect(labelBox.left).toBeGreaterThanOrEqual(bounds.left);
    expect(labelBox.right).toBeLessThanOrEqual(bounds.right);
    expect(labelBox.width).toBeGreaterThan(0);
  });

  it('renders group rows that a virtualized window mounts later', async () => {
    const data: Row[] = Array.from({ length: 40 }, (_, group) => ({
      ...leaf(`g${group}`, `Group ${group}`),
      children: Array.from({ length: 4 }, (__, index) =>
        leaf(`g${group}-${index}`, `Item ${group}.${index}`),
      ),
    }));

    renderWithRoot(
      <DataTable
        data={data}
        columns={COLUMNS}
        rowKey="id"
        getRowChildren={(item) => item.children}
        defaultExpandedKeys={data.map((item) => item.id)}
        isFullWidthRow={isGroup}
        isVirtualized
        height="300px"
        paginationMode="off"
      />,
    );

    await vi.waitFor(() => expect(row('g0')).toBeInTheDocument());

    const mountedRows = () =>
      grid().querySelectorAll('tbody tr[data-element="Row"]').length;

    expect(mountedRows()).toBeLessThan(200);

    const element = scroller();

    await act(() => {
      element.scrollTop = element.scrollHeight / 2;
      element.dispatchEvent(new Event('scroll'));
    });

    await vi.waitFor(() => expect(row('g0')).toBeNull());

    const groups = Array.from(
      grid().querySelectorAll<HTMLTableRowElement>(
        'tbody tr[data-element="Row"][aria-level="1"]',
      ),
    );

    expect(groups.length).toBeGreaterThan(0);

    for (const group of groups) {
      expect(group).toHaveAttribute('data-full-width');
      expect(group.querySelectorAll('[role="gridcell"]')).toHaveLength(1);
    }
  });

  it('toggles a group row from the keyboard', async () => {
    renderWithRoot(
      <DataTable
        data={DATA}
        columns={COLUMNS}
        rowKey="id"
        getRowChildren={(item) => item.children}
        isFullWidthRow={isGroup}
        width="420px"
        paginationMode="off"
        isAutoHeight
      />,
    );

    await vi.waitFor(() => expect(row('emea')).toBeInTheDocument());

    row('emea')!.focus();
    await userEvent.keyboard('{ArrowRight}');
    await vi.waitFor(() => expect(row('fr')).toBeInTheDocument());
    expect(row('emea')).toHaveAttribute('aria-expanded', 'true');

    await userEvent.keyboard('{ArrowDown}');
    expect(row('fr')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(row('emea')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    await vi.waitFor(() => expect(row('fr')).toBeNull());
  });

  it('copies a dragged range across a group row without it', async () => {
    renderWithRoot(
      <DataTable
        data={DATA}
        columns={COLUMNS}
        rowKey="id"
        getRowChildren={(item) => item.children}
        defaultExpandedKeys={['emea', 'apac']}
        isFullWidthRow={isGroup}
        width="900px"
        paginationMode="off"
        isAutoHeight
      />,
    );

    await vi.waitFor(() => expect(row('jp')).toBeInTheDocument());

    const at = (element: HTMLElement) => {
      const box = element.getBoundingClientRect();

      return {
        clientX: box.left + box.width / 2,
        clientY: box.top + box.height / 2,
      };
    };
    const options = { bubbles: true, pointerId: 1, isPrimary: true, button: 0 };
    const from = cellOf('de', 'm0');
    const group = fullWidthCell('apac');
    const to = cellOf('jp', 'm1');

    // The window listener that ends the drag is attached by an effect of the
    // press's render, so the press commits before anything follows it, or the
    // release arrives first and leaves the drag open. And the whole gesture
    // runs in one task, so the real cursor, resting wherever an earlier spec
    // left it, cannot hover a cell while the button is down.
    act(() => {
      from.dispatchEvent(
        new PointerEvent('pointerdown', { ...options, ...at(from) }),
      );
    });
    act(() => {
      // Through the group row on the way down.
      for (const [source, target] of [
        [from, group],
        [group, to],
      ]) {
        source.dispatchEvent(
          new PointerEvent('pointerout', {
            ...options,
            ...at(source),
            relatedTarget: target,
          }),
        );
        target.dispatchEvent(
          new PointerEvent('pointerover', {
            ...options,
            ...at(target),
            relatedTarget: source,
          }),
        );
      }
      window.dispatchEvent(
        new PointerEvent('pointerup', { ...options, ...at(to) }),
      );
    });

    await vi.waitFor(() =>
      expect(grid().querySelectorAll('[data-cell-selected]')).toHaveLength(4),
    );
    expect(row('apac')!.querySelector('[data-cell-selected]')).toBeNull();

    const written: Record<string, string> = {};
    const event = new Event('copy', { bubbles: true, cancelable: true });

    Object.defineProperty(event, 'clipboardData', {
      value: {
        setData: (type: string, value: string) => {
          written[type] = value;
        },
      },
    });
    to.dispatchEvent(event);

    expect(written['text/plain']).toBe('20\t21\n30\t31');
  });
});
