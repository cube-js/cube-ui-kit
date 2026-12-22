import { userEvent as realInput } from 'vitest/browser';

import { act, renderWithRoot, screen } from '../../test';

import { DataTable } from './DataTable';

import type { CubeDataTableColumn } from './types';

interface Row {
  id: string;
  name: string;
  note: string;
  count: number;
}

const rows = (count: number, name = (i: number) => `Name ${i}`): Row[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `r${i}`,
    name: name(i),
    note: 'note',
    count: i,
  }));

const grid = () => screen.getByRole('grid');
const scroller = () =>
  grid().closest<HTMLElement>('[data-element="Scroller"]')!;
const headerCell = (key: string) =>
  grid().querySelector<HTMLElement>(
    `thead [data-element="HeaderCell"][data-key="${key}"]`,
  )!;
const columnWidth = (key: string) =>
  Math.round(headerCell(key).getBoundingClientRect().width);
const bodyTexts = (key: string) =>
  Array.from(
    grid().querySelectorAll<HTMLElement>(
      `tbody [data-element="Cell"][data-key="${key}"] [data-qa="TextItem"]`,
    ),
  );
const headerLabel = (key: string) =>
  headerCell(key).querySelector<HTMLElement>('[data-element="Label"]')!;
const resizer = (key: string) =>
  headerCell(key).querySelector<HTMLElement>('[data-element="Resizer"]')!;
const nextFrame = () =>
  new Promise((resolve) => requestAnimationFrame(resolve));

/**
 * Holds `document.fonts` loading, as while a web font downloads, until `land`
 * resolves `ready` and fires `loadingdone` as a browser does.
 */
function holdFontsLoading() {
  let resolveReady!: (fonts: FontFaceSet) => void;
  const ready = new Promise<FontFaceSet>((resolve) => {
    resolveReady = resolve;
  });
  const release = () => {
    Reflect.deleteProperty(document.fonts, 'status');
    Reflect.deleteProperty(document.fonts, 'ready');
  };

  Object.defineProperty(document.fonts, 'status', {
    configurable: true,
    get: () => 'loading',
  });
  Object.defineProperty(document.fonts, 'ready', {
    configurable: true,
    get: () => ready,
  });
  onTestFinished(release);

  return async () => {
    release();
    resolveReady(document.fonts);
    await ready;
    document.fonts.dispatchEvent(new Event('loadingdone'));
  };
}

/** What a web font that sets wider than its fallback does to body text. */
function widenBodyText() {
  const style = document.createElement('style');

  style.textContent =
    '[data-element="Cell"] [data-qa="TextItem"] { letter-spacing: 6px !important; }';
  document.head.append(style);
  onTestFinished(() => style.remove());
}

/** Shown in full, and so snugly that one pixel less would cut it. */
function expectSnug(elements: HTMLElement[]) {
  expect(elements.length).toBeGreaterThan(0);
  for (const element of elements) {
    expect(element.scrollWidth).toBeLessThanOrEqual(element.clientWidth);
  }
  const widest = Math.max(...elements.map((e) => e.scrollWidth));
  const owner = elements.find((e) => e.scrollWidth === widest)!;
  expect(owner.clientWidth - owner.scrollWidth).toBeLessThanOrEqual(1);
}

