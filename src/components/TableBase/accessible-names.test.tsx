import { renderWithRoot, screen, userEvent, within } from '../../test';
import { readWithScreenReader } from '../../test/screen-reader';
import { DataTable } from '../DataTable/DataTable';
import { ItemTable } from '../ItemTable/ItemTable';
import { Menu } from '../Menu';

import type { CubeDataTableColumn } from '../DataTable/types';
import type { CubeItemTableColumn } from '../ItemTable/types';
import type { CubeTableRowContext } from './types';

interface Row {
  id: string;
  name: string;
  orders: number;
  children?: Row[];
}

const DATA: Row[] = [
  {
    id: 'emea',
    name: 'EMEA',
    orders: 104,
    children: [
      { id: 'fr', name: 'France', orders: 40 },
      { id: 'de', name: 'Germany', orders: 64 },
    ],
  },
  { id: 'apac', name: 'APAC', orders: 7 },
];

const MENU = <Menu.Item key="pin">Pin column</Menu.Item>;

const COLUMNS: CubeDataTableColumn<Row>[] = [
  { key: 'name', title: 'Region' },
  { key: 'orders', title: 'Orders', dataType: 'number' },
];

const ITEM_COLUMNS: CubeItemTableColumn<Row>[] = [
  { key: 'name', title: 'Region' },
  { key: 'orders', title: 'Orders', header: { menu: MENU } },
];

const isGroup = ({ tree }: CubeTableRowContext<Row>) => !!tree?.hasChildren;

const treeProps = {
  data: DATA,
  rowKey: 'id',
  getRowChildren: (row: Row) => row.children,
  defaultExpandedKeys: ['emea'],
  ariaLabel: 'Orders by region',
};

/** The element an `aria-labelledby` list names, by position. */
const labelledBy = (element: Element, index = 0) =>
  document.getElementById(
    element.getAttribute('aria-labelledby')!.split(' ')[index],
  );

