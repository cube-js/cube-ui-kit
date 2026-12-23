import { setInteractionModality } from '@react-aria/interactions';
import { cdp, userEvent as realInput } from 'vitest/browser';

import { act, render, renderWithRoot, screen, within } from '../../test';
import { Menu } from '../Menu/Menu';
import { Root } from '../Root/Root';

import { ItemTable } from './ItemTable';

import type { CubeItemTableColumn, CubeItemTableProps } from './types';

interface Row {
  id: string;
  name: string;
  description: string;
}

const ROWS: Row[] = Array.from({ length: 60 }, (_, index) => ({
  id: `r${index}`,
  name: `Record ${index}`,
  description: `Description ${index}`,
}));
const COLUMNS: CubeItemTableColumn<Row>[] = [
  { key: 'name', title: 'Name', isRowHeader: true, width: 180 },
  { key: 'description', title: 'Description', width: 200 },
];
const LONG_TEXT =
  'A complete description that is much too long to fit inside this narrow table cell';
const grid = () => screen.queryByRole('grid') ?? screen.getByRole('treegrid');
const row = (key: string) =>
  grid().querySelector<HTMLTableRowElement>(
    `tbody tr[data-element="Row"][data-key="${key}"]`,
  )!;
const cell = (key: string, column: string) =>
  row(key).querySelector<HTMLElement>(`[data-key="${column}"]`)!;
const label = (key: string, column: string) =>
  cell(key, column).querySelector<HTMLElement>('[data-qa="TextItem"]')!;

async function key(input: string) {
  await act(() => realInput.keyboard(input));
}

async function click(element: Element) {
  await act(() => realInput.click(element));
}

async function hover(element: Element) {
  await act(() => realInput.hover(element));
}

async function enterTable() {
  await act(() => screen.getByRole('button', { name: 'Before' }).focus());
  await key('{Tab}');
  await vi.waitFor(() => expect(row('r0')).toHaveFocus());
}

/** CDP coordinates include Vitest's iframe and its possible scale. */
function nativePosition(x: number, y: number) {
  const frame = window.frameElement as HTMLElement | null;
  const bounds = frame?.getBoundingClientRect();
  return {
    x:
      (bounds?.left ?? 0) +
      (x + (frame?.clientLeft ?? 0)) *
        (bounds && frame ? bounds.width / frame.offsetWidth : 1),
    y:
      (bounds?.top ?? 0) +
      (y + (frame?.clientTop ?? 0)) *
        (bounds && frame ? bounds.height / frame.offsetHeight : 1),
  };
}

async function pressAt(
  x: number,
  y: number,
  button: 'left' | 'middle' = 'left',
  modifiers = 0,
) {
  const position = nativePosition(x, y);
  await act(async () => {
    await cdp().send('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      button,
      buttons: button === 'left' ? 1 : 4,
      clickCount: 1,
      modifiers,
      ...position,
    });
    await cdp().send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      button,
      buttons: 0,
      clickCount: 1,
      modifiers,
      ...position,
    });
  });
}

async function wheelOver(element: HTMLElement, deltaY: number) {
  const bounds = element.getBoundingClientRect();
  const position = nativePosition(
    bounds.left + bounds.width / 2,
    bounds.top + bounds.height / 2,
  );
  await act(async () => {
    await cdp().send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      ...position,
    });
    await cdp().send('Input.dispatchMouseEvent', {
      type: 'mouseWheel',
      deltaX: 0,
      deltaY,
      ...position,
    });
  });
}

describe('ItemTable row focus appearance', () => {
  it.each([
    ['light', false],
    ['dark', false],
    ['light', true],
    ['dark', true],
  ] as const)(
    'marks a focused row with its fill and the ring in %s with selected=%s',
    async (scheme, selected) => {
      const root = document.documentElement;
      const previousScheme = root.dataset.scheme;
      root.dataset.scheme = scheme;
      try {
        renderWithRoot(
          <>
            <button type="button">Before</button>
            <ItemTable
              data={ROWS.slice(0, 3)}
              columns={[
                ...COLUMNS,
                {
                  key: 'edit',
                  title: 'Edit',
                  render: () => <button type="button">Edit record</button>,
                },
              ]}
              selectionMode={selected ? 'multiple' : undefined}
              selectedKeys={selected ? ['r0', 'r1'] : undefined}
              onRowAction={() => {}}
              paginationMode="off"
              isRowMoveAnimated={false}
            />
          </>,
        );
        await hover(screen.getByRole('button', { name: 'Before' }));
        // A row can mount under the pointer an earlier test left behind:
        // read the rest colors once its hover fill has faded out.
        await vi.waitFor(() =>
          expect(document.getAnimations()).toHaveLength(0),
        );
        const paint = (key: string) =>
          getComputedStyle(cell(key, 'name')).backgroundColor;
        const rest = [paint('r0'), paint('r1')];
        const ring = (key: string) =>
          getComputedStyle(row(key), '::after').outlineWidth;
        // Prime the native keyboard modality, including the selectable table
        // whose header checkbox takes the first Tab stop.
        await key('{Tab}');
        await act(() => row('r0').focus());
        expect(row('r0').matches(':focus-visible')).toBe(true);
        // The ring is a layer inside the row: an outline on the `<tr>`
        // itself paints over its neighbours.
        expect.soft(getComputedStyle(row('r0')).outlineStyle).toBe('none');
        expect(ring('r0')).not.toBe('0px');
        await vi.waitFor(() => expect(paint('r0')).not.toBe(rest[0]));
        await key('{ArrowDown}');
        expect(row('r1')).toHaveFocus();
        expect(row('r1').matches(':focus-visible')).toBe(true);
        expect(ring('r0')).toBe('0px');
        expect(ring('r1')).not.toBe('0px');
        await vi.waitFor(() => expect(paint('r0')).toBe(rest[0]));
        await vi.waitFor(() => expect(paint('r1')).not.toBe(rest[1]));
        await key('{Tab}');
        expect(row('r1').contains(document.activeElement)).toBe(true);
        expect(row('r1').matches(':focus-visible')).toBe(false);
        expect(ring('r1')).toBe('0px');
        await vi.waitFor(() => expect(paint('r1')).toBe(rest[1]));
      } finally {
        if (previousScheme == null) delete root.dataset.scheme;
        else root.dataset.scheme = previousScheme;
      }
    },
  );

  it('keeps elevated linked text below the pinned cells while scrolling', async () => {
    renderWithRoot(
      <ItemTable
        data={ROWS.slice(0, 3).map((record) => ({
          ...record,
          description: LONG_TEXT.repeat(4),
        }))}
        columns={[
          { ...COLUMNS[0], pin: 'start' },
          { ...COLUMNS[1], width: 800 },
          {
            key: 'edit',
            title: 'Edit',
            width: 80,
            pin: 'end',
            render: () => <button type="button">Edit record</button>,
          },
        ]}
        rowLink={(record) => `/records/${record.id}`}
        width="360px"
        paginationMode="off"
        isAutoHeight
        isRowMoveAnimated={false}
      />,
    );
    const scroller = grid().parentElement!;
    await act(() => {
      scroller.scrollLeft = 260;
      scroller.dispatchEvent(new Event('scroll'));
    });
    await vi.waitFor(() => {
      expect(scroller.scrollLeft).toBeGreaterThan(200);
      for (const column of ['name', 'edit']) {
        const bounds = cell('r0', column).getBoundingClientRect();
        const hit = document.elementFromPoint(
          bounds.right - 8,
          bounds.top + bounds.height / 2,
        );
        expect(hit?.closest('[data-element="Cell"]')).toBe(cell('r0', column));
      }
    });
  });
});