describe("DataTable width: 'content'", () => {
  it('fits a column to its widest cell', async () => {
    const data = rows(5, (i) => (i === 3 ? 'A noticeably longer name' : 'Ann'));

    renderWithRoot(
      <DataTable
        data={data}
        width="900px"
        paginationMode="off"
        columns={[
          { key: 'name', title: 'Name', width: 'content' },
          { key: 'note', title: 'Note' },
        ]}
      />,
    );

    await vi.waitFor(() => expectSnug(bodyTexts('name')));
    // The flex column takes the rest.
    expect(columnWidth('name') + columnWidth('note')).toBe(
      scroller().clientWidth,
    );
  });

  it('fits a column to its header when the header is wider', async () => {
    renderWithRoot(
      <DataTable
        data={rows(3)}
        width="900px"
        paginationMode="off"
        columns={[
          {
            key: 'count',
            title: 'A considerably long column title',
            dataType: 'number',
            width: 'content',
          },
          { key: 'note', title: 'Note' },
        ]}
      />,
    );

    await vi.waitFor(() => expectSnug([headerLabel('count')]));
    for (const text of bodyTexts('count')) {
      expect(text.scrollWidth).toBeLessThanOrEqual(text.clientWidth);
    }
  });

  it('stops at maxWidth', async () => {
    renderWithRoot(
      <DataTable
        data={rows(3, () => 'A value far too long for the cap it has')}
        width="900px"
        paginationMode="off"
        columns={[
          { key: 'name', title: 'Name', width: 'content', maxWidth: 120 },
          { key: 'note', title: 'Note' },
        ]}
      />,
    );

    await vi.waitFor(() => expect(columnWidth('name')).toBe(120));
  });

  it('measures the rendered rows once, not again while scrolling', async () => {
    // The long name is far below the first window.
    const long = 'The longest name, rendered only at the bottom';
    const data = rows(1000, (i) => (i === 990 ? long : `Name ${i}`));
    const COLUMNS: CubeDataTableColumn<Row>[] = [
      { key: 'name', title: 'Name', width: 'content' },
      { key: 'note', title: 'Note' },
    ];

    const { rerender } = renderWithRoot(
      <DataTable
        data={data}
        width="900px"
        height="300px"
        paginationMode="off"
        columns={COLUMNS}
      />,
    );

    await vi.waitFor(() => expectSnug(bodyTexts('name')));
    const initial = columnWidth('name');

    await act(async () => {
      scroller().scrollTop = scroller().scrollHeight;
    });
    await vi.waitFor(() =>
      expect(grid().textContent).toContain('The longest name'),
    );
    // A frame for anything that would react to the new rows.
    await nextFrame();
    expect(columnWidth('name')).toBe(initial);

    // New data is measured again, from the rows rendered then.
    rerender(
      <DataTable
        data={data.map((row) => ({ ...row }))}
        width="900px"
        height="300px"
        paginationMode="off"
        columns={COLUMNS}
      />,
    );

    await vi.waitFor(() =>
      expect(columnWidth('name')).toBeGreaterThan(initial),
    );
    expectSnug(bodyTexts('name'));
  });

  it('measures every row when the body is not virtualized', async () => {
    const data = rows(300, (i) =>
      i === 290 ? 'The longest name sits near the end' : `Name ${i}`,
    );

    renderWithRoot(
      <DataTable
        data={data}
        width="900px"
        height="300px"
        isVirtualized={false}
        paginationMode="off"
        columns={[
          { key: 'name', title: 'Name', width: 'content' },
          { key: 'note', title: 'Note' },
        ]}
      />,
    );

    await vi.waitFor(() => expect(bodyTexts('name')).toHaveLength(300));
    await vi.waitFor(() => expectSnug(bodyTexts('name')));
  });

  it('waits for the rows, then measures once more when loading fonts land', async () => {
    const COLUMNS: CubeDataTableColumn<Row>[] = [
      { key: 'name', title: 'Name', width: 'content' },
      { key: 'note', title: 'Note' },
    ];
    const landFonts = holdFontsLoading();
    const { rerender } = renderWithRoot(
      <DataTable
        isLoading
        data={[]}
        width="900px"
        paginationMode="off"
        columns={COLUMNS}
      />,
    );

    await vi.waitFor(() => expect(columnWidth('name')).toBeGreaterThan(0));
    // Sharing the space while the skeleton shows, not snapped to its header.
    expect(columnWidth('name')).toBe(columnWidth('note'));

    rerender(
      <DataTable
        data={rows(3)}
        width="900px"
        paginationMode="off"
        columns={COLUMNS}
      />,
    );
    await vi.waitFor(() => expectSnug(bodyTexts('name')));

    // Measured in the fallback; the web font sets wider.
    const fallback = columnWidth('name');

    widenBodyText();
    await act(landFonts);

    await vi.waitFor(() =>
      expect(columnWidth('name')).toBeGreaterThan(fallback),
    );
    expectSnug(bodyTexts('name'));
  });

  it('measures a content column again when its cellStyles change', async () => {
    const PLAIN: CubeDataTableColumn<Row>[] = [
      { key: 'name', title: 'Name', width: 'content' },
      { key: 'note', title: 'Note' },
    ];
    const BOLD: CubeDataTableColumn<Row>[] = [
      { ...PLAIN[0], cellStyles: { preset: 't1', fontWeight: 700 } },
      PLAIN[1],
    ];
    // The same data throughout, so only the columns change.
    const data = rows(5);
    const { rerender } = renderWithRoot(
      <DataTable
        data={data}
        width="900px"
        paginationMode="off"
        columns={PLAIN}
      />,
    );

    await vi.waitFor(() => expectSnug(bodyTexts('name')));

    const plain = columnWidth('name');

    rerender(
      <DataTable
        data={data}
        width="900px"
        paginationMode="off"
        columns={BOLD}
      />,
    );

    await vi.waitFor(() => expect(columnWidth('name')).toBeGreaterThan(plain));
    expectSnug(bodyTexts('name'));
  });

  it('with wrapped headers, wraps a long label rather than widening for it', async () => {
    renderWithRoot(
      <DataTable
        isHeaderWrapped
        data={rows(3)}
        width="900px"
        headerHeight={32}
        paginationMode="off"
        columns={[
          { key: 'name', title: 'Name', width: 'content' },
          {
            key: 'count',
            title: 'A considerably long column title',
            dataType: 'number',
            width: 'content',
          },
          { key: 'note', title: 'Note' },
        ]}
      />,
    );

    // A long label asks for at most 150px, and wraps within it.
    await vi.waitFor(() => expect(columnWidth('count')).toBe(150));
    const label = headerLabel('count');
    expect(label.scrollHeight).toBeLessThanOrEqual(label.clientHeight);
    expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
    expect(headerCell('count').getBoundingClientRect().height).toBeGreaterThan(
      33,
    );
    // A short one still fits on its line: the column is as wide as its cells.
    expectSnug(bodyTexts('name'));
    expect(headerLabel('name').scrollWidth).toBeLessThanOrEqual(
      headerLabel('name').clientWidth,
    );
  });
});

