import { renderWithRoot, screen, wait, waitFor } from '../../test';
import {
  centerOf,
  expectMenuClearOfFinger,
  pointIn,
  tapAt,
  touchHold,
  useTouchEmulation,
} from '../../test/touch';
import { Menu } from '../Menu/Menu';

import { ItemTable } from './ItemTable';

import type { CubeItemTableColumn } from './types';

/**
 * iOS fires no `contextmenu` on a long press, and Chromium's touch emulation
 * fires none either, so these specs see only the one the table fires itself.
 */

interface Row {
  id: string;
  name: string;
}

const ROWS: Row[] = [
  { id: 'r0', name: 'Record 0' },
  { id: 'r1', name: 'Record 1' },
];
const COLUMNS: CubeItemTableColumn<Row>[] = [
  {
    key: 'name',
    title: 'Name',
    isRowHeader: true,
    width: 240,
    isSortable: true,
    header: { menu: <Menu.Item key="pin">Pin</Menu.Item> },
  },
];

const row = (key: string) =>
  screen
    .getByRole('grid')
    .querySelector<HTMLTableRowElement>(
      `tbody tr[data-element="Row"][data-key="${key}"]`,
    )!;

/**
 * The table opens its menus through `open()` with the event it got, so this
 * checks that a long press still reads as one there.
 */
async function expectMenuAbove(point: { x: number; y: number }) {
  const menu = await screen.findByRole('menu', {}, { timeout: 2000 });

  await expectMenuClearOfFinger(point);

  return menu;
}

/** Room above the table for a long press's menu. */
const ROOM_ABOVE = { paddingTop: 200 };

