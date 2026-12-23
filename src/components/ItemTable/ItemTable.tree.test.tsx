import { fireEvent } from '@testing-library/react';

import { EditIcon } from '../../icons/EditIcon';
import {
  act,
  render,
  renderWithRoot,
  screen,
  userEvent,
  waitFor,
  within,
} from '../../test';
import { Menu } from '../Menu/Menu';
import { Root } from '../Root/Root';

import { ItemTable } from './ItemTable';

import type { CubeItemTableColumn } from './types';

interface Row {
  id: string;
  name: string;
  children?: Row[];
}

interface NumericRow {
  id: number;
  name: string;
  children?: NumericRow[];
}

const DATA: Row[] = [
  {
    id: 'root',
    name: 'Root',
    children: [
      {
        id: 'branch',
        name: 'Branch',
        children: [{ id: 'leaf', name: 'Needle leaf' }],
      },
      { id: 'sibling', name: 'Sibling' },
    ],
  },
  { id: 'other', name: 'Other' },
];

const COLUMNS: CubeItemTableColumn<Row>[] = [
  { key: 'name', title: 'Name', isRowHeader: true, isSortable: true },
];

const treeProps = {
  data: DATA,
  columns: COLUMNS,
  getRowChildren: (row: Row) => row.children,
  ariaLabel: 'Hierarchy',
};

const grid = () => screen.getByRole('treegrid', { name: 'Hierarchy' });
const bodyRows = () =>
  Array.from(
    grid().querySelectorAll<HTMLTableRowElement>(
      'tbody tr[data-element="Row"]',
    ),
  );
const row = (key: string) =>
  grid().querySelector<HTMLTableRowElement>(`tbody tr[data-key="${key}"]`)!;
const rowBox = (key: string) =>
  row(key).querySelector<HTMLInputElement>('input[type="checkbox"]')!;

