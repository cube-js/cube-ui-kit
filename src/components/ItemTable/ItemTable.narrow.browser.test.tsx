import { userEvent as realInput } from 'vitest/browser';

import { act, renderWithRoot, screen } from '../../test';
import { Button } from '../Button/Button';

import { ItemTable } from './ItemTable';

import type { ReactNode } from 'react';
import type { CubeItemTableProps, CubeTableBulkAction } from './types';

interface Row {
  id: number;
  name: string;
}

const ROWS: Row[] = Array.from({ length: 120 }, (_, i) => ({
  id: i + 1,
  name: `deployment-${i + 1}`,
}));

const COLUMNS: CubeItemTableProps<Row>['columns'] = [
  { key: 'name', title: 'Name', isRowHeader: true },
];

/** The width of a phone, the narrowest Cube Cloud supports. */
const PHONE = 390;

function Frame({ width, children }: { width: number; children: ReactNode }) {
  // oxlint-disable-next-line tasty/no-style-prop -- a plain frame that sets the table's width
  return <div style={{ width }}>{children}</div>;
}

function table(width: number, props: Partial<CubeItemTableProps<Row>> = {}) {
  return (
    <Frame width={width}>
      <ItemTable<Row>
        ariaLabel="Deployments"
        data={ROWS}
        columns={COLUMNS}
        height="480px"
        defaultPageSize={20}
        {...props}
      />
    </Frame>
  );
}

const rect = (element: Element) => element.getBoundingClientRect();

/** Text cut by an ellipsis or clipped: an element scrolls more than it shows. */
function isCut(element: Element) {
  return [element, ...element.querySelectorAll('*')].some(
    (node) => node.scrollWidth > node.clientWidth + 1,
  );
}

/** One frame, so layout and the table's `ResizeObserver` have settled. */
const nextFrame = () =>
  new Promise((resolve) => requestAnimationFrame(() => resolve(null)));

const BULK_ACTIONS: CubeTableBulkAction<Row>[] = [
  { key: 'suspend', label: 'Suspend', onAction: () => {} },
  {
    key: 'resume',
    label: 'Resume',
    isDisabled: () => true,
    disabledTooltip: 'Already running',
    onAction: () => {},
  },
  { key: 'delete', label: 'Delete', theme: 'danger', onAction: () => {} },
];

