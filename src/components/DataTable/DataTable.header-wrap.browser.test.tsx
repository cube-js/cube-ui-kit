import { act } from 'react';
import { userEvent as realInput } from 'vitest/browser';

import { renderWithRoot, screen } from '../../test';

import { DataTable } from './DataTable';

import type { ComponentProps } from 'react';
import type { CubeDataTableColumnDefinition } from './types';

interface Row {
  id: string;
  region: string;
  orders: number;
  revenue: number;
}

const ROWS: Row[] = Array.from({ length: 100 }, (_, i) => ({
  id: `r${i}`,
  region: 'us-east-1',
  orders: i,
  revenue: i * 100,
}));

const LONG = 'Number of completed orders in the period';

const grid = () => screen.getByRole('grid');
const scroller = () =>
  grid().closest<HTMLElement>('[data-element="Scroller"]')!;
const head = () => grid().querySelector<HTMLElement>('thead')!;
const headerCell = (key: string) =>
  grid().querySelector<HTMLElement>(`thead th[data-key="${key}"]`)!;
const label = (key: string) =>
  headerCell(key).querySelector<HTMLElement>('[data-element="Label"]')!;
const height = (element: Element) =>
  Math.round(element.getBoundingClientRect().height);
const isCut = (element: HTMLElement) =>
  element.scrollWidth > element.clientWidth ||
  element.scrollHeight > element.clientHeight;

function Table(props: Partial<ComponentProps<typeof DataTable<Row>>>) {
  return (
    <DataTable<Row>
      data={ROWS.slice(0, 3)}
      width="600px"
      headerHeight={32}
      paginationMode="off"
      columns={[
        { key: 'region', title: 'Region' },
        { key: 'orders', title: LONG, dataType: 'number', width: 120 },
      ]}
      {...props}
    />
  );
}

describe('DataTable isHeaderWrapped', () => {
  it('cuts labels at one row height by default', async () => {
    renderWithRoot(<Table />);

    await vi.waitFor(() => expect(isCut(label('orders'))).toBe(true));
    expect(height(headerCell('orders'))).toBe(33);
  });

  it('wraps labels at word boundaries and grows the header row', async () => {
    renderWithRoot(<Table isHeaderWrapped />);

    await vi.waitFor(() =>
      expect(height(headerCell('orders'))).toBeGreaterThan(33),
    );
    expect(isCut(label('orders'))).toBe(false);
    // One row: every cell in it takes the tallest label's height.
    expect(height(headerCell('region'))).toBe(height(headerCell('orders')));
  });

  it('keeps headerHeight as the minimum', async () => {
    renderWithRoot(
      <Table
        isHeaderWrapped
        headerHeight={60}
        columns={[{ key: 'region', title: 'Region' }]}
      />,
    );

    await vi.waitFor(() => expect(height(headerCell('region'))).toBe(61));
  });

  it('grows a group row to its label', async () => {
    const columns: CubeDataTableColumnDefinition<Row>[] = [
      { key: 'region', title: 'Region' },
      {
        key: 'sales',
        title: 'Sales performance in the selected period',
        children: [
          { key: 'orders', title: 'Orders', dataType: 'number', width: 90 },
          { key: 'revenue', title: 'Revenue', dataType: 'number', width: 90 },
        ],
      },
    ];

    renderWithRoot(<Table isHeaderWrapped columns={columns} />);

    await vi.waitFor(() =>
      expect(height(headerCell('sales'))).toBeGreaterThan(33),
    );
    expect(isCut(label('sales'))).toBe(false);
    // The leaf row keeps its own (single-line) height.
    expect(height(headerCell('orders'))).toBe(33);
  });

  it('keeps pinned-top rows under the grown sticky header, also after a resize re-wraps it', async () => {
    const props = {
      isHeaderWrapped: true,
      isResizable: true,
      data: ROWS,
      height: '320px',
      pinnedTopRows: [{ id: 'total', region: 'Total', orders: 0, revenue: 0 }],
      columns: [
        { key: 'region', title: 'Region' },
        { key: 'orders', title: LONG, dataType: 'number' },
      ] satisfies CubeDataTableColumnDefinition<Row>[],
    } as const;
    const pinnedRow = () =>
      grid().querySelector<HTMLElement>('tbody tr[data-pinned="top"]')!;
    const expectPinnedUnderHead = () =>
      expect(
        Math.abs(
          pinnedRow().getBoundingClientRect().top -
            head().getBoundingClientRect().bottom,
        ),
      ).toBeLessThanOrEqual(0.5);

    const { rerender } = renderWithRoot(<Table {...props} width="320px" />);

    await vi.waitFor(() => expect(height(head())).toBeGreaterThan(33));
    await act(async () => {
      scroller().scrollTop = 600;
    });
    await vi.waitFor(expectPinnedUnderHead);

    const wrapped = height(head());

    // A wider container: the label needs fewer lines.
    rerender(<Table {...props} width="900px" />);
    await vi.waitFor(() => expect(height(head())).toBeLessThan(wrapped));
    await vi.waitFor(expectPinnedUnderHead);

    // A narrower column: it wraps again.
    const resizer = headerCell('orders').querySelector<HTMLElement>(
      '[data-element="Resizer"]',
    )!;
    const unwrapped = height(head());

    resizer.focus();
    resizer.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Home', bubbles: true }),
    );
    await vi.waitFor(() => expect(height(head())).toBeGreaterThan(unwrapped));
    await vi.waitFor(expectPinnedUnderHead);
  });

  it('sticks pinned-top rows to the top edge when the header scrolls away', async () => {
    renderWithRoot(
      <Table
        isHeaderWrapped
        isHeaderSticky={false}
        data={ROWS}
        height="320px"
        pinnedTopRows={[
          { id: 'total', region: 'Total', orders: 0, revenue: 0 },
        ]}
      />,
    );

    await vi.waitFor(() => expect(height(head())).toBeGreaterThan(33));
    await act(async () => {
      scroller().scrollTop = 600;
    });

    const pinnedRow = grid().querySelector('tbody tr[data-pinned="top"]')!;

    await vi.waitFor(() =>
      expect(
        Math.abs(
          pinnedRow.getBoundingClientRect().top -
            (scroller().getBoundingClientRect().top + scroller().clientTop),
        ),
      ).toBeLessThanOrEqual(0.5),
    );
  });

  it('keeps the tooltip only for a label that is still cut', async () => {
    renderWithRoot(
      <Table
        isHeaderWrapped
        columns={[
          {
            key: 'region',
            title: 'Supercalifragilisticexpialidocious',
            width: 100,
          },
          { key: 'orders', title: LONG, dataType: 'number', width: 120 },
        ]}
      />,
    );

    await vi.waitFor(() =>
      expect(height(headerCell('orders'))).toBeGreaterThan(33),
    );
    expect(isCut(label('orders'))).toBe(false);
    expect(isCut(label('region'))).toBe(true);

    // From elsewhere, so the pointer enters the label.
    await act(() => realInput.hover(grid().querySelector('tbody td')!));
    await act(() => realInput.hover(label('region')));
    await vi.waitFor(
      () =>
        expect(screen.getByRole('tooltip')).toHaveTextContent(
          'Supercalifragilisticexpialidocious',
        ),
      { timeout: 3000 },
    );
  });
});