describe('ItemTable tree rows', () => {
  /** Keyed by numbers, as rows with numeric ids, or with no id, are. */
  const NUMERIC_DATA: NumericRow[] = [
    { id: 1, name: 'Reports', children: [{ id: 2, name: 'Revenue' }] },
    { id: 3, name: 'Archive', children: [{ id: 4, name: 'Churn' }] },
    { id: 5, name: 'Locked', children: [{ id: 6, name: 'Secret' }] },
  ];

  it('uses treegrid semantics and exposes hierarchy metadata', () => {
    const contexts: unknown[] = [];

    renderWithRoot(
      <ItemTable
        {...treeProps}
        defaultExpandedKeys={['root', 'branch']}
        getRowProps={(ctx) => {
          contexts.push(ctx.tree);
          return {};
        }}
      />,
    );

    expect(screen.queryByRole('grid')).toBeNull();
    expect(grid()).toHaveAttribute('aria-rowcount', '6');
    expect(row('root')).toHaveAttribute('aria-level', '1');
    expect(row('root')).toHaveAttribute('aria-expanded', 'true');
    expect(row('root')).toHaveAttribute('aria-posinset', '1');
    expect(row('branch')).toHaveAttribute('aria-level', '2');
    expect(row('branch')).toHaveAttribute('aria-posinset', '1');
    expect(row('branch')).toHaveAttribute('aria-setsize', '2');
    expect(row('leaf')).toHaveAttribute('aria-level', '3');
    expect(contexts).toContainEqual({
      level: 2,
      parentKey: 'branch',
      hasChildren: false,
      isExpanded: false,
    });
  });

  describe('named by the tree column', () => {
    const regions = [
      { id: 'a', name: 'Name', region: 'North' },
      { id: 'b', name: 'Other', region: 'South' },
    ];
    const columns = [
      { key: 'name', title: 'Name' },
      { key: 'region', title: 'Region' },
    ];
    const formatted = columns.with(0, {
      ...columns[0],
      format: (value: string) => `X ${value}`,
    } as (typeof columns)[number]);
    const table = (props: object = {}) => (
      <ItemTable
        data={regions}
        columns={columns}
        getRowChildren={() => undefined}
        ariaLabel="Hierarchy"
        {...props}
      />
    );

    it.each([
      ['another tree column', { treeColumnKey: 'region' }, 'North', 's'],
      ['a new `format`', { columns: formatted }, 'X Name', 'x o'],
      [
        'a new `format` with new `data`',
        { columns: formatted, data: [...regions] },
        'X Name',
        'x o',
      ],
    ])('follows %s', async (_, change, name, search) => {
      const { rerender } = renderWithRoot(table());

      expect(row('a')).toHaveAttribute('aria-label', 'Name');
      rerender(table(change));
      expect(row('a')).toHaveAttribute('aria-label', name);

      act(() => row('a').focus());
      await userEvent.keyboard(search);
      expect(row('b')).toHaveFocus();
    });

    it('takes no name from empty text, and its key where there is none', () => {
      renderWithRoot(
        table({
          data: [
            { id: 'a', name: '' },
            { id: 'b', name: { first: 'Other' } },
          ],
        }),
      );

      expect(row('a')).not.toHaveAttribute('aria-label');
      expect(row('b')).toHaveAttribute('aria-label', 'b');
    });
  });

  it('expands and collapses without activating the row', async () => {
    const onExpand = vi.fn();
    const onRowAction = vi.fn();

    renderWithRoot(
      <ItemTable
        {...treeProps}
        onExpand={onExpand}
        onRowAction={onRowAction}
      />,
    );

    await userEvent.click(
      within(row('root')).getByRole('button', { name: /^Expand/ }),
    );

    expect(row('branch')).toBeInTheDocument();
    expect(onRowAction).not.toHaveBeenCalled();
    expect(onExpand).toHaveBeenLastCalledWith(
      ['root'],
      expect.objectContaining({
        rowKey: 'root',
        level: 0,
        parentKey: null,
        expanded: true,
      }),
    );

    await userEvent.click(
      within(row('root')).getByRole('button', { name: /^Collapse/ }),
    );
    expect(row('branch')).not.toBeInTheDocument();
  });

  it('expands, reports and disables rows by numeric keys', async () => {
    const onExpand = vi.fn();

    renderWithRoot(
      <ItemTable<NumericRow>
        data={NUMERIC_DATA}
        columns={[{ key: 'name', title: 'Name', isRowHeader: true }]}
        getRowChildren={(item) => item.children}
        ariaLabel="Hierarchy"
        defaultExpandedKeys={[1]}
        disabledKeys={[5]}
        onExpand={onExpand}
      />,
    );

    expect(row('1')).toHaveAttribute('aria-expanded', 'true');
    expect(row('2')).toBeInTheDocument();

    // The arrow keys toggle a row by the table's key for it, the chevron by
    // React Stately's: both are the row's own.
    act(() => row('3').focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(row('4')).toBeInTheDocument();
    expect(onExpand).toHaveBeenLastCalledWith(
      [1, 3],
      expect.objectContaining({ rowKey: 3, expanded: true }),
    );

    await userEvent.click(
      within(row('5')).getByRole('button', { name: /^Expand/ }),
    );
    expect(row('5')).toHaveAttribute('aria-expanded', 'false');
    expect(row('6')).toBeNull();
    expect(onExpand).toHaveBeenCalledTimes(1);
  });

  it('runs onRowAction for Enter on a focused tree row', async () => {
    const onRowAction = vi.fn();

    renderWithRoot(
      <ItemTable
        {...treeProps}
        defaultExpandedKeys={['root']}
        onRowAction={onRowAction}
      />,
    );

    act(() => row('root').focus());
    await userEvent.keyboard('{ArrowDown}');
    expect(row('branch')).toHaveFocus();

    await userEvent.keyboard('{Enter}');
    expect(onRowAction).toHaveBeenCalledTimes(1);
    expect(onRowAction).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'branch' }),
      'branch',
    );
    // Expansion stays on the arrow keys.
    expect(row('branch')).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens the link of a focused tree row on Enter', async () => {
    const navigate = vi.fn();

    render(
      <Root navigation={{ useHref: String, useNavigate: () => navigate }}>
        <ItemTable
          {...treeProps}
          defaultExpandedKeys={['root']}
          rowLink={(item) => `/items/${item.id}`}
        />
      </Root>,
    );

    act(() => row('root').focus());
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(row('sibling')).toHaveFocus();

    await userEvent.keyboard('{Enter}');
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate.mock.calls[0][0]).toBe('/items/sibling');
  });

  it('reports controlled expansion but waits for the prop to change', async () => {
    const onExpand = vi.fn();

    renderWithRoot(
      <ItemTable {...treeProps} expandedKeys={[]} onExpand={onExpand} />,
    );

    await userEvent.click(
      within(row('root')).getByRole('button', { name: /^Expand/ }),
    );

    expect(onExpand).toHaveBeenCalled();
    expect(row('branch')).not.toBeInTheDocument();
  });

  it('navigates three levels with arrow keys', async () => {
    renderWithRoot(<ItemTable {...treeProps} />);
    act(() => row('root').focus());

    await userEvent.keyboard('{ArrowRight}');
    expect(row('root')).toHaveAttribute('aria-expanded', 'true');

    await userEvent.keyboard('{ArrowRight}');
    expect(row('branch')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await userEvent.keyboard('{ArrowRight}');
    expect(row('leaf')).toHaveFocus();

    await userEvent.keyboard('{ArrowLeft}');
    expect(row('branch')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(row('branch')).toHaveAttribute('aria-expanded', 'false');
  });

  it('searches recursively, keeps ancestor paths, and restores expansion', async () => {
    const { rerender } = renderWithRoot(
      <ItemTable
        {...treeProps}
        searchValue="needle"
        searchDelay={0}
        searchMode="client"
      />,
    );

    await waitFor(() =>
      expect(bodyRows().map((item) => item.dataset.key)).toEqual([
        'root',
        'branch',
        'leaf',
      ]),
    );

    rerender(
      <ItemTable
        {...treeProps}
        searchValue=""
        searchDelay={0}
        searchMode="client"
      />,
    );

    await waitFor(() =>
      expect(bodyRows().map((item) => item.dataset.key)).toEqual([
        'root',
        'other',
      ]),
    );
  });

  it('cascades multiple selection and derives an indeterminate parent', async () => {
    const onSelectionChange = vi.fn();

    renderWithRoot(
      <ItemTable
        {...treeProps}
        selectionMode="multiple"
        defaultExpandedKeys={['root', 'branch']}
        onSelectionChange={onSelectionChange}
      />,
    );

    fireEvent.click(rowBox('root'));
    await waitFor(() =>
      expect(onSelectionChange).toHaveBeenLastCalledWith(
        ['root', 'branch', 'leaf', 'sibling'],
        expect.arrayContaining([
          expect.objectContaining({ id: 'root' }),
          expect.objectContaining({ id: 'leaf' }),
        ]),
      ),
    );
    expect(rowBox('leaf')).toBeChecked();

    await userEvent.click(rowBox('leaf'));
    expect(rowBox('root').indeterminate).toBe(true);
    expect(rowBox('branch').indeterminate).toBe(false);
    expect(rowBox('leaf')).not.toBeChecked();
  });

  it('cascades only through rows retained by client search', async () => {
    const onSelectionChange = vi.fn();

    const { rerender } = renderWithRoot(
      <ItemTable
        {...treeProps}
        selectionMode="multiple"
        defaultExpandedKeys={['root']}
        searchValue="needle"
        searchDelay={0}
        searchMode="client"
        onSelectionChange={onSelectionChange}
      />,
    );

    await waitFor(() => expect(row('leaf')).toBeInTheDocument());
    await userEvent.click(rowBox('root'));

    await waitFor(() => {
      const keys = onSelectionChange.mock.lastCall?.[0] as string[];
      expect(keys).toEqual(['root', 'branch', 'leaf']);
      expect(keys).not.toContain('sibling');
      expect(keys).not.toContain('other');
    });

    rerender(
      <ItemTable
        {...treeProps}
        selectionMode="multiple"
        defaultExpandedKeys={['root']}
        searchValue=""
        searchDelay={0}
        searchMode="client"
        onSelectionChange={onSelectionChange}
      />,
    );

    await waitFor(() => expect(row('sibling')).toBeInTheDocument());
    expect(rowBox('sibling')).not.toBeChecked();
    expect(rowBox('root').indeterminate).toBe(true);
  });

  it('excludes disabled descendants from cascade and collapsed select-all', async () => {
    const onSelectionChange = vi.fn();

    renderWithRoot(
      <ItemTable
        {...treeProps}
        selectionMode="multiple"
        disabledKeys={['leaf']}
        onSelectionChange={onSelectionChange}
      />,
    );

    await userEvent.click(within(grid()).getAllByRole('checkbox')[0]);

    await waitFor(() => {
      const keys = onSelectionChange.mock.lastCall?.[0] as string[];
      expect(keys).toEqual(['root', 'branch', 'sibling', 'other']);
      expect(keys).not.toContain('leaf');
    });
  });

  // The arrow keys used to move focus onto the treegrid itself when the next
  // row was disabled. WAI-ARIA keeps a disabled row reachable; it stays inert.
  it('moves the arrow keys onto a disabled row and never expands or acts on it', async () => {
    const onRowAction = vi.fn();
    renderWithRoot(
      <ItemTable
        {...treeProps}
        defaultExpandedKeys={['root']}
        disabledKeys={['branch']}
        onRowAction={onRowAction}
      />,
    );

    act(() => row('root').focus());
    await userEvent.keyboard('{ArrowDown}');
    expect(row('branch')).toHaveFocus();
    expect(row('branch')).toHaveAttribute('aria-disabled', 'true');

    await userEvent.keyboard('{ArrowRight}');
    await userEvent.keyboard('{Enter}');
    expect(row('branch')).not.toHaveAttribute('aria-expanded', 'true');
    expect(grid().querySelector('tbody tr[data-key="leaf"]')).toBeNull();
    expect(onRowAction).not.toHaveBeenCalled();
    expect(row('branch')).toHaveFocus();

    await userEvent.keyboard('{ArrowDown}');
    expect(row('sibling')).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    expect(row('branch')).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    expect(row('root')).toHaveFocus();
    expect(document.activeElement).not.toBe(grid());

    await userEvent.click(
      within(row('branch')).getByRole('button', { name: /^Expand/ }),
    );
    expect(row('branch')).toHaveAttribute('aria-expanded', 'false');
    expect(onRowAction).not.toHaveBeenCalled();
  });

  it('keeps single and independent multiple selection non-cascading', async () => {
    const { rerender } = renderWithRoot(
      <ItemTable
        {...treeProps}
        selectionMode="single"
        defaultExpandedKeys={['root']}
      />,
    );

    await userEvent.click(rowBox('root'));
    expect(rowBox('root')).toBeChecked();
    expect(rowBox('branch')).not.toBeChecked();

    rerender(
      <ItemTable
        key="independent"
        {...treeProps}
        selectionMode="multiple"
        treeSelectionBehavior="independent"
        defaultExpandedKeys={['root']}
      />,
    );
    await userEvent.click(rowBox('root'));
    expect(rowBox('root')).toBeChecked();
    expect(rowBox('branch')).not.toBeChecked();
  });

  it('warns and ignores flat reordering in tree mode', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    renderWithRoot(
      <ItemTable
        {...treeProps}
        isReorderable
        onReorder={() => {}}
        treeColumnKey="missing"
      />,
    );

    expect(warn).toHaveBeenCalledWith(
      'CubeUIKit:',
      'ItemTable:',
      '`isReorderable` is ignored in tree mode. Use `dropOnRow` for folder-style moves.',
    );
    expect(warn).toHaveBeenCalledWith(
      'CubeUIKit:',
      'ItemTable:',
      '`treeColumnKey` must identify a visible data column. Falling back to the first visible column.',
    );
    expect(row('root')).not.toHaveAttribute('draggable');
    warn.mockRestore();
  });

  it('leaves a row action in the natural tab order, and the ⋮ to the Menu key', () => {
    renderWithRoot(
      <ItemTable
        {...treeProps}
        rowContextMenu
        rowMenu={<Menu.Item key="open">Open</Menu.Item>}
        primaryRowAction={(r) => (
          <ItemTable.RowAction icon={<EditIcon />} tooltip={`Edit ${r.name}`} />
        )}
      />,
    );

    const actions = within(row('root'));

    expect(
      actions.getByRole('button', { name: 'Edit Root' }),
    ).not.toHaveAttribute('tabindex');
    expect(
      actions.getByRole('button', { name: 'Row actions' }),
    ).toHaveAttribute('tabindex', '-1');
  });
});
