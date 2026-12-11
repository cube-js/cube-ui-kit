import { createPortal } from 'react-dom';
import { userEvent as realInput } from 'vitest/browser';

import { EditIcon } from '../../icons/EditIcon';
import { ReloadIcon } from '../../icons/ReloadIcon';
import { act, renderWithRoot, screen, within } from '../../test';
import { Menu } from '../Menu/Menu';

import { ItemTable } from './ItemTable';

import type { CubeItemTableColumn, CubeItemTableProps } from './types';

/**
 * `ItemTable.RowAction` and `primaryRowAction`, in a real browser: the
 * actions column's geometry, the hide rule's computed opacity and real Tab
 * order are invisible to jsdom.
 */

interface Row {
  id: string;
  name: string;
  isStarred?: boolean;
}

const ROWS: Row[] = [
  { id: 'r0', name: 'Record 0', isStarred: true },
  { id: 'r1', name: 'Record 1' },
  { id: 'r2', name: 'Record 2' },
];
const MENU_KEY = '__cube-row-menu__';
const COLUMNS: CubeItemTableColumn<Row>[] = [
  { key: 'name', title: 'Name', width: 180 },
  {
    key: 'edit',
    title: 'Edit',
    width: 60,
    render: (_value, row) => (
      <ItemTable.RowAction icon={<EditIcon />} tooltip={`Edit ${row.name}`} />
    ),
  },
  {
    key: 'star',
    title: 'Star',
    width: 60,
    render: (_value, row) => (
      <ItemTable.RowAction
        icon={<EditIcon />}
        tooltip={`Star ${row.name}`}
        // A starred row always shows its star.
        autoHide={!row.isStarred}
      />
    ),
  },
];

const grid = () => screen.getByRole('grid');
const row = (key: string) =>
  grid().querySelector<HTMLTableRowElement>(
    `tbody tr[data-element="Row"][data-key="${key}"]`,
  )!;
const cell = (key: string, column: string) =>
  row(key).querySelector<HTMLElement>(`[data-key="${column}"]`)!;
const action = (key: string, name: string) =>
  within(row(key)).getByRole('button', { name });
const opacityOf = (element: Element) => getComputedStyle(element).opacity;

async function key(input: string) {
  await act(() => realInput.keyboard(input));
}

async function hover(element: Element) {
  await act(() => realInput.hover(element));
}

async function click(element: Element) {
  await act(() => realInput.click(element));
}

async function restPointer() {
  await hover(screen.getByRole('button', { name: 'Before' }));
}

async function enterTable() {
  await act(() => screen.getByRole('button', { name: 'Before' }).focus());
  await key('{Tab}');
  await vi.waitFor(() => expect(row('r0')).toHaveFocus());
}

function renderTable(props: Partial<CubeItemTableProps<Row>> = {}) {
  return renderWithRoot(
    <>
      <button type="button">Before</button>
      <div data-qa="Frame">
        <ItemTable<Row>
          data={ROWS}
          columns={COLUMNS}
          getRowKey={(r) => r.id}
          paginationMode="off"
          rowContextMenu
          rowMenu={(r) => <Menu.Item key="open">{`Open ${r.name}`}</Menu.Item>}
          primaryRowAction={(r) =>
            r.id === 'r1' ? null : (
              <ItemTable.RowAction
                icon={<ReloadIcon />}
                tooltip={`Restart ${r.name}`}
              />
            )
          }
          {...props}
        />
      </div>
    </>,
  );
}