describe('ItemTable at a narrow width', () => {
  it('keeps search and buttons on one row while they fit', async () => {
    renderWithRoot(
      table(PHONE, {
        isSearchable: true,
        actions: <Button size="small">Import</Button>,
      }),
    );
    await act(nextFrame);

    const search = screen.getByRole('searchbox');
    const button = screen.getByRole('button', { name: 'Import' });

    expect(rect(search).top).toBeLessThan(rect(button).bottom);
    expect(rect(button).top).toBeLessThan(rect(search).bottom);
  });

  it('puts the search under the buttons when they do not fit, with every label whole', async () => {
    renderWithRoot(
      table(PHONE, {
        isSearchable: true,
        onRefresh: () => {},
        actions: (
          <>
            <Button type="primary" size="small">
              Create deployment
            </Button>
            <Button size="small">Import</Button>
          </>
        ),
      }),
    );
    await act(nextFrame);

    const toolbar = screen.getByTestId('ItemTableToolbar');
    const search = screen.getByRole('searchbox');
    const create = screen.getByRole('button', { name: 'Create deployment' });
    const imports = screen.getByRole('button', { name: 'Import' });

    // Below the buttons, beside the table it filters, and across the row.
    expect(rect(search).top).toBeGreaterThanOrEqual(rect(create).bottom);
    expect(rect(search).width).toBeGreaterThan(rect(toolbar).width / 2);

    for (const button of [create, imports]) {
      expect(isCut(button)).toBe(false);
      expect(rect(button).right).toBeLessThanOrEqual(rect(toolbar).right);
    }
  });

  it('keeps the buttons at the end of a right-to-left row', async () => {
    renderWithRoot(
      <div dir="rtl">
        {table(800, {
          isSearchable: true,
          actions: <Button size="small">Import</Button>,
        })}
      </div>,
    );
    await act(nextFrame);

    const toolbar = screen.getByTestId('ItemTableToolbar');
    const button = screen.getByRole('button', { name: 'Import' });

    // The end of a right-to-left row is its left edge, inside the padding.
    expect(rect(button).left - rect(toolbar).left).toBeLessThan(16);
  });

  it('folds two or more bulk actions into a menu that opens upward', async () => {
    const onDelete = vi.fn();

    renderWithRoot(
      table(PHONE, {
        selectionMode: 'multiple',
        defaultSelectedKeys: [1, 2],
        bulkActions: [
          ...BULK_ACTIONS.slice(0, 2),
          {
            key: 'delete',
            label: 'Delete',
            theme: 'danger',
            onAction: onDelete,
          },
        ],
      }),
    );
    await act(nextFrame);

    const bar = screen.getByTestId('ItemTableBulkBar');
    const trigger = screen.getByTestId('ItemTableBulkActionsMenu');

    expect(screen.queryByRole('button', { name: 'Suspend' })).toBeNull();
    expect(bar).toHaveTextContent('2 selected');
    expect(
      screen.getByRole('button', { name: 'Clear selection' }),
    ).toBeVisible();
    // Over the body, clear of the footer's page control.
    expect(rect(bar).bottom).toBeLessThanOrEqual(
      rect(screen.getByTestId('ItemTableFooter')).top,
    );
    expect(isCut(bar)).toBe(false);

    await realInput.click(trigger);
    const menu = await screen.findByRole('menu');

    // Above the bar, with a gap between the two raised surfaces.
    expect(rect(bar).top - rect(menu).bottom).toBeGreaterThanOrEqual(4);
    expect(screen.getByRole('menuitem', { name: /Resume/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(menu).toHaveTextContent('Already running');

    await realInput.click(screen.getByRole('menuitem', { name: 'Delete' }));

    await vi.waitFor(() => expect(onDelete).toHaveBeenCalledTimes(1));
    expect(onDelete.mock.calls[0][0].map((row: Row) => row.id)).toEqual([1, 2]);
    await vi.waitFor(() =>
      expect(screen.queryByTestId('ItemTableBulkBar')).toBeNull(),
    );
  });

  it('keeps a single bulk action a button', async () => {
    renderWithRoot(
      table(PHONE, {
        selectionMode: 'multiple',
        defaultSelectedKeys: [1],
        bulkActions: [BULK_ACTIONS[2]],
      }),
    );
    await act(nextFrame);

    expect(screen.queryByTestId('ItemTableBulkActionsMenu')).toBeNull();
    expect(isCut(screen.getByRole('button', { name: 'Delete' }))).toBe(false);
  });

  it('lets typeahead reach a folded action whose label is a node', async () => {
    renderWithRoot(
      table(PHONE, {
        selectionMode: 'multiple',
        defaultSelectedKeys: [1],
        bulkActions: [
          BULK_ACTIONS[0],
          { key: 'export', label: <b>Export</b>, onAction: () => {} },
        ],
      }),
    );
    await act(nextFrame);

    await realInput.click(screen.getByTestId('ItemTableBulkActionsMenu'));
    await screen.findByRole('menu');
    await realInput.keyboard('e');

    await vi.waitFor(() =>
      expect(screen.getByRole('menuitem', { name: 'Export' })).toHaveFocus(),
    );
  });

  it('pages with the compact control and no page size picker', async () => {
    renderWithRoot(table(PHONE));
    await act(nextFrame);

    const footer = screen.getByTestId('ItemTableFooter');
    const pagination = screen.getByTestId('Pagination');

    expect(screen.queryByTestId('PaginationPageSizeSelect')).toBeNull();
    expect(screen.queryByTestId('PaginationFirstButton')).toBeNull();
    expect(screen.queryByTestId('PaginationLastButton')).toBeNull();
    expect(screen.getByTestId('PaginationPageLabel')).toHaveTextContent(
      '1 of 6',
    );
    expect(pagination).toHaveTextContent('1–20 of 120');
    expect(rect(pagination).right).toBeLessThanOrEqual(rect(footer).right);
    expect(isCut(pagination)).toBe(false);
  });

  it('hides a footer that has a single page and no page size picker', async () => {
    renderWithRoot(
      table(PHONE, { data: ROWS.slice(0, 15), pageSizeOptions: [10, 20] }),
    );
    await act(nextFrame);

    expect(screen.queryByTestId('ItemTableFooter')).toBeNull();
  });

  it('follows the table’s own width, not the window’s', async () => {
    const bulk = {
      selectionMode: 'multiple' as const,
      defaultSelectedKeys: [1],
      bulkActions: BULK_ACTIONS,
    };
    const { rerender } = renderWithRoot(table(800, bulk));
    await act(nextFrame);

    expect(screen.getByTestId('PaginationPageSizeSelect')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Suspend' })).toBeVisible();

    rerender(table(PHONE, bulk));

    await vi.waitFor(() =>
      expect(screen.queryByTestId('PaginationPageSizeSelect')).toBeNull(),
    );
    expect(screen.getByTestId('ItemTableBulkActionsMenu')).toBeVisible();
  });
});