describe('DataTable resize handle fit', () => {
  function renderFitTable(minWidth?: number) {
    const onColumnResize = vi.fn();

    renderWithRoot(
      <DataTable
        isResizable
        data={rows(3, (i) => (i === 1 ? 'Bob Smith' : 'Bo'))}
        width="900px"
        paginationMode="off"
        defaultColumnWidths={{ name: 400 }}
        columns={[
          { key: 'name', title: 'Name', minWidth },
          { key: 'note', title: 'Note' },
        ]}
        onColumnResize={onColumnResize}
      />,
    );

    return onColumnResize;
  }

  it('fits the column on a double-click and reports it as a resize', async () => {
    const onColumnResize = renderFitTable();

    await vi.waitFor(() => expect(columnWidth('name')).toBe(400));
    await realInput.dblClick(resizer('name'));

    // Narrower than the resized 400, and than the 150px auto layout keeps: a
    // fit goes down to the content.
    await vi.waitFor(() => expect(columnWidth('name')).toBeLessThan(150));
    expectSnug(bodyTexts('name'));

    const fitted = columnWidth('name');

    expect(onColumnResize).toHaveBeenLastCalledWith(
      'name',
      fitted,
      expect.objectContaining({ name: fitted }),
    );
  });

  it('fits the column on Enter', async () => {
    const onColumnResize = renderFitTable();

    await vi.waitFor(() => expect(columnWidth('name')).toBe(400));
    resizer('name').focus();
    await realInput.keyboard('{Enter}');

    await vi.waitFor(() => expect(columnWidth('name')).toBeLessThan(150));
    expectSnug(bodyTexts('name'));
    expect(onColumnResize).toHaveBeenLastCalledWith(
      'name',
      columnWidth('name'),
      expect.anything(),
    );
  });

  it('narrows a fitted column again after widening it', async () => {
    renderFitTable();

    await vi.waitFor(() => expect(columnWidth('name')).toBe(400));
    await realInput.dblClick(resizer('name'));
    await vi.waitFor(() => expect(columnWidth('name')).toBeLessThan(150));

    const fitted = columnWidth('name');

    // Each press is its own gesture; the floor used to follow where it began.
    resizer('name').focus();
    await realInput.keyboard('{ArrowRight}');
    await vi.waitFor(() => expect(columnWidth('name')).toBe(fitted + 8));
    await realInput.keyboard('{ArrowLeft}{ArrowLeft}');
    await vi.waitFor(() => expect(columnWidth('name')).toBe(fitted - 8));
  });

  it('stops every gesture, the fit included, at a declared minWidth', async () => {
    renderFitTable(160);

    await vi.waitFor(() => expect(columnWidth('name')).toBe(400));
    expect(resizer('name')).toHaveAttribute('aria-valuemin', '160');

    await realInput.dblClick(resizer('name'));
    await vi.waitFor(() => expect(columnWidth('name')).toBe(160));

    resizer('name').focus();
    await realInput.keyboard('{ArrowLeft}');
    await realInput.keyboard('{Home}');
    await nextFrame();
    expect(columnWidth('name')).toBe(160);
  });

  it("takes Home on a width: 'content' column to the 40px floor, never 0", async () => {
    const onColumnResize = vi.fn();

    renderWithRoot(
      <DataTable
        isResizable
        data={rows(3, () => 'Ann')}
        width="900px"
        paginationMode="off"
        columns={[
          { key: 'name', title: 'Name', width: 'content' },
          { key: 'note', title: 'Note' },
        ]}
        onColumnResize={onColumnResize}
      />,
    );

    await vi.waitFor(() => expectSnug(bodyTexts('name')));
    expect(resizer('name')).toHaveAttribute('aria-valuemin', '40');

    resizer('name').focus();
    await realInput.keyboard('{Home}');

    await vi.waitFor(() =>
      expect(onColumnResize).toHaveBeenLastCalledWith(
        'name',
        40,
        expect.anything(),
      ),
    );
    expect(columnWidth('name')).toBe(40);
  });
});