describe('ItemTable primary row action', () => {
  it('sits just before the ⋮, which keeps its place on every row', async () => {
    renderTable();

    const actions = cell('r0', MENU_KEY).getBoundingClientRect();
    const primary = action('r0', 'Restart Record 0').getBoundingClientRect();
    // One 24px action and the 1px gap wider than the ⋮ column alone (44px).
    expect(actions.width).toBe(69);
    expect(primary.width).toBe(24);

    for (const rowKey of ['r0', 'r1', 'r2']) {
      const actionsCell = cell(rowKey, MENU_KEY).getBoundingClientRect();
      const trigger = action(rowKey, 'Row actions').getBoundingClientRect();

      // Where it sits in a column of its own: centred in its 44px.
      expect(actionsCell.right - (trigger.left + trigger.right) / 2).toBe(22);
    }

    expect(primary.right + 1).toBe(
      action('r0', 'Row actions').getBoundingClientRect().left,
    );
    // A row whose resolver returns `null` leaves the slot empty.
    expect(
      within(row('r1')).queryByRole('button', { name: /^Restart/ }),
    ).not.toBeInTheDocument();
  });

  it('takes the ⋮’s place in a table without one', async () => {
    renderTable({ rowContextMenu: 'context-only' });

    const actionsCell = cell('r0', MENU_KEY).getBoundingClientRect();
    const primary = action('r0', 'Restart Record 0').getBoundingClientRect();

    expect(actionsCell.width).toBe(44);
    expect(actionsCell.right - (primary.left + primary.right) / 2).toBe(22);
    expect(
      within(row('r0')).queryByRole('button', { name: 'Row actions' }),
    ).not.toBeInTheDocument();
  });

  it('keeps the actions column at its own width without one', async () => {
    renderTable({ primaryRowAction: undefined });

    expect(cell('r0', MENU_KEY).getBoundingClientRect().width).toBe(44);
  });
});