describe('column header names', () => {
  it('names a resizable DataTable header by its title alone', () => {
    renderWithRoot(<DataTable data={DATA} columns={COLUMNS} />);

    expect(
      screen.getByRole('columnheader', { name: 'Region' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('columnheader', { name: 'Orders' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('row', { name: 'Region Orders' }),
    ).toBeInTheDocument();
  });

  it('names an ItemTable header with a resizer and a column menu by its title', () => {
    renderWithRoot(
      <ItemTable data={DATA} columns={ITEM_COLUMNS} isResizable />,
    );

    const orders = screen.getByRole('columnheader', { name: 'Orders' });

    expect(orders).toHaveAttribute('aria-haspopup', 'menu');
    expect(
      screen.getByRole('columnheader', { name: 'Region' }),
    ).toBeInTheDocument();
  });

  it('names its resizers and its menu trigger by their own label and the column', () => {
    renderWithRoot(
      <ItemTable data={DATA} columns={ITEM_COLUMNS} isResizable />,
    );

    const orders = screen.getByRole('columnheader', { name: 'Orders' });

    expect(
      screen.getByRole('separator', { name: 'Resize column Region' }),
    ).toBeInTheDocument();
    expect(
      within(orders).getByRole('separator', { name: 'Resize column Orders' }),
    ).toBeInTheDocument();
    expect(
      within(orders).getByRole('button', { name: 'Column menu Orders' }),
    ).toBeInTheDocument();
  });

  it('keeps the menu trigger operable, opening the menu it labels', async () => {
    renderWithRoot(
      <ItemTable data={DATA} columns={ITEM_COLUMNS} isResizable />,
    );

    const trigger = screen.getByRole('button', { name: 'Column menu Orders' });

    await userEvent.click(trigger);

    const menu = await screen.findByRole('menu');

    // React Aria labels the menu by its trigger: the merged id must still be
    // the one both point at.
    expect(menu).toHaveAttribute('aria-labelledby', trigger.id);
    expect(
      screen.getByRole('menuitem', { name: 'Pin column' }),
    ).toBeInTheDocument();
  });

  it('names a header.render header by what the render returns, without the resizer', () => {
    renderWithRoot(
      <DataTable
        data={DATA}
        columns={[
          COLUMNS[0],
          {
            ...COLUMNS[1],
            header: { render: () => <span>Order count</span> },
          },
        ]}
      />,
    );

    const header = screen.getByRole('columnheader', { name: 'Order count' });

    expect(
      within(header).getByRole('separator', {
        name: 'Resize column Order count',
      }),
    ).toBeInTheDocument();
  });

  it('keeps a header description, as its description', () => {
    renderWithRoot(
      <DataTable
        data={DATA}
        columns={[
          COLUMNS[0],
          { ...COLUMNS[1], header: { description: 'All channels' } },
        ]}
      />,
    );

    expect(
      screen.getByRole('columnheader', {
        name: 'Orders',
        description: 'All channels',
      }),
    ).toBeInTheDocument();
  });

  it('labels each header by an element inside it, in every table on the page', () => {
    renderWithRoot(
      <>
        <DataTable data={DATA} columns={COLUMNS} ariaLabel="First" />
        <DataTable data={DATA} columns={COLUMNS} ariaLabel="Second" />
      </>,
    );

    const headers = screen.getAllByRole('columnheader', { name: 'Orders' });

    expect(headers).toHaveLength(2);

    for (const header of headers) {
      expect(header).toContainElement(labelledBy(header));
    }
  });

  it('keeps the label list whole for a column key with a space in it', () => {
    renderWithRoot(
      <DataTable
        data={DATA.map((row) => ({ ...row, 'order count': row.orders }))}
        columns={[
          COLUMNS[0],
          { key: 'order count', title: 'Order count', dataType: 'number' },
        ]}
      />,
    );

    expect(
      screen.getByRole('separator', { name: 'Resize column Order count' }),
    ).toBeInTheDocument();
  });
});

describe('tree cell names', () => {
  it('names a tree DataTable cell by its value, the toggle by its own name', () => {
    renderWithRoot(<DataTable {...treeProps} columns={COLUMNS} />);

    const cell = screen.getByRole('gridcell', { name: 'EMEA' });

    expect(
      within(cell).getByRole('button', { name: 'Collapse EMEA' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('gridcell', { name: 'France' }),
    ).toBeInTheDocument();
  });

  it('names a tree ItemTable cell by its value', () => {
    renderWithRoot(<ItemTable {...treeProps} columns={ITEM_COLUMNS} />);

    const cell = screen.getByRole('gridcell', { name: 'EMEA' });

    expect(
      within(cell).getByRole('button', { name: 'Collapse EMEA' }),
    ).toBeInTheDocument();
  });

  it('names a tree ItemTable row-header cell by its value', () => {
    renderWithRoot(
      <ItemTable
        {...treeProps}
        columns={[{ ...ITEM_COLUMNS[0], isRowHeader: true }, ITEM_COLUMNS[1]]}
      />,
    );

    expect(screen.getByRole('rowheader', { name: 'EMEA' })).toBeInTheDocument();
  });

  it('names a group row’s spanning cell by its value', () => {
    renderWithRoot(
      <DataTable
        {...treeProps}
        columns={COLUMNS}
        isFullWidthRow={isGroup}
        showRowNumbers
      />,
    );

    const cell = screen.getByRole('gridcell', { name: 'EMEA' });

    expect(cell).toHaveAttribute('data-full-width');
    expect(
      within(cell).getByRole('button', { name: 'Collapse EMEA' }),
    ).toBeInTheDocument();
  });

  it('keeps a row’s cell label when the row unmounts and mounts again', async () => {
    renderWithRoot(<DataTable {...treeProps} columns={COLUMNS} />);

    const france = () => screen.getByRole('gridcell', { name: 'France' });
    const before = france().getAttribute('aria-labelledby');

    await userEvent.click(
      screen.getByRole('button', { name: 'Collapse EMEA' }),
    );
    expect(screen.queryByRole('gridcell', { name: 'France' })).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Expand EMEA' }));
    expect(france()).toHaveAttribute('aria-labelledby', before);
  });

  it('leaves a cell whose value renders empty unnamed, as any empty cell is', () => {
    renderWithRoot(
      <DataTable
        {...treeProps}
        columns={[
          {
            ...COLUMNS[0],
            render: (value, row) => (row.id === 'emea' ? null : String(value)),
          },
          COLUMNS[1],
        ]}
      />,
    );

    const toggle = screen.getByRole('button', { name: 'Collapse EMEA' });

    // Not the toggle's name in its place.
    expect(toggle.closest('[role="gridcell"]')).toHaveAccessibleName('');
  });

  it('keeps the label list whole for a row key with a space in it', () => {
    renderWithRoot(
      <DataTable
        {...treeProps}
        data={[
          {
            id: 'north america',
            name: 'North America',
            orders: 1,
            children: [{ id: 'us', name: 'US', orders: 1 }],
          },
        ]}
        defaultExpandedKeys={['north america']}
        columns={COLUMNS}
      />,
    );

    expect(
      screen.getByRole('gridcell', { name: 'North America' }),
    ).toBeInTheDocument();
  });

  it('steps aside for an aria-label or aria-labelledby from cellProps', () => {
    renderWithRoot(
      <>
        <span id="consumer-label">Region of EMEA</span>
        <DataTable
          {...treeProps}
          columns={[
            {
              ...COLUMNS[0],
              cellProps: ({ row }) =>
                row.id === 'emea'
                  ? { 'aria-labelledby': 'consumer-label' }
                  : { 'aria-label': `Region ${row.name}` },
            },
            COLUMNS[1],
          ]}
        />
      </>,
    );

    expect(
      screen.getByRole('gridcell', { name: 'Region of EMEA' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('gridcell', { name: 'Region France' }),
    ).not.toHaveAttribute('aria-labelledby');
  });
});

describe('what a screen reader says', () => {
  it('reads headers by their title and a tree cell by its value', async () => {
    renderWithRoot(<DataTable {...treeProps} columns={COLUMNS} />);

    const phrases = await readWithScreenReader(
      screen.getByRole('treegrid', { name: 'Orders by region' }),
    );

    expect(phrases).toContainEqual(
      expect.stringMatching(/^row, Region Orders, /),
    );
    expect(phrases).toContain('columnheader, Orders, column index 2');
    expect(phrases).toContain(
      'separator, Resize column Orders, orientated vertically, max value 1000, min value 40',
    );
    expect(phrases).toContain('gridcell, EMEA, column index 1, not selected');
    expect(phrases).toContain('button, Collapse EMEA');
  });
});
