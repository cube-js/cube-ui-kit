import { useState } from 'react';
import { cdp, userEvent as realInput } from 'vitest/browser';

import { DatabaseIcon } from '../../icons/DatabaseIcon';
import { act, renderWithRoot, screen, wait } from '../../test';
import { Button } from '../Button';
import { Menu } from '../Menu/Menu';

import { ItemTable } from './ItemTable';

import type { CSSProperties } from 'react';
import type { CubeItemTableColumn, CubeItemTableProps } from './types';

interface Row {
  id: string;
  name: string;
  region: string;
  queries: number;
}

const COLUMNS: CubeItemTableColumn<Row>[] = [
  { key: 'name', title: 'Name', isRowHeader: true, minWidth: 120 },
  { key: 'region', title: 'Region', minWidth: 120 },
  {
    key: 'queries',
    title: 'Queries',
    align: 'end',
    minWidth: 100,
    format: (value) => value.toLocaleString(),
  },
];

const ROWS: Row[] = Array.from({ length: 40 }, (_, i) => ({
  id: `r${i}`,
  name: `deployment-${String(i).padStart(3, '0')}`,
  region: i % 2 ? 'eu-west-1' : 'us-east-1',
  queries: i * 1_000,
}));

const grid = () => screen.getByRole('grid');
const headerCell = (key: string) =>
  grid().querySelector<HTMLElement>(`thead th[data-key="${key}"]`)!;
const bodyCell = (key: string) =>
  grid().querySelector<HTMLElement>(`tbody [data-key="${key}"]`)!;

/** The box of the actual glyphs, not of the element that holds them. */
function glyphBox(element: Element) {
  const range = document.createRange();

  range.selectNodeContents(element);

  return range.getBoundingClientRect();
}

/** The left edge of the actual glyphs. */
function glyphLeft(element: Element) {
  return glyphBox(element).left;
}

/** One frame, so layout and any observer have settled. */
const nextFrame = () =>
  new Promise((resolve) => requestAnimationFrame(() => resolve(null)));

/**
 * Layout tests, in a real browser.
 *
 * Everything here failed silently under jsdom — not by reporting a wrong
 * answer, but by having no layout to report at all. Each case corresponds to a
 * bug that shipped into this component and was found by hand.
 */