describe('DataTable column resize', () => {
  const KEYS = ['name', 'note', 'count', 'id'];
  const widths = () => KEYS.map(columnWidth);
  const tableWidth = () => grid().getBoundingClientRect().width;
  const box = () => screen.getByTestId('Box');
  const storedWidths = () =>
    JSON.parse(localStorage.getItem('cube-ui-kit:table:resize') ?? '{}')
      .columnWidths;

  beforeEach(() => localStorage.clear());

  async function renderTable(columns?: CubeDataTableColumn<Row>[]) {
    const onColumnResize = vi.fn();
    const view = renderWithRoot(
      <div data-qa="Box" style={{ width: 900 }}>
        <DataTable
          isResizable
          shape="card"
          data={rows(3)}
          paginationMode="off"
          storageKey="resize"
          columns={
            columns ??
            KEYS.map((key) => ({ key, title: key, minWidth: 100 }) as const)
          }
          onColumnResize={onColumnResize}
        />
      </div>,
    );

    await vi.waitFor(() => expect(tableWidth()).toBe(scroller().clientWidth));

    return { onColumnResize, unmount: view.unmount };
  }

  /** Drags the handle by `dx`, calling `during` before the release. */
  async function drag(key: string, dx: number, during?: () => void) {
    const handle = resizer(key);
    const bounds = handle.getBoundingClientRect();
    const send = (type: string, target: EventTarget, x: number) =>
      act(async () => {
        target.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            pointerId: 1,
            pointerType: 'mouse',
            button: 0,
            clientX: bounds.left + bounds.width / 2 + x,
            clientY: bounds.top + bounds.height / 2,
          }),
        );
      });

    await send('pointerdown', handle, 0);
    await send('pointermove', window, dx / 2);
    await send('pointermove', window, dx);
    during?.();
    await send('pointerup', window, dx);
  }

  it('makes the columns after the handle give way, and none before it', async () => {
    const { onColumnResize } = await renderTable();
    const [name, note, count, id] = widths();

    await drag('note', 120, () => {
      expect(widths()).toEqual([name, note + 120, count - 60, id - 60]);
      expect(tableWidth()).toBe(scroller().clientWidth);
    });

    expect(widths()).toEqual([name, note + 120, count - 60, id - 60]);
    // Only what is fixed is reported and stored.
    expect(onColumnResize).toHaveBeenCalledTimes(1);
    expect(onColumnResize).toHaveBeenCalledWith('note', note + 120, {
      name,
      note: note + 120,
    });
    expect(storedWidths()).toEqual({ name, note: note + 120 });

    await drag('note', -160);
    expect(widths()).toEqual([name, note - 40, count + 20, id + 20]);
  });

  it('scrolls only once the columns after the handle are at their minWidth', async () => {
    await renderTable();

    const [name, note, count, id] = widths();
    const room = count + id - 200;

    await drag('note', room);
    expect(widths()).toEqual([name, note + room, 100, 100]);
    expect(tableWidth()).toBe(scroller().clientWidth);

    await drag('note', 50);
    expect(widths()).toEqual([name, note + room + 50, 100, 100]);
    expect(tableWidth()).toBe(scroller().clientWidth + 50);
  });

  it('keeps filling its box as the box resizes, also after a reload', async () => {
    const { unmount } = await renderTable();
    const [name, note, count, id] = widths();

    await drag('note', 40);
    box().style.width = '1100px';
    await vi.waitFor(() =>
      expect(widths()).toEqual([name, note + 40, count + 80, id + 80]),
    );
    expect(tableWidth()).toBe(scroller().clientWidth);

    unmount();
    await renderTable();
    expect(widths()).toEqual([name, note + 40, count - 20, id - 20]);

    box().style.width = '800px';
    await vi.waitFor(() =>
      expect(widths()).toEqual([name, note + 40, count - 70, id - 70]),
    );
    expect(tableWidth()).toBe(scroller().clientWidth);
  });

  it('grows and shrinks the table with no flexible column after the handle', async () => {
    await renderTable();

    const [name, note, count, id] = widths();

    await drag('id', -60);
    expect(widths()).toEqual([name, note, count, id - 60]);
    expect(tableWidth()).toBe(scroller().clientWidth - 60);

    await drag('id', 100);
    expect(widths()).toEqual([name, note, count, id + 40]);
    expect(tableWidth()).toBe(scroller().clientWidth + 40);
  });

  it('counts before and after in visual order, pinned columns included', async () => {
    // On screen: count, name, id, note.
    await renderTable([
      { key: 'note', title: 'note', minWidth: 100, pin: 'end' },
      { key: 'name', title: 'name', minWidth: 100 },
      { key: 'id', title: 'id', minWidth: 100 },
      { key: 'count', title: 'count', minWidth: 100, pin: 'start' },
    ]);

    const [name, note, count, id] = widths();

    await drag('name', 80);
    expect(widths()).toEqual([name + 80, note - 40, count, id - 40]);
    expect(storedWidths()).toEqual({ count, name: name + 80 });
  });

  it('does the same from the keyboard and for a fit', async () => {
    await renderTable();

    const [name] = widths();

    for (const key of ['{ArrowRight}', '{Home}', '{Enter}']) {
      resizer('note').focus();
      await realInput.keyboard(key);
      await nextFrame();

      expect(columnWidth('name')).toBe(name);
      expect(tableWidth()).toBe(scroller().clientWidth);
      expect(storedWidths()).toEqual({ name, note: columnWidth('note') });
    }

    // End goes to 1000px, so the columns after it stop at their minWidth.
    await realInput.keyboard('{End}');
    await vi.waitFor(() => expect(widths()).toEqual([name, 1000, 100, 100]));
  });
});

