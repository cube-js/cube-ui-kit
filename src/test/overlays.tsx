import { parseDate } from '@internationalized/date';
import { screen, waitFor } from '@testing-library/react';
import { userEvent } from 'vitest/browser';

import { Button } from '../components/Button/Button';
import { ColorPicker } from '../components/ColorPicker/ColorPicker';
import { ComboBox } from '../components/ComboBox/ComboBox';
import { CommandMenu } from '../components/CommandMenu/CommandMenu';
import { Content } from '../components/Content/Content';
import { DatePicker } from '../components/DatePicker/DatePicker';
import { Dialog } from '../components/Dialog/Dialog';
import { DialogTrigger } from '../components/Dialog/DialogTrigger';
import { FilterPicker } from '../components/FilterPicker/FilterPicker';
import { Menu } from '../components/Menu/Menu';
import { MenuTrigger } from '../components/Menu/MenuTrigger';
import { useContextMenu } from '../components/Menu/use-context-menu';
import { Picker } from '../components/Picker/Picker';
import { Select } from '../components/Select/Select';

import type { ReactElement } from 'react';

export interface OverlayCase {
  name: string;
  /** The overlay with its trigger, and `rows` where it has rows. */
  render: (rows: string[]) => ReactElement;
  /** The element that has focus before it opens, and gets it back. */
  trigger: () => HTMLElement;
  /** The keys that open it from its trigger. */
  openKeys: string;
  /** Brings the trigger on screen, when it isn't from the start. */
  showTrigger?: () => Promise<void>;
  /** The open overlay's role and accessible name. */
  role: 'menu' | 'listbox' | 'dialog';
  label: string;
  /** It leaves the page at once, with no closing animation. */
  hasNoExit?: boolean;
  /** Focus stays on the trigger while it is open. */
  keepsFocus?: boolean;
  /** Tab closes it and moves on, or stays inside. Or why it does neither. */
  tab: 'closes' | 'stays' | { skip: string };
  /** A backdrop covers the page, so a press outside lands on it. */
  hasBackdrop?: boolean;
  /** It holds no rows of the caller's. */
  hasNoRows?: boolean;
}

const button = (name = 'Open') => screen.getByRole('button', { name });
const menuItem = (name: string) => screen.getByRole('menuitem', { name });

function menuItems(rows: string[]) {
  return rows.map((row) => <Menu.Item key={row}>{row}</Menu.Item>);
}

function submenu(rows: string[]) {
  return (
    <Menu.SubMenuTrigger key="share-menu">
      <Menu.Item key="share">Share</Menu.Item>
      <Menu>{menuItems(rows)}</Menu>
    </Menu.SubMenuTrigger>
  );
}

function ContextMenuTarget({ rows }: { rows: string[] }) {
  const { targetRef, rendered } = useContextMenu<HTMLButtonElement>(() => (
    <Menu aria-label="Row actions">{menuItems(rows)}</Menu>
  ));

  return (
    <>
      <button ref={targetRef} type="button">
        Open
      </button>
      {rendered}
    </>
  );
}

function dialog(type: 'popover' | 'modal' | 'tray', rows: string[]) {
  return (
    <DialogTrigger type={type}>
      <Button>Open</Button>
      <Dialog aria-label="Details">
        <Content>
          <Button>First</Button>
          {rows.map((row) => (
            <div key={row}>{row}</div>
          ))}
        </Content>
      </Dialog>
    </DialogTrigger>
  );
}

/**
 * Every kind of overlay, with what it promises. `overlays.browser.test.tsx`
 * runs the same steps over each: add a new overlay here, and nothing else.
 */