describe('ItemTable layout', () => {
  it('shrink-wraps rows in auto-height mode despite a supplied height', async () => {
    renderWithRoot(
      <div style={{ display: 'flex', flexDirection: 'column', height: 420 }}>
        <ItemTable
          qa="SizingTable"
          data={ROWS.slice(0, 4)}
          columns={COLUMNS}
          paginationMode="off"
          height="300px"
          isAutoHeight
        />
      </div>,
    );

    const frame = screen.getByTestId('SizingTable');

    await vi.waitFor(() =>
      expect(frame.getBoundingClientRect().height).toBeGreaterThan(0),
    );

    const frameRect = frame.getBoundingClientRect();
    const tableRect = grid().getBoundingClientRect();

    expect(frameRect.height).toBeLessThan(300);
    expect(Math.abs(frameRect.bottom - tableRect.bottom)).toBeLessThanOrEqual(
      2,
    );
  });

  it('resolves column widths from the container', async () => {
    renderWithRoot(<ItemTable data={ROWS} columns={COLUMNS} width="600px" />);

    await nextFrame();

    const widths = Array.from(grid().querySelectorAll('colgroup col')).map(
      (col) => parseFloat((col as HTMLElement).style.width || '0'),
    );

    // jsdom reports every element as zero-sized, so `useContainerWidth` never
    // measures and no column ever gets a width — the whole sizing algorithm is
    // invisible to it.
    expect(widths).toHaveLength(3);
    expect(widths.every((width) => width > 0)).toBe(true);
    expect(
      Math.round(widths.reduce((sum, width) => sum + width, 0)),
    ).toBeLessThanOrEqual(600);
  });

  it('aligns header text with the body text below it', async () => {
    renderWithRoot(<ItemTable data={ROWS} columns={COLUMNS} width="600px" />);

    await nextFrame();

    for (const key of ['name', 'region']) {
      const header = headerCell(key).querySelector('[data-element="Label"]')!;
      const cell = bodyCell(key);

      // Measured on the glyphs: the label ELEMENT sat in the right place while
      // its text was 16px further in, which is how the double-indent survived
      // several rounds of element-level checks.
      expect(
        Math.round(
          glyphLeft(header) - headerCell(key).getBoundingClientRect().left,
        ),
      ).toBe(Math.round(glyphLeft(cell) - cell.getBoundingClientRect().left));
    }

    // An end-aligned title ends where its values do. It sat at the cell's
    // start, as a start-aligned one does, over values at the end.
    const label = headerCell('queries').querySelector(
      '[data-element="Label"]',
    )!;

    expect(Math.round(glyphBox(label).right)).toBe(
      Math.round(glyphBox(bodyCell('queries')).right),
    );
  });

  it('centres a centred title over its values', async () => {
    renderWithRoot(
      <ItemTable
        data={ROWS}
        columns={[
          COLUMNS[0],
          {
            key: 'region',
            title: 'Region',
            minWidth: 200,
            align: 'center',
            isSortable: true,
          },
        ]}
        width="600px"
      />,
    );

    await nextFrame();

    const center = (box: DOMRect) => (box.left + box.right) / 2;
    const label = headerCell('region').querySelector('[data-element="Label"]')!;

    // The title itself, with the sort arrow beside it: centred together with
    // the arrow, it sat 10px short of the middle.

    expect(
      Math.abs(
        center(glyphBox(label)) -
          center(headerCell('region').getBoundingClientRect()),
      ),
    ).toBeLessThanOrEqual(1);
  });

  describe('sort arrow', () => {
    const SORTABLE_COLUMNS: CubeItemTableColumn<Row>[] = COLUMNS.map(
      (column) => ({ ...column, isSortable: true }),
    );

    const arrowBox = (key: string) =>
      headerCell(key)
        .querySelector('[data-element="SortIndicator"] svg')!
        .getBoundingClientRect();
    const titleBox = (key: string) =>
      glyphBox(headerCell(key).querySelector('[data-element="Label"]')!);

    it('follows the title in a wide column', async () => {
      renderWithRoot(
        <ItemTable data={ROWS} columns={SORTABLE_COLUMNS} width="900px" />,
      );

      await nextFrame();

      // It sat at the cell's far end: 200px and more from a short title.
      const gap = arrowBox('region').left - titleBox('region').right;

      expect(gap).toBeGreaterThanOrEqual(4);
      expect(gap).toBeLessThanOrEqual(12);
      // Centred on the title's line.
      const middle = (box: DOMRect) => (box.top + box.bottom) / 2;

      expect(
        Math.abs(middle(arrowBox('region')) - middle(titleBox('region'))),
      ).toBeLessThanOrEqual(1);
    });

    it('goes before an end-aligned title, which stays flush with its values', async () => {
      renderWithRoot(
        <ItemTable data={ROWS} columns={SORTABLE_COLUMNS} width="900px" />,
      );

      await nextFrame();

      const gap = titleBox('queries').left - arrowBox('queries').right;

      expect(gap).toBeGreaterThanOrEqual(4);
      expect(gap).toBeLessThanOrEqual(12);
      expect(Math.round(titleBox('queries').right)).toBe(
        Math.round(glyphBox(bodyCell('queries')).right),
      );
    });

    it.each(['inline', 'block'] as const)(
      "stays on the title's line above a %s description, in every alignment",
      async (descriptionPlacement) => {
        renderWithRoot(
          <ItemTable
            data={ROWS}
            columns={SORTABLE_COLUMNS.map((column) => ({
              ...column,
              minWidth: 220,
              align: column.key === 'region' ? 'center' : column.align,
              header: {
                description: 'Where it runs, per region',
                descriptionPlacement,
              },
            }))}
            width="900px"
          />,
        );

        await nextFrame();

        const middle = (box: DOMRect) => (box.top + box.bottom) / 2;

        // In a centred or end-aligned column, the arrow sat between the title
        // and the description, its slot spanning both lines.
        for (const key of ['name', 'region', 'queries']) {
          expect(
            Math.abs(middle(arrowBox(key)) - middle(titleBox(key))),
          ).toBeLessThanOrEqual(1);
        }

        // A description wider than the title leaves the title where the column
        // puts it, and the arrow beside it. Under a block description, the
        // title sat at the run's start, 49px off centre here.
        const center = (box: DOMRect) => (box.left + box.right) / 2;

        expect(
          Math.abs(
            center(titleBox('region')) -
              center(headerCell('region').getBoundingClientRect()),
          ),
        ).toBeLessThanOrEqual(1);
        expect(Math.round(titleBox('queries').right)).toBe(
          Math.round(glyphBox(bodyCell('queries')).right),
        );
        expect(
          titleBox('queries').left - arrowBox('queries').right,
        ).toBeLessThanOrEqual(12);
      },
    );
  });

  describe('header actions', () => {
    const menu = <Menu.Item key="hide">Hide column</Menu.Item>;
    const ACTION_COLUMNS: CubeItemTableColumn<Row>[] = COLUMNS.map(
      (column) => ({
        ...column,
        minWidth: 220,
        isSortable: true,
        align: column.key === 'region' ? 'center' : column.align,
        header: { menu },
      }),
    );

    const actionsBox = (key: string) =>
      headerCell(key)
        .querySelector('[data-element="Actions"]')!
        .getBoundingClientRect();
    const triggerBox = (key: string) =>
      headerCell(key)
        .querySelector('[data-element="Actions"] button')!
        .getBoundingClientRect();

    const cellBox = (key: string) => headerCell(key).getBoundingClientRect();
    const title = (key: string) =>
      glyphBox(headerCell(key).querySelector('[data-element="Label"]')!);

    it("keep the cell's end, and the title its place at rest", async () => {
      renderWithRoot(
        <>
          {/* Somewhere to park the pointer that is not the table. */}
          <div id="away" style={{ height: 40 }}>
            away
          </div>
          <ItemTable data={ROWS} columns={ACTION_COLUMNS} width="900px" />
        </>,
      );

      await realInput.hover(document.getElementById('away')!);
      await nextFrame();

      const center = (box: DOMRect) => (box.left + box.right) / 2;

      // At the end, the cell padding short of the edge, as the title is on
      // its own side.
      expect(Math.round(cellBox('name').right - triggerBox('name').right)).toBe(
        16,
      );
      // Centred: the actions sat in the middle of the cell, next to the title,
      // and pulled it off centre.
      expect(
        Math.round(cellBox('region').right - triggerBox('region').right),
      ).toBe(16);
      expect(
        Math.abs(center(title('region')) - center(cellBox('region'))),
      ).toBeLessThanOrEqual(1);
      // End-aligned and hidden, they take no room, so the title stays flush
      // with the values: only the cell padding is left of them.
      expect(Math.round(actionsBox('queries').width)).toBe(16);
      expect(Math.round(title('queries').right)).toBe(
        Math.round(glyphBox(bodyCell('queries')).right),
      );
    });

    it('make room at the end of an end-aligned column when shown', async () => {
      renderWithRoot(
        <>
          <div id="away" style={{ height: 40 }}>
            away
          </div>
          <ItemTable data={ROWS} columns={ACTION_COLUMNS} width="900px" />
        </>,
      );

      await realInput.hover(document.getElementById('away')!);
      await nextFrame();

      const atRest = title('queries').right;

      await realInput.hover(headerCell('queries'));
      await vi.waitFor(() =>
        expect(
          getComputedStyle(
            headerCell('queries').querySelector('[data-element="Actions"]')!,
          ).opacity,
        ).toBe('1'),
      );
      // Past the width transition.
      await new Promise((resolve) => setTimeout(resolve, 300));

      // At the cell's end, with the title moved out of their way rather than
      // under them.
      expect(
        Math.round(cellBox('queries').right - triggerBox('queries').right),
      ).toBe(16);
      expect(title('queries').right).toBeLessThanOrEqual(
        triggerBox('queries').left,
      );
      expect(title('queries').right).toBeLessThan(atRest);
    });

    it('fit a content-sized end-aligned column when shown', async () => {
      renderWithRoot(
        <>
          <div id="away" style={{ height: 40 }}>
            away
          </div>
          <ItemTable
            data={ROWS}
            columns={[
              ACTION_COLUMNS[0],
              {
                ...ACTION_COLUMNS[2],
                title: 'Total queries',
                width: 'content',
                minWidth: 40,
              },
            ]}
            width="900px"
          />
        </>,
      );

      await realInput.hover(document.getElementById('away')!);
      await nextFrame();

      const label = headerCell('queries').querySelector<HTMLElement>(
        '[data-element="Label"]',
      )!;

      expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);

      await realInput.hover(headerCell('queries'));
      await vi.waitFor(() =>
        expect(
          getComputedStyle(
            headerCell('queries').querySelector('[data-element="Actions"]')!,
          ).opacity,
        ).toBe('1'),
      );
      await new Promise((resolve) => setTimeout(resolve, 300));

      // Measured with the actions collapsed, the column fit the title alone,
      // and the actions cut it as they showed.
      expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
    });

    it('open the menu under its trigger when it opens collapsed', async () => {
      renderWithRoot(
        <>
          <div id="away" style={{ height: 40 }}>
            away
          </div>
          {/* Within the viewport: a popover closes when the table scrolls. */}
          <ItemTable
            data={ROWS}
            columns={[ACTION_COLUMNS[0], ACTION_COLUMNS[2]].map((column) => ({
              ...column,
              minWidth: 120,
            }))}
            width="380px"
          />
        </>,
      );

      // Focused by a press, which shows no focus ring, then left: the actions
      // are collapsed when Shift+F10 opens the menu. A synthetic key, as the
      // interaction specs use, reaches the table's handler alone: Chromium's
      // own Shift+F10 also fires a `contextmenu`, which opens the context menu
      // at the cell instead of the trigger's popover.
      await realInput.click(headerCell('queries'));
      await realInput.hover(document.getElementById('away')!);
      await vi.waitFor(() =>
        expect(
          getComputedStyle(
            headerCell('queries').querySelector('[data-element="Actions"]')!,
          ).opacity,
        ).toBe('0'),
      );
      expect(Math.round(actionsBox('queries').width)).toBe(16);
      await act(() => {
        headerCell('queries').dispatchEvent(
          new KeyboardEvent('keydown', {
            key: 'F10',
            shiftKey: true,
            bubbles: true,
          }),
        );
      });

      const menu = await screen.findByRole('menu');

      expect(headerCell('queries')).toHaveAttribute('data-menu-open');

      // Past where a width transition would end: nothing re-places an open
      // menu as its trigger moves, so it kept the place the trigger had while
      // the actions were still growing.
      await new Promise((resolve) => setTimeout(resolve, 400));

      expect(
        Math.abs(
          menu.getBoundingClientRect().right - triggerBox('queries').right,
        ),
      ).toBeLessThanOrEqual(2);
    });

    it('show at rest with autoHideActions off, and hide by default', async () => {
      renderWithRoot(
        <ItemTable
          data={ROWS}
          columns={ACTION_COLUMNS.map((column) =>
            column.key === 'queries'
              ? { ...column, header: { menu, autoHideActions: false } }
              : column,
          )}
          width="900px"
        />,
      );

      await nextFrame();

      const opacity = (key: string) =>
        getComputedStyle(
          headerCell(key).querySelector('[data-element="Actions"]')!,
        ).opacity;

      expect(opacity('name')).toBe('0');
      expect(opacity('queries')).toBe('1');
      // Shown at rest, at the end of an end-aligned column too, with the title
      // before them.
      expect(
        Math.round(cellBox('queries').right - triggerBox('queries').right),
      ).toBe(16);
      expect(title('queries').right).toBeLessThanOrEqual(
        triggerBox('queries').left,
      );
    });

    it('truncate the title before them in a narrow column', async () => {
      renderWithRoot(
        <ItemTable
          data={ROWS}
          columns={ACTION_COLUMNS.map((column) => ({
            ...column,
            title: `${String(column.title)} with a long name`,
            width: 120,
            minWidth: undefined,
          }))}
          width="900px"
        />,
      );

      await nextFrame();

      for (const key of ['name', 'region']) {
        const label = headerCell(key).querySelector<HTMLElement>(
          '[data-element="Label"]',
        )!;
        const arrow = headerCell(key)
          .querySelector('[data-element="SortIndicator"]')!
          .getBoundingClientRect();

        expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
        expect(arrow.right).toBeLessThanOrEqual(actionsBox(key).left);
      }

      // End-aligned, the arrow leads the title, and the title gives way.
      const label = headerCell('queries').querySelector<HTMLElement>(
        '[data-element="Label"]',
      )!;

      expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
      expect(label.getBoundingClientRect().right).toBeLessThanOrEqual(
        actionsBox('queries').left,
      );
    });
  });

  describe('header indent', () => {
    const ICON_COLUMNS: CubeItemTableColumn<Row>[] = [
      {
        key: 'name',
        title: 'Name',
        isRowHeader: true,
        minWidth: 160,
        header: { icon: <DatabaseIcon /> },
      },
      { key: 'region', title: 'Region', minWidth: 160, isSortable: true },
      { key: 'queries', title: 'Queries', minWidth: 120 },
      // Both at once. The common case in practice, and the one a test covering
      // only "icon" and only "sortable" separately misses entirely.
      {
        key: 'owner',
        title: 'Owner',
        minWidth: 160,
        isSortable: true,
        header: { icon: <DatabaseIcon /> },
      },
    ];

    it('indents text to the cell padding and an icon tighter', async () => {
      renderWithRoot(
        <ItemTable data={ROWS} columns={ICON_COLUMNS} width="700px" />,
      );

      await nextFrame();

      const iconCell = headerCell('name');
      const icon = iconCell.querySelector('[data-element="Icon"]')!;
      const plainCell = headerCell('queries');
      const plainLabel = plainCell.querySelector('[data-element="Label"]')!;

      // Optical, not geometric: the icon is small and light, so the text's
      // 16px reads as a gap beside it. 8px sits right.
      expect(
        Math.round(
          icon.getBoundingClientRect().left -
            iconCell.getBoundingClientRect().left,
        ),
      ).toBe(8);
      expect(
        Math.round(
          glyphLeft(plainLabel) - plainCell.getBoundingClientRect().left,
        ),
      ).toBe(16);
    });

    it('indents the icon of a sortable column, and the arrow follows the title', async () => {
      renderWithRoot(
        <ItemTable data={ROWS} columns={ICON_COLUMNS} width="900px" />,
      );

      await nextFrame();

      const cell = headerCell('owner');
      const icon = cell.querySelector('[data-element="Icon"]')!;
      const label = cell.querySelector('[data-element="Label"]')!;
      const arrow = cell.querySelector('[data-element="SortIndicator"] svg')!;
      const box = cell.getBoundingClientRect();

      const gap = arrow.getBoundingClientRect().left - glyphBox(label).right;

      expect(Math.round(icon.getBoundingClientRect().left - box.left)).toBe(8);
      expect(gap).toBeGreaterThanOrEqual(4);
      expect(gap).toBeLessThanOrEqual(12);
    });

    it('puts a trailing icon after the title and its arrow', async () => {
      renderWithRoot(
        <ItemTable
          data={ROWS}
          columns={[
            COLUMNS[0],
            {
              key: 'region',
              title: 'Region',
              minWidth: 160,
              isSortable: true,
              header: { rightIcon: <DatabaseIcon /> },
            },
          ]}
          width="700px"
        />,
      );

      await nextFrame();

      const cell = headerCell('region');
      const slot = cell.querySelector('[data-element="RightIcon"]')!;
      const arrow = cell.querySelector('[data-element="SortIndicator"]')!;

      // Part of the title run: the free space goes after it, not between the
      // title and its icon.
      expect(
        Math.round(
          slot.getBoundingClientRect().left -
            arrow.getBoundingClientRect().right,
        ),
      ).toBe(0);
      expect(
        cell.getBoundingClientRect().right - slot.getBoundingClientRect().right,
      ).toBeGreaterThan(40);
    });

    it("spans the header content across the cell, so the indent is the title run's", async () => {
      renderWithRoot(
        <ItemTable data={ROWS} columns={ICON_COLUMNS} width="700px" />,
      );

      await nextFrame();

      const cell = headerCell('name');
      const item = cell.firstElementChild!;

      expect(Math.round(item.getBoundingClientRect().width)).toBe(
        Math.round(cell.getBoundingClientRect().width),
      );
    });
  });

  it('centres each resize handle on its column boundary', async () => {
    renderWithRoot(
      <ItemTable isResizable data={ROWS} columns={COLUMNS} width="600px" />,
    );

    await nextFrame();

    for (const key of ['name', 'region']) {
      const cell = headerCell(key);
      const handle = cell.querySelector('[data-element="Resizer"]')!;
      const line = cell.querySelector('[data-element="ResizerLine"]')!;
      const edge = cell.getBoundingClientRect().right;
      const handleBox = handle.getBoundingClientRect();
      const lineBox = line.getBoundingClientRect();

      // Straddles the edge, and the line sits exactly on it.
      expect(Math.round(handleBox.left - edge)).toBe(-4);
      expect(Math.round(handleBox.right - edge)).toBe(4);
      expect(Math.round((lineBox.left + lineBox.right) / 2 - edge)).toBe(0);
    }
  });

  it('gives the resize handle the pointer at the boundary', async () => {
    renderWithRoot(
      <ItemTable isResizable data={ROWS} columns={COLUMNS} width="600px" />,
    );

    await nextFrame();

    const cell = headerCell('name');
    const box = cell.getBoundingClientRect();
    const y = box.top + box.height / 2;

    // Hit-testing, which needs real paint order: the neighbouring cell must not
    // cover the half of the handle that overhangs it.
    for (const dx of [-3, -1, 1, 3]) {
      const hit = document.elementFromPoint(box.right + dx, y);

      expect(hit?.closest('[data-element="Resizer"]')).not.toBeNull();
    }

    expect(
      document
        .elementFromPoint(box.right + 20, y)
        ?.closest('[data-element="Resizer"]'),
    ).toBeNull();
  });

  it('resizes with the arrow keys', async () => {
    renderWithRoot(
      <ItemTable isResizable data={ROWS} columns={COLUMNS} width="600px" />,
    );

    await nextFrame();

    const width = () =>
      parseFloat(
        (grid().querySelector('colgroup col') as HTMLElement).style.width,
      );
    const before = width();
    const handle = headerCell('name').querySelector<HTMLElement>(
      '[data-element="Resizer"]',
    )!;

    handle.focus();
    handle.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }),
    );

    await nextFrame();

    expect(width()).toBeLessThan(before);
  });

  it('keeps filling its box after a column resize', async () => {
    const onColumnResize = vi.fn();

    renderWithRoot(
      <div data-qa="Box" style={{ width: 600 }}>
        <ItemTable
          isResizable
          data={ROWS.slice(0, 3)}
          columns={COLUMNS}
          onColumnResize={onColumnResize}
        />
      </div>,
    );

    await nextFrame();

    const width = (key: string) =>
      headerCell(key).getBoundingClientRect().width;
    const box = () => grid().closest('[data-element="Scroller"]')!.clientWidth;
    const tableWidth = () => grid().getBoundingClientRect().width;
    const name = Math.round(width('name'));
    const queries = width('queries');

    headerCell('region')
      .querySelector<HTMLElement>('[data-element="Resizer"]')!
      .focus();
    await realInput.keyboard('{ArrowRight}{ArrowRight}');

    await vi.waitFor(() => expect(width('queries')).toBeLessThan(queries - 8));
    expect(width('name')).toBe(name);
    expect(tableWidth()).toBeCloseTo(box(), 1);

    const region = width('region');

    expect(onColumnResize).toHaveBeenLastCalledWith('region', region, {
      name,
      region,
    });

    screen.getByTestId('Box').style.width = '800px';

    await vi.waitFor(() => expect(width('queries')).toBeGreaterThan(queries));
    expect(width('name')).toBe(name);
    expect(width('region')).toBe(region);
    expect(tableWidth()).toBeCloseTo(box(), 1);
  });

  it('pins the header and keeps a bounded body scrollable', async () => {
    renderWithRoot(
      <ItemTable
        data={ROWS}
        columns={COLUMNS}
        paginationMode="off"
        width="600px"
        height="240px"
      />,
    );

    await nextFrame();

    const scroller = grid()
      .closest('[data-qa]')!
      .querySelector<HTMLElement>('[data-element="Scroller"]')!;

    expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight);

    const head = grid().querySelector<HTMLElement>('thead')!;
    const topBefore = head.getBoundingClientRect().top;

    scroller.scrollTop = 200;
    await nextFrame();

    // Sticky, which jsdom has no concept of.
    expect(Math.round(head.getBoundingClientRect().top)).toBe(
      Math.round(topBefore),
    );
  });

  it('locks overscroll only on an axis that can scroll', async () => {
    const { rerender } = renderWithRoot(
      <ItemTable data={ROWS.slice(0, 3)} columns={COLUMNS} width="600px" />,
    );

    await nextFrame();

    const scroller = () =>
      document.querySelector<HTMLElement>('[data-element="Scroller"]')!;

    // Nothing to scroll, so the wheel must reach the page — the bug that made a
    // short table trap scrolling.
    expect(getComputedStyle(scroller()).overscrollBehaviorY).toBe('auto');

    rerender(
      <ItemTable
        data={ROWS}
        columns={COLUMNS}
        paginationMode="off"
        width="600px"
        height="200px"
      />,
    );

    await nextFrame();

    // `none`, not `contain`: `contain` still bounces, and bouncing drags the
    // rows off the sticky header and shows blank surface behind them.
    expect(getComputedStyle(scroller()).overscrollBehaviorY).toBe('none');
  });
});