describe('DataTable trailing column rule', () => {
  const ruleWidth = (element: HTMLElement) =>
    parseFloat(getComputedStyle(element).borderRightWidth);
  const lastColumnCells = () =>
    Array.from(
      grid().querySelectorAll<HTMLElement>(
        'tbody [data-element="Cell"][data-key="note"]',
      ),
    );

  function renderTable(shape: 'card' | 'plain') {
    renderWithRoot(
      <DataTable
        isResizable
        shape={shape}
        data={rows(3)}
        width="900px"
        paginationMode="off"
        columns={[
          { key: 'name', title: 'Name' },
          { key: 'note', title: 'Note' },
        ]}
      />,
    );
  }

  /** One arrow step off the last column, so the columns end short of the frame. */
  async function narrowLastColumn() {
    await vi.waitFor(() => expect(columnWidth('note')).toBeGreaterThan(400));

    const filled = columnWidth('note');

    resizer('note').focus();
    await realInput.keyboard('{ArrowLeft}');
    await vi.waitFor(() => expect(columnWidth('note')).toBe(filled - 8));
  }

  it('closes a card table whose columns end short of its frame', async () => {
    renderTable('card');

    // Filling the frame, the last column leaves the edge and the corner to it.
    await vi.waitFor(() => expect(columnWidth('note')).toBeGreaterThan(400));
    expect(ruleWidth(headerCell('name'))).toBeGreaterThan(0);
    expect(ruleWidth(headerCell('note'))).toBe(0);
    expect(lastColumnCells().at(-1)).toHaveAttribute('data-corner', 'end');

    await narrowLastColumn();

    expect(ruleWidth(headerCell('note'))).toBeGreaterThan(0);
    for (const cell of lastColumnCells()) {
      expect(ruleWidth(cell)).toBeGreaterThan(0);
    }
    // The frame's rounded corner is no longer where this cell ends.
    expect(lastColumnCells().at(-1)).not.toHaveAttribute('data-corner');
  });

  it('fills its frame again after a resize that comes back', async () => {
    renderWithRoot(
      <DataTable
        isResizable
        shape="card"
        data={rows(3)}
        width="901px"
        paginationMode="off"
        columns={[
          { key: 'name', title: 'Name' },
          { key: 'note', title: 'Note' },
          { key: 'count', title: 'Count' },
        ]}
      />,
    );

    await vi.waitFor(() => expect(columnWidth('note')).toBeGreaterThan(250));

    const frame = scroller().clientWidth;
    const start = columnWidth('note');

    // Three flex columns share the frame (889px, inside the borders and the
    // scrollbar gutter) in fractions, so the freeze has to round them.
    expect(frame % 3).not.toBe(0);

    resizer('note').focus();
    await realInput.keyboard('{ArrowRight}');
    await vi.waitFor(() =>
      expect(columnWidth('note')).toBeGreaterThan(start + 4),
    );

    const widened = columnWidth('note');

    await realInput.keyboard('{ArrowLeft}');
    await vi.waitFor(() => expect(columnWidth('note')).toBe(widened - 8));

    // Started from its exact 296.33px, the dragged column came back a pixel
    // narrower than its frozen 297, and the table ended a pixel short.
    expect(grid().getBoundingClientRect().width).toBe(frame);
    expect(ruleWidth(headerCell('count'))).toBe(0);
    expect(
      grid().querySelector('tbody [data-key="count"][data-corner="end"]'),
    ).not.toBeNull();
  });

  it('leaves a plain table open after its last column', async () => {
    renderTable('plain');

    await narrowLastColumn();

    expect(ruleWidth(headerCell('note'))).toBe(0);
    for (const cell of lastColumnCells()) expect(ruleWidth(cell)).toBe(0);
  });
});