describe('ItemTable flat row keyboard interaction', () => {
  it.each(['link', 'action'] as const)(
    'enters a plain %s table with Tab, moves rows and activates once',
    async (kind) => {
      const navigate = vi.fn();
      const onRowAction = vi.fn();
      render(
        <Root navigation={{ useHref: String, useNavigate: () => navigate }}>
          <button type="button">Before</button>
          <ItemTable
            data={ROWS.slice(0, 3)}
            columns={COLUMNS}
            rowLink={
              kind === 'link' ? (record) => `/records/${record.id}` : undefined
            }
            onRowAction={kind === 'action' ? onRowAction : undefined}
            paginationMode="off"
            isRowMoveAnimated={false}
          />
          <button type="button">After</button>
        </Root>,
      );
      await enterTable();
      await key('{ArrowDown}');
      expect(row('r1')).toHaveFocus();
      await key('{Enter}');
      if (kind === 'link') {
        expect(navigate).toHaveBeenCalledTimes(1);
        expect(navigate.mock.calls[0][0]).toBe('/records/r1');
      } else {
        expect(onRowAction).toHaveBeenCalledExactlyOnceWith(ROWS[1], 'r1');
      }
      await key('{Tab}');
      expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
      await key('{Shift>}{Tab}{/Shift}');
      expect(row('r1')).toHaveFocus();
    },
  );

  it.each([false, true])(
    'scrolls one row per arrow press past the header and the bottom edge (virtualized: %s)',
    async (isVirtualized) => {
      renderWithRoot(
        <ItemTable
          data={ROWS}
          columns={COLUMNS}
          onRowAction={() => {}}
          height="260px"
          isVirtualized={isVirtualized}
          paginationMode="off"
          isRowMoveAnimated={false}
        />,
      );
      await vi.waitFor(() => expect(row('r0')).toBeInTheDocument());

      const scroller = grid().parentElement!;
      const head = () => grid().querySelector('thead')!.getBoundingClientRect();
      const bottom = () =>
        scroller.getBoundingClientRect().top +
        scroller.clientTop +
        scroller.clientHeight;
      const rows = () =>
        Array.from(
          grid().querySelectorAll<HTMLElement>(
            'tbody tr[data-element="Row"][data-key]',
          ),
        );
      // Each press scrolls at most the row it moves to, and leaves it clear
      // of the sticky header and the bottom edge.
      const press = async (input: string) => {
        const from = document.activeElement;
        const scrolledFrom = scroller.scrollTop;

        await key(input);
        await vi.waitFor(() => expect(document.activeElement).not.toBe(from));
        await act(
          () => new Promise((resolve) => requestAnimationFrame(resolve)),
        );

        const bounds = document.activeElement!.getBoundingClientRect();

        expect(bounds.top).toBeGreaterThanOrEqual(head().bottom - 1);
        expect(bounds.bottom).toBeLessThanOrEqual(bottom() + 1);
        expect(Math.abs(scroller.scrollTop - scrolledFrom)).toBeLessThanOrEqual(
          bounds.height + 1,
        );
      };

      // Down from the last row above the bottom edge, past it more than once.
      const last = rows()
        .reverse()
        .find(
          (element) => element.getBoundingClientRect().bottom <= bottom() + 0.5,
        )!;

      await act(() => last.focus({ preventScroll: true }));
      for (let step = 0; step < 5; step++) await press('{ArrowDown}');

      await act(() => {
        scroller.scrollTop = 600;
      });
      await act(() => new Promise((resolve) => requestAnimationFrame(resolve)));

      // Up from the first row below the header, whose previous row is under
      // it.
      const first = rows().find(
        (element) => element.getBoundingClientRect().top >= head().bottom - 0.5,
      )!;

      await act(() => first.focus({ preventScroll: true }));
      for (let step = 0; step < 3; step++) await press('{ArrowUp}');
    },
  );

  it('keeps a row taller than the room under the header at the header', async () => {
    renderWithRoot(
      <>
        <button type="button">Before</button>
        <ItemTable
          data={ROWS.slice(0, 10)}
          columns={COLUMNS}
          rowHeight={180}
          height="200px"
          onRowAction={() => {}}
          paginationMode="off"
        />
      </>,
    );

    await enterTable();
    await key('{ArrowDown}');
    expect(row('r1')).toHaveFocus();

    // Its top, where its text begins, stays out from under the sticky header;
    // its bottom runs past the scroller's.
    const head = screen.getByRole('grid').querySelector('thead')!;

    expect(row('r1').getBoundingClientRect().top).toBeCloseTo(
      head.getBoundingClientRect().bottom,
      0,
    );
  });

  it('scrolls the container around a table without a height, one row per press', async () => {
    renderWithRoot(
      <>
        <button type="button">Before</button>
        <div data-qa="Container" style={{ height: 300, overflow: 'auto' }}>
          <ItemTable
            data={ROWS.slice(0, 30)}
            columns={COLUMNS}
            onRowAction={() => {}}
            paginationMode="off"
          />
        </div>
      </>,
    );
    const container = screen.getByTestId('Container');

    /** The focused row is inside the container, which scrolled one row at most. */
    function expectInContainer(key: string, previousScroll: number) {
      const bounds = row(key).getBoundingClientRect();
      const port = container.getBoundingClientRect();

      expect(row(key)).toHaveFocus();
      expect(bounds.top).toBeGreaterThan(port.top - 1);
      expect(bounds.bottom).toBeLessThan(port.bottom + 1);
      expect(
        Math.abs(container.scrollTop - previousScroll),
      ).toBeLessThanOrEqual(bounds.height + 1);
    }

    await enterTable();

    for (let index = 1; index <= 12; index++) {
      const previousScroll = container.scrollTop;

      await key('{ArrowDown}');
      expectInContainer(`r${index}`, previousScroll);
    }

    await key('{End}');
    expect(row('r29')).toHaveFocus();
    expect(row('r29').getBoundingClientRect().bottom).toBeLessThan(
      container.getBoundingClientRect().bottom + 1,
    );

    await key('{Home}');
    expect(row('r0')).toHaveFocus();
    expect(row('r0').getBoundingClientRect().top).toBeGreaterThan(
      container.getBoundingClientRect().top - 1,
    );
  });

  it('enters the body from a sortable header and supports row boundaries', async () => {
    renderWithRoot(
      <>
        <button type="button">Before</button>
        <ItemTable
          data={ROWS.slice(0, 3)}
          columns={[{ ...COLUMNS[0], isSortable: true }, COLUMNS[1]]}
          onRowAction={() => {}}
          paginationMode="off"
        />
      </>,
    );
    await act(() => screen.getByRole('button', { name: 'Before' }).focus());
    await key('{Tab}');
    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveFocus();
    await key('{ArrowDown}');
    expect(row('r0')).toHaveFocus();
    await key('{End}');
    expect(row('r2')).toHaveFocus();
    await key('{Home}');
    expect(row('r0')).toHaveFocus();
  });

  it.each([true, 'context-only'] as const)(
    'enters a menu-only table and restores the row after closing (%s)',
    async (rowContextMenu) => {
      const onRowMenuAction = vi.fn();
      renderWithRoot(
        <>
          <button type="button">Before</button>
          <ItemTable
            data={ROWS.slice(0, 3)}
            columns={COLUMNS}
            rowMenu={(record) => (
              <Menu.Item key="open">{`Open ${record.name}`}</Menu.Item>
            )}
            rowContextMenu={rowContextMenu}
            onRowMenuAction={onRowMenuAction}
            paginationMode="off"
          />
          <button type="button">After</button>
        </>,
      );
      await enterTable();
      await key('{ArrowDown}');
      if (rowContextMenu === true) {
        await key('{Tab}');
        const trigger = row('r1').querySelector<HTMLButtonElement>(
          '[aria-label="Row actions"]',
        )!;
        expect(trigger).toHaveFocus();
        await key('{Enter}');
        await vi.waitFor(() =>
          expect(
            screen.getByRole('menuitem', { name: 'Open Record 1' }),
          ).toHaveFocus(),
        );
        await key('{Escape}');
        await vi.waitFor(() => expect(trigger).toHaveFocus());
        await key('{Shift>}{Tab}{/Shift}');
        expect(row('r1')).toHaveFocus();
      }
      await key('{Shift>}{F10}{/Shift}');
      await vi.waitFor(() =>
        expect(
          screen.getByRole('menuitem', { name: 'Open Record 1' }),
        ).toHaveFocus(),
      );
      await key('{Escape}');
      await vi.waitFor(() => expect(row('r1')).toHaveFocus());
      await key('{Shift>}{F10}{/Shift}');
      await vi.waitFor(() =>
        expect(
          screen.getByRole('menuitem', { name: 'Open Record 1' }),
        ).toHaveFocus(),
      );
      await key('{Enter}');
      expect(onRowMenuAction).toHaveBeenCalledExactlyOnceWith(
        'open',
        ROWS[1],
        'r1',
      );
      await vi.waitFor(() =>
        expect(screen.queryByRole('menu')).not.toBeInTheDocument(),
      );
      await vi.waitFor(() => expect(row('r1')).toHaveFocus());
    },
  );

  it('keeps cell controls independent and hard-disabled rows inoperable', async () => {
    const onRowAction = vi.fn();
    const onControl = vi.fn();
    renderWithRoot(
      <ItemTable
        data={ROWS.slice(0, 3)}
        columns={[
          COLUMNS[0],
          {
            key: 'description',
            title: 'Description',
            render: (_, record) => (
              <button type="button" onClick={onControl}>
                Act {record.id}
              </button>
            ),
          },
        ]}
        onRowAction={onRowAction}
        disabledKeys={['r1']}
        rowMenu={<Menu.Item key="open">Open</Menu.Item>}
        rowContextMenu
        paginationMode="off"
      />,
    );
    const control = screen.getByRole('button', { name: 'Act r0' });
    await click(control);
    await key('{Enter}');
    expect(onControl).toHaveBeenCalledTimes(2);
    expect(onRowAction).not.toHaveBeenCalled();
    await click(label('r1', 'name'));
    expect(onRowAction).not.toHaveBeenCalled();
    await act(() => row('r1').focus());
    await key('{Enter}');
    await key('{Shift>}{F10}{/Shift}');
    expect(onRowAction).not.toHaveBeenCalled();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});

describe('ItemTable flat virtual focus', () => {
  function virtualTable(data = ROWS, isRowMoveAnimated = false) {
    return (
      <>
        <button type="button">Before</button>
        <ItemTable
          data={data}
          columns={COLUMNS}
          onRowAction={() => {}}
          height="140px"
          isVirtualized
          overscan={0}
          paginationMode="off"
          isRowMoveAnimated={isRowMoveAnimated}
        />
        <button type="button">Outside</button>
      </>
    );
  }

  function rapidDown(count: number) {
    for (let index = 0; index < count; index++) {
      document.activeElement?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
      );
    }
  }

  it('continues rapid arrow navigation beyond the mounted window', async () => {
    renderWithRoot(virtualTable());
    await vi.waitFor(() => expect(row('r0')).toBeInTheDocument());
    await act(() => row('r0').focus());
    await act(() => rapidDown(12));
    await vi.waitFor(() => expect(row('r12')).toHaveFocus());
    expect(grid().parentElement!.scrollTop).toBeGreaterThan(0);
    expect(
      grid().querySelectorAll('tbody tr[data-element="Row"]').length,
    ).toBeLessThan(ROWS.length);
  });

  it('keeps keyboard-focused rows fully visible below the sticky header', async () => {
    renderWithRoot(virtualTable());
    await enterTable();
    const scroller = grid().parentElement!;
    const expectVisible = (record: string) => {
      const bounds = row(record).getBoundingClientRect();
      const viewport = scroller.getBoundingClientRect();
      const header = grid().querySelector('thead')!.getBoundingClientRect();
      expect(bounds.top).toBeGreaterThanOrEqual(header.bottom - 1);
      expect(bounds.bottom).toBeLessThanOrEqual(
        viewport.top + scroller.clientTop + scroller.clientHeight + 1,
      );
    };
    await key('{End}');
    await vi.waitFor(() => expect(row('r59')).toHaveFocus());
    expectVisible('r59');
    await key('{Home}');
    await vi.waitFor(() => expect(row('r0')).toHaveFocus());
    expectVisible('r0');
    await act(() => rapidDown(12));
    await vi.waitFor(() => expect(row('r12')).toHaveFocus());
    expectVisible('r12');
  });

  it.each([false, true])(
    'does not apply activation or a menu key to a stale virtual row (variable height: %s)',
    async (variableHeight) => {
      const onRowAction = vi.fn();
      const data = variableHeight
        ? ROWS.map((record, index) =>
            index < 2
              ? { ...record, description: LONG_TEXT.repeat(4) }
              : record,
          )
        : ROWS;
      const columns = variableHeight
        ? [COLUMNS[0], { ...COLUMNS[1], autoHeight: true }]
        : COLUMNS;
      renderWithRoot(
        <ItemTable
          data={data}
          columns={columns}
          onRowAction={onRowAction}
          rowContextMenu="context-only"
          rowMenu={(record) => (
            <Menu.Item key="open">{`Open ${record.name}`}</Menu.Item>
          )}
          height="140px"
          isVirtualized
          overscan={0}
          paginationMode="off"
        />,
      );
      await vi.waitFor(() => expect(row('r0')).toBeInTheDocument());
      if (variableHeight) {
        await vi.waitFor(() =>
          expect(row('r0').getBoundingClientRect().height).toBeGreaterThan(80),
        );
      }
      await act(() => row('r0').focus());
      await act(() => {
        rapidDown(12);
        for (const key of ['Enter', 'F10']) {
          document.activeElement?.dispatchEvent(
            new KeyboardEvent('keydown', {
              key,
              shiftKey: key === 'F10',
              bubbles: true,
            }),
          );
        }
      });
      await vi.waitFor(() => expect(row('r12')).toHaveFocus());
      expect(onRowAction).not.toHaveBeenCalled();
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      await key('{Enter}');
      expect(onRowAction).toHaveBeenCalledExactlyOnceWith(ROWS[12], 'r12');
      await key('{Shift>}{F10}{/Shift}');
      await vi.waitFor(() =>
        expect(
          screen.getByRole('menuitem', { name: 'Open Record 12' }),
        ).toHaveFocus(),
      );
    },
  );

  it('cancels pending focus when the user leaves the table', async () => {
    renderWithRoot(virtualTable());
    await vi.waitFor(() => expect(row('r0')).toBeInTheDocument());
    await act(() => row('r0').focus());
    await act(() => {
      rapidDown(12);
      screen.getByRole('button', { name: 'Outside' }).focus();
    });
    // Let the queued virtualizer render/focus attempt settle before checking.
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(screen.getByRole('button', { name: 'Outside' })).toHaveFocus();
  });

  it('keeps focus in the table when a reorder slides the focused row out', async () => {
    const { rerender } = renderWithRoot(virtualTable(ROWS, true));

    await vi.waitFor(() => expect(row('r1')).toBeInTheDocument());
    await act(() => row('r1').focus());

    rerender(virtualTable([...ROWS].reverse(), true));

    const scroller = grid().parentElement!;

    expect(scroller.querySelector('table[inert]')).toBeInTheDocument();
    expect(scroller).toHaveFocus();
  });

  it('keeps pointer scrolling when the focused row leaves the virtual window', async () => {
    renderWithRoot(virtualTable());
    await enterTable();
    const scroller = grid().parentElement!;
    await wheelOver(scroller, 720);
    await vi.waitFor(() => expect(row('r0')).not.toBeInTheDocument());
    await vi.waitFor(() => expect(scroller).toHaveFocus());
    // Include the virtualizer's scrolling-rest commit, which must not restore
    // the old row and move the viewport back to its former position.
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 200)));
    expect(scroller.scrollTop).toBeGreaterThan(400);
    const firstMounted = grid().querySelector<HTMLTableRowElement>(
      'tbody tr[data-element="Row"][data-key]',
    )!;
    await key('{ArrowDown}');
    expect(firstMounted).toHaveFocus();
    expect(scroller.scrollTop).toBeGreaterThan(400);
  });

  it.each(['keyboard', 'pointer'] as const)(
    'does not pull focus back once the user has left the grid (%s focus)',
    async (input) => {
      renderWithRoot(
        <>
          {virtualTable()}
          <p>Outside the grid</p>
        </>,
      );
      await vi.waitFor(() => expect(row('r1')).toBeInTheDocument());

      if (input === 'keyboard') {
        await enterTable();
        await key('{ArrowDown}');
      } else {
        await click(cell('r1', 'description'));
      }
      expect(row('r1')).toHaveFocus();

      // Not focusable: focus falls to the body, the row stays mounted.
      await click(screen.getByText('Outside the grid'));
      expect(document.activeElement).toBe(document.body);

      const scroller = grid().parentElement!;

      await wheelOver(scroller, 720);
      await vi.waitFor(() => expect(row('r1')).not.toBeInTheDocument());
      await act(() => new Promise<void>((resolve) => setTimeout(resolve, 200)));

      expect(document.activeElement).toBe(document.body);
    },
  );

  it('parks a pointer-focused row on the scroller while focus stays in the grid', async () => {
    renderWithRoot(virtualTable());
    await vi.waitFor(() => expect(row('r1')).toBeInTheDocument());

    await click(cell('r1', 'description'));
    expect(row('r1')).toHaveFocus();

    const scroller = grid().parentElement!;

    await wheelOver(scroller, 720);
    await vi.waitFor(() => expect(row('r1')).not.toBeInTheDocument());
    await vi.waitFor(() => expect(scroller).toHaveFocus());
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 200)));
    expect(scroller).toHaveFocus();
    expect(scroller.scrollTop).toBeGreaterThan(400);
  });

  it('tabs into the visible window after pointer scrolling past the resting row', async () => {
    renderWithRoot(virtualTable());
    await enterTable();
    await key('{ArrowDown}');
    expect(row('r1')).toHaveFocus();
    const outside = screen.getByRole('button', { name: 'Outside' });
    await act(() => outside.focus());
    const scroller = grid().parentElement!;
    await wheelOver(scroller, 720);
    await vi.waitFor(() => expect(row('r1')).not.toBeInTheDocument());
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 200)));
    expect(outside).toHaveFocus();
    const candidate = grid().querySelector<HTMLTableRowElement>(
      'tbody tr[data-element="Row"][tabindex="0"]',
    );
    expect(candidate).not.toBeNull();
    await act(() => screen.getByRole('button', { name: 'Before' }).focus());
    await key('{Tab}');
    expect(candidate).toHaveFocus();
    expect(scroller.scrollTop).toBeGreaterThan(400);
    const bounds = candidate!.getBoundingClientRect();
    const viewport = scroller.getBoundingClientRect();
    const header = grid().querySelector('thead')!.getBoundingClientRect();
    expect(bounds.top).toBeGreaterThanOrEqual(header.bottom - 1);
    expect(bounds.bottom).toBeLessThanOrEqual(
      viewport.top + scroller.clientTop + scroller.clientHeight + 1,
    );
  });

  it('leaves a reachable row after the focused record is deleted', async () => {
    const { rerender } = renderWithRoot(virtualTable());
    await vi.waitFor(() => expect(row('r0')).toBeInTheDocument());
    await act(() => row('r0').focus());
    await act(() => rapidDown(12));
    await vi.waitFor(() => expect(row('r12')).toHaveFocus());
    rerender(virtualTable(ROWS.filter((record) => record.id !== 'r12')));
    await vi.waitFor(() => expect(row('r13')).toHaveFocus());
    expect(row('r13')).toHaveAttribute('tabindex', '0');
  });

  it('keeps page controls focused and makes the next page reachable', async () => {
    renderWithRoot(
      <ItemTable
        data={ROWS.slice(0, 20)}
        columns={COLUMNS}
        onRowAction={() => {}}
        defaultPageSize={10}
        pageSizeOptions={[10]}
        isRowMoveAnimated={false}
        // Wider than the browser frame, so the footer keeps its page buttons
        // rather than the narrow "1 of 2".
        width="800px"
      />,
    );
    await act(() => row('r0').focus());
    await key('{ArrowDown}');
    const pageTwo = screen.getByRole('button', { name: 'Page 2' });
    await click(pageTwo);
    await vi.waitFor(() => expect(row('r10')).toBeInTheDocument());
    expect(pageTwo).toHaveFocus();
    const resting = grid().querySelector<HTMLTableRowElement>(
      'tbody tr[tabindex="0"]',
    );
    expect(resting).not.toBeNull();
    await act(() => resting!.focus());
    await key('{ArrowDown}');
    expect(document.activeElement).toBe(resting!.nextElementSibling);
  });
});

