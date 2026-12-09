import { act, renderWithRoot, screen, userEvent } from '../../test';
import { readWithScreenReader } from '../../test/screen-reader';

import { DataTable } from './DataTable';

import type { CubeDataTableColumn } from './types';

interface Row {
  id: number;
  region: string;
  country: string;
  orders: number;
}

const ROWS: Row[] = [
  { id: 1, region: 'EMEA', country: 'France', orders: 3 },
  { id: 2, region: 'EMEA', country: 'Germany', orders: 5 },
  { id: 3, region: 'EMEA', country: 'Italy', orders: 1 },
  { id: 4, region: 'APAC', country: 'Japan', orders: 7 },
  { id: 5, region: 'APAC', country: 'Korea', orders: 2 },
  { id: 6, region: 'AMER', country: 'Canada', orders: 4 },
];

const COLUMNS: CubeDataTableColumn<Row>[] = [
  {
    key: 'region',
    title: 'Region',
    isMergedWithPrevious: (row, previous) => row.region === previous.region,
  },
  { key: 'country', title: 'Country' },
  { key: 'orders', title: 'Orders', dataType: 'number', isSortable: true },
];

const grid = () => screen.getByRole('grid');
const scroller = () =>
  document.querySelector<HTMLElement>('[data-element="Scroller"]')!;
const cellsOf = (key: string) =>
  Array.from(
    grid().querySelectorAll<HTMLElement>(
      `tbody tr[data-element="Row"] [data-key="${key}"]`,
    ),
  );

/** A computed colour as sRGB bytes, whatever space it serializes in. */
function srgb(color: string) {
  const canvas = document.createElement('canvas');

  canvas.width = canvas.height = 1;

  const context = canvas.getContext('2d')!;

  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);

  return Array.from(context.getImageData(0, 0, 1, 1).data).join(',');
}

const fill = (element: HTMLElement) =>
  srgb(getComputedStyle(element).backgroundColor);
const separator = (element: HTMLElement) => {
  const style = getComputedStyle(element);

  return style.borderBottomWidth === '0px' ||
    srgb(style.borderBottomColor).endsWith(',0')
    ? 'none'
    : 'drawn';
};

async function mount(props: Record<string, unknown> = {}) {
  renderWithRoot(
    <DataTable
      data={ROWS}
      columns={COLUMNS}
      rowKey="id"
      width="600px"
      paginationMode="off"
      isAutoHeight
      {...props}
    />,
  );

  await vi.waitFor(() => expect(cellsOf('region').length).toBeGreaterThan(0));
}

describe('DataTable merged cells', () => {
  it('draws no separator inside a run and keeps the column rule', async () => {
    await mount();

    const region = cellsOf('region');
    const country = cellsOf('country');

    // EMEA, EMEA, EMEA | APAC, APAC | AMER
    expect(region.map(separator)).toEqual([
      'none',
      'none',
      'drawn',
      'none',
      'drawn',
      'drawn',
    ]);
    // The neighbouring column is untouched.
    expect(country.slice(0, 5).map(separator)).toEqual(Array(5).fill('drawn'));

    for (const cell of region) {
      expect(getComputedStyle(cell).borderRightWidth).toBe('1px');
    }

    // Every row keeps the same height, so the run lines up with its rows.
    const heights = region.map((cell) => cell.getBoundingClientRect().height);

    expect(new Set(heights).size).toBe(1);
    expect(region[1].getBoundingClientRect().top).toBe(
      country[1].getBoundingClientRect().top,
    );
  });

  it('paints a run in the band of its first row', async () => {
    await mount();

    const region = cellsOf('region');
    const country = cellsOf('country');
    const even = fill(country[0]);
    const odd = fill(country[1]);

    expect(odd).not.toBe(even);
    // EMEA starts on an even row, APAC on an odd one, AMER on an odd one.
    expect(region.map(fill)).toEqual([even, even, even, odd, odd, odd]);
  });

  it('shows the value once, on the run’s first row', async () => {
    await mount();

    const region = cellsOf('region');
    const visible = region.map((cell) => {
      const text = cell.querySelector<HTMLElement>('[data-qa="TextItem"]');

      return text && text.getBoundingClientRect().width > 1
        ? text.textContent
        : '';
    });

    expect(visible).toEqual(['EMEA', '', '', 'APAC', '', 'AMER']);
  });

  it('redraws the runs when the sort changes', async () => {
    await mount();

    await userEvent.click(
      screen.getByRole('columnheader', { name: /^Orders/ }),
    );

    // 1 Italy, 2 Korea, 3 France, 4 Canada, 5 Germany, 7 Japan: no two
    // neighbours share a region any more.
    await vi.waitFor(() =>
      expect(cellsOf('country').map((cell) => cell.textContent)).toEqual([
        'Italy',
        'Korea',
        'France',
        'Canada',
        'Germany',
        'Japan',
      ]),
    );
    expect(cellsOf('region').map(separator)).toEqual(Array(6).fill('drawn'));
    expect(
      cellsOf('region').map((cell) => cell.hasAttribute('data-merge')),
    ).toEqual(Array(6).fill(false));
  });

  it('merges across a virtualized window from the full row order', async () => {
    const rows: Row[] = Array.from({ length: 300 }, (_, index) => ({
      id: index,
      region: `Region ${Math.floor(index / 25)}`,
      country: `Country ${index}`,
      orders: index,
    }));

    renderWithRoot(
      <DataTable
        data={rows}
        columns={COLUMNS}
        rowKey="id"
        isVirtualized
        height="300px"
        width="600px"
        paginationMode="off"
      />,
    );

    await vi.waitFor(() => expect(cellsOf('region').length).toBeGreaterThan(0));
    expect(cellsOf('region').length).toBeLessThan(300);

    const element = scroller();

    await act(() => {
      element.scrollTop = element.scrollHeight / 2;
      element.dispatchEvent(new Event('scroll'));
    });

    await vi.waitFor(() =>
      expect(cellsOf('country')[0].textContent).not.toBe('Country 0'),
    );

    for (const cell of cellsOf('region')) {
      const index = Number(cell.closest('tr')!.dataset.rowIndex);
      const position = index % 25;
      const expected =
        position === 0 ? 'first' : position === 24 ? 'last' : 'middle';

      expect(cell).toHaveAttribute('data-merge', expected);
      // The band of the run's first row, mounted or not.
      expect(cell.hasAttribute('data-odd')).toBe((index - position) % 2 === 1);
    }
  });

  it('reads every row its own value to a screen reader', async () => {
    await mount({ data: ROWS.slice(0, 2), ariaLabel: 'Orders' });

    const spoken = await readWithScreenReader(grid());

    expect(spoken).toContain('row, EMEA France 3, row index 2');
    expect(spoken).toContain('row, EMEA Germany 5, row index 3');
    // Range cell selection marks every cell `aria-selected`, so each one is
    // read with its selection state after its value.
    expect(
      spoken.filter(
        (phrase) => phrase === 'gridcell, EMEA, column index 1, not selected',
      ),
    ).toHaveLength(2);
  });
});