describe('ItemTable.RowAction', () => {
  it('hides with the ⋮ in any cell, unless autoHide is false', async () => {
    renderTable({ autoHideRowActions: true });
    await restPointer();

    await vi.waitFor(() => {
      for (const rowKey of ['r0', 'r1', 'r2']) {
        expect(opacityOf(action(rowKey, 'Row actions'))).toBe('0');
        expect(opacityOf(action(rowKey, `Edit Record ${rowKey[1]}`))).toBe('0');
      }
      expect(opacityOf(action('r0', 'Restart Record 0'))).toBe('0');
      // The starred row's star opts out; the others' follow the row.
      expect(opacityOf(action('r0', 'Star Record 0'))).toBe('1');
      expect(opacityOf(action('r1', 'Star Record 1'))).toBe('0');
    });

    await hover(cell('r2', 'name'));

    await vi.waitFor(() => {
      for (const name of [
        'Row actions',
        'Edit Record 2',
        'Star Record 2',
        'Restart Record 2',
      ]) {
        expect(opacityOf(action('r2', name))).toBe('1');
      }
    });
    expect(opacityOf(action('r1', 'Edit Record 1'))).toBe('0');
  });

  it('keeps the primary action shown with the ⋮ while its menu is open', async () => {
    renderTable({ autoHideRowActions: true });
    await restPointer();

    const menuTrigger = action('r2', 'Row actions');
    const primary = action('r2', 'Restart Record 2');
    const inCell = action('r2', 'Edit Record 2');

    await hover(cell('r2', 'name'));
    await click(menuTrigger);
    await screen.findByRole('menuitem', { name: 'Open Record 2' });

    // The menu holds focus, and the pointer leaves the row: let any fade end.
    await restPointer();
    await Promise.allSettled(
      [menuTrigger, primary, inCell]
        .flatMap((element) => element.getAnimations())
        .map((animation) => animation.finished),
    );

    expect(opacityOf(menuTrigger)).toBe('1');
    expect(opacityOf(primary)).toBe('1');
    // An action in another cell follows the row.
    expect(opacityOf(inCell)).toBe('0');
  });

  it('shows every action in a table without autoHideRowActions', async () => {
    renderTable();
    await restPointer();

    for (const name of [
      'Row actions',
      'Edit Record 2',
      'Star Record 2',
      'Restart Record 2',
    ]) {
      expect(opacityOf(action('r2', name))).toBe('1');
    }
  });

  it('is in the tab order in the resting row only, as the ⋮ is', async () => {
    renderTable({ autoHideRowActions: true });
    await enterTable();

    for (const name of [
      'Edit Record 0',
      'Star Record 0',
      'Restart Record 0',
      'Row actions',
    ]) {
      await key('{Tab}');
      expect(action('r0', name)).toHaveFocus();
      // Focus in the row shows its hidden actions, once their fade ends.
      await vi.waitFor(() => expect(opacityOf(action('r0', name))).toBe('1'));
    }

    for (const name of ['Edit Record 1', 'Row actions']) {
      expect(action('r1', name)).toHaveAttribute('tabindex', '-1');
    }
  });

  it('keeps the natural tab order in a table without row navigation', async () => {
    // No row link, `⋮` or `onRowAction`: no row takes the tab stop, so every
    // action takes its own, in reading order.
    renderTable({ rowContextMenu: false, rowMenu: undefined });
    await act(() => screen.getByRole('button', { name: 'Before' }).focus());

    for (const name of [
      'Edit Record 0',
      'Star Record 0',
      'Restart Record 0',
      'Edit Record 1',
    ]) {
      await key('{Tab}');
      expect(screen.getByRole('button', { name })).toHaveFocus();
    }
  });

  it('keeps the natural tab order in a row the arrow keys skip', async () => {
    // Record 1 has no menu, link or action, so Down skips it.
    renderTable({
      rowMenu: (r) =>
        r.id === 'r1' ? null : (
          <Menu.Item key="open">{`Open ${r.name}`}</Menu.Item>
        ),
    });
    await enterTable();

    for (const [rowKey, name] of [
      ['r0', 'Edit Record 0'],
      ['r0', 'Star Record 0'],
      ['r0', 'Restart Record 0'],
      ['r0', 'Row actions'],
      ['r1', 'Edit Record 1'],
      ['r1', 'Star Record 1'],
    ]) {
      await key('{Tab}');
      expect(action(rowKey, name)).toHaveFocus();
    }
    expect(action('r2', 'Edit Record 2')).toHaveAttribute('tabindex', '-1');
  });

  it('runs its own action, never the row’s', async () => {
    const onRowAction = vi.fn();
    const onPress = vi.fn();

    renderTable({
      onRowAction,
      primaryRowAction: (r) => (
        <ItemTable.RowAction
          icon={<ReloadIcon />}
          tooltip={`Restart ${r.name}`}
          onPress={() => onPress(r.id)}
        />
      ),
    });

    await click(action('r1', 'Restart Record 1'));

    expect(onPress).toHaveBeenCalledWith('r1');
    expect(onRowAction).not.toHaveBeenCalled();
  });

  it('is disabled on a disabled row, unless it says otherwise', async () => {
    const isDisabled = (button: HTMLElement) =>
      button.hasAttribute('disabled') ||
      button.getAttribute('aria-disabled') === 'true';

    renderTable({
      disabledKeys: ['r0', 'r2'],
      primaryRowAction: (r) => (
        <ItemTable.RowAction
          icon={<ReloadIcon />}
          tooltip={`Restart ${r.name}`}
          isDisabled={r.id === 'r2' ? false : undefined}
        />
      ),
    });

    expect(isDisabled(action('r0', 'Edit Record 0'))).toBe(true);
    expect(isDisabled(action('r0', 'Restart Record 0'))).toBe(true);
    expect(isDisabled(action('r1', 'Edit Record 1'))).toBe(false);
    expect(isDisabled(action('r2', 'Restart Record 2'))).toBe(false);
  });
});