describe('ItemTable flat virtual focus over rows of very different heights', () => {
  // From about 145px to 520px tall, against an estimate of one line: the rows
  // measured on the way move the scroller far past where a move aimed.
  const SENTENCE =
    'A long sentence that wraps over many lines in one narrow column. ';
  const TALL_ROWS: Row[] = Array.from({ length: 200 }, (_, index) => ({
    id: `r${index}`,
    name: `Record ${index}`,
    description: SENTENCE.repeat(1 + (index % 4)),
  }));
  const TALL_COLUMNS = [
    COLUMNS[0],
    { ...COLUMNS[1], width: 110, autoHeight: true },
  ];

  function renderTallTable(props: Partial<CubeItemTableProps<Row>> = {}) {
    renderWithRoot(
      <>
        <button type="button">Before</button>
        <ItemTable
          isVirtualized
          data={TALL_ROWS}
          columns={TALL_COLUMNS}
          height="320px"
          // The columns' own width: stretched, their text takes fewer lines.
          width="300px"
          paginationMode="off"
          onRowAction={() => {}}
          {...props}
        />
      </>,
    );
  }

  const scroller = () => grid().parentElement!;
  const nextFrame = () => new Promise(requestAnimationFrame);

  /** Until 200ms pass with no scroll, however long the rows take to measure. */
  async function waitForScrollEnd() {
    let top: number;

    do {
      top = scroller().scrollTop;
      await act(() => new Promise<void>((resolve) => setTimeout(resolve, 200)));
    } while (scroller().scrollTop !== top);
  }

  /** How many rows as tall as `from` fit under the header. */
  function pageOf(from: HTMLElement) {
    const head = grid().querySelector('thead')!.getBoundingClientRect();

    return Math.floor(
      (scroller().clientHeight - head.height) /
        from.getBoundingClientRect().height,
    );
  }

  /** Presses a key within the current task, which real input can't time. */
  function press(name: string) {
    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: name,
        bubbles: true,
        cancelable: true,
      }),
    );
  }

  /**
   * The row has focus once the scroll settles, clear of the header,
   * or right under it when the row is taller than the room below.
   */
  async function expectEndsOn(record: string) {
    await waitForScrollEnd();
    expect(row(record)).toHaveFocus();

    const sc = scroller();
    const top = grid().querySelector('thead')!.getBoundingClientRect().bottom;
    const bottom =
      sc.getBoundingClientRect().top + sc.clientTop + sc.clientHeight;
    const bounds = row(record).getBoundingClientRect();

    if (bounds.height > bottom - top)
      expect(Math.abs(bounds.top - top)).toBeLessThanOrEqual(1);
    else {
      expect(bounds.top).toBeGreaterThanOrEqual(top - 1);
      expect(bounds.bottom).toBeLessThanOrEqual(bottom + 1);
    }
  }

  it('ends every move on its row', async () => {
    renderTallTable();
    await enterTable();

    await key('{End}');
    await expectEndsOn('r199');
    await key('{ArrowUp}');
    await expectEndsOn('r198');
    await key('{ArrowUp}');
    await expectEndsOn('r197');
    await key('{ArrowDown}');
    await expectEndsOn('r198');
    await key('{Home}');
    await expectEndsOn('r0');
    await key('{ArrowDown}');
    await expectEndsOn('r1');
  });

  it('counts keys pressed before the scroll settles from the row the move goes to', async () => {
    renderTallTable();
    await enterTable();

    await key('{End}{ArrowUp}{ArrowUp}');
    await expectEndsOn('r197');
  });

  it('takes a key pressed while the row it goes to is unmounted', async () => {
    renderTallTable();
    await enterTable();

    // Neither the row focus left nor the one it goes to is mounted.
    let isPressed = false;
    const observer = new MutationObserver(() => {
      if (isPressed || row('r0') || row('r199')) return;
      isPressed = true;
      press('ArrowUp');
    });

    observer.observe(grid(), { childList: true, subtree: true });
    await key('{End}');
    await vi.waitFor(() => expect(isPressed).toBe(true));
    observer.disconnect();
    await expectEndsOn('r198');
  });

  it('gives up the row when focus leaves the table while it is unmounted', async () => {
    renderTallTable();
    await enterTable();

    let isBlurred = false;
    const observer = new MutationObserver(() => {
      if (isBlurred || row('r0') || row('r199')) return;
      isBlurred = true;
      // As a press on text outside the table: focus goes to no element.
      (document.activeElement as HTMLElement).blur();
    });

    observer.observe(grid(), { childList: true, subtree: true });
    await key('{End}');
    await vi.waitFor(() => expect(isBlurred).toBe(true));
    observer.disconnect();
    await waitForScrollEnd();

    expect(document.activeElement).toBe(document.body);
  });

  describe('in a tree without cell navigation', () => {
    const TREE = { getRowChildren: () => undefined };
    // The last row is one sentence, which fits under the header.
    const FITTING = { ...TREE, data: TALL_ROWS.slice(0, 197) };

    it('ends every jump with its row in view', async () => {
      renderTallTable(FITTING);
      await enterTable();

      await key('{End}');
      await expectEndsOn('r196');
      await key('{Home}');
      await expectEndsOn('r0');
      await key('{End}');
      await expectEndsOn('r196');
    });

    // One-line rows, each followed by three taller ones that fit: a page
    // counted from a short row goes to one far outside the mounted rows, past
    // rows measured on the way.
    it('ends Page Down and Page Up with their row in view', async () => {
      renderTallTable({
        ...TREE,
        overscan: 0,
        data: TALL_ROWS.map((record, index) => ({
          ...record,
          description: index % 4 ? SENTENCE : 'Short',
        })),
      });
      await enterTable();
      await waitForScrollEnd();

      const page = pageOf(row('r0'));
      const next = `r${page}`;

      expect(page).toBeGreaterThan(4);
      expect(row(next)).toBeNull();

      await key('{PageDown}');
      await expectEndsOn(next);
      await key('{Home}');
      await expectEndsOn('r0');

      // Up from there: how far depends on the height of the row it starts on.
      await key('{PageDown}');
      await expectEndsOn(next);
      await key('{PageUp}');
      await waitForScrollEnd();
      expect(row(next)).not.toHaveFocus();
      await expectEndsOn((document.activeElement as HTMLElement).dataset.key!);
    });

    it.each([
      ['virtualized', { isVirtualized: true }],
      ['virtualized with no overscan', { isVirtualized: true, overscan: 0 }],
      ['not virtualized', { isVirtualized: false }],
    ])('pages by the rows on screen (%s)', async (_, props) => {
      renderTallTable({
        ...TREE,
        ...props,
        data: ROWS,
        columns: COLUMNS,
      });
      await enterTable();

      const page = pageOf(row('r0'));

      expect(page).toBeGreaterThan(4);
      await key('{PageDown}');
      await expectEndsOn(`r${page}`);
      await key('{PageDown}');
      await expectEndsOn(`r${2 * page}`);
      await key('{PageUp}');
      await expectEndsOn(`r${page}`);

      // Quick presses count on from the row each goes to, and stop at the
      // ends.
      await key('{PageDown}{PageDown}{PageDown}');
      await expectEndsOn(`r${4 * page}`);
      await key('{PageDown}'.repeat(12));
      await expectEndsOn('r59');
      await key('{PageUp}'.repeat(12));
      await expectEndsOn('r0');
    });

    it('leaves a row taller than the table where an arrow key does', async () => {
      // Every row is taller than the table, so a page is one row.
      renderTallTable({
        ...TREE,
        data: TALL_ROWS.map((record) => ({
          ...record,
          description: SENTENCE.repeat(3),
        })),
      });
      await enterTable();

      const offset = () =>
        row('r1').getBoundingClientRect().top -
        scroller().getBoundingClientRect().top;

      await key('{ArrowDown}');
      await waitForScrollEnd();
      expect(row('r1')).toHaveFocus();
      const byArrow = offset();

      await key('{Home}');
      await waitForScrollEnd();
      expect(row('r0')).toHaveFocus();
      await key('{PageDown}');
      await waitForScrollEnd();
      expect(row('r1')).toHaveFocus();
      expect(offset()).toBeCloseTo(byArrow, 0);
    });

    it('pages to the last and the first row of a table without a height', async () => {
      renderTallTable({
        ...TREE,
        isVirtualized: false,
        height: undefined,
        data: ROWS.slice(0, 20),
        columns: COLUMNS,
      });
      await enterTable();

      await key('{PageDown}');
      expect(row('r19')).toHaveFocus();
      await key('{PageUp}');
      expect(row('r0')).toHaveFocus();
    });

    it('shows the start of a last row taller than the table', async () => {
      renderTallTable(TREE);
      await enterTable();

      await key('{End}');
      await waitForScrollEnd();
      expect(row('r199')).toHaveFocus();

      const view = scroller().getBoundingClientRect();
      const { top, height } = row('r199').getBoundingClientRect();

      expect(height).toBeGreaterThan(view.height);
      // React Aria's own scroll can leave it under the sticky header.
      expect(top).toBeGreaterThanOrEqual(view.top - 1);
      expect(top).toBeLessThan(view.top + view.height / 2);
    });

    it.each([1, 2, 4])(
      'leaves a scroll made %s frames after a jump alone',
      async (frames) => {
        renderTallTable(TREE);
        await enterTable();

        press('End');
        for (let frame = 0; frame < frames; frame++) await nextFrame();
        scroller().scrollTop = 3000;
        await waitForScrollEnd();

        // Rows measured there may still shift it.
        expect(scroller().scrollTop).toBeLessThan(5000);
      },
    );
  });

  it('leaves a pointer scroll alone after a move', async () => {
    renderTallTable({ overscan: 0 });
    await enterTable();
    await key('{End}');
    await expectEndsOn('r199');

    await key('{ArrowUp}{ArrowUp}');
    await wheelOver(scroller(), -3000);
    await waitForScrollEnd();

    expect(row('r197')).toBeNull();
    expect(scroller()).toHaveFocus();
  });

  it('leaves a scroll alone in the frame after quick moves', async () => {
    renderTallTable({ overscan: 0 });
    await enterTable();
    await act(() => {
      scroller().scrollTop = 4000;
    });
    await waitForScrollEnd();

    // From the first row on screen.
    await act(() => scroller().focus());
    await key('{ArrowDown}');
    await waitForScrollEnd();

    let last: string | undefined;

    // In one go, a key per frame and then the scroll, before the virtualizer
    // has read where the last move left the scroller.
    await act(async () => {
      for (let move = 0; move < 6; move++) {
        press('ArrowDown');
        await nextFrame();
      }
      last = (document.activeElement as HTMLElement).dataset.key;
      scroller().scrollTop -= 1800;
    });
    await waitForScrollEnd();

    expect(last).toBeDefined();
    expect(row(last!)).toBeNull();
    expect(scroller()).toHaveFocus();
  });

  it('leaves a scroll alone after a move that rendered no row', async () => {
    renderTallTable({ overscan: 0 });
    await enterTable();

    const sc = scroller();
    const edge = () => sc.getBoundingClientRect().top + sc.clientHeight;
    let next: HTMLElement | undefined;

    // Past rows no one has measured, which a scroll back will measure, to a
    // one-sentence row, which fits the body, with a row before it. Which one
    // comes up depends on the font.
    for (let step = 0; step < 20 && !next; step++) {
      await act(() => {
        sc.scrollTop = Math.max(2500, sc.scrollTop + 100);
      });
      await waitForScrollEnd();
      next = Array.from(
        grid().querySelectorAll<HTMLElement>(
          'tbody tr[data-element="Row"][data-key]',
        ),
      ).find(
        (element, index) =>
          index > 0 && Number(element.dataset.key!.slice(1)) % 4 === 0,
      );
    }

    const nextKey = next!.dataset.key!;
    const startKey = `r${Number(nextKey.slice(1)) - 1}`;

    // Cut 12px off its end, once the rows measured on the way have settled.
    for (let step = 0; step < 4; step++) {
      await act(() => {
        sc.scrollTop +=
          row(nextKey).getBoundingClientRect().bottom - edge() - 12;
      });
      await waitForScrollEnd();
    }
    expect(row(nextKey).getBoundingClientRect().bottom - edge()).toBeCloseTo(
      12,
      0,
    );

    // As a pointer press focuses it, which leaves the scroll where it is.
    setInteractionModality('pointer');
    await act(() => row(startKey).focus({ preventScroll: true }));
    await act(async () => {
      // Already scrolling, so the move's own scroll event mounts nothing.
      sc.scrollTop -= 1;
      await nextFrame();
      press('ArrowDown');
      await nextFrame();
      await nextFrame();
      expect(row(nextKey)).toHaveFocus();
      sc.scrollTop -= 1800;
    });
    await waitForScrollEnd();

    expect(row(nextKey)).toBeNull();
    expect(sc).toHaveFocus();
  });
});

