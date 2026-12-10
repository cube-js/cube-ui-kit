import { cdp } from 'vitest/browser';

import { renderWithRoot, screen } from '../../test';
import { DataTable } from '../DataTable/DataTable';
import { Menu } from '../Menu';

import type { CubeDataTableColumn } from '../DataTable/types';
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
    children: [{ id: 'fr', name: 'France', orders: 40 }],
  },
  { id: 'apac', name: 'APAC', orders: 7 },
];

const COLUMNS: CubeDataTableColumn<Row>[] = [
  { key: 'name', title: 'Region' },
  {
    key: 'orders',
    title: 'Orders',
    dataType: 'number',
    header: { menu: <Menu.Item key="pin">Pin column</Menu.Item> },
  },
  {
    key: 'share',
    getValue: (row) => row.orders / 111,
    dataType: 'number',
    header: { render: () => <span>Share</span> },
  },
];

const treeProps = {
  data: DATA,
  columns: COLUMNS,
  rowKey: 'id',
  getRowChildren: (row: Row) => row.children,
  defaultExpandedKeys: ['emea'],
};

interface Frame {
  frame: { id: string; url: string };
  childFrames?: Frame[];
}

interface AXNode {
  ignored: boolean;
  role?: { value: string };
  name?: { value: string };
}

function findFrame(tree: Frame, url: string): Frame['frame'] | undefined {
  if (tree.frame.url === url) return tree.frame;

  for (const child of tree.childFrames ?? []) {
    const found = findFrame(child, url);

    if (found) return found;
  }

  return undefined;
}

/**
 * Chrome's own names for the elements of `role` in this test's frame, from
 * its accessibility tree, sorted. Testing Library's `name` is
 * dom-accessibility-api's, which follows the spec where Chrome does not
 * always: Chrome reads a focusable separator's value into the name of the
 * header around it ("Orders 150").
 */
async function chromeNames(role: string) {
  const { frameTree } = (await cdp().send('Page.getFrameTree')) as {
    frameTree: Frame;
  };
  const frame = findFrame(frameTree, location.href);
  const { nodes } = (await cdp().send('Accessibility.getFullAXTree', {
    frameId: frame!.id,
  })) as { nodes: AXNode[] };

  return nodes
    .filter((node) => !node.ignored && node.role?.value === role)
    .map((node) => node.name?.value ?? '')
    .sort();
}

describe('Chrome’s names for table headers and tree cells', () => {
  it('names a resizable header by its title, and its resizer and menu trigger by their column', async () => {
    renderWithRoot(<DataTable data={DATA} columns={COLUMNS} />);

    await screen.findAllByRole('separator');

    expect(await chromeNames('columnheader')).toEqual([
      'Orders',
      'Region',
      'Share',
    ]);
    expect(await chromeNames('separator')).toEqual([
      'Resize column Orders',
      'Resize column Region',
      'Resize column Share',
    ]);
    expect(await chromeNames('button')).toEqual(['Column menu Orders']);
  });

  it('names a tree cell whose value renders empty by its content, toggle included', async () => {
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

    await screen.findByText('France');

    // accname step 2B: an empty `aria-labelledby` result falls through to the
    // cell's content. jsdom's dom-accessibility-api returns the empty name.
    expect(await chromeNames('gridcell')).toContain('Collapse EMEA');
  });

  it('names a tree cell and a group row’s cell by their value', async () => {
    const { unmount } = renderWithRoot(<DataTable {...treeProps} />);

    await screen.findByText('France');

    expect(await chromeNames('gridcell')).toContain('EMEA');
    expect(await chromeNames('gridcell')).toContain('France');
    expect(await chromeNames('button')).toContain('Collapse EMEA');
    unmount();

    renderWithRoot(
      <DataTable
        {...treeProps}
        showRowNumbers
        isFullWidthRow={({ tree }: CubeTableRowContext<Row>) =>
          !!tree?.hasChildren
        }
      />,
    );

    await screen.findByText('France');

    expect(
      screen.getByText('EMEA').closest('[role="gridcell"]'),
    ).toHaveAttribute('data-full-width');
    expect(await chromeNames('gridcell')).toContain('EMEA');
    expect(await chromeNames('gridcell')).not.toContainEqual(
      expect.stringContaining('Collapse'),
    );
  });
});