export const overlayCases: OverlayCase[] = [
  {
    name: 'MenuTrigger',
    render: (rows) => (
      <MenuTrigger>
        <Button>Open</Button>
        <Menu>{menuItems(rows)}</Menu>
      </MenuTrigger>
    ),
    trigger: button,
    openKeys: '{Enter}',
    role: 'menu',
    label: 'Open',
    tab: 'closes',
  },
  {
    name: 'MenuTrigger as a tray',
    render: (rows) => (
      <MenuTrigger mobileType="tray">
        <Button>Open</Button>
        <Menu>{menuItems(rows)}</Menu>
      </MenuTrigger>
    ),
    trigger: button,
    openKeys: '{Enter}',
    role: 'menu',
    label: 'Open',
    tab: { skip: 'focus leaves the open tray (CUB-12603)' },
    hasBackdrop: true,
  },
  {
    name: 'Menu.SubMenuTrigger',
    render: (rows) => (
      <MenuTrigger>
        <Button>Open</Button>
        <Menu>{submenu(rows)}</Menu>
      </MenuTrigger>
    ),
    showTrigger: async () => {
      button().focus();
      await userEvent.keyboard('{Enter}');
      await waitFor(() => expect(menuItem('Share')).toHaveFocus());
    },
    trigger: () => menuItem('Share'),
    openKeys: '{ArrowRight}',
    role: 'menu',
    label: 'Share',
    hasNoExit: true,
    tab: 'closes',
  },
  {
    name: 'Menu.SubMenuTrigger of an inline menu',
    render: (rows) => <Menu aria-label="Actions">{submenu(rows)}</Menu>,
    trigger: () => menuItem('Share'),
    openKeys: '{ArrowRight}',
    role: 'menu',
    label: 'Share',
    hasNoExit: true,
    tab: { skip: 'the submenu stays open (CUB-12604)' },
  },
  {
    name: 'useContextMenu',
    render: (rows) => <ContextMenuTarget rows={rows} />,
    trigger: button,
    openKeys: '{Shift>}{F10}{/Shift}',
    role: 'menu',
    label: 'Row actions',
    hasNoExit: true,
    tab: 'closes',
  },
  {
    name: 'CommandMenu as a tray',
    render: (rows) => (
      <MenuTrigger mobileType="tray">
        <Button>Open</Button>
        <CommandMenu>
          {rows.map((row) => (
            <CommandMenu.Item key={row}>{row}</CommandMenu.Item>
          ))}
        </CommandMenu>
      </MenuTrigger>
    ),
    trigger: button,
    openKeys: '{Enter}',
    role: 'menu',
    label: 'Open',
    tab: { skip: 'focus leaves the open tray (CUB-12603)' },
    hasBackdrop: true,
  },
  {
    name: 'Select',
    render: (rows) => (
      <Select label="Fruit">
        {rows.map((row) => (
          <Select.Item key={row}>{row}</Select.Item>
        ))}
      </Select>
    ),
    trigger: () => button('Fruit'),
    openKeys: '{Enter}',
    role: 'listbox',
    label: 'Fruit',
    tab: 'closes',
  },
  {
    name: 'ComboBox',
    render: (rows) => (
      <ComboBox label="Fruit">
        {rows.map((row) => (
          <ComboBox.Item key={row}>{row}</ComboBox.Item>
        ))}
      </ComboBox>
    ),
    trigger: () => screen.getByRole('combobox', { name: 'Fruit' }),
    openKeys: '{ArrowDown}',
    role: 'listbox',
    label: 'Fruit',
    keepsFocus: true,
    tab: 'closes',
  },
  {
    name: 'Picker',
    render: (rows) => (
      <Picker label="Fruit">
        {rows.map((row) => (
          <Picker.Item key={row}>{row}</Picker.Item>
        ))}
      </Picker>
    ),
    trigger: () => button('Fruit'),
    openKeys: '{Enter}',
    role: 'dialog',
    label: 'Fruit Picker',
    tab: 'stays',
  },
  {
    name: 'FilterPicker',
    render: (rows) => (
      <FilterPicker label="Fruit">
        {rows.map((row) => (
          <FilterPicker.Item key={row}>{row}</FilterPicker.Item>
        ))}
      </FilterPicker>
    ),
    trigger: () => button('Fruit'),
    openKeys: '{Enter}',
    role: 'dialog',
    label: 'Fruit Picker',
    tab: 'stays',
  },
  {
    name: 'DatePicker',
    render: () => (
      <DatePicker label="Day" defaultValue={parseDate('2026-10-09')} />
    ),
    trigger: () => button('Calendar Day'),
    openKeys: '{Enter}',
    role: 'dialog',
    label: 'Calendar Day',
    tab: 'stays',
    hasNoRows: true,
  },
  {
    name: 'ColorPicker',
    render: () => <ColorPicker label="Color" defaultValue="#ff0000" />,
    trigger: () => button('Color'),
    openKeys: '{Enter}',
    role: 'dialog',
    label: 'Color picker',
    tab: 'stays',
    hasNoRows: true,
  },
  {
    name: 'DialogTrigger as a popover',
    render: (rows) => dialog('popover', rows),
    trigger: button,
    openKeys: '{Enter}',
    role: 'dialog',
    label: 'Details',
    tab: 'stays',
  },
  {
    name: 'DialogTrigger as a modal',
    render: (rows) => dialog('modal', rows),
    trigger: button,
    openKeys: '{Enter}',
    role: 'dialog',
    label: 'Details',
    tab: 'stays',
    hasBackdrop: true,
  },
  {
    name: 'DialogTrigger as a tray',
    render: (rows) => dialog('tray', rows),
    trigger: button,
    openKeys: '{Enter}',
    role: 'dialog',
    label: 'Details',
    tab: 'stays',
    hasBackdrop: true,
  },
];