describe('ItemTable row menu on scroll', () => {
  function renderTable() {
    renderWithRoot(
      <>
        <button type="button">Before</button>
        <ItemTable
          data={ROWS}
          columns={COLUMNS}
          rowContextMenu="context-only"
          rowMenu={(record) => (
            <Menu.Item key="open">{`Open ${record.name}`}</Menu.Item>
          )}
          height="140px"
          isVirtualized
          paginationMode="off"
        />
      </>,
    );
  }

  async function waitFrames(count: number) {
    for (let frame = 0; frame < count; frame++) {
      await act(() => new Promise((resolve) => requestAnimationFrame(resolve)));
    }
  }

  function bodyScroller() {
    let scroller: HTMLElement | null = row('r1');

    while (scroller && scroller.scrollHeight <= scroller.clientHeight + 1) {
      scroller = scroller.parentElement;
    }

    return scroller!;
  }

  // At 200 the row is still rendered, and only `preventScroll` keeps focus
  // restore from scrolling the table back to it. At 2000 the virtualizer has
  // dropped it.
  it.each([200, 2000])(
    'closes the row menu when the table body scrolls to %i',
    async (top) => {
      renderTable();
      await vi.waitFor(() => expect(row('r1')).toBeInTheDocument());

      await act(() => realInput.click(cell('r1', 'name'), { button: 'right' }));
      await screen.findByRole('menuitem', { name: 'Open Record 1' });
      // The menu listens for scrolls from the frame after it opens.
      await waitFrames(2);

      const scroller = bodyScroller();

      await act(() => scroller.scrollTo({ top }));

      await vi.waitFor(() =>
        expect(screen.queryByRole('menu')).not.toBeInTheDocument(),
      );
      // Restoring focus to the row must not scroll the table back to it.
      await waitFrames(3);
      expect(scroller.scrollTop).toBe(top);
    },
  );

  it('closes a row menu opened from the keyboard when the table body scrolls', async () => {
    renderTable();
    await enterTable();
    await key('{ArrowDown}');
    await key('{Shift>}{F10}{/Shift}');
    await screen.findByRole('menuitem', { name: 'Open Record 1' });
    await waitFrames(2);

    await act(() => bodyScroller().scrollTo({ top: 200 }));

    await vi.waitFor(() =>
      expect(screen.queryByRole('menu')).not.toBeInTheDocument(),
    );
  });
});