describe('DataTable last row edge', () => {
  const lastRowCells = () =>
    Array.from(
      grid().querySelectorAll<HTMLElement>(
        'tbody [data-element="Cell"][data-last-row]',
      ),
    );
  // A dropped edge stays as a clear 1bw border, so the row keeps its box.
  const drawsEdge = (element: HTMLElement) => {
    const style = getComputedStyle(element);

    return (
      parseFloat(style.borderBottomWidth) > 0 &&
      style.borderBottomColor !== 'rgba(0, 0, 0, 0)'
    );
  };

  const columns: CubeDataTableColumn<Row>[] = [
    { key: 'name', title: 'Name' },
    { key: 'note', title: 'Note' },
  ];

  it('keeps the last row’s edge while the rows end above a card frame', async () => {
    renderWithRoot(
      <DataTable
        shape="card"
        data={rows(3)}
        width="600px"
        height="320px"
        paginationMode="off"
        columns={columns}
      />,
    );

    await vi.waitFor(() => expect(drawsEdge(lastRowCells()[0])).toBe(true));
    for (const cell of lastRowCells()) {
      expect(drawsEdge(cell)).toBe(true);
      // The frame's rounded corners are below, not on these cells.
      expect(cell).not.toHaveAttribute('data-corner');
    }
  });

  it('keeps the last row’s edge on a short page above the footer', async () => {
    renderWithRoot(
      <DataTable
        shape="card"
        data={rows(13)}
        width="600px"
        height="520px"
        pageSize={10}
        defaultPage={2}
        columns={columns}
      />,
    );

    await vi.waitFor(() => expect(lastRowCells()).toHaveLength(2));
    await vi.waitFor(() => expect(drawsEdge(lastRowCells()[0])).toBe(true));
  });

  // A content-sized row that grew by the edge it gains would close the gap
  // that gave it the edge, and the flag would flip every frame.
  it('keeps a wrapping last row’s height whether or not it draws the edge', async () => {
    const wrapping: CubeDataTableColumn<Row>[] = [
      { key: 'name', title: 'Name' },
      { key: 'note', title: 'Note', width: 120, autoHeight: true },
    ];
    const data = rows(3).map((row, index) =>
      index === 2 ? { ...row, note: 'word '.repeat(20) } : row,
    );
    const lastRowHeight = () =>
      Math.round(lastRowCells()[0].getBoundingClientRect().height);

    const { unmount } = renderWithRoot(
      <DataTable
        isAutoHeight
        shape="card"
        data={data}
        width="600px"
        paginationMode="off"
        columns={wrapping}
      />,
    );

    await vi.waitFor(() => expect(lastRowHeight()).toBeGreaterThan(60));
    await act(() => new Promise((resolve) => requestAnimationFrame(resolve)));
    expect(drawsEdge(lastRowCells()[0])).toBe(false);

    const filled = lastRowHeight();

    unmount();
    renderWithRoot(
      <DataTable
        shape="card"
        data={data}
        width="600px"
        height="600px"
        paginationMode="off"
        columns={wrapping}
      />,
    );

    await vi.waitFor(() => expect(drawsEdge(lastRowCells()[0])).toBe(true));
    expect(lastRowHeight()).toBe(filled);
  });

  it('leaves the closing edge to the frame while the rows reach it', async () => {
    renderWithRoot(
      <DataTable
        isAutoHeight
        shape="card"
        data={rows(3)}
        width="600px"
        paginationMode="off"
        columns={columns}
      />,
    );

    await vi.waitFor(() => expect(lastRowCells()).toHaveLength(2));
    // Give the scrollability observer a frame to report.
    await act(() => new Promise((resolve) => requestAnimationFrame(resolve)));
    for (const cell of lastRowCells()) expect(drawsEdge(cell)).toBe(false);
    expect(lastRowCells()[0]).toHaveAttribute('data-corner', 'start');
  });
});