describe('row move animation vs sticky columns', () => {
  it('keeps a pinned column pinned while rows are mid-slide', async () => {
    renderWithRoot(
      <ItemTable
        data={ROWS.slice(0, 8)}
        columns={[
          { ...COLUMNS[0], pin: 'start', isSortable: true },
          ...COLUMNS.slice(1),
        ]}
        height="300px"
        width="400px"
      />,
    );

    const scroller = document.querySelector<HTMLElement>(
      '[data-element="Scroller"]',
    )!;

    await vi.waitFor(() => expect(grid()).toBeInTheDocument());

    scroller.scrollLeft = 120;

    const header = grid().querySelector<HTMLElement>('thead th')!;

    await act(() => realInput.click(header));
    await act(() => realInput.click(header));

    // A transform on the `<tr>` makes it a containing block, which is exactly
    // the kind of thing that quietly breaks `position: sticky` on its cells.
    // Measured mid-animation, while the transform is still applied.
    const pinned = grid().querySelector<HTMLElement>(
      'tbody [data-key="name"]',
    )!;

    for (const slide of pinned.closest('tr')!.getAnimations()) {
      slide.pause();
      slide.currentTime = 50;
    }
    expect(getComputedStyle(pinned.closest('tr')!).transform).not.toBe('none');
    expect(getComputedStyle(pinned).position).toBe('sticky');
    expect(
      Math.round(
        pinned.getBoundingClientRect().left -
          scroller.getBoundingClientRect().left,
      ),
    ).toBe(0);
  });
});