describe('ItemTable auto-hidden row actions', () => {
  // The trigger hides itself, as every `RowAction` does, so it is the
  // trigger's opacity that matters, not its wrapper's.
  const trigger = (key: string) =>
    within(row(key)).getByRole('button', { name: 'Row actions' });
  const opacityOf = (key: string) => getComputedStyle(trigger(key)).opacity;

  function renderTable(autoHideRowActions = true) {
    renderWithRoot(
      <>
        <button type="button">Before</button>
        <ItemTable
          data={ROWS.slice(0, 3)}
          columns={COLUMNS}
          paginationMode="off"
          rowContextMenu
          autoHideRowActions={autoHideRowActions}
          rowMenu={(record) => (
            <Menu.Item key="open">{`Open ${record.name}`}</Menu.Item>
          )}
        />
      </>,
    );
  }

  async function restPointer() {
    await hover(screen.getByRole('button', { name: 'Before' }));
  }

  it('hides every trigger at rest, keeping its place and its name', async () => {
    renderTable();
    await restPointer();

    for (const key of ['r0', 'r1', 'r2']) {
      await vi.waitFor(() => expect(opacityOf(key)).toBe('0'));
      expect(trigger(key).getBoundingClientRect().width).toBeGreaterThan(0);
    }

    expect(screen.getAllByRole('button', { name: 'Row actions' })).toHaveLength(
      3,
    );
  });

  it('shows the trigger of the hovered row only', async () => {
    renderTable();
    await restPointer();
    await hover(cell('r1', 'description'));

    await vi.waitFor(() => expect(opacityOf('r1')).toBe('1'));
    expect(opacityOf('r0')).toBe('0');
    expect(opacityOf('r2')).toBe('0');
  });

  it('shows the trigger while its row or the trigger holds focus', async () => {
    renderTable();
    await restPointer();
    await enterTable();

    await vi.waitFor(() => expect(opacityOf('r0')).toBe('1'));
    expect(opacityOf('r1')).toBe('0');

    await key('{Tab}');
    expect(
      within(row('r0')).getByRole('button', { name: 'Row actions' }),
    ).toHaveFocus();
    expect(opacityOf('r0')).toBe('1');
  });

  it('keeps the trigger shown while its menu is open', async () => {
    renderTable();
    await restPointer();
    await hover(cell('r1', 'description'));
    await click(within(row('r1')).getByRole('button', { name: 'Row actions' }));
    await screen.findByRole('menuitem', { name: 'Open Record 1' });

    // The menu holds focus, and the pointer leaves the row. Without the open
    // menu's rule the trigger would only start its fade here, so let any fade
    // end before reading it.
    await restPointer();
    await Promise.allSettled(
      trigger('r1')
        .getAnimations()
        .map((animation) => animation.finished),
    );

    expect(opacityOf('r1')).toBe('1');
    expect(opacityOf('r0')).toBe('0');
  });

  it('shows every trigger at rest by default', async () => {
    renderTable(false);
    await restPointer();

    for (const key of ['r0', 'r1', 'r2']) {
      expect(opacityOf(key)).toBe('1');
    }
  });
});

