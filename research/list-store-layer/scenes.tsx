/**
 * One collection per page, picked by the query: `?scene=listbox&n=200&sections=1`.
 * Items are made up. `run.mjs` builds this page against each variant of the
 * library and drives it.
 */
import {
  Block,
  CommandMenu,
  DataTable,
  FilterListBox,
  FilterPicker,
  ItemTable,
  ListBox,
  Menu,
  Root,
  SearchComboBox,
  Select,
  Tabs,
  TagInput,
  Tree,
} from '@lib';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';

const query = new URLSearchParams(location.search);
const scene = query.get('scene') ?? 'listbox';
const count = Number(query.get('n') ?? 200);
const hasSections = query.get('sections') === '1';
const SECTION_SIZE = 20;

const AREAS = ['Orders', 'Products', 'Visits', 'Invoices', 'Teams'];
const FIELDS = ['Total amount', 'Created at', 'Status', 'Owner', 'City'];

const items = Array.from({ length: count }, (_, i) => ({
  id: `item-${i}`,
  name: `${AREAS[i % 5]} ${FIELDS[(i * 3) % 5]} ${i + 1}`,
}));
const keys = items.map((item) => item.id);

function options(Component: any) {
  const toOption = (item: (typeof items)[number]) => (
    <Component.Item key={item.id} textValue={item.name}>
      {item.name}
    </Component.Item>
  );

  if (!hasSections) return items.map(toOption);

  const sections: any[] = [];

  for (let start = 0; start < count; start += SECTION_SIZE) {
    sections.push(
      <Component.Section key={`section-${start}`} title={`Group ${start}`}>
        {items.slice(start, start + SECTION_SIZE).map(toOption)}
      </Component.Section>,
    );
  }

  return sections;
}

const listBoxOptions = options(ListBox);

function MultipleControlled() {
  const [selected, setSelected] = useState<any>(['item-1']);

  return (
    <ListBox
      showSelectAll
      isCheckable
      aria-label="Fields"
      selectionMode="multiple"
      selectedKeys={selected}
      height="400px"
      onSelectionChange={setSelected}
    >
      {listBoxOptions as any}
    </ListBox>
  );
}

function Reorderable() {
  const [order, setOrder] = useState(keys);

  return (
    <ListBox
      isReorderable
      aria-label="Fields"
      selectionMode="single"
      height="400px"
      onReorder={setOrder}
    >
      {order.map((key) => listBoxOptions[keys.indexOf(key)]) as any}
    </ListBox>
  );
}

const SCENES: Record<string, () => any> = {
  listbox: () => (
    <ListBox aria-label="Fields" selectionMode="single" height="400px">
      {listBoxOptions as any}
    </ListBox>
  ),
  reorderable: () => <Reorderable />,
  multiple: () => <MultipleControlled />,
  filterlistbox: () => (
    <FilterListBox aria-label="Fields" selectionMode="single" height="400px">
      {options(FilterListBox) as any}
    </FilterListBox>
  ),
  picker: () => (
    <FilterPicker aria-label="Fields" selectionMode="single">
      {options(FilterPicker) as any}
    </FilterPicker>
  ),
  searchcombobox: () => (
    <SearchComboBox aria-label="Fields">
      {options(SearchComboBox) as any}
    </SearchComboBox>
  ),
  menu: () => <Menu aria-label="Fields">{options(Menu) as any}</Menu>,
  commandmenu: () => (
    <CommandMenu aria-label="Fields">{options(CommandMenu) as any}</CommandMenu>
  ),
  select: () => <Select aria-label="Fields">{options(Select) as any}</Select>,
  tree: () => (
    <Tree
      aria-label="Fields"
      treeData={items.map((item) => ({ key: item.id, title: item.name }))}
      height="400px"
    />
  ),
  tabs: () => (
    <Tabs aria-label="Fields" defaultActiveKey="item-0">
      {items.map((item) => (
        <Tabs.Tab key={item.id} title={item.name} />
      ))}
    </Tabs>
  ),
  taginput: () => (
    <TagInput
      aria-label="Fields"
      tagPlacement="inside"
      defaultValue={items.map((item) => item.name)}
    />
  ),
  // Only a table with nested rows has a React Aria state.
  treetable: () => (
    <ItemTable
      ariaLabel="Fields"
      data={items}
      columns={[
        { key: 'name', title: 'Name' },
        { key: 'id', title: 'Id' },
      ]}
      getRowChildren={() => undefined}
      height="400px"
    />
  ),
  datatable: () => (
    <DataTable
      ariaLabel="Fields"
      data={items.map((item) => ({ ...item, area: 'a', owner: 'b' })) as any}
      columns={
        [
          { key: 'name', title: 'Name' },
          { key: 'area', title: 'Area' },
          { key: 'owner', title: 'Owner' },
        ] as any
      }
      height="400px"
    />
  ),
};

(window as any).benchKeys = keys;

createRoot(document.getElementById('root')!).render(
  <Root>
    <button type="button" id="before">
      Before
    </button>
    {/* Off the edges: a popover past one scrolls the page, which closes it. */}
    <Block styles={{ width: '75x', margin: '2x auto' }}>
      {SCENES[scene]()}
    </Block>
  </Root>,
);