describe('token namespacing', () => {
  it('does not redefine the global radius for its contents', async () => {
    renderWithRoot(
      <ItemTable
        shape="card"
        data={ROWS.slice(0, 2)}
        columns={[
          {
            key: 'name',
            title: 'Name',
            render: () => <Button qa="InCell">Act</Button>,
          },
        ]}
        height="300px"
      />,
    );

    await vi.waitFor(() => expect(grid()).toBeInTheDocument());

    const root = grid();
    const button = document.querySelector<HTMLElement>('[data-qa="InCell"]')!;

    // A component-owned token named after a global one is emitted as a custom
    // property on the element that declares it, so it silently redefines that
    // global for EVERYTHING rendered inside. Naming the card's corner radius
    // `$radius` gave every Button, Input and Tag in a cell the card's 10px
    // instead of the 6px they have everywhere else — and took every `1r`/`2r`
    // unit in the subtree with it. The table looked fine; the Button did not.
    expect(getComputedStyle(root).getPropertyValue('--radius').trim()).not.toBe(
      '',
    );
    expect(getComputedStyle(button).borderTopLeftRadius).toBe(
      getComputedStyle(document.body).getPropertyValue('--radius').trim() ||
        '6px',
    );
  });
});

describe('frame by shape', () => {
  async function renderShape(shape: 'plain' | 'card') {
    renderWithRoot(
      <ItemTable
        isSearchable
        shape={shape}
        data={ROWS.slice(0, 2)}
        columns={COLUMNS}
        height="300px"
      />,
    );

    await vi.waitFor(() => expect(grid()).toBeInTheDocument());

    return {
      frame: getComputedStyle(grid().closest('[data-shape]')!),
      toolbar: getComputedStyle(screen.getByRole('toolbar')),
    };
  }

  it('paints nothing behind a plain table, so its toolbar sits on the page', async () => {
    const { frame, toolbar } = await renderShape('plain');

    // The header and the rows paint themselves. A frame fill showed as a band
    // of `#surface` behind the toolbar on a `#surface-2` page, with a line
    // between it and the header that the page's own controls never have.
    expect(frame.backgroundColor).toBe('rgba(0, 0, 0, 0)');
    expect(toolbar.borderBottomWidth).toBe('0px');
    // The table itself keeps the surface, so a dimmed or dragged row, which
    // is translucent, does not let the page through.
    expect(getComputedStyle(grid()).backgroundColor).not.toBe(
      'rgba(0, 0, 0, 0)',
    );
  });

  it('keeps a card surface with a line under its toolbar', async () => {
    const { frame, toolbar } = await renderShape('card');

    expect(frame.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
    expect(toolbar.borderBottomStyle).toBe('solid');
    expect(parseFloat(toolbar.borderBottomWidth)).toBeGreaterThan(0);
  });
});

describe('refresh sweep', () => {
  it('fades the whole table, header included, and sweeps a mask across it', async () => {
    renderWithRoot(
      <ItemTable
        isLoading
        loadingIndicator="overlay"
        data={ROWS.slice(0, 5)}
        columns={COLUMNS}
      />,
    );

    await vi.waitFor(() => expect(grid()).toBeInTheDocument());

    const root = grid().closest('[data-qa="ItemTable"]')!;
    const table = grid() as HTMLElement;

    expect(root).toHaveAttribute('data-stale', '');

    // The fade is on the `<table>`, so the sticky header goes with it. Dimming
    // only `<tbody>` left the header at full strength, reading as though the
    // columns were current and only the data was not.
    await vi.waitFor(() => expect(getComputedStyle(table).opacity).toBe('0.5'));

    const style = getComputedStyle(table);

    expect(style.maskImage).toContain('linear-gradient');
    expect(style.animationName).not.toBe('none');
    expect(style.animationDuration).not.toBe('0s');
  });

  it('parks nothing over the rows', async () => {
    renderWithRoot(
      <ItemTable
        isLoading
        loadingIndicator="overlay"
        data={ROWS.slice(0, 5)}
        columns={COLUMNS}
      />,
    );

    await vi.waitFor(() => expect(grid()).toBeInTheDocument());

    // Keeping the previous result on screen is the entire point of this mode;
    // a spinner parked in the middle of it covered the very rows it preserves.
    expect(document.querySelector('[data-qa="LoadingAnimation"]')).toBeNull();

    // Still announced, just not drawn over the content.
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('emits a reduced-motion escape for the sweep', async () => {
    renderWithRoot(
      <ItemTable
        isLoading
        loadingIndicator="overlay"
        data={ROWS.slice(0, 5)}
        columns={COLUMNS}
      />,
    );

    await vi.waitFor(() => expect(grid()).toBeInTheDocument());

    // Asserted against the emitted CSS rather than by trusting the style
    // object: a state-map key tasty does not understand compiles to nothing at
    // all, and the fix would be invisible either way.
    const rules: string[] = [];

    for (const sheet of Array.from(document.styleSheets)) {
      let list: CSSRuleList;

      try {
        list = sheet.cssRules;
      } catch {
        continue;
      }

      for (const rule of Array.from(list)) {
        if (rule.cssText.includes('prefers-reduced-motion')) {
          rules.push(rule.cssText);
        }
      }
    }

    // `mask-image` specifically, not `animation-play-state`: `Spin` already
    // emits a reduced-motion rule for the latter, so matching on it would pass
    // whether or not the table emitted anything.
    const forTheSweep = rules.filter((text) => text.includes('mask-image'));

    expect(forTheSweep.length).toBeGreaterThan(0);
  });

  it('announces the refresh through a live region that fills', async () => {
    const { rerender } = renderWithRoot(
      <ItemTable data={ROWS.slice(0, 5)} columns={COLUMNS} />,
    );

    await vi.waitFor(() => expect(grid()).toBeInTheDocument());

    const status = screen.getByRole('status');

    // Present but empty before the refresh: a live region announces changes to
    // its content, so it has to exist first and then fill. One inserted
    // already-populated is unreliable, and an empty one carrying only an
    // `aria-label` says nothing at all.
    expect(status).toHaveTextContent('');

    rerender(
      <ItemTable
        isLoading
        loadingIndicator="overlay"
        data={ROWS.slice(0, 5)}
        columns={COLUMNS}
      />,
    );

    await vi.waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('Refreshing'),
    );
  });

  it('leaves a settled table untouched', async () => {
    renderWithRoot(<ItemTable data={ROWS.slice(0, 5)} columns={COLUMNS} />);

    await vi.waitFor(() => expect(grid()).toBeInTheDocument());

    const style = getComputedStyle(grid() as HTMLElement);

    expect(style.opacity).toBe('1');
    expect(style.maskImage).toBe('none');
    expect(style.animationName).toBe('none');
  });
});

describe('loading line', () => {
  const line = () =>
    document.querySelector<HTMLElement>('[data-element="LoadingLine"]');
  const scroller = () =>
    grid().closest<HTMLElement>('[data-element="Scroller"]')!;
  const WIDE = COLUMNS.map((column) => ({ ...column, width: 400 }));

  async function mountLoading(props: Partial<CubeItemTableProps<Row>> = {}) {
    renderWithRoot(
      <ItemTable
        isLoading
        data={ROWS}
        columns={COLUMNS}
        paginationMode="off"
        width="600px"
        height="300px"
        {...props}
      />,
    );

    await vi.waitFor(() => expect(line()).not.toBeNull());
    await nextFrame();
  }

  it('runs along the header’s bottom border', async () => {
    await mountLoading();

    const head = grid().querySelector('thead')!;

    // On the border itself, as in Cloud, not a line of its own under it.
    await vi.waitFor(() => {
      const box = line()!.getBoundingClientRect();

      expect(box.height).toBeGreaterThan(0);
      expect(box.height).toBeLessThanOrEqual(1);
      expect(
        Math.abs(box.bottom - head.getBoundingClientRect().bottom),
      ).toBeLessThanOrEqual(0.5);
    });
  });

  it('leaves the rows as they are', async () => {
    await mountLoading();

    const style = getComputedStyle(grid() as HTMLElement);

    expect(grid().closest('[data-qa="ItemTable"]')).not.toHaveAttribute(
      'data-stale',
    );
    expect(style.opacity).toBe('1');
    expect(style.maskImage).toBe('none');
  });

  it('spans the visible part of a table wider than its frame', async () => {
    await mountLoading({ columns: WIDE });

    await vi.waitFor(() =>
      expect(line()!.getBoundingClientRect().width).toBeCloseTo(
        scroller().clientWidth,
        0,
      ),
    );
  });

  it('ends with the columns of a table narrower than its frame', async () => {
    await mountLoading({
      columns: COLUMNS.map((column) => ({ ...column, width: 120 })),
    });

    await vi.waitFor(() =>
      expect(line()!.getBoundingClientRect().width).toBeCloseTo(
        grid().getBoundingClientRect().width,
        0,
      ),
    );
    expect(line()!.getBoundingClientRect().width).toBeLessThan(
      scroller().clientWidth,
    );
  });

  it('stays under the header while the rows scroll either way', async () => {
    await mountLoading({ columns: WIDE });

    const before = line()!.getBoundingClientRect();

    await act(async () => {
      scroller().scrollTop = 200;
      scroller().scrollLeft = 300;
      await nextFrame();
    });

    expect(scroller().scrollTop).toBeGreaterThan(0);
    expect(scroller().scrollLeft).toBeGreaterThan(0);

    const after = line()!.getBoundingClientRect();

    expect(after.top).toBe(before.top);
    expect(after.left).toBe(before.left);
  });

  it('runs along the top edge with the header hidden', async () => {
    await mountLoading({ isHeaderHidden: true });

    await vi.waitFor(() =>
      expect(line()!.getBoundingClientRect().top).toBeCloseTo(
        scroller().getBoundingClientRect().top,
        0,
      ),
    );
  });

  it('waits a moment before it sweeps, so a quick load shows nothing', async () => {
    await mountLoading();

    const style = getComputedStyle(line()!);

    // Cloud's timing: a 1.4s sweep that starts after 200ms.
    expect(style.animationName).not.toBe('none');
    expect(style.animationDelay).toBe('0.2s');
    expect(style.animationDuration).toBe('1.4s');
    expect(style.animationIterationCount).toBe('infinite');
    expect(style.backgroundImage).toContain('linear-gradient');
  });

  it('holds still as a plain line under reduced motion', async () => {
    await cdp().send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    });

    try {
      await mountLoading();

      const style = getComputedStyle(line()!);

      expect(style.backgroundImage).toBe('none');
      expect(style.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
      expect(style.animationIterationCount).toBe('1');
      expect(style.animationDelay).toBe('0.2s');
      // Hidden through the delay too, not only faded in after it.
      expect(style.animationFillMode).toBe('both');
    } finally {
      await cdp().send('Emulation.setEmulatedMedia', { features: [] });
    }
  });

  it('is a still line in the highlight color under forced colors', async () => {
    await cdp().send('Emulation.setEmulatedMedia', {
      features: [{ name: 'forced-colors', value: 'active' }],
    });

    try {
      await mountLoading();
      expect(matchMedia('(forced-colors: active)').matches).toBe(true);

      const style = getComputedStyle(line()!);

      // Forced colors drop the gradient and repaint the fill with the page's
      // background, which would leave no cue and cover the header's border.
      expect(style.forcedColorAdjust).toBe('none');
      expect(style.backgroundImage).toBe('none');
      expect(style.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
      expect(style.animationIterationCount).toBe('1');
      expect(style.animationFillMode).toBe('both');
    } finally {
      await cdp().send('Emulation.setEmulatedMedia', { features: [] });
    }
  });

  it('keeps a one-line empty state’s room before the first response, then goes', async () => {
    const { rerender } = renderWithRoot(
      <ItemTable qa="Blank" isLoading data={[]} columns={COLUMNS} />,
    );
    const frame = () => screen.getByTestId('Blank');

    await vi.waitFor(() => expect(line()).not.toBeNull());
    await nextFrame();

    // A blank body that collapsed to the header jumped when the answer came.
    const loading = frame().getBoundingClientRect().height;

    // The label mounts only once it applies, not hidden through the load.
    expect(screen.queryByText('No items')).toBeNull();
    expect(loading).toBeGreaterThan(
      grid().querySelector('thead')!.getBoundingClientRect().height * 2,
    );

    rerender(<ItemTable qa="Blank" data={[]} columns={COLUMNS} />);

    await vi.waitFor(() => expect(line()).toBeNull());
    await nextFrame();

    expect(screen.getByText('No items')).toBeVisible();
    expect(frame().getBoundingClientRect().height).toBe(loading);
  });
});

describe('bulk checkboxes', () => {
  const box = (key?: string) =>
    grid().querySelector<HTMLElement>(
      key == null
        ? 'thead [data-element="SelectionBox"]'
        : `tbody tr[data-key="${key}"] [data-element="SelectionBox"]`,
    )!;
  const opacity = (element: HTMLElement) =>
    Number(getComputedStyle(element).opacity);

  async function mount(props: Partial<CubeItemTableProps<Row>>) {
    renderWithRoot(
      <>
        <div data-qa="Away">away</div>
        <ItemTable
          data={ROWS.slice(0, 5)}
          columns={COLUMNS}
          paginationMode="off"
          {...props}
        />
      </>,
    );

    await vi.waitFor(() => expect(box('r0')).toBeInTheDocument());
    await realInput.hover(screen.getByTestId('Away'));
  }

  const BULK = { bulkActions: [{ key: 'go', label: 'Go', onAction() {} }] };

  it('hides them at rest and shows a row’s on its hover', async () => {
    await mount(BULK);

    // Both fade out: the pointer an earlier test left can sit where the head
    // mounts, so the header's may start shown.
    await vi.waitFor(() => {
      expect(opacity(box('r0'))).toBe(0);
      expect(opacity(box())).toBe(0);
    });

    await realInput.hover(bodyCell('region'));

    await vi.waitFor(() => expect(opacity(box('r0'))).toBe(1));
    // Only the hovered row's: the rest of the column stays quiet.
    expect(opacity(box('r1'))).toBe(0);
    expect(opacity(box())).toBe(0);
  });

  it('shows the header’s while any header cell is hovered', async () => {
    await mount(BULK);

    // Another column's header, as a row's shows from any of its cells.
    await realInput.hover(headerCell('region'));

    await vi.waitFor(() => {
      expect(opacity(box())).toBe(1);
      expect(opacity(box('r0'))).toBe(0);
    });

    await realInput.hover(box().closest('th')!);

    expect(opacity(box())).toBe(1);
  });

  it('shows a row’s while it holds focus', async () => {
    await mount(BULK);

    act(() => box('r1').querySelector<HTMLInputElement>('input')!.focus());

    await vi.waitFor(() => expect(opacity(box('r1'))).toBe(1));
  });

  it('shows them all once a row is selected', async () => {
    await mount(BULK);

    await realInput.hover(bodyCell('region'));
    await vi.waitFor(() => expect(opacity(box('r0'))).toBe(1));
    await realInput.click(box('r0').querySelector('input')!);
    await realInput.hover(screen.getByTestId('Away'));

    // The next row to add is one click away, wherever the pointer is.
    await vi.waitFor(() => {
      for (const key of [undefined, 'r0', 'r1', 'r4'])
        expect(opacity(box(key))).toBe(1);
    });
  });

  it('keeps them in view in a table that only selects', async () => {
    await mount({ selectionMode: 'multiple' });

    expect(opacity(box('r0'))).toBe(1);
    expect(opacity(box())).toBe(1);
  });
});

describe('infinite scroll prefetch distance', () => {
  const TALL = Array.from({ length: 60 }, (_, i) => ({
    id: `t${i}`,
    name: `row-${String(i).padStart(3, '0')}`,
    region: 'us-east-1',
    queries: i,
  }));

  it('fires a screen before the end, not at it', async () => {
    const onLoadMore = vi.fn();

    renderWithRoot(
      <ItemTable
        hasMore
        data={TALL}
        columns={COLUMNS}
        paginationMode="infinite"
        height="300px"
        onLoadMore={onLoadMore}
      />,
    );

    await vi.waitFor(() => expect(grid()).toBeInTheDocument());

    const scroller = document.querySelector<HTMLElement>(
      '[data-element="Scroller"]',
    )!;

    await vi.waitFor(() =>
      expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight * 3),
    );

    // Not near the end yet: nothing should have been requested.
    expect(onLoadMore).not.toHaveBeenCalled();

    // Stop a full viewport short of the bottom. With a 200px margin this row
    // is still out of range; with a one-screen margin it is exactly in it.
    const short = scroller.scrollHeight - scroller.clientHeight * 2;

    scroller.scrollTop = short;

    await vi.waitFor(() => expect(onLoadMore).toHaveBeenCalled());

    // And the user still has a screen of rows left to read while it loads.
    expect(scroller.scrollTop + scroller.clientHeight).toBeLessThan(
      scroller.scrollHeight,
    );
  });

  it('honours an explicit loadMoreMargin', async () => {
    const onLoadMore = vi.fn();

    renderWithRoot(
      <ItemTable
        hasMore
        data={TALL}
        columns={COLUMNS}
        paginationMode="infinite"
        height="300px"
        loadMoreMargin={0}
        onLoadMore={onLoadMore}
      />,
    );

    await vi.waitFor(() => expect(grid()).toBeInTheDocument());

    const scroller = document.querySelector<HTMLElement>(
      '[data-element="Scroller"]',
    )!;

    await vi.waitFor(() =>
      expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight * 3),
    );

    scroller.scrollTop = scroller.scrollHeight - scroller.clientHeight * 2;

    // With no margin the sentinel has to be genuinely in view, so a screen
    // short of the end is not enough.
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(onLoadMore).not.toHaveBeenCalled();

    scroller.scrollTop = scroller.scrollHeight;

    await vi.waitFor(() => expect(onLoadMore).toHaveBeenCalled());
  });
});