describe('ItemTable actions column pinning', () => {
  it('pins the column to the end, with an edge only while the table scrolls sideways', async () => {
    renderWithRoot(
      <div data-qa="Frame" style={{ width: 800 }}>
        <ItemTable<Row>
          data={ROWS}
          columns={COLUMNS}
          getRowKey={(r) => r.id}
          paginationMode="off"
          rowContextMenu
          rowMenu={<Menu.Item key="open">Open</Menu.Item>}
        />
      </div>,
    );
    const actionsCell = () => cell('r0', MENU_KEY);

    expect(actionsCell()).toHaveAttribute('data-pin', 'end');
    expect(actionsCell()).toHaveAttribute('data-pin-edge');
    expect(getComputedStyle(actionsCell()).boxShadow).toBe('none');

    // Narrower than its columns, so the table scrolls sideways.
    await act(() => {
      screen.getByTestId('Frame').style.width = '200px';
    });

    await vi.waitFor(() =>
      expect(getComputedStyle(actionsCell()).boxShadow).toMatch(/inset/),
    );

    const scroller = grid().closest<HTMLElement>('[data-element="Scroller"]')!;
    const viewport = scroller.getBoundingClientRect();

    expect(actionsCell().getBoundingClientRect().right).toBeLessThanOrEqual(
      viewport.right + 1,
    );
  });

  it('scrolls a control Tab reaches out from under the pinned column', async () => {
    renderTable({ autoHideRowActions: true });
    // Columns of 180, 60 and 60, then the 69px actions column: 300px leaves
    // the star column entirely under the pin.
    await act(() => {
      screen.getByTestId('Frame').style.width = '300px';
    });
    // The table knows it scrolls sideways.
    await vi.waitFor(() =>
      expect(grid().closest('[data-scroll-x]')).not.toBeNull(),
    );
    await enterTable();
    await key('{Tab}');
    await key('{Tab}');

    const star = action('r0', 'Star Record 0');

    expect(star).toHaveFocus();
    await vi.waitFor(() => {
      const box = star.getBoundingClientRect();
      const hit = document.elementFromPoint(
        (box.left + box.right) / 2,
        (box.top + box.bottom) / 2,
      );

      expect(hit?.closest('button')).toBe(star);
    });
  });

  it('scrolls a header Tab reaches out from under the pinned column', async () => {
    renderTable({
      columns: [COLUMNS[0], COLUMNS[1], { ...COLUMNS[2], isSortable: true }],
    });
    await act(() => {
      screen.getByTestId('Frame').style.width = '300px';
    });
    await vi.waitFor(() =>
      expect(grid().closest('[data-scroll-x]')).not.toBeNull(),
    );
    // A sortable header is the table's first tab stop.
    await act(() => screen.getByRole('button', { name: 'Before' }).focus());
    await key('{Tab}');

    const header = screen.getByRole('columnheader', { name: 'Star' });

    expect(header).toHaveFocus();
    await vi.waitFor(() => {
      const box = header.getBoundingClientRect();
      const hit = document.elementFromPoint(
        (box.left + box.right) / 2,
        (box.top + box.bottom) / 2,
      );

      expect(hit?.closest('th')).toBe(header);
    });
  });

  it('leaves its scroll alone for focus in a portal opened from a cell', async () => {
    const inner: CubeItemTableColumn<Row>[] = [
      { key: 'name', title: 'Name', width: 240 },
      {
        key: 'go',
        title: 'Go',
        width: 120,
        render: () => <button type="button">Inner</button>,
      },
    ];

    renderTable({
      columns: [
        {
          ...COLUMNS[0],
          // React focus events bubble out of a portal to this table.
          render: (value, r) => (
            <>
              {String(value)}
              {r.id === 'r0' &&
                createPortal(
                  <div data-qa="Portal">
                    <button type="button">Inner before</button>
                    <ItemTable<Row>
                      data={ROWS.slice(0, 1)}
                      columns={inner}
                      getRowKey={(x) => x.id}
                      paginationMode="off"
                    />
                  </div>,
                  document.body,
                )}
            </>
          ),
        },
        ...COLUMNS.slice(1),
      ],
    });
    await act(() => {
      screen.getByTestId('Frame').style.width = '300px';
    });

    const outer = within(screen.getByTestId('Frame')).getByRole('grid');
    const scroller = outer.parentElement!;

    await vi.waitFor(() =>
      expect(outer.closest('[data-scroll-x]')).not.toBeNull(),
    );
    await act(() =>
      screen.getByRole('button', { name: 'Inner before' }).focus(),
    );
    await key('{Tab}');

    expect(screen.getByRole('button', { name: 'Inner' })).toHaveFocus();
    expect(scroller.scrollLeft).toBe(0);
  });
});
