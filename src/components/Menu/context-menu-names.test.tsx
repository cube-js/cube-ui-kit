import { act, fireEvent, renderWithRoot, screen } from '../../test';
import { DataTable } from '../DataTable/DataTable';
import { ItemButton } from '../ItemButton/ItemButton';
import { ItemTable } from '../ItemTable/ItemTable';
import { Tabs } from '../Tabs/Tabs';
import { Tree } from '../Tree/Tree';

import { Menu } from './Menu';

import type { ReactElement } from 'react';
import type { CubeItemActionProps } from '../ItemAction/ItemAction';
import type { CubeMenuProps } from './Menu';

/**
 * The context menus UI Kit opens itself have no trigger on the page to name
 * them. Each takes its own props' name, then the `⋮`'s, then a default.
 */

interface Names {
  menuProps?: Partial<CubeMenuProps<object>>;
  triggerProps?: Partial<CubeItemActionProps>;
}

const MENU = <Menu.Item key="edit">Edit</Menu.Item>;
const ROWS = [{ id: 'a', name: 'Target' }];
const COLUMNS = [{ key: 'name', title: 'Name' }];

const MENUS: {
  menu: string;
  defaultName: string;
  render: (names: Names) => ReactElement;
}[] = [
  {
    menu: 'Tree row',
    defaultName: 'Actions',
    render: ({ menuProps, triggerProps }) => (
      <Tree
        contextMenu
        treeData={[{ key: 'a', title: 'Target' }]}
        menu={MENU}
        menuProps={menuProps}
        menuTriggerProps={triggerProps}
      />
    ),
  },
  {
    menu: 'Tabs',
    defaultName: 'Actions',
    render: ({ menuProps, triggerProps }) => (
      <Tabs
        contextMenu
        menu={MENU}
        menuProps={menuProps}
        menuTriggerProps={triggerProps}
      >
        <Tabs.Tab key="a" title="Target" />
      </Tabs>
    ),
  },
  {
    menu: 'Tab',
    defaultName: 'Actions',
    render: ({ menuProps, triggerProps }) => (
      <Tabs
        contextMenu
        menu={MENU}
        menuTriggerProps={{ 'aria-label': triggerProps && 'Overridden' }}
      >
        <Tabs.Tab
          key="a"
          title="Target"
          menuProps={menuProps}
          menuTriggerProps={triggerProps}
        />
      </Tabs>
    ),
  },
  {
    menu: 'ItemButton',
    defaultName: 'Actions',
    render: ({ menuProps, triggerProps }) => (
      <ItemButton
        contextMenu
        menu={MENU}
        menuProps={menuProps}
        menuTriggerProps={triggerProps}
      >
        Target
      </ItemButton>
    ),
  },
  {
    menu: 'table column, from the table',
    defaultName: 'Column menu',
    render: ({ menuProps, triggerProps }) => (
      <ItemTable
        data={[]}
        columns={[{ key: 'name', title: 'Target', header: { menu: MENU } }]}
        columnMenuProps={menuProps}
        columnMenuTriggerProps={triggerProps}
      />
    ),
  },
  {
    menu: 'table column, from the column',
    defaultName: 'Column menu',
    render: ({ menuProps, triggerProps }) => (
      <ItemTable
        data={[]}
        columns={[
          {
            key: 'name',
            title: 'Target',
            header: { menu: MENU, menuProps, menuTriggerProps: triggerProps },
          },
        ]}
        columnMenuTriggerProps={{ 'aria-label': triggerProps && 'Overridden' }}
      />
    ),
  },
];

const openedMenu = () => {
  act(() => {
    fireEvent.contextMenu(screen.getByText('Target'), { button: 2 });
  });

  return screen.getByRole('menu');
};

const renderNamed = (element: ReactElement) =>
  renderWithRoot(
    <>
      <h2 id="outside-name">Outside name</h2>
      {element}
    </>,
  );

describe.each(MENUS)('the $menu context menu', ({ defaultName, render }) => {
  it.each<[string, Names, string]>([
    ['a default', {}, defaultName],
    [
      'a default when its own aria-label is empty',
      { menuProps: { 'aria-label': '' } },
      defaultName,
    ],
    [
      'the ⋮’s aria-label',
      { triggerProps: { 'aria-label': 'Trigger name' } },
      'Trigger name',
    ],
    [
      'its own aria-label before the ⋮’s',
      {
        menuProps: { 'aria-label': 'Menu name' },
        triggerProps: { 'aria-label': 'Trigger name' },
      },
      'Menu name',
    ],
  ])('is named by %s', (_, names, expected) => {
    renderNamed(render(names));

    const menu = openedMenu();

    expect(menu).toHaveAccessibleName(expected);
    expect(menu).not.toHaveAttribute('aria-labelledby');
  });

  it('is named by its own aria-labelledby, with no default beside it', () => {
    renderNamed(render({ menuProps: { 'aria-labelledby': 'outside-name' } }));

    const menu = openedMenu();

    expect(menu).toHaveAccessibleName('Outside name');
    expect(menu).not.toHaveAttribute('aria-label');
  });
});

describe('the table row context menu', () => {
  it.each([
    ['a default', undefined, 'Row actions'],
    ['the ⋮’s aria-label', { 'aria-label': 'Trigger name' }, 'Trigger name'],
  ])('is named by %s', (_, rowMenuTriggerProps, expected) => {
    renderWithRoot(
      <ItemTable
        rowContextMenu
        data={ROWS}
        columns={COLUMNS}
        rowMenu={() => MENU}
        rowMenuTriggerProps={rowMenuTriggerProps}
      />,
    );

    expect(openedMenu()).toHaveAccessibleName(expected);
  });
});

it('names the table cell menu', () => {
  renderWithRoot(
    <DataTable data={ROWS} columns={COLUMNS} cellMenu={() => MENU} />,
  );

  expect(openedMenu()).toHaveAccessibleName('Cell menu');
});

// `ItemAction` names an icon-only action after its tooltip, and a visible
// label names it on its own: the default takes neither place.
describe('the ⋮ of a tab', () => {
  it.each<[string, Partial<CubeItemActionProps>, string]>([
    ['a default', {}, 'Actions'],
    ['its aria-label', { 'aria-label': 'Tab tools' }, 'Tab tools'],
    ['its tooltip', { tooltip: 'Tab tools' }, 'Tab tools'],
    [
      'the title of its tooltip',
      { tooltip: { title: 'Tab tools' } },
      'Tab tools',
    ],
    ['its visible label', { children: 'More' }, 'More'],
    ['its visible label as an element', { children: <b>More</b> }, 'More'],
  ])('is named by %s', (_, menuTriggerProps, expected) => {
    renderWithRoot(
      <Tabs menu={MENU} menuTriggerProps={menuTriggerProps}>
        <Tabs.Tab key="a" title="Target" />
      </Tabs>,
    );

    expect(
      screen.getByRole('button', { name: expected, hidden: true }),
    ).toBeInTheDocument();
  });

  it.each<[string, Partial<CubeItemActionProps>]>([
    ['tooltip', { tooltip: 'Tab tools' }],
    ['visible label', { children: 'Tab tools' }],
  ])('gives its %s to the context menu too', (_, menuTriggerProps) => {
    renderWithRoot(
      <Tabs contextMenu menu={MENU} menuTriggerProps={menuTriggerProps}>
        <Tabs.Tab key="a" title="Target" />
      </Tabs>,
    );

    expect(openedMenu()).toHaveAccessibleName('Tab tools');
  });
});