describe('infinite scroll requests', () => {
  /** Lets a load end, and what it moved settle, several times over. */
  const settle = (ms = 400) => wait(ms);
  const scroller = () =>
    document.querySelector<HTMLElement>('[data-element="Scroller"]')!;
  const rowsNamed = (count: number, prefix = 'a'): Row[] =>
    Array.from({ length: count }, (_, i) => ({
      id: `${prefix}${i}`,
      name: `${prefix}-${i}`,
      region: 'us-east-1',
      queries: i,
    }));

  let setRows: (rows: Row[]) => void;
  let renderParent: () => void;

  /**
   * A table whose pages take 50ms and bring `pageSize` rows: with 0, every
   * page fails. `onLoadMore` is inline, so new on each render.
   */
  function Pages({
    onRequest,
    initial,
    pageSize = 0,
    ...props
  }: {
    onRequest: () => void;
    initial: number;
    pageSize?: number;
  } & Partial<CubeItemTableProps<Row>>) {
    const [rows, setState] = useState(() => rowsNamed(initial));
    const [isLoadingMore, setLoadingMore] = useState(false);
    const [, setCount] = useState(0);

    setRows = setState;
    renderParent = () => setCount((count) => count + 1);

    return (
      <ItemTable
        hasMore
        data={rows}
        columns={COLUMNS}
        paginationMode="infinite"
        height="300px"
        isLoadingMore={isLoadingMore}
        onLoadMore={() => {
          onRequest();
          setLoadingMore(true);
          setTimeout(() => {
            setLoadingMore(false);
            if (pageSize) setState((last) => rowsNamed(last.length + pageSize));
          }, 50);
        }}
        {...props}
      />
    );
  }

  it('asks for a failed page once, and again on a scroll towards the end', async () => {
    const onRequest = vi.fn();

    // Under two screens: its end is in range wherever it is scrolled.
    renderWithRoot(<Pages initial={12} onRequest={onRequest} />);
    await settle();
    expect(onRequest).toHaveBeenCalledTimes(1);

    await act(() => renderParent());
    await settle();
    expect(onRequest).toHaveBeenCalledTimes(1);

    scroller().scrollTop = scroller().scrollHeight;
    await settle();
    expect(onRequest).toHaveBeenCalledTimes(2);

    scroller().scrollTop -= 20;
    await settle();
    expect(onRequest).toHaveBeenCalledTimes(2);

    scroller().scrollTop += 20;
    await settle();
    expect(onRequest).toHaveBeenCalledTimes(3);
  });

  it.each([
    ['of one height', undefined],
    // Taller than estimated: the rows that come in from above as the
    // placeholders go are measured, and that moves the scroll position too.
    ['taller than estimated', () => <div style={{ height: 90 }} />],
  ])(
    'does not take placeholders that go for a scroll, with rows %s',
    async (_, render) => {
      const onRequest = vi.fn();

      renderWithRoot(
        <Pages
          initial={80}
          columns={[{ key: 'name', title: 'Name', render }]}
          onRequest={onRequest}
        />,
      );
      await settle();
      expect(onRequest).not.toHaveBeenCalled();

      scroller().scrollTop = scroller().scrollHeight;
      await vi.waitFor(() =>
        expect(grid().querySelector('tr[data-placeholder]')).not.toBeNull(),
      );
      // Into the placeholders, which then go from under the user.
      scroller().scrollTop = scroller().scrollHeight;
      await settle(1000);

      expect(onRequest).toHaveBeenCalledTimes(1);
    },
  );

  it('asks for page after page until they fill the table', async () => {
    const onRequest = vi.fn();

    renderWithRoot(<Pages initial={2} pageSize={5} onRequest={onRequest} />);
    await settle(1000);

    // 300px and a screen more take 15 rows or so, 5 at a time.
    expect(onRequest).toHaveBeenCalledTimes(3);
  });

  it('asks again when as many other rows come in', async () => {
    const onRequest = vi.fn();

    renderWithRoot(<Pages initial={12} onRequest={onRequest} />);
    await settle();
    expect(onRequest).toHaveBeenCalledTimes(1);

    await act(() => setRows(rowsNamed(12, 'b')));
    await settle();
    expect(onRequest).toHaveBeenCalledTimes(2);
  });
});

