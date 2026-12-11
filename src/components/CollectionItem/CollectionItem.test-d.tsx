import { ComboBox } from '../ComboBox/ComboBox';
import { CommandMenu } from '../CommandMenu/CommandMenu';
import { FilterListBox } from '../FilterListBox/FilterListBox';
import { FilterPicker } from '../FilterPicker/FilterPicker';
import { ListBox } from '../ListBox/ListBox';
import { Menu } from '../Menu/Menu';
import { Picker } from '../Picker/Picker';
import { SearchComboBox } from '../SearchComboBox/SearchComboBox';
import { Select } from '../Select/Select';

import { CollectionItem } from './CollectionItem';

export const comboBoxHref = (
  // @ts-expect-error Value-selection options do not accept destinations.
  <ComboBox.Item href="/workbooks">Workbooks</ComboBox.Item>
);
export const comboBoxTo = (
  // @ts-expect-error The arbitrary metadata index must not allow `to`.
  <ComboBox.Item to="/workbooks">Workbooks</ComboBox.Item>
);
// SearchComboBox holds no value, so a suggestion may lead somewhere.
export const searchComboBoxHref = (
  <SearchComboBox.Item href="/workbooks">Workbooks</SearchComboBox.Item>
);
export const searchComboBoxTo = (
  <SearchComboBox.Item to="/workbooks" navigationOptions={{ replace: true }}>
    Workbooks
  </SearchComboBox.Item>
);
export const selectHref = (
  // @ts-expect-error Select options select a value rather than navigate.
  <Select.Item href="/workbooks">Workbooks</Select.Item>
);
export const listBoxHref = (
  // @ts-expect-error ListBox options select a value rather than navigate.
  <ListBox.Item href="/workbooks">Workbooks</ListBox.Item>
);
export const pickerHref = (
  // @ts-expect-error Picker options select a value rather than navigate.
  <Picker.Item href="/workbooks">Workbooks</Picker.Item>
);
export const filterPickerHref = (
  // @ts-expect-error FilterPicker options select a value rather than navigate.
  <FilterPicker.Item href="/workbooks">Workbooks</FilterPicker.Item>
);
export const filterListBoxHref = (
  // @ts-expect-error FilterListBox options select a value rather than navigate.
  <FilterListBox.Item href="/workbooks">Workbooks</FilterListBox.Item>
);
export const collectionItemHref = (
  // @ts-expect-error The generic collection item is a value-selection option.
  <CollectionItem href="/workbooks">Workbooks</CollectionItem>
);
export const collectionItemNavigationOptions = (
  // @ts-expect-error Router options belong to navigation items.
  <CollectionItem navigationOptions={{ replace: true }}>
    Workbooks
  </CollectionItem>
);

export const menuPinnedActions = (
  // @ts-expect-error A control pinned inside a menu row is one no key reaches.
  <Menu.Item pinnedActions={<Menu.Item.Action aria-label="Dismiss" />}>
    Build failed
  </Menu.Item>
);
export const commandMenuPinnedActions = (
  // @ts-expect-error CommandMenu items are menu rows too.
  <CommandMenu.Item pinnedActions={<Menu.Item.Action aria-label="Dismiss" />}>
    Build failed
  </CommandMenu.Item>
);

export const menuHref = <Menu.Item href="/workbooks">Workbooks</Menu.Item>;
export const menuTo = (
  <Menu.Item
    to={{ pathname: '/workbooks' }}
    navigationOptions={{ replace: true }}
  >
    Workbooks
  </Menu.Item>
);
export const commandMenuHref = (
  <CommandMenu.Item href="/workbooks" target="_blank" rel="noopener">
    Workbooks
  </CommandMenu.Item>
);
export const commandMenuTo = (
  <CommandMenu.Item
    to={{ pathname: '/workbooks', search: '?view=table' }}
    navigationOptions={{ replace: true, state: { source: 'palette' } }}
    onAction={() => {}}
  >
    Workbooks
  </CommandMenu.Item>
);
export const metadata = (
  <ComboBox.Item customMetadata="workbooks">Workbooks</ComboBox.Item>
);