describe('ItemTable on a touch screen', () => {
  useTouchEmulation();

  it('opens a row’s menu above the finger on a long press, without its action', async () => {
    const onRowAction = vi.fn();

    renderWithRoot(
      <div style={ROOM_ABOVE}>
        <ItemTable
          data={ROWS}
          columns={COLUMNS}
          paginationMode="off"
          rowMenu={<Menu.Item key="open">Open</Menu.Item>}
          rowContextMenu
          onRowAction={onRowAction}
        />
      </div>,
    );
    const point = centerOf(row('r1'));

    await touchHold(point, 700);

    const menu = await expectMenuAbove(point);

    expect(menu).toHaveTextContent('Open');
    // Chromium still sends a click after the lift; the long press swallows it.
    expect(onRowAction).not.toHaveBeenCalled();
  });

  it('shows auto-hidden row triggers at rest, as nothing can hover', async () => {
    renderWithRoot(
      <ItemTable
        data={ROWS}
        columns={COLUMNS}
        paginationMode="off"
        rowMenu={<Menu.Item key="open">Open</Menu.Item>}
        rowContextMenu
        autoHideRowActions
      />,
    );

    expect(matchMedia('(hover: none)').matches).toBe(true);

    for (const key of ['r0', 'r1']) {
      const trigger = row(key).querySelector(
        '[data-element="RowActions"] button',
      )!;

      expect(getComputedStyle(trigger).opacity).toBe('1');
    }
  });

  it('shows auto-hidden header actions at rest, with their room, as nothing can hover', async () => {
    renderWithRoot(
      <ItemTable
        data={ROWS}
        columns={[
          COLUMNS[0],
          {
            key: 'id',
            title: 'Id',
            align: 'end',
            width: 160,
            header: { menu: <Menu.Item key="pin">Pin</Menu.Item> },
          },
        ]}
        paginationMode="off"
      />,
    );

    expect(matchMedia('(hover: none)').matches).toBe(true);

    for (const key of ['name', 'id']) {
      const header = screen
        .getByRole('grid')
        .querySelector(`thead th[data-key="${key}"]`)!;
      const actions = header.querySelector<HTMLElement>(
        '[data-element="Actions"]',
      )!;
      const trigger = actions.querySelector('button')!.getBoundingClientRect();
      const title = header
        .querySelector('[data-element="Label"]')!
        .getBoundingClientRect();

      // They were invisible yet still took a tap.
      expect(getComputedStyle(actions).opacity).toBe('1');
      // An end-aligned column's are not collapsed either: its title sits
      // before them, not under them.
      expect(title.right).toBeLessThanOrEqual(trigger.left);
    }
  });

  it('opens a column’s menu above the finger on a long press on its header, without sorting', async () => {
    renderWithRoot(
      <div style={ROOM_ABOVE}>
        <ItemTable data={ROWS} columns={COLUMNS} paginationMode="off" />
      </div>,
    );
    const header = screen.getByRole('columnheader', { name: /Name/ });
    const point = centerOf(header);

    await touchHold(point, 700);

    const menu = await expectMenuAbove(point);

    expect(menu).toHaveTextContent('Pin');
    expect(header).not.toHaveAttribute('aria-sort', 'ascending');
    expect(header).not.toHaveAttribute('aria-sort', 'descending');
  });

  it('leaves a row without a menu to its own press', async () => {
    const onRowAction = vi.fn();

    renderWithRoot(
      <ItemTable
        data={ROWS}
        columns={COLUMNS}
        paginationMode="off"
        onRowAction={onRowAction}
      />,
    );

    await touchHold(pointIn(row('r1')), 700);

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    // The click Chromium sends after the lift still reaches the row.
    await vi.waitFor(() =>
      expect(onRowAction).toHaveBeenCalledExactlyOnceWith(ROWS[1], 'r1'),
    );
  });

  it('leaves a row whose menu resolver returns null to its own long press', async () => {
    renderWithRoot(
      <ItemTable
        data={ROWS}
        columns={COLUMNS}
        paginationMode="off"
        rowMenu={(record) =>
          record.id === 'r1' ? null : <Menu.Item key="open">Open</Menu.Item>
        }
        rowContextMenu="context-only"
      />,
    );
    const label = row('r1').querySelector('[data-qa="TextItem"]')!;
    let isSelectionAllowed = false;

    await touchHold(pointIn(row('r1')), 700, () => {
      isSelectionAllowed = label.dispatchEvent(
        new Event('selectstart', { bubbles: true, cancelable: true }),
      );
    });

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(isSelectionAllowed).toBe(true);
  });

  it('opens a linked row’s menu on a long press on the row’s own link', async () => {
    renderWithRoot(
      <div style={ROOM_ABOVE}>
        <ItemTable
          data={ROWS}
          columns={COLUMNS}
          paginationMode="off"
          // The test server answers 204, so a stray click keeps the frame.
          rowLink={(record) => `/__menu-link-test/touch/${record.id}`}
          rowMenu={<Menu.Item key="open">Open</Menu.Item>}
          rowContextMenu
        />
      </div>,
    );
    const point = centerOf(row('r1'));

    expect(document.elementFromPoint(point.x, point.y)?.closest('a')).not.toBe(
      null,
    );

    await touchHold(point, 700);

    expect(await expectMenuAbove(point)).toHaveTextContent('Open');
  });

  it('leaves a link a cell renders to its own long press', async () => {
    renderWithRoot(
      <ItemTable
        data={ROWS}
        columns={[
          ...COLUMNS,
          {
            key: 'docs',
            title: 'Docs',
            width: 160,
            render: () => <a href="/__menu-link-test/touch/docs">Docs</a>,
          },
        ]}
        paginationMode="off"
        rowMenu={<Menu.Item key="open">Open</Menu.Item>}
        rowContextMenu
      />,
    );
    const link = row('r1').querySelector('a[href$="/docs"]')!;
    let isSelectionAllowed = false;

    await touchHold(pointIn(link, 4), 700, () => {
      isSelectionAllowed = link.dispatchEvent(
        new Event('selectstart', { bubbles: true, cancelable: true }),
      );
    });

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(isSelectionAllowed).toBe(true);
  });

  it('leaves a column resizer to its own drag', async () => {
    renderWithRoot(
      <ItemTable
        data={ROWS}
        columns={COLUMNS}
        paginationMode="off"
        isResizable
      />,
    );
    const header = screen.getByRole('columnheader', { name: /Name/ });
    const resizer = header.querySelector('[data-element="Resizer"]')!;
    const rect = resizer.getBoundingClientRect();

    // Held still: the resizer took the press (`useMove` prevents it), so no
    // menu opens over a resize the user is about to drag.
    await touchHold(
      { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
      700,
    );

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('keeps the bulk checkboxes in view, as there is no hover to reveal them', async () => {
    renderWithRoot(
      <ItemTable
        data={ROWS}
        columns={COLUMNS}
        paginationMode="off"
        bulkActions={[{ key: 'go', label: 'Go', onAction: () => {} }]}
      />,
    );

    const boxes = Array.from(
      screen
        .getByRole('grid')
        .querySelectorAll<HTMLElement>('[data-element="SelectionBox"]'),
    );

    expect(boxes).toHaveLength(3);
    for (const box of boxes) expect(getComputedStyle(box).opacity).toBe('1');
  });

  it('keeps the sub-menu of a folded bulk action open after a tap, until a pick', async () => {
    const onLabel = vi.fn();

    renderWithRoot(
      <div style={{ width: 390, paddingTop: 200 }}>
        <ItemTable
          data={ROWS}
          columns={COLUMNS}
          height="400px"
          paginationMode="off"
          defaultSelectedKeys={['r0', 'r1']}
          bulkActions={[
            {
              key: 'label',
              label: 'Label',
              menu: () => (
                <Menu onAction={onLabel}>
                  <Menu.Item key="finance">Finance</Menu.Item>
                </Menu>
              ),
            },
            { key: 'delete', label: 'Delete', onAction: () => {} },
          ]}
        />
      </div>,
    );

    await tapAt(
      centerOf(await screen.findByTestId('ItemTableBulkActionsMenu')),
    );

    const label = await screen.findByRole('menuitem', { name: 'Label' });

    await waitFor(() => expect(label).toBeVisible());
    await tapAt(centerOf(label));

    const finance = await screen.findByRole('menuitem', { name: 'Finance' });

    // Past the 300ms after which a hover that ended closes it.
    await wait(500);
    expect(finance).toBeVisible();

    await tapAt(centerOf(finance));
    await waitFor(() => expect(onLabel).toHaveBeenCalledTimes(1));
  });
});