describe("DataTable width: 'content' across pages", () => {
  const COLUMNS: CubeDataTableColumn<Row>[] = [
    { key: 'name', title: 'Name', width: 'content', isSortable: true },
    { key: 'note', title: 'Note' },
  ];
  // The long name is on page two until sorted ascending.
  const data = rows(10, (i) =>
    i === 7 ? 'A much longer name than the rest' : `Ann ${i}`,
  );
  const longText = () =>
    bodyTexts('name').find((text) => text.textContent?.includes('longer'));

  function Table(props: {
    data: Row[];
    sorts?: { columnKey: string; direction: 'asc' | 'desc' }[];
  }) {
    return (
      <DataTable
        width="900px"
        paginationMode="client"
        defaultPageSize={5}
        autoHidePagination={false}
        columns={COLUMNS}
        sorts={props.sorts ?? []}
        data={props.data}
      />
    );
  }

  it('keeps the width through a page change and a sort', async () => {
    const { rerender } = renderWithRoot(<Table data={data} />);

    await vi.waitFor(() => expectSnug(bodyTexts('name')));

    const initial = columnWidth('name');

    await realInput.click(screen.getByRole('button', { name: 'Page 2' }));
    await vi.waitFor(() => expect(longText()).toBeDefined());
    await nextFrame();
    expect(columnWidth('name')).toBe(initial);
    // Cut, with the usual ellipsis and tooltip.
    expect(longText()!.scrollWidth).toBeGreaterThan(longText()!.clientWidth);

    rerender(
      <Table data={data} sorts={[{ columnKey: 'name', direction: 'asc' }]} />,
    );
    // Still on page two; the long name has sorted onto page one.
    await vi.waitFor(() => expect(longText()).toBeUndefined());
    await nextFrame();
    expect(columnWidth('name')).toBe(initial);
  });

  it('keeps the width when a font loads after a page change', async () => {
    renderWithRoot(<Table data={data} />);

    await vi.waitFor(() => expectSnug(bodyTexts('name')));
    // Settles a measurement taken while the page's own fonts were loading.
    await act(async () => {
      await document.fonts.ready;
    });
    await nextFrame();

    const initial = columnWidth('name');

    await realInput.click(screen.getByRole('button', { name: 'Page 2' }));
    await vi.waitFor(() => expect(longText()).toBeDefined());

    // A face first used on page two, such as a script subset, loads now.
    const landFonts = holdFontsLoading();

    await act(landFonts);
    await nextFrame();
    await nextFrame();
    expect(columnWidth('name')).toBe(initial);
  });

  it('measures new data again, from the page on screen', async () => {
    const { rerender } = renderWithRoot(<Table data={data} />);

    await vi.waitFor(() => expectSnug(bodyTexts('name')));

    const initial = columnWidth('name');

    rerender(
      <Table
        data={data.map((row) => ({ ...row, name: `${row.name} and more` }))}
      />,
    );

    await vi.waitFor(() =>
      expect(columnWidth('name')).toBeGreaterThan(initial),
    );
    expectSnug(bodyTexts('name'));
  });
});