describe('treegrid focus and virtualization', () => {
  interface TreeRow {
    id: string;
    name: string;
    children?: TreeRow[];
  }

  const treeColumns: CubeItemTableColumn<TreeRow>[] = [
    { key: 'name', title: 'Name', isRowHeader: true },
  ];
  const treeData: TreeRow[] = Array.from({ length: 60 }, (_, index) => ({
    id: `root-${index}`,
    name: `Root ${index}`,
    children:
      index === 0
        ? [
            {
              id: 'branch',
              name: 'Branch',
              children: [{ id: 'leaf', name: 'Leaf' }],
            },
          ]
        : undefined,
  }));

  const treegrid = () => screen.getByRole('treegrid');
  const treeRow = (key: string) =>
    treegrid().querySelector<HTMLTableRowElement>(`tr[data-key="${key}"]`)!;

  it('moves real focus through three visible levels', async () => {
    renderWithRoot(
      <ItemTable
        data={treeData.slice(0, 2)}
        columns={treeColumns}
        getRowChildren={(row) => row.children}
      />,
    );

    treeRow('root-0').focus();

    // Expand root, enter branch, expand branch, enter leaf. Each press reads
    // the tree the previous one committed, as real input always does. That
    // needs one act per key: React batches updates until the act scope
    // ends, so a shared scope would show all four keys a collapsed root.
    for (let press = 0; press < 4; press++) {
      await act(() => realInput.keyboard('{ArrowRight}'));
    }

    await vi.waitFor(() => expect(treeRow('leaf')).toHaveFocus());
  });

  it('adds expanded children to a virtualized visible window', async () => {
    renderWithRoot(
      <ItemTable
        data={treeData}
        columns={treeColumns}
        getRowChildren={(row) => row.children}
        height="260px"
        isVirtualized
        overscan={2}
        paginationMode="off"
      />,
    );

    await vi.waitFor(() => expect(treeRow('root-0')).toBeInTheDocument());
    treeRow('root-0').focus();
    await act(() => realInput.keyboard('{ArrowRight}'));

    await vi.waitFor(() => expect(treeRow('branch')).toBeInTheDocument());
    expect(treegrid()).toHaveAttribute('aria-rowcount', '62');
    expect(
      treegrid().querySelectorAll('tbody tr[data-element="Row"]').length,
    ).toBeLessThan(61);
  });

  it('moves rapid arrow focus across virtualized windows', async () => {
    renderWithRoot(
      <ItemTable
        data={treeData}
        columns={treeColumns}
        getRowChildren={(row) => row.children}
        height="140px"
        isVirtualized
        overscan={0}
        paginationMode="off"
      />,
    );

    await vi.waitFor(() => expect(treeRow('root-0')).toBeInTheDocument());
    treeRow('root-0').focus();

    // Do not yield between presses. Once the next row is outside the mounted
    // window, the old DOM row still receives keys while logical focus advances.
    await act(() => {
      for (let index = 0; index < 12; index++) {
        document.activeElement?.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
        );
      }
    });

    await vi.waitFor(() => expect(treeRow('root-12')).toHaveFocus());

    expect(
      document.querySelector<HTMLElement>('[data-element="Scroller"]')!
        .scrollTop,
    ).toBeGreaterThan(0);
  });

  it('does not restore pending virtual focus after focus leaves the treegrid', async () => {
    renderWithRoot(
      <>
        <ItemTable
          data={treeData}
          columns={treeColumns}
          getRowChildren={(row) => row.children}
          height="140px"
          isVirtualized
          overscan={0}
          paginationMode="off"
        />
        <button type="button">Outside control</button>
      </>,
    );

    await vi.waitFor(() => expect(treeRow('root-0')).toBeInTheDocument());
    treeRow('root-0').focus();

    await act(() => {
      for (let index = 0; index < 12; index++) {
        document.activeElement?.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
        );
      }
      screen.getByRole('button', { name: 'Outside control' }).focus();
    });

    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(
      screen.getByRole('button', { name: 'Outside control' }),
    ).toHaveFocus();
  });

  it('does not apply an unhandled pending key to the stale DOM row', async () => {
    const onExpand = vi.fn();
    const branchesBeforeTarget: TreeRow[] = Array.from(
      { length: 20 },
      (_, index) => ({
        id: `pending-${index}`,
        name: `Pending ${index}`,
        children:
          index < 12
            ? [{ id: `pending-child-${index}`, name: `Child ${index}` }]
            : undefined,
      }),
    );

    renderWithRoot(
      <ItemTable
        data={branchesBeforeTarget}
        columns={treeColumns}
        getRowChildren={(row) => row.children}
        height="140px"
        isVirtualized
        overscan={0}
        paginationMode="off"
        onExpand={onExpand}
      />,
    );

    await vi.waitFor(() => expect(treeRow('pending-0')).toBeInTheDocument());
    treeRow('pending-0').focus();

    await act(() => {
      for (let index = 0; index < 12; index++) {
        document.activeElement?.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
        );
      }

      // pending-12 is a leaf, so this has no logical tree action. The mounted
      // stale row is a branch and must not receive the key as a fallback.
      document.activeElement?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
      );
    });

    await vi.waitFor(() => expect(treeRow('pending-12')).toHaveFocus());
    expect(onExpand).not.toHaveBeenCalled();
  });

  it.each([true, false])(
    'keeps a row the arrows reach clear of the sticky header, one row per press (virtualized: %s)',
    async (isVirtualized) => {
      renderWithRoot(
        <ItemTable
          data={treeData}
          columns={treeColumns}
          getRowChildren={(row) => row.children}
          height="260px"
          isVirtualized={isVirtualized}
          paginationMode="off"
        />,
      );

      await vi.waitFor(() => expect(treeRow('root-0')).toBeInTheDocument());

      const scroller = treegrid().parentElement!;
      const head = () =>
        treegrid().querySelector('thead')!.getBoundingClientRect();
      const bottom = () =>
        scroller.getBoundingClientRect().top +
        scroller.clientTop +
        scroller.clientHeight;
      const rows = () =>
        Array.from(
          treegrid().querySelectorAll<HTMLElement>(
            'tbody tr[data-element="Row"][data-key]',
          ),
        );
      // Each press scrolls at most the row it moves to: never the browser's
      // centring of a row below the edge.
      const press = async (key: string) => {
        const from = document.activeElement;
        const scrolledFrom = scroller.scrollTop;

        await act(() => realInput.keyboard(key));
        await vi.waitFor(() => expect(document.activeElement).not.toBe(from));
        await act(nextFrame);
        await act(nextFrame);

        const bounds = document.activeElement!.getBoundingClientRect();

        expect(bounds.top).toBeGreaterThanOrEqual(head().bottom - 1);
        expect(bounds.bottom).toBeLessThanOrEqual(bottom() + 1);
        expect(Math.abs(scroller.scrollTop - scrolledFrom)).toBeLessThanOrEqual(
          bounds.height + 1,
        );
      };

      await act(() => {
        scroller.scrollTop = 600;
      });
      await act(nextFrame);
      await act(nextFrame);

      // Up from the first row below the header, whose previous row is under
      // it.
      const first = rows().find(
        (element) => element.getBoundingClientRect().top >= head().bottom - 0.5,
      )!;

      await act(() => first.focus({ preventScroll: true }));
      for (let step = 0; step < 3; step++) await press('{ArrowUp}');

      // Down from the last row above the scroller's bottom edge, past it more
      // than once.
      const last = rows()
        .reverse()
        .find(
          (element) => element.getBoundingClientRect().bottom <= bottom() + 0.5,
        )!;

      await act(() => last.focus({ preventScroll: true }));
      for (let step = 0; step < 5; step++) await press('{ArrowDown}');
    },
  );
});