describe('ItemTable native row links', () => {
  it.each(
    (['text', 'whitespace'] as const).flatMap((area) =>
      (['primary', 'modified', 'middle'] as const).map((gesture) => ({
        area,
        gesture,
      })),
    ),
  )(
    'preserves a native $gesture gesture over $area',
    async ({ area, gesture }) => {
      const navigate = vi.fn();
      const destination = `/__menu-link-test/itemtable-${area}-${gesture}`;
      render(
        <Root navigation={{ useHref: String, useNavigate: () => navigate }}>
          <ItemTable
            data={[ROWS[0]]}
            columns={COLUMNS}
            rowLink={() => destination}
            width="380px"
            paginationMode="off"
          />
        </Root>,
      );
      const target =
        area === 'text'
          ? label('r0', 'description')
          : cell('r0', 'description');
      await vi.waitFor(() =>
        expect(target.getBoundingClientRect().width).toBeGreaterThan(0),
      );
      const bounds = target.getBoundingClientRect();
      const x =
        area === 'text' ? bounds.left + bounds.width / 2 : bounds.right - 4;
      const y = bounds.top + bounds.height / 2;
      const events: MouseEvent[] = [];
      const type = gesture === 'middle' ? 'auxclick' : 'click';
      const record = (event: MouseEvent) => events.push(event);
      document.addEventListener(type, record, true);
      try {
        await pressAt(
          x,
          y,
          gesture === 'middle' ? 'middle' : 'left',
          gesture === 'modified' ? 4 : 0,
        );
        expect(events).toHaveLength(1);
        expect(events[0].isTrusted).toBe(true);
        const anchor = (events[0].target as Element).closest('a');
        expect(anchor).toHaveAttribute('href', destination);
        expect(events[0].defaultPrevented).toBe(gesture === 'primary');
        if (gesture === 'primary') {
          expect(navigate).toHaveBeenCalledTimes(1);
          expect(navigate.mock.calls[0][0]).toBe(destination);
        } else {
          expect(navigate).not.toHaveBeenCalled();
          await vi.waitFor(async () => {
            const requests: { url: string }[] = await (
              await fetch('/__menu-link-test/requests')
            ).json();
            expect(
              requests.some((request) => request.url === destination),
            ).toBe(true);
          });
        }
        expect(screen.getAllByRole('link')).toHaveLength(1);
        expect(screen.getByRole('link')).toHaveAccessibleName('Record 0');
      } finally {
        document.removeEventListener(type, record, true);
      }
    },
  );

  it('keeps buttons, checkbox labels and custom links independent of row navigation', async () => {
    const navigate = vi.fn();
    const onControl = vi.fn();
    render(
      <Root navigation={{ useHref: String, useNavigate: () => navigate }}>
        <ItemTable
          data={[ROWS[0]]}
          columns={[
            COLUMNS[0],
            {
              key: 'description',
              title: 'Controls',
              width: 600,
              render: () => (
                <>
                  <button type="button" onClick={onControl}>
                    Control
                  </button>
                  <label>
                    <input type="checkbox" onChange={onControl} />
                    Select
                  </label>
                  <a
                    href="/__menu-link-test/custom-cell"
                    onClick={(event) => {
                      event.preventDefault();
                      onControl();
                    }}
                  >
                    Custom link
                  </a>
                  <span>Custom text</span>
                  <button
                    type="button"
                    style={{ pointerEvents: 'none' }}
                    onClick={onControl}
                  >
                    Ignored control
                  </button>
                  <div style={{ pointerEvents: 'none' }}>
                    <button type="button" onClick={onControl}>
                      Inherited ignored control
                    </button>
                  </div>
                </>
              ),
            },
          ]}
          rowLink={() => '/records/r0'}
          paginationMode="off"
        />
      </Root>,
    );
    await click(screen.getByRole('button', { name: 'Control' }));
    await click(screen.getByText('Select'));
    await click(screen.getByRole('link', { name: 'Custom link' }));
    expect(onControl).toHaveBeenCalledTimes(3);
    expect(screen.getByRole('checkbox')).toBeChecked();
    expect(navigate).not.toHaveBeenCalled();
    const customTextElement = screen.getByText('Custom text');
    await act(() =>
      customTextElement.scrollIntoView({ block: 'nearest', inline: 'center' }),
    );
    const customText = customTextElement.getBoundingClientRect();
    await pressAt(
      customText.left + customText.width / 2,
      customText.top + customText.height / 2,
    );
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate.mock.calls[0][0]).toBe('/records/r0');
    const ignored = screen.getByRole('button', { name: 'Ignored control' });
    expect(getComputedStyle(ignored).pointerEvents).toBe('none');
    await act(() =>
      ignored.scrollIntoView({ block: 'nearest', inline: 'center' }),
    );
    const ignoredBounds = ignored.getBoundingClientRect();
    await pressAt(
      ignoredBounds.left + ignoredBounds.width / 2,
      ignoredBounds.top + ignoredBounds.height / 2,
    );
    expect(navigate).toHaveBeenCalledTimes(2);
    expect(onControl).toHaveBeenCalledTimes(3);
    const inherited = screen.getByRole('button', {
      name: 'Inherited ignored control',
    });
    expect(getComputedStyle(inherited).pointerEvents).toBe('none');
    await act(() =>
      inherited.scrollIntoView({ block: 'nearest', inline: 'center' }),
    );
    const inheritedBounds = inherited.getBoundingClientRect();
    await pressAt(
      inheritedBounds.left + inheritedBounds.width / 2,
      inheritedBounds.top + inheritedBounds.height / 2,
    );
    expect(navigate).toHaveBeenCalledTimes(3);
    expect(onControl).toHaveBeenCalledTimes(3);
  });
});