describe('virtualized row identity', () => {
  it('keeps scrolling work proportional to the mounted window and refreshes changed data', async () => {
    const rows = Array.from({ length: 2_000 }, (_, index) => ({
      id: `row-${index}`,
      name: `Row ${index}`,
    }));
    const getRowKey = vi.fn((row: (typeof rows)[number]) => row.id);
    const columns = [{ key: 'name', title: 'Name' }];
    const table = (data: typeof rows) => (
      <ItemTable
        data={data}
        columns={columns}
        getRowKey={getRowKey}
        paginationMode="off"
        isVirtualized
        isRowMoveAnimated={false}
        rowHeight={40}
        height="300px"
      />
    );
    const { rerender } = renderWithRoot(table(rows));
    await vi.waitFor(() =>
      expect(grid().querySelector('tbody tr[data-key="row-0"]')).not.toBeNull(),
    );
    await nextFrame();
    await nextFrame();
    getRowKey.mockClear();

    const scroller = grid().parentElement!;
    scroller.scrollTop = 1_200;
    await vi.waitFor(() =>
      expect(
        grid().querySelector('tbody tr[data-key="row-35"]'),
      ).not.toBeNull(),
    );
    await nextFrame();
    await nextFrame();

    // Mounted rows need keys, but a scroll must not invalidate all 2,000 entries.
    expect(getRowKey.mock.calls.length).toBeLessThan(rows.length);

    const reversed = rows.toReversed();
    rerender(table(reversed));
    scroller.scrollTop = 0;
    await vi.waitFor(() =>
      expect(
        grid().querySelector('tbody tr[data-key="row-1999"]')?.textContent,
      ).toBe('Row 1999'),
    );
    rerender(table([{ id: 'replacement', name: 'Replacement' }]));
    await vi.waitFor(() =>
      expect(
        grid().querySelector('tbody tr[data-key="replacement"]')?.textContent,
      ).toBe('Replacement'),
    );
    expect(
      grid().querySelectorAll('tbody tr[data-element="Row"]'),
    ).toHaveLength(1);
    rerender(table([{ id: 'replacement', name: 'Updated' }]));
    await vi.waitFor(() =>
      expect(
        grid().querySelector('tbody tr[data-key="replacement"]')?.textContent,
      ).toBe('Updated'),
    );
  });
});

describe('default cell tooltip appearance', () => {
  it.each(['table', 'column', 'cellProps', 'selection'] as const)(
    'refreshes overflow when %s typography changes inside a fixed-size label',
    async (scope) => {
      const data = [{ id: 'a', name: '12345678' }];
      const columns = [
        {
          key: 'name',
          title: 'Name',
          width: 112,
          minWidth: 112,
          maxWidth: 112,
        },
      ];
      const appearance = (letterSpacing: string) => ({
        fontFamily: 'monospace',
        fontSize: '10px',
        lineHeight: '20px',
        letterSpacing,
      });
      const selectionColumns = [
        {
          ...columns[0],
          cellStyles: ({ isSelected }: { isSelected: boolean }) =>
            appearance(isSelected ? '20px' : '4px'),
        },
      ];
      const table = (letterSpacing: string) => (
        <ItemTable
          data={data}
          columns={
            scope === 'table'
              ? columns
              : scope === 'selection'
                ? selectionColumns
                : [
                    {
                      ...columns[0],
                      ...(scope === 'column'
                        ? { cellStyles: appearance(letterSpacing) }
                        : {
                            cellProps: () => ({
                              style: appearance(letterSpacing),
                            }),
                          }),
                    },
                  ]
          }
          selectionMode={scope === 'selection' ? 'single' : undefined}
          selectedKeys={
            scope === 'selection'
              ? letterSpacing === '20px'
                ? ['a']
                : []
              : undefined
          }
          paginationMode="off"
          isRowMoveAnimated={false}
          width="112px"
          height="160px"
          cellStyles={scope === 'table' ? appearance(letterSpacing) : undefined}
        />
      );
      const { rerender } = renderWithRoot(table('4px'));
      const label = () =>
        bodyCell('name').querySelector<HTMLElement>('[data-qa="TextItem"]')!;
      await vi.waitFor(() => expect(label().clientWidth).toBe(80));
      await nextFrame();
      await nextFrame();
      const initialBox = label().getBoundingClientRect();
      expect(label().scrollWidth).toBe(label().clientWidth);

      rerender(table('20px'));
      await vi.waitFor(() =>
        expect(label().scrollWidth).toBeGreaterThan(label().clientWidth),
      );
      expect(label().getBoundingClientRect().width).toBe(initialBox.width);
      expect(label().getBoundingClientRect().height).toBe(initialBox.height);
      await realInput.hover(headerCell('name'));
      await realInput.hover(label());
      await vi.waitFor(
        () => expect(screen.getByRole('tooltip')).toHaveTextContent('12345678'),
        { timeout: 3_000 },
      );

      await realInput.hover(headerCell('name'));
      rerender(table('4px'));
      await nextFrame();
      await nextFrame();
      await vi.waitFor(() =>
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument(),
      );
      await realInput.hover(label());
      await new Promise((resolve) => setTimeout(resolve, 1_000));
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    },
  );
});

describe('virtualized row estimates', () => {
  it('sizes a spacer row exactly as the rows it stands in for', async () => {
    const data = Array.from({ length: 2_000 }, (_, index) => ({
      id: String(index),
      name: `Row ${index}`,
    }));

    renderWithRoot(
      <ItemTable
        data={data}
        columns={[{ key: 'name', title: 'Name' }]}
        getRowKey={(row) => row.id}
        rowHeight={40}
        overscan={2}
        paginationMode="off"
        isVirtualized
        isRowMoveAnimated={false}
        height="300px"
        width="500px"
      />,
    );
    await vi.waitFor(() =>
      expect(grid().querySelector('tr[data-key="0"]')).not.toBeNull(),
    );

    const scroller = grid().parentElement!;

    scroller.scrollTop = 4_000;
    await vi.waitFor(() =>
      expect(grid().querySelector('tr[data-key="0"]')).toBeNull(),
    );
    await nextFrame();
    await nextFrame();

    const spacers = grid().querySelectorAll<HTMLElement>(
      'tr[data-spacer] > td',
    );

    expect(spacers).toHaveLength(2);
    for (const spacer of spacers) {
      expect(spacer.getBoundingClientRect().height).toBe(
        parseFloat(spacer.style.height),
      );
    }

    // So the first mounted row starts exactly at its virtual offset.
    const first = grid().querySelector<HTMLElement>(
      'tbody tr[data-element="Row"][data-key]',
    )!;
    const body = grid().querySelector('tbody')!;

    expect(
      first.getBoundingClientRect().top - body.getBoundingClientRect().top,
    ).toBe(parseFloat(spacers[0].style.height));
  });

  it('refreshes offscreen estimates when the configured height changes', async () => {
    const data = Array.from({ length: 2_000 }, (_, index) => ({
      id: String(index),
      name: `Row ${index}`,
    }));
    const columns = [{ key: 'name', title: 'Name' }];
    const getRowKey = (row: (typeof data)[number]) => row.id;
    const getRowProps = ({ row }: { row: (typeof data)[number] }) =>
      Number(row.id) < 100 ? { height: 200 } : undefined;
    const table = (rowHeight: number) => (
      <ItemTable
        data={data}
        columns={columns}
        getRowKey={getRowKey}
        getRowProps={getRowProps}
        rowHeight={rowHeight}
        headerHeight={40}
        paginationMode="off"
        isVirtualized
        isRowMoveAnimated={false}
        height="300px"
        width="500px"
      />
    );
    const { rerender } = renderWithRoot(table(40));
    await vi.waitFor(() =>
      expect(grid().querySelector('tr[data-key="0"]')).not.toBeNull(),
    );
    await nextFrame();
    await nextFrame();
    const scroller = grid().parentElement!;
    const heightBefore = scroller.scrollHeight;
    const row = grid().querySelector<HTMLElement>('tr[data-key="0"]')!;
    const contentStart =
      row.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    expect(row.getBoundingClientRect().height).toBe(200);

    rerender(table(80));
    await vi.waitFor(() =>
      expect(scroller.scrollHeight - heightBefore).toBeGreaterThan(70_000),
    );
    expect(row.getBoundingClientRect().height).toBe(200);
    scroller.scrollTop = 1_800;
    await nextFrame();
    await nextFrame();
    const retained = grid().querySelector<HTMLElement>('tr[data-key="2"]')!;
    await vi.waitFor(() =>
      expect(
        Math.abs(
          retained.getBoundingClientRect().top -
            scroller.getBoundingClientRect().top +
            scroller.scrollTop -
            (contentStart + 400),
        ),
      ).toBeLessThanOrEqual(1),
    );
  });
});