describe('ItemTable linked default text tooltips', () => {
  it('opens the complete clipped value, closes on leave and cleans up when its row unmounts', async () => {
    const { rerender } = renderWithRoot(
      <>
        <button type="button">Outside</button>
        <ItemTable
          data={[{ ...ROWS[0], description: LONG_TEXT }, ROWS[1]]}
          columns={[
            COLUMNS[0],
            { ...COLUMNS[1], width: 160, minWidth: 160, maxWidth: 160 },
          ]}
          rowLink={(record) => `/records/${record.id}`}
          width="340px"
          paginationMode="off"
        />
      </>,
    );
    const outside = screen.getByRole('button', { name: 'Outside' });
    await vi.waitFor(() =>
      expect(label('r0', 'description').scrollWidth).toBeGreaterThan(
        label('r0', 'description').clientWidth,
      ),
    );
    await hover(outside);
    await hover(label('r0', 'description'));
    await vi.waitFor(
      () => expect(screen.getByRole('tooltip')).toHaveTextContent(LONG_TEXT),
      { timeout: 3_000 },
    );
    await hover(outside);
    await vi.waitFor(() =>
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument(),
    );
    expect(label('r1', 'description').scrollWidth).toBe(
      label('r1', 'description').clientWidth,
    );
    await hover(label('r1', 'description'));
    await new Promise((resolve) => setTimeout(resolve, 1_000));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    await hover(outside);
    await hover(label('r0', 'description'));
    await vi.waitFor(
      () => expect(screen.getByRole('tooltip')).toHaveTextContent(LONG_TEXT),
      { timeout: 3_000 },
    );
    rerender(<button type="button">Table removed</button>);
    await vi.waitFor(() =>
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument(),
    );
  });
});