it.each(['before', 'after'] as const)(
  'refreshes a retained cell when a font is registered %s loading',
  async (registration) => {
    const fonts = document.fonts as FontFaceSet & Set<FontFace>;
    const font = new FontFace(
      'ItemTableLateFont',
      'local("Arial"), local("Liberation Sans")',
    );
    const data = Array.from({ length: 1_000 }, (_, index) => ({
      id: String(index),
      name: 'WWWWWWWW',
    }));
    const columns = [
      { key: 'name', title: 'Name', width: 112, minWidth: 112, maxWidth: 112 },
    ];
    try {
      renderWithRoot(
        <ItemTable
          data={data}
          columns={columns}
          paginationMode="off"
          isVirtualized
          isRowMoveAnimated={false}
          rowHeight={40}
          width="112px"
          height="160px"
          cellStyles={{
            fontFamily: 'ItemTableLateFont, monospace',
            fontSize: '10px',
            lineHeight: '20px',
            letterSpacing: '4px',
          }}
        />,
      );
      const cell = () =>
        grid().querySelector<HTMLElement>(
          'tr[data-key="0"] [data-qa="TextItem"]',
        )!;
      await vi.waitFor(() => expect(cell().clientWidth).toBe(80));
      await nextFrame();
      await nextFrame();
      expect(cell().scrollWidth).toBe(80);
      const initialBox = cell().getBoundingClientRect();
      if (registration === 'before') {
        fonts.add(font);
        await fonts.load('10px ItemTableLateFont', 'WWWWWWWW');
      } else {
        await font.load();
        fonts.add(font);
      }
      await vi.waitFor(() => expect(cell().scrollWidth).toBeGreaterThan(80));
      expect(cell().getBoundingClientRect().width).toBe(initialBox.width);
      expect(cell().getBoundingClientRect().height).toBe(initialBox.height);

      if (registration === 'after') {
        const scroller = grid().parentElement!;
        scroller.scrollTop = 40;
        await nextFrame();
        await nextFrame();
        scroller.scrollTop = 0;
        await nextFrame();
        await nextFrame();
      }
      await realInput.hover(headerCell('name'));
      await realInput.hover(cell());
      await vi.waitFor(
        () => expect(screen.getByRole('tooltip')).toHaveTextContent('WWWWWWWW'),
        { timeout: 3_000 },
      );
    } finally {
      fonts.delete(font);
    }
  },
);

it.each(['scroll', 'commit'] as const)(
  'refreshes unchanged-count font replacements after a %s',
  async (update) => {
    const fonts = document.fonts as FontFaceSet & Set<FontFace>;
    const placeholder = new FontFace(
      'ItemTablePlaceholderFont',
      'local("Arial"), local("Liberation Sans")',
    );
    const font = new FontFace(
      'ItemTableReplacementFont',
      'local("Arial"), local("Liberation Sans")',
    );
    const data = Array.from({ length: 1_000 }, (_, index) => ({
      id: String(index),
      name: 'WWWWWWWW',
    }));
    const columns = [
      { key: 'name', title: 'Name', width: 112, minWidth: 112, maxWidth: 112 },
    ];
    const table = (animated: boolean) => (
      <ItemTable
        data={data}
        columns={columns}
        paginationMode="off"
        isVirtualized
        isRowMoveAnimated={animated}
        rowHeight={40}
        width="112px"
        height="160px"
        cellStyles={{
          fontFamily: 'ItemTableReplacementFont, monospace',
          fontSize: '10px',
          lineHeight: '20px',
          letterSpacing: '4px',
        }}
      />
    );
    try {
      await placeholder.load();
      fonts.add(placeholder);
      const { rerender } = renderWithRoot(table(false));
      const cell = () =>
        grid().querySelector<HTMLElement>(
          'tr[data-key="0"] [data-qa="TextItem"]',
        )!;
      await vi.waitFor(() => expect(cell().clientWidth).toBe(80));
      await nextFrame();
      await nextFrame();
      expect(cell().scrollWidth).toBe(80);
      const initialBox = cell().getBoundingClientRect();
      await font.load();
      const count = fonts.size;
      fonts.delete(placeholder);
      fonts.add(font);
      expect(fonts.size).toBe(count);
      await vi.waitFor(() => expect(cell().scrollWidth).toBeGreaterThan(80));
      expect(cell().getBoundingClientRect().width).toBe(initialBox.width);
      expect(cell().getBoundingClientRect().height).toBe(initialBox.height);

      if (update === 'scroll') {
        const scroller = grid().parentElement!;
        scroller.scrollTop = 40;
        await nextFrame();
        await nextFrame();
        scroller.scrollTop = 0;
        await new Promise((resolve) => setTimeout(resolve, 200));
      } else {
        rerender(table(true));
        await nextFrame();
        await nextFrame();
      }
      await realInput.hover(headerCell('name'));
      await realInput.hover(cell());
      await vi.waitFor(
        () => expect(screen.getByRole('tooltip')).toHaveTextContent('WWWWWWWW'),
        { timeout: 3_000 },
      );
    } finally {
      fonts.delete(font);
      fonts.delete(placeholder);
    }
  },
);

describe('default header appearance', () => {
  it.each(['ancestor', 'header styles'] as const)(
    'refreshes retained header overflow after %s typography changes',
    async (scope) => {
      const data = [{ id: 'a', name: 'Value', region: 'Other' }];
      const labelStyles = {
        display: 'block',
        width: '80px',
        height: '20px',
        fontFamily: 'monospace',
        fontSize: '$header-test-font',
        lineHeight: '20px',
      };
      const columns = [
        {
          key: 'name',
          title: 'WWWWWWWW',
          width: 120,
          header: { styles: { Label: labelStyles } },
        },
        { key: 'region', title: 'Elsewhere', width: 120 },
      ];
      const table = (fontSize: string) => (
        <div style={{ '--header-test-font': fontSize } as CSSProperties}>
          <ItemTable
            data={data}
            columns={
              scope === 'ancestor'
                ? columns
                : [
                    {
                      ...columns[0],
                      header: {
                        styles: { Label: { ...labelStyles, fontSize } },
                      },
                    },
                    columns[1],
                  ]
            }
            paginationMode="off"
            isRowMoveAnimated={false}
            width="240px"
            height="160px"
          />
        </div>
      );
      const { rerender } = renderWithRoot(table('6px'));
      const label = () =>
        headerCell('name').querySelector<HTMLElement>(
          '[data-element="Label"]',
        )!;
      await vi.waitFor(() => expect(label().clientWidth).toBe(80));
      const original = label();
      const box = original.getBoundingClientRect();
      expect(original.scrollWidth).toBe(original.clientWidth);

      rerender(table('30px'));
      await vi.waitFor(() =>
        expect(label().scrollWidth).toBeGreaterThan(label().clientWidth),
      );
      expect(label().getBoundingClientRect().width).toBe(box.width);
      expect(label().getBoundingClientRect().height).toBe(box.height);
      await realInput.hover(bodyCell('region'));
      await realInput.hover(label());
      await vi.waitFor(
        () => expect(screen.getByRole('tooltip')).toHaveTextContent('WWWWWWWW'),
        { timeout: 3_000 },
      );

      await realInput.hover(bodyCell('region'));
      rerender(table('6px'));
      await vi.waitFor(() =>
        expect(label().scrollWidth).toBe(label().clientWidth),
      );
      await vi.waitFor(() =>
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument(),
      );
      await realInput.hover(label());
      await new Promise((resolve) => setTimeout(resolve, 500));
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    },
  );
});
