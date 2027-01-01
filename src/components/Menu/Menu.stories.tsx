// @ts-nocheck
// NOTE: Type checking is disabled in this Storybook file to prevent
// noisy errors from complex generic typings that do not affect runtime behaviour.
import {
  IconBook,
  IconBulb,
  IconCircleCheckFilled,
  IconDotsVertical,
  IconPlus,
  IconReload,
} from '@tabler/icons-react';
import { useEffect, useRef, useState } from 'react';
import { expect, findByRole, userEvent, waitFor, within } from 'storybook/test';

import { CheckIcon } from '../../icons/CheckIcon';
import { CloseCircleIcon } from '../../icons/CloseCircleIcon';
import { CloseIcon } from '../../icons/CloseIcon';
import { CopyIcon } from '../../icons/CopyIcon';
import { DirectionIcon } from '../../icons/DirectionIcon';
import { EditIcon } from '../../icons/EditIcon';
import { FolderIcon } from '../../icons/FolderIcon';
import { Icon } from '../../icons/Icon';
import { MoreIcon } from '../../icons/MoreIcon';
import { PlusIcon } from '../../icons/PlusIcon';
import { TrashIcon } from '../../icons/TrashIcon';
import { NO_SNAPSHOT } from '../../stories/chromatic';
import { waitForOverlay, waitForTransitions } from '../../stories/interactions';
import { baseProps } from '../../stories/lists/base-props';
import { Alert } from '../Alert/Alert';
import { AlertDialog } from '../AlertDialog/AlertDialog';
import { Block } from '../Block/Block';
import { Button } from '../Button/Button';
import { Card } from '../Card/Card';
import { ComboBox } from '../ComboBox/ComboBox';
import { Content } from '../Content/Content';
import { Dialog } from '../Dialog/Dialog';
import { DialogContainer } from '../Dialog/DialogContainer';
import { DialogTrigger } from '../Dialog/DialogTrigger';
import { useDialogContainer } from '../Dialog/use-dialog-container';
import { FilterPicker } from '../FilterPicker/FilterPicker';
import { Flex } from '../Flex/Flex';
import { Flow } from '../Flow/Flow';
import { Header } from '../Header/Header';
import { ItemAction } from '../ItemAction/ItemAction';
import { Paragraph } from '../Paragraph/Paragraph';
import { Select } from '../Select/Select';
import { Space } from '../Space/Space';
import { Text } from '../Text/Text';
import { Title } from '../Title/Title';

import { Menu } from './Menu';
import { MenuTrigger } from './MenuTrigger';
import { useAnchoredMenu } from './use-anchored-menu';
import { useContextMenu } from './use-context-menu';

export default {
  title: 'Actions/Menu',
  component: Menu,
  parameters: {
    controls: {
      exclude: baseProps,
    },
  },
  argTypes: {
    /* Content */
    children: {
      control: { type: null },
      description: 'Menu items and sections as static children',
      table: {
        type: { summary: 'ReactNode' },
      },
    },
    items: {
      control: { type: null },
      description: 'Item objects for dynamic collections',
      table: {
        type: { summary: 'Iterable<T>' },
      },
    },
    header: {
      control: { type: 'text' },
      description: "The menu's title, or other content above its items",
      table: {
        type: { summary: 'ReactNode' },
      },
    },
    footer: {
      control: { type: 'text' },
      description: 'Optional footer content',
      table: {
        type: { summary: 'ReactNode' },
      },
    },

    /* Selection */
    selectionMode: {
      options: ['none', 'single', 'multiple'],
      control: { type: 'radio' },
      description: 'Type of selection allowed in the menu',
      table: {
        type: { summary: "'none' | 'single' | 'multiple'" },
        defaultValue: { summary: 'none' },
      },
    },
    selectedKeys: {
      control: { type: null },
      description: 'Currently selected keys (controlled)',
      table: {
        type: { summary: 'Iterable<Key>' },
      },
    },
    defaultSelectedKeys: {
      control: { type: null },
      description: 'Initially selected keys (uncontrolled)',
      table: {
        type: { summary: 'Iterable<Key>' },
      },
    },

    disabledKeys: {
      control: { type: null },
      description: 'Keys of items that should appear disabled',
      table: {
        type: { summary: 'Iterable<Key>' },
      },
    },

    /* Focus and Navigation */
    autoFocus: {
      control: { type: 'boolean' },
      description: 'Whether to auto-focus the menu when it opens',
      table: {
        type: { summary: 'boolean | FocusStrategy' },
        defaultValue: { summary: false },
      },
    },
    shouldFocusWrap: {
      control: { type: 'boolean' },
      description: 'Whether keyboard navigation should wrap around',
      table: {
        type: { summary: 'boolean' },
        defaultValue: { summary: true },
      },
    },

    /* Styling */
    size: {
      options: ['medium', 'large'],
      control: { type: 'radio' },
      description: 'Size of the menu items',
      table: {
        type: { summary: "'medium' | 'large'" },
        defaultValue: { summary: 'medium' },
      },
    },
    styles: {
      control: { type: null },
      description: 'Custom styles for the menu container',
      table: {
        type: { summary: 'Styles' },
      },
    },
    itemStyles: {
      control: { type: null },
      description: 'Custom styles for menu items',
      table: {
        type: { summary: 'Styles' },
      },
    },
    sectionStyles: {
      control: { type: null },
      description: 'Custom styles for section containers',
      table: {
        type: { summary: 'Styles' },
      },
    },
    sectionHeadingStyles: {
      control: { type: null },
      description: 'Custom styles for section headings',
      table: {
        type: { summary: 'Styles' },
      },
    },

    /* Events */
    onAction: {
      action: 'action',
      description: 'Handler called when an item is activated',
      table: {
        type: { summary: '(key: Key) => void' },
      },
    },
    onSelectionChange: {
      action: 'selectionChange',
      description: 'Handler called when selection changes',
      table: {
        type: { summary: '(keys: Selection) => void' },
      },
    },
    onClose: {
      action: 'close',
      description: 'Handler called when menu should close',
      table: {
        type: { summary: '() => void' },
      },
    },

    /* Accessibility */
    id: {
      control: { type: 'text' },
      description: 'Unique identifier for the menu',
      table: {
        type: { summary: 'string' },
      },
    },
    'aria-label': {
      control: { type: 'text' },
      description: 'Accessibility label for the menu',
      table: {
        type: { summary: 'string' },
      },
    },
    'aria-labelledby': {
      control: { type: 'text' },
      description: 'ID of element that labels the menu',
      table: {
        type: { summary: 'string' },
      },
    },

    /* Layout */
    width: {
      control: { type: 'text' },
      description: 'Width of the menu',
      table: {
        type: { summary: 'string | number' },
      },
    },
    height: {
      control: { type: 'text' },
      description: 'Height of the menu',
      table: {
        type: { summary: 'string | number' },
      },
    },

    /* Quality Assurance */
    qa: {
      control: { type: 'text' },
      description: 'Test identifier for the menu',
      table: {
        type: { summary: 'string' },
      },
    },

    menuStyles: {
      control: { type: null },
      description: 'Custom styles for the inner menu list element',
      table: {
        type: { summary: 'Styles' },
      },
    },
    headerStyles: {
      control: { type: null },
      description: "The header's layout, spacing and fill",
      table: {
        type: { summary: 'Styles' },
      },
    },
    footerStyles: {
      control: { type: null },
      description: "The footer's layout, spacing and fill",
      table: {
        type: { summary: 'Styles' },
      },
    },
  },
};

const MenuTemplate = (props) => {
  return (
    <Menu id="menu" {...props} width="340px">
      <Menu.Item key="1">Item 1</Menu.Item>
      <Menu.Item key="2">Item 2</Menu.Item>
      <Menu.Item key="3">Item 3</Menu.Item>
      <Menu.Item key="4">Item 4</Menu.Item>
    </Menu>
  );
};

export const Default = ({ ...props }) => {
  const menu = (
    <Menu id="menu" {...props} width="220px">
      <Menu.Item key="copy" hotkeys="Ctrl+C">
        Copy
      </Menu.Item>
      <Menu.Item key="paste" hotkeys="Ctrl+V">
        Paste
      </Menu.Item>
      <Menu.Item key="cut" hotkeys="Ctrl+X">
        Cut
      </Menu.Item>
    </Menu>
  );

  return (
    <Space
      gap="10x"
      placeContent="start start"
      placeItems="start"
      height="400px"
    >
      {menu}

      <MenuTrigger>
        <Button
          size="small"
          icon={<MoreIcon />}
          aria-label="Open Context Menu"
        />
        {menu}
      </MenuTrigger>
    </Space>
  );
};

export const DifferentSizes = ({ ...props }) => (
  <Space gap="2x" flow="column" placeItems="start">
    <Title level={5}>Medium Menu</Title>
    <Menu id="medium-menu" {...props} size="medium" width="200px">
      <Menu.Item key="copy" hotkeys="Ctrl+C">
        Copy
      </Menu.Item>
      <Menu.Item key="paste" hotkeys="Ctrl+V">
        Paste
      </Menu.Item>
      <Menu.Item key="cut" hotkeys="Ctrl+X">
        Cut
      </Menu.Item>
    </Menu>

    <Title level={5}>Large Menu</Title>
    <Menu id="large-menu" {...props} size="large" width="200px">
      <Menu.Item key="copy" hotkeys="Ctrl+C">
        Copy
      </Menu.Item>
      <Menu.Item key="paste" hotkeys="Ctrl+V">
        Paste
      </Menu.Item>
      <Menu.Item key="cut" hotkeys="Ctrl+X">
        Cut
      </Menu.Item>
    </Menu>
  </Space>
);

DifferentSizes.parameters = {
  docs: {
    description: {
      story:
        'Menu supports two sizes: `medium` (default) and `large` to accommodate different interface requirements.',
    },
  },
};

export const DisabledKeys = ({ ...props }) => {
  const menu = (
    <Menu id="menu" disabledKeys={['copy', 'cut']} {...props} width="220px">
      <Menu.Item
        key="copy"
        hotkeys="Ctrl+C"
        description="Select some text first"
      >
        Copy
      </Menu.Item>
      <Menu.Item key="paste" hotkeys="Ctrl+V">
        Paste
      </Menu.Item>
      <Menu.Item key="cut" hotkeys="Ctrl+X">
        Cut
      </Menu.Item>
    </Menu>
  );

  return (
    <Space
      gap="10x"
      placeContent="start start"
      placeItems="start"
      height="400px"
    >
      {menu}

      <MenuTrigger>
        <Button
          size="small"
          icon={<MoreIcon />}
          aria-label="Open Context Menu"
        />
        {menu}
      </MenuTrigger>
    </Space>
  );
};

// The keyboard reaches a disabled item, as in WAI-ARIA menus, and the snapshot
// shows it focused: the row keeps the focus highlight with its dimmed label.
DisabledKeys.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const paste = await canvas.findByRole('menuitem', { name: 'Paste' });

  paste.focus();
  await userEvent.keyboard('{ArrowUp}');

  const copy = canvas.getByRole('menuitem', { name: 'Copy' });

  await waitFor(() => expect(copy).toHaveFocus());
  expect(copy).toHaveAttribute('aria-disabled', 'true');
};

export const InsideModal = () => {
  return (
    <DialogContainer>
      <AlertDialog
        content={
          <MenuTrigger>
            <Button
              size="small"
              icon={<MoreIcon />}
              qa="ContextMenuButton"
              aria-label="Open Context Menu"
            />
            <Menu
              qa="ContextMenuList"
              id="menu"
              width="220px"
              selectionMode="multiple"
            >
              <Menu.Item key="red" suffix="Ctr+C">
                Copy
              </Menu.Item>
              <Menu.Item key="orange" suffix="Ctr+V">
                Paste
              </Menu.Item>
              <Menu.Item key="yellow" suffix="Ctr+X">
                Cut
              </Menu.Item>
            </Menu>
          </MenuTrigger>
        }
      />
    </DialogContainer>
  );
};

InsideModal.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);

  // The menu is placed against the button at the click, so the dialog has to
  // stop sliding in first.
  await waitForOverlay('alertdialog');
  await waitForTransitions();

  await userEvent.click(await canvas.findByTestId('ContextMenuButton'));

  await waitForOverlay('menu');
  await waitForTransitions();
};

export const Sections = (props) => {
  return (
    <Block padding="2.5x" width="340px">
      <Menu id="menu-search" {...props}>
        <Menu.Section key="line-items" title="Line Items">
          <Menu.Item key="created">Created At</Menu.Item>
          <Menu.Item key="name">Name</Menu.Item>
          <Menu.Item key="description">Descriptions</Menu.Item>
        </Menu.Section>
        <Menu.Section key="without-title">
          <Menu.Item key="paste">Paste</Menu.Item>
          <Menu.Item key="copy">Copy</Menu.Item>
        </Menu.Section>
        <Menu.Section title="Orders">
          <Menu.Item key="status">Status</Menu.Item>
          <Menu.Item key="completed">Completed At</Menu.Item>
        </Menu.Section>
      </Menu>
    </Block>
  );
};

export const StyledSectionsAndItems = (props) => {
  return (
    <Block padding="2.5x" width="340px">
      <Menu id="menu-search" {...props}>
        <Menu.Section key="line-items" title="Line Items">
          <Menu.Item key="created">Created At</Menu.Item>
          <Menu.Item key="name">Name</Menu.Item>
          <Menu.Item key="description">Descriptions</Menu.Item>
        </Menu.Section>
        <Menu.Section title="Orders">
          <Menu.Item key="status">Status</Menu.Item>
          <Menu.Item key="completed">Completed At</Menu.Item>
        </Menu.Section>
      </Menu>
    </Block>
  );
};
StyledSectionsAndItems.args = {
  itemStyles: { color: 'red' },
  sectionHeadingStyles: { color: 'blue' },
  sectionStyles: { padding: '1x' },
};

export const GitActions = (props) => {
  const bulbIcon = <IconBulb />;
  const successIcon = (
    <Icon color="#success">
      <IconCircleCheckFilled />
    </Icon>
  );
  const stuffText = (
    <Text nowrap color="inherit">
      Suff
    </Text>
  );

  return (
    <Space gap="10x" placeContent="start start" alignItems="start">
      <Menu id="menu" {...props} header="Git Actions">
        <Menu.Item key="red">Merge to master</Menu.Item>
        <Menu.Item key="orange" mods={{ hovered: true }}>
          Merge to master (hovered)
        </Menu.Item>
        <Menu.Item key="yellow" suffix="Suff" mods={{ disabled: true }}>
          Merge to master (disabled)
        </Menu.Item>
        <Menu.Item
          key="green"
          suffix={
            <Flex gap="0.5x">
              {bulbIcon}
              {stuffText}
            </Flex>
          }
        >
          Merge to master
        </Menu.Item>
        <Menu.Item
          key="blue"
          mods={{ pressed: true }}
          suffix={
            <Space gap="0.5x">
              {successIcon}
              {stuffText}
            </Space>
          }
        >
          Merge to master (pressed)
        </Menu.Item>
        <Menu.Item key="purple" suffix={successIcon}>
          Merge to master
        </Menu.Item>
        <Menu.Item key="asdasd" suffix={<Flex gap="0.5x">{bulbIcon}</Flex>}>
          Merge to master
        </Menu.Item>
      </Menu>
    </Space>
  );
};

export const MenuSelectableSingle = (props) => {
  const [selectedKeys, setSelectedKeys] = useState(['1']);
  const onSelectionChange = (keys) => {
    setSelectedKeys(keys);
  };

  return MenuTemplate({
    ...props,
    selectionMode: 'single',
    selectedKeys,
    onSelectionChange,
  });
};

export const MenuSelectableMultiple = (props) => {
  const [selectedKeys, setSelectedKeys] = useState(['1', '2']);
  const onSelectionChange = (keys) => {
    setSelectedKeys(keys);
  };

  return MenuTemplate({
    ...props,
    selectionMode: 'multiple',
    selectedKeys,
    onSelectionChange,
  });
};

MenuSelectableMultiple.play = async ({ canvasElement }) => {
  const { getByTestId } = within(canvasElement);

  // @ts-ignore
  await userEvent.tab(getByTestId('Menu'));
};

export const MenuSelectableCheckboxes = (props) => {
  const [selectedKeys, setSelectedKeys] = useState(['1', '2']);
  const onSelectionChange = (keys) => {
    setSelectedKeys(keys);
  };

  return (
    <Menu
      id="menu"
      {...props}
      width="340px"
      selectionMode="multiple"
      selectedKeys={selectedKeys}
      onSelectionChange={onSelectionChange}
    >
      <Menu.Item key="1" icon="checkmark">
        Item 1
      </Menu.Item>
      <Menu.Item key="2" icon="checkmark">
        Item 2
      </Menu.Item>
      <Menu.Item key="3" icon="checkmark" isIndeterminate>
        Item 3
      </Menu.Item>
      <Menu.Item key="4" icon="checkmark">
        Item 4
      </Menu.Item>
    </Menu>
  );
};

MenuSelectableCheckboxes.parameters = {
  docs: {
    description: {
      story:
        '`icon="checkmark"` ticks the selected items. Item 3 is `isIndeterminate`, as a label on some of the selected objects: a dash and `aria-checked="mixed"`, and a press selects it.',
    },
  },
};

export const PaymentDetails = (props) => {
  return (
    <Block padding="2.5x" width="340px">
      <Menu id="menu" {...props} header="Payment Details">
        <Menu.Item key="red" suffix="March, 2022">
          Invoice #16C7B3AE-000113-000113
        </Menu.Item>
        <Menu.Item key="orange" suffix="Jan, 2022">
          Invoice #16C7B3AE
        </Menu.Item>
        <Menu.Item key="purple" suffix="Feb, 2022">
          Invoice #16C7B3AE manual
        </Menu.Item>
        <Menu.Item key="yellow" suffix="July, 2022">
          #16C7B3AE
        </Menu.Item>
      </Menu>
    </Block>
  );
};

export const ItemCustomIcons = (props) => {
  return (
    <Block padding="2.5x" width="380px">
      <Menu id="menu" {...props} header="Custom Icons">
        <Menu.Item
          key="red"
          icon={<IconReload />}
          suffix={
            <Text preset="t4" color="#dark-03">
              March, 2022
            </Text>
          }
        >
          #16C7B3AE-000113-000113
        </Menu.Item>
        <Menu.Item
          key="orange"
          icon={<IconBook />}
          suffix={
            <Text preset="t4" color="#dark-03">
              Jan, 2022
            </Text>
          }
        >
          #16C7B3AE
        </Menu.Item>
        <Menu.Item
          key="purple"
          icon={<IconPlus />}
          suffix={
            <Text preset="t4" color="#dark-03">
              Feb, 2022
            </Text>
          }
        >
          #16C7B3AE
        </Menu.Item>
        <Menu.Item
          key="yellow"
          icon={<IconReload />}
          suffix={
            <Text preset="t4" color="#dark-03">
              July, 2022
            </Text>
          }
        >
          #16C7B3AE
        </Menu.Item>
      </Menu>
    </Block>
  );
};

export const ItemWithTooltip = (props) => {
  const [selectedKeys, setSelectedKeys] = useState(['1']);
  const onSelectionChange = (keys) => {
    setSelectedKeys(keys);
  };

  return (
    <Block padding="2.5x" width="340px">
      <Menu
        id="menu"
        {...props}
        selectionMode="single"
        selectedKeys={selectedKeys}
        disabledKeys={['blue']}
        header="Items with Tooltips"
        onSelectionChange={onSelectionChange}
      >
        <Menu.Item
          key="red"
          tooltip="This is a simple tooltip for the red item"
          icon={<IconReload />}
        >
          #16C7B3AE-000113-000113
        </Menu.Item>
        <Menu.Item
          key="orange"
          tooltip={{
            title: 'Advanced tooltip with custom placement',
            placement: 'left',
          }}
          icon={<IconBook />}
        >
          #16C7B3AE
        </Menu.Item>
        <Menu.Item
          key="blue"
          tooltip={{ title: 'Tooltip with delay', delay: 1000 }}
          icon={<IconPlus />}
        >
          #2563EB
        </Menu.Item>
      </Menu>
    </Block>
  );
};

export const SectionsWithTooltips = (props) => {
  const [selectedKeys, setSelectedKeys] = useState(['copy']);
  const onSelectionChange = (keys) => {
    setSelectedKeys(keys);
  };

  return (
    <Block padding="2.5x" width="380px">
      <Menu
        id="menu"
        {...props}
        selectionMode="single"
        selectedKeys={selectedKeys}
        header="Sections with Tooltips"
        onSelectionChange={onSelectionChange}
      >
        <Menu.Section key="file-operations" title="File Operations">
          <Menu.Item
            key="new"
            tooltip="Create a new file"
            icon={<IconPlus />}
            hotkeys="Ctrl+N"
          >
            New File
          </Menu.Item>
          <Menu.Item
            key="open"
            tooltip={{
              title: 'Open an existing file from your computer',
              placement: 'left',
            }}
            icon={<IconBook />}
            hotkeys="Ctrl+O"
          >
            Open File
          </Menu.Item>
        </Menu.Section>
        <Menu.Section key="edit-operations" title="Edit Operations">
          <Menu.Item
            key="copy"
            tooltip="Copy the selected content to clipboard"
            icon={<IconReload />}
            hotkeys="Ctrl+C"
          >
            Copy
          </Menu.Item>
          <Menu.Item
            key="paste"
            tooltip={{
              title: 'Paste content from clipboard',
              delay: 500,
            }}
            icon={<IconBulb />}
            hotkeys="Ctrl+V"
          >
            Paste
          </Menu.Item>
          <Menu.Item
            key="cut"
            tooltip="Cut the selected content"
            icon={<MoreIcon />}
            hotkeys="Ctrl+X"
          >
            Cut
          </Menu.Item>
        </Menu.Section>
        <Menu.Section key="advanced" title="Advanced">
          <Menu.Item
            key="reload"
            tooltip={{
              title: 'Reload the current document and lose unsaved changes',
              placement: 'top',
            }}
            icon={<IconReload />}
            hotkeys="F5"
          >
            Reload
          </Menu.Item>
        </Menu.Section>
      </Menu>
    </Block>
  );
};

/**
 * The menu leaves no room for a tooltip on either side, so it opens below its
 * item, as it does on mobile.
 */
export const ItemTooltipBelow = () => (
  <Block padding="2.5x">
    <Menu aria-label="Agents">
      <Menu.Item
        key="missing"
        qa="MissingAgent"
        icon={<IconBulb />}
        // `delay: 0` only so the snapshot does not depend on the open delay
        tooltip={{
          title:
            'This agent no longer exists. Viewers get the default one instead',
          delay: 0,
        }}
      >
        Finance agent
      </Menu.Item>
      <Menu.Item key="default" icon={<IconBook />}>
        Default agent
      </Menu.Item>
      <Menu.Item key="sales" icon={<IconReload />}>
        Sales agent
      </Menu.Item>
    </Menu>
  </Block>
);

ItemTooltipBelow.play = async ({ canvasElement }) => {
  const item = await within(canvasElement).findByTestId('MissingAgent');

  // The leading `unhover` tells React Aria that a pointer is in use.
  await userEvent.unhover(item);
  await userEvent.hover(item);

  const tooltip = await waitForOverlay('tooltip');

  await waitFor(() =>
    expect(tooltip).toHaveAttribute('data-placement', 'bottom'),
  );
  await waitForTransitions();
};

// ItemWithTooltip.play = async ({ canvasElement }) => {
//   const canvas = within(canvasElement);
//   const button = (await canvas.getAllByRole('button'))[0];
//   // this is a weird hack that makes tooltip working properly on a page load
//   await userEvent.unhover(button);
//   await userEvent.hover(button);
//
//   await waitFor(() => expect(canvas.getByRole('tooltip')).toBeInTheDocument());
// };

export const WithTriggerState = ({ ...props }) => {
  const menu = (
    <Menu id="menu" {...props} width="220px">
      <Menu.Item key="red" suffix="Ctr+C">
        Copy
      </Menu.Item>
      <Menu.Item key="orange" suffix="Ctr+V">
        Paste
      </Menu.Item>
      <Menu.Item key="yellow" suffix="Ctr+X">
        Cut
      </Menu.Item>
    </Menu>
  );

  return (
    <Space
      gap="10x"
      placeContent="start start"
      placeItems="start"
      height="400px"
    >
      <MenuTrigger>
        {({ isOpen }) => (
          <Button
            size="small"
            rightIcon={<DirectionIcon to={isOpen ? 'top' : 'bottom'} />}
            aria-label="Open Context Menu"
          >
            Menu
          </Button>
        )}
        {menu}
      </MenuTrigger>
    </Space>
  );
};
WithTriggerState.play = async ({ canvasElement, viewMode }) => {
  if (viewMode === 'docs') return;

  const { findByRole } = within(canvasElement);

  await userEvent.click(await findByRole('button'));

  await expect(await findByRole('menu')).toBeInTheDocument();
};

export const ItemsWithDescriptions = (props) => {
  return (
    <Block padding="2.5x" width="340px">
      <Menu id="menu" {...props} header="Items with descriptions">
        <Menu.Item key="1" description="Additional item details here">
          First item
        </Menu.Item>
        <Menu.Item key="2" description="Second description line">
          Second item
        </Menu.Item>
        <Menu.Item key="3">Item without description</Menu.Item>
      </Menu>
    </Block>
  );
};

export const DynamicCollection = (props) => {
  const items = [
    { id: 'copy', label: 'Copy', icon: '📋', shortcut: 'Mod+C' },
    { id: 'paste', label: 'Paste', icon: '📄', shortcut: 'Mod+V' },
    { id: 'cut', label: 'Cut', icon: '✂️', shortcut: 'Mod+X' },
    { id: 'delete', label: 'Delete', icon: '🗑️', shortcut: 'backspace' },
  ];

  return (
    <Block padding="2.5x" width="340px">
      <Menu id="menu" {...props} items={items} header="Dynamic Collection">
        {(item) => (
          <Menu.Item
            key={item.id}
            icon={<Text styles={{ fontSize: '2x' }}>{item.icon}</Text>}
            hotkeys={item.shortcut}
          >
            {item.label}
          </Menu.Item>
        )}
      </Menu>
    </Block>
  );
};

export const DynamicCollectionWithSections = (props) => {
  const sections = [
    {
      name: 'File',
      id: 'file',
      items: [
        { id: 'new', label: 'New', icon: '📝', shortcut: 'Mod+N' },
        { id: 'open', label: 'Open…', icon: '📁', shortcut: 'Mod+O' },
        { id: 'save', label: 'Save', icon: '💾', shortcut: 'Mod+S' },
      ],
    },
    {
      name: 'Edit',
      id: 'edit',
      items: [
        { id: 'copy', label: 'Copy', icon: '📋', shortcut: 'Mod+C' },
        { id: 'paste', label: 'Paste', icon: '📄', shortcut: 'Mod+V' },
        { id: 'cut', label: 'Cut', icon: '✂️', shortcut: 'Mod+X' },
      ],
    },
  ];

  return (
    <Block padding="2.5x" width="340px">
      <Menu id="menu" {...props} items={sections} header="Dynamic Collection">
        {(section) => (
          <Menu.Section
            key={section.id}
            items={section.items}
            title={section.name}
          >
            {(item) => (
              <Menu.Item
                key={item.id}
                icon={<Text styles={{ fontSize: '2x' }}>{item.icon}</Text>}
                hotkeys={item.shortcut}
              >
                {item.label}
              </Menu.Item>
            )}
          </Menu.Section>
        )}
      </Menu>
    </Block>
  );
};

export const WithAnchoredMenu = () => {
  const MyMenuComponent = ({ onAction }) => (
    <Menu width="220px" aria-label="Item actions" onAction={onAction}>
      <Menu.Item key="edit" hotkeys="Ctrl+E">
        Edit
      </Menu.Item>
      <Menu.Item key="duplicate" hotkeys="Ctrl+D">
        Duplicate
      </Menu.Item>
      <Menu.Item key="delete" hotkeys="Del">
        Delete
      </Menu.Item>
    </Menu>
  );

  const { anchorRef, open, isOpen, rendered } = useAnchoredMenu(
    MyMenuComponent,
    { placement: 'right top' },
  );

  const handleAction = (key) => {
    console.log('Action selected:', key);
  };

  return (
    <Flow
      gap="4x"
      placeContent="start start"
      placeItems="start"
      height="400px"
      padding="3x"
    >
      <Title level={3} margin="0 0 2x 0">
        useAnchoredMenu Hook Example
      </Title>
      <Paragraph preset="t4" color="#dark-03" margin="0 0 4x 0">
        Click the button to open a menu anchored to the container
      </Paragraph>

      <Card
        ref={anchorRef}
        border="dashed #purple"
        position="relative"
        onContextMenu={(e) => {
          open({ onAction: handleAction });
          e.preventDefault();
        }}
      >
        <Button
          size="small"
          icon={<MoreIcon />}
          aria-label="Open Context Menu"
          onPress={() => open({ onAction: handleAction })}
        >
          {isOpen ? 'Menu is opened' : 'Open Menu'}
        </Button>
        <Paragraph preset="t4" color="#dark-03" margin="2x 0 0 0">
          Menu will be anchored to this container
        </Paragraph>
        <Paragraph preset="t4" color="#dark-03" margin="2x 0 0 0">
          Right click on the container to open the menu
        </Paragraph>
      </Card>

      {rendered}
    </Flow>
  );
};

WithAnchoredMenu.play = async ({ canvasElement, viewMode }) => {
  if (viewMode === 'docs') return;

  const { findByRole, findByText } = within(canvasElement);

  // Click the button to open the anchored menu
  await userEvent.click(await findByRole('button'));

  // Wait for the menu to appear
  await waitFor(() => expect(findByRole('menu')).resolves.toBeInTheDocument());

  // Verify menu items are present
  await expect(findByText('Edit')).resolves.toBeInTheDocument();
  await expect(findByText('Duplicate')).resolves.toBeInTheDocument();
  await expect(findByText('Delete')).resolves.toBeInTheDocument();
};

export const WithContextMenu = () => {
  const MyMenuComponent = ({ onAction }) => (
    <Menu width="220px" aria-label="Item actions" onAction={onAction}>
      <Menu.Item key="edit" hotkeys="Ctrl+E">
        Edit
      </Menu.Item>
      <Menu.Item key="duplicate" hotkeys="Ctrl+D">
        Duplicate
      </Menu.Item>
      <Menu.Item key="delete" hotkeys="Del">
        Delete
      </Menu.Item>
    </Menu>
  );

  const handleAction = (key) => {
    console.log('Context menu action selected:', key);
  };

  const { targetRef, isOpen, rendered } = useContextMenu(
    MyMenuComponent,
    {
      placement: 'right top',
    },
    { onAction: handleAction },
  );

  return (
    <Flow
      gap="4x"
      placeContent="start start"
      placeItems="start"
      height="400px"
      padding="3x"
    >
      <Title level={3} margin="0 0 2x 0">
        useContextMenu Hook Example
      </Title>
      <Paragraph preset="t4" color="#dark-03" margin="0 0 4x 0">
        Right-click anywhere in the container below to open a context menu at
        the exact cursor position
      </Paragraph>

      <Card
        ref={targetRef}
        position="relative"
        border="dashed #purple"
        padding="4x"
      >
        {rendered}
        <Title level={4} margin="0 0 2x 0">
          Context Menu Area
        </Title>
        <Paragraph preset="t4" color="#dark-03" margin="0 0 2x 0">
          Right-click anywhere in this area to open a context menu.
        </Paragraph>
        <Paragraph preset="t4" color="#dark-03" margin="0 0 2x 0">
          The menu will appear exactly where you clicked.
        </Paragraph>
        <Paragraph preset="t4" color="#dark-03" margin="0">
          Status:{' '}
          {isOpen ? 'Context menu is open' : 'Right-click to open context menu'}
        </Paragraph>
      </Card>
    </Flow>
  );
};

WithContextMenu.play = async ({ canvasElement, viewMode }) => {
  if (viewMode === 'docs') return;

  const { findByText, findByRole } = within(canvasElement);

  // Wait for the content to be fully rendered
  await waitFor(() =>
    expect(findByText('Context Menu Area')).resolves.toBeInTheDocument(),
  );

  const contextArea = await findByText('Context Menu Area');
  const container = contextArea.closest('[role="region"]');

  // Right-click to open the context menu
  await userEvent.pointer([
    { target: container, coords: { clientX: 200, clientY: 150 } },
    { keys: '[MouseRight]', target: container },
  ]);

  // Wait for the menu to appear
  await waitFor(() => expect(findByRole('menu')).resolves.toBeInTheDocument());

  // Verify menu items are present
  await expect(findByText('Edit')).resolves.toBeInTheDocument();
  await expect(findByText('Duplicate')).resolves.toBeInTheDocument();
  await expect(findByText('Delete')).resolves.toBeInTheDocument();
};

export const WithContextMenuPlacements = () => {
  const MyMenuComponent = ({ onAction }) => (
    <Menu width="220px" aria-label="Item actions" onAction={onAction}>
      <Menu.Item key="edit" hotkeys="Ctrl+E">
        Edit
      </Menu.Item>
      <Menu.Item key="duplicate" hotkeys="Ctrl+D">
        Duplicate
      </Menu.Item>
      <Menu.Item key="delete" hotkeys="Del">
        Delete
      </Menu.Item>
    </Menu>
  );

  const placements = [
    'top',
    'top start',
    'top end',
    'bottom',
    'bottom start',
    'bottom end',
    'left',
    'left top',
    'left bottom',
    'right',
    'right top',
    'right bottom',
  ];

  const ContextContainer = ({ placement, title }) => {
    const handleAction = (key) => {
      console.log(`Action selected from ${placement}:`, key);
    };

    const { targetRef, rendered } = useContextMenu(
      MyMenuComponent,
      {
        placement,
      },
      { onAction: handleAction },
    );

    return (
      <Card
        ref={targetRef}
        position="relative"
        border="dashed #purple"
        padding="3x"
        gap="1x"
      >
        {rendered}
        <Paragraph preset="t3m" color="#dark">
          {title}
        </Paragraph>
        <Paragraph color="#dark-03">Right-click to test</Paragraph>
      </Card>
    );
  };

  return (
    <Flow
      gap="3x"
      placeContent="start start"
      placeItems="start"
      height="600px"
      padding="3x"
    >
      <Title level={3} margin="0 0 2x 0">
        useContextMenu - Different Placements
      </Title>
      <Paragraph preset="t4" color="#dark-03" margin="0 0 4x 0">
        Right-click on each container to test different placement positions.
        Notice how the menu appears relative to your click position.
      </Paragraph>

      <Block
        styles={{
          display: 'grid',
          gridColumns: 'repeat(4, 1fr)',
          gap: '2x',
          width: '100%',
        }}
      >
        {placements.map((placement) => (
          <ContextContainer
            key={placement}
            placement={placement}
            title={placement}
          />
        ))}
      </Block>
    </Flow>
  );
};

WithContextMenuPlacements.play = async ({ canvasElement, viewMode }) => {
  if (viewMode === 'docs') return;

  const { findByText, findByRole } = within(canvasElement);

  // Wait for the content to be fully rendered
  await waitFor(() =>
    expect(
      findByText('useContextMenu - Different Placements'),
    ).resolves.toBeInTheDocument(),
  );
  await waitFor(() => expect(findByText('top')).resolves.toBeInTheDocument());

  // Find the first placement container
  const topContainer = await findByText('top');
  const container = topContainer.closest('[role="region"]');

  // Right-click to open the context menu
  await userEvent.pointer([
    { target: container, coords: { clientX: 50, clientY: 50 } },
    { keys: '[MouseRight]', target: container },
  ]);

  // Wait for the menu to appear
  await waitFor(() => expect(findByRole('menu')).resolves.toBeInTheDocument());

  // Verify menu items are present
  await expect(findByText('Edit')).resolves.toBeInTheDocument();
  await expect(findByText('Duplicate')).resolves.toBeInTheDocument();
  await expect(findByText('Delete')).resolves.toBeInTheDocument();
};

export const TabWithMultipleTriggers = () => {
  const menu = useAnchoredMenu(Menu, {
    placement: 'top end',
  });

  const openTab = () => {
    console.log('Opening tab...');
  };

  const openActionsMenu = () => {
    menu.open({
      'aria-label': 'Tab actions',
      onAction: (key) => {
        console.log('Tab action:', key);
      },
      children: (
        <>
          <Menu.Item key="rename">Rename Tab</Menu.Item>
          <Menu.Item key="duplicate">Duplicate Tab</Menu.Item>
          <Menu.Item key="close">Close Tab</Menu.Item>
          <Menu.Item key="close-others">Close Other Tabs</Menu.Item>
        </>
      ),
    });
  };

  const handleRightClick = (event) => {
    event.preventDefault();
    openActionsMenu(event);
  };

  return (
    <Flow
      gap="4x"
      placeContent="start start"
      placeItems="start"
      height="400px"
      padding="3x"
    >
      <Title level={3} margin="0 0 2x 0">
        Tab with Multiple Triggers
      </Title>
      <Paragraph preset="t4" color="#dark-03" margin="0 0 4x 0">
        This demonstrates multiple ways to trigger the same menu positioned
        relative to a tab button:
      </Paragraph>

      <Flow as="ul" gap="0.5x">
        <Block as="li">
          Click "Open file" to open the tab (do nothing in our example)
        </Block>
        <Block as="li">Click the dots button to open the actions menu</Block>
        <Block as="li">Right-click the tab to also open the actions menu</Block>
      </Flow>

      <Flex
        ref={menu.anchorRef}
        display="inline-flex"
        onContextMenu={handleRightClick}
      >
        <Button size="small" radius="left" onPress={openTab}>
          Open file
        </Button>

        <Button
          size="small"
          icon={<IconDotsVertical />}
          aria-label="Tab actions"
          radius="right"
          margin="-1bw left"
          onPress={openActionsMenu}
        />
      </Flex>

      {menu.rendered}
    </Flow>
  );
};

TabWithMultipleTriggers.play = async ({ canvasElement, viewMode }) => {
  if (viewMode === 'docs') return;

  const { findByText, findByRole } = within(canvasElement);

  // Find the dots button and click it
  const dotsButton = await findByRole('button', { name: 'Tab actions' });
  await userEvent.click(dotsButton);

  // Wait for the menu to appear
  await waitFor(() => expect(findByRole('menu')).resolves.toBeInTheDocument());

  // Verify menu items are present
  await expect(findByText('Rename Tab')).resolves.toBeInTheDocument();
  await expect(findByText('Duplicate Tab')).resolves.toBeInTheDocument();
  await expect(findByText('Close Tab')).resolves.toBeInTheDocument();
  await expect(findByText('Close Other Tabs')).resolves.toBeInTheDocument();
};

export const MenuSynchronization = () => {
  const MyMenuComponent1 = ({ onAction }) => (
    <Menu width="200px" aria-label="Item actions" onAction={onAction}>
      <Menu.Item key="option1" icon={<EditIcon />}>
        Edit Item
      </Menu.Item>
      <Menu.Item key="option2" icon={<CopyIcon />}>
        Copy Item
      </Menu.Item>
      <Menu.Item key="option3" icon={<CloseIcon />}>
        Delete Item
      </Menu.Item>
    </Menu>
  );

  const MyContextMenuComponent = ({ onAction }) => (
    <Menu width="180px" aria-label="Clipboard actions" onAction={onAction}>
      <Menu.Item key="cut" icon={<CloseCircleIcon />} hotkeys="Ctrl+X">
        Cut
      </Menu.Item>
      <Menu.Item key="copy" icon={<CopyIcon />} hotkeys="Ctrl+C">
        Copy
      </Menu.Item>
      <Menu.Item key="paste" icon={<CheckIcon />} hotkeys="Ctrl+V">
        Paste
      </Menu.Item>
    </Menu>
  );

  const {
    anchorRef: anchorRef1,
    open: open1,
    isOpen: isOpen1,
    rendered: rendered1,
  } = useAnchoredMenu(MyMenuComponent1, { placement: 'bottom start' });

  const handleAction = (key) => {
    console.log('Action selected:', key);
  };

  const {
    targetRef: targetRef3,
    open: open3,
    isOpen: isOpen3,
    rendered: rendered3,
  } = useContextMenu(MyContextMenuComponent, undefined, {
    onAction: handleAction,
  });

  return (
    <Flow gap="4x" placeContent="start" padding="4x">
      <Title level={3} margin="0 0 2x 0">
        Menu Synchronization Demo
      </Title>
      <Paragraph preset="t4" color="#dark-03" margin="0 0 4x 0">
        Only one menu can be open at a time. Opening a new menu automatically
        closes any other open menu.
      </Paragraph>

      <Space flow="row" gap="3x">
        <Card border padding="3x" margin="0 0 3x 0">
          <Paragraph preset="t3m" color="#dark" margin="0 0 2x 0">
            Regular MenuTrigger
          </Paragraph>
          <MenuTrigger>
            <Button size="small" icon={<MoreIcon />} aria-label="Open Menu">
              Click to test menu synchronization
            </Button>
            <Menu width="220px">
              <Menu.Item key="sync-edit" hotkeys="Ctrl+E">
                Edit (Sync Test)
              </Menu.Item>
              <Menu.Item key="sync-duplicate" hotkeys="Ctrl+D">
                Duplicate (Sync Test)
              </Menu.Item>
              <Menu.Item key="sync-delete" hotkeys="Del">
                Delete (Sync Test)
              </Menu.Item>
            </Menu>
          </MenuTrigger>
          <Paragraph preset="t4" color="#dark-03" margin="2x 0 0 0">
            Click this button, then try right-clicking on any placement
            container below to test menu synchronization.
          </Paragraph>
        </Card>

        <Card ref={anchorRef1} border padding="3x">
          {rendered1}
          <Button
            data-popover-trigger
            size="small"
            type={isOpen1 ? 'primary' : 'outline'}
            onPress={() => open1({ onAction: handleAction })}
          >
            Edit Menu {isOpen1 ? '(Open)' : ''}
          </Button>
          <Paragraph preset="t4" color="#dark-03" margin="1x 0 0 0">
            Anchored menu with editing actions
          </Paragraph>
        </Card>

        <Card
          ref={targetRef3}
          border
          padding="3x"
          background={isOpen3 ? '#purple.10' : undefined}
        >
          {rendered3}
          <Paragraph preset="t4" color="#dark-03" margin="1x 0 0 0">
            Right-click to open context menu
          </Paragraph>
        </Card>
      </Space>

      <Alert type="info" title="Try it out">
        <Space flow="column">
          <Text>1. Open any menu by clicking a button</Text>
          <Text>
            2. Try opening another menu - the first one will automatically close
          </Text>
          <Text>
            3. Right-click on the context menu card for a context menu
          </Text>
          <Text>4. Notice how only one menu can be open at any time</Text>
        </Space>
      </Alert>
    </Flow>
  );
};

// Only one menu can be open at a time — the rule this story exists for is
// invisible until one of them is.
MenuSynchronization.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);

  // The button carries `aria-label="Open Menu"`, which wins over its visible
  // text for the accessible name — so match the text instead.
  await userEvent.click(canvas.getByText('Click to test menu synchronization'));

  await waitFor(() => expect(canvas.getByRole('menu')).toBeVisible());
};

export const SubMenus = (props) => {
  const handleAction = (key) => {
    console.log('Action selected:', key);
  };

  const menu = (
    <Menu id="submenu-example" {...props} width="220px" onAction={handleAction}>
      <Menu.Item key="copy" hotkeys="Ctrl+C" icon={<CopyIcon />}>
        Copy
      </Menu.Item>
      <Menu.Item key="paste" hotkeys="Ctrl+V">
        Paste
      </Menu.Item>
      <Menu.Item key="cut" hotkeys="Ctrl+X">
        Cut
      </Menu.Item>

      {/* Basic submenu */}
      <Menu.SubMenuTrigger>
        <Menu.Item key="share" icon={<FolderIcon />}>
          Share
        </Menu.Item>
        <Menu onAction={handleAction}>
          <Menu.Item key="share-link">Copy link</Menu.Item>
          <Menu.Item key="share-email">Email</Menu.Item>
          <Menu.Item key="share-sms">SMS</Menu.Item>
        </Menu>
      </Menu.SubMenuTrigger>

      {/* Nested submenu with multiple levels */}
      <Menu.SubMenuTrigger>
        <Menu.Item key="export" icon={<EditIcon />}>
          Export
        </Menu.Item>
        <Menu onAction={handleAction}>
          <Menu.Item key="export-pdf">Export as PDF</Menu.Item>
          <Menu.Item key="export-image">Export as Image</Menu.Item>

          {/* Nested submenu */}
          <Menu.SubMenuTrigger>
            <Menu.Item key="export-formats">More formats</Menu.Item>
            <Menu onAction={handleAction}>
              <Menu.Item key="export-docx">DOCX Document</Menu.Item>
              <Menu.Item key="export-xlsx">Excel Spreadsheet</Menu.Item>
              <Menu.Item key="export-pptx">PowerPoint</Menu.Item>

              {/* Third level nesting */}
              <Menu.SubMenuTrigger>
                <Menu.Item key="export-advanced">Advanced</Menu.Item>
                <Menu onAction={handleAction}>
                  <Menu.Item key="export-custom">Custom Format</Menu.Item>
                  <Menu.Item key="export-batch">Batch Export</Menu.Item>
                  <Menu.Item key="export-cloud">Export to Cloud</Menu.Item>
                </Menu>
              </Menu.SubMenuTrigger>
            </Menu>
          </Menu.SubMenuTrigger>

          <Menu.Item key="export-raw">Export raw data</Menu.Item>
        </Menu>
      </Menu.SubMenuTrigger>

      {/* Submenu with sections */}
      <Menu.SubMenuTrigger>
        <Menu.Item key="settings" icon={<EditIcon />}>
          Settings
        </Menu.Item>
        <Menu onAction={handleAction}>
          <Menu.Section title="General">
            <Menu.Item key="preferences">Preferences</Menu.Item>
            <Menu.Item key="account">Account Settings</Menu.Item>
          </Menu.Section>
          <Menu.Section title="Display">
            <Menu.Item key="theme">Theme</Menu.Item>
            <Menu.Item key="layout">Layout</Menu.Item>
          </Menu.Section>
          <Menu.Section title="Advanced">
            <Menu.Item key="developer">Developer Tools</Menu.Item>
            <Menu.Item key="reset">Reset Settings</Menu.Item>
          </Menu.Section>
        </Menu>
      </Menu.SubMenuTrigger>

      <Menu.Item key="delete" icon={<CloseIcon />}>
        Delete
      </Menu.Item>
    </Menu>
  );

  return (
    <Space
      gap="10x"
      placeContent="start start"
      placeItems="start"
      height="500px"
    >
      <MenuTrigger>
        <Button
          size="small"
          icon={<MoreIcon />}
          aria-label="Open Context Menu with Submenus"
        >
          Menu with Submenus
        </Button>
        {menu}
      </MenuTrigger>
    </Space>
  );
};

SubMenus.parameters = {
  docs: {
    description: {
      story:
        'Demonstrates submenu functionality with Menu.SubMenuTrigger. Supports unlimited nesting levels, keyboard navigation (arrow keys, Enter, Esc), and automatic chevron indicators. Submenus open on hover/arrow keys and close when focus leaves.',
    },
  },
};

SubMenus.play = async ({ canvasElement, viewMode }) => {
  if (viewMode === 'docs') return;

  const canvas = within(canvasElement);

  // Find and click the MenuTrigger button to open the main menu
  const triggerButton = await canvas.findByRole('button', {
    name: 'Open Context Menu with Submenus',
  });
  await userEvent.click(triggerButton);

  // Wait for the main menu to appear and be ready
  await waitFor(() => {
    const shareItem = canvas.queryByText('Share');
    expect(shareItem).toBeInTheDocument();
  });

  // Wait a bit for the menu to be fully ready
  await new Promise((resolve) => setTimeout(resolve, 300));

  // Step 1: Hover over Share to open first submenu
  const shareItem = canvas.getByText('Share');
  await userEvent.hover(shareItem);

  // Wait for Share submenu to appear
  await waitFor(
    () => {
      const copyLinkItem = canvas.queryByText('Copy link');
      expect(copyLinkItem).toBeInTheDocument();
    },
    { timeout: 2000 },
  );

  // Step 2: Move to Export submenu (this will close Share submenu)
  await new Promise((resolve) => setTimeout(resolve, 300));
  const exportItem = canvas.getByText('Export');
  await userEvent.hover(exportItem);

  // Wait for Export submenu to appear
  await waitFor(
    () => {
      const exportPdfItem = canvas.queryByText('Export as PDF');
      expect(exportPdfItem).toBeInTheDocument();
    },
    { timeout: 2000 },
  );

  // Step 3: Hover over "More formats" to show nested submenu
  await new Promise((resolve) => setTimeout(resolve, 300));
  const moreFormatsItem = canvas.queryByText('More formats');
  if (moreFormatsItem) {
    await userEvent.hover(moreFormatsItem);

    // Wait for nested submenu to appear
    await waitFor(
      () => {
        const docxItem = canvas.queryByText('DOCX Document');
        expect(docxItem).toBeInTheDocument();
      },
      { timeout: 2000 },
    );
  }
};

export const SubMenuCustomization = () => {
  const handleAction = (key) => {
    console.log('SubMenu action:', key);
  };

  return (
    <Flow gap="4x" placeContent="start start" placeItems="start" padding="4x">
      <Title level={3} margin="0 0 2x 0">
        SubMenu Customization Options
      </Title>
      <Paragraph preset="t4" color="#dark-03" margin="0 0 4x 0">
        SubMenuTrigger supports various customization options including
        placement, offset, and autoFocus behavior.
      </Paragraph>

      <Space flow="row wrap" gap="3x">
        {/* Default placement */}
        <Card border padding="3x" minWidth="250px">
          <Paragraph preset="t3m" color="#dark" margin="0 0 2x 0">
            Default (right top)
          </Paragraph>
          <MenuTrigger>
            <Button size="small" icon={<MoreIcon />}>
              Default Placement
            </Button>
            <Menu width="200px" onAction={handleAction}>
              <Menu.Item key="action1">Action 1</Menu.Item>
              <Menu.SubMenuTrigger>
                <Menu.Item key="submenu1">Submenu Default</Menu.Item>
                <Menu onAction={handleAction}>
                  <Menu.Item key="sub1">Submenu Item 1</Menu.Item>
                  <Menu.Item key="sub2">Submenu Item 2</Menu.Item>
                  <Menu.Item key="sub3">Submenu Item 3</Menu.Item>
                </Menu>
              </Menu.SubMenuTrigger>
              <Menu.Item key="action2">Action 2</Menu.Item>
            </Menu>
          </MenuTrigger>
        </Card>

        {/* Custom placement */}
        <Card border padding="3x" minWidth="250px">
          <Paragraph preset="t3m" color="#dark" margin="0 0 2x 0">
            Custom Placement
          </Paragraph>
          <MenuTrigger>
            <Button size="small" icon={<MoreIcon />}>
              Left Placement
            </Button>
            <Menu width="200px" onAction={handleAction}>
              <Menu.Item key="action1">Action 1</Menu.Item>
              <Menu.SubMenuTrigger placement="left top">
                <Menu.Item key="submenu1">Submenu Left</Menu.Item>
                <Menu onAction={handleAction}>
                  <Menu.Item key="sub1">Submenu Item 1</Menu.Item>
                  <Menu.Item key="sub2">Submenu Item 2</Menu.Item>
                  <Menu.Item key="sub3">Submenu Item 3</Menu.Item>
                </Menu>
              </Menu.SubMenuTrigger>
              <Menu.Item key="action2">Action 2</Menu.Item>
            </Menu>
          </MenuTrigger>
        </Card>

        {/* Custom offset */}
        <Card border padding="3x" minWidth="250px">
          <Paragraph preset="t3m" color="#dark" margin="0 0 2x 0">
            Custom Offset
          </Paragraph>
          <MenuTrigger>
            <Button size="small" icon={<MoreIcon />}>
              Large Offset
            </Button>
            <Menu width="200px" onAction={handleAction}>
              <Menu.Item key="action1">Action 1</Menu.Item>
              <Menu.SubMenuTrigger offset={20}>
                <Menu.Item key="submenu1">Submenu +20px</Menu.Item>
                <Menu onAction={handleAction}>
                  <Menu.Item key="sub1">Submenu Item 1</Menu.Item>
                  <Menu.Item key="sub2">Submenu Item 2</Menu.Item>
                  <Menu.Item key="sub3">Submenu Item 3</Menu.Item>
                </Menu>
              </Menu.SubMenuTrigger>
              <Menu.Item key="action2">Action 2</Menu.Item>
            </Menu>
          </MenuTrigger>
        </Card>

        {/* Disabled submenu */}
        <Card border padding="3x" minWidth="250px">
          <Paragraph preset="t3m" color="#dark" margin="0 0 2x 0">
            Disabled Submenu
          </Paragraph>
          <MenuTrigger>
            <Button size="small" icon={<MoreIcon />}>
              With Disabled
            </Button>
            <Menu
              width="200px"
              disabledKeys={['submenu1']}
              onAction={handleAction}
            >
              <Menu.Item key="action1">Action 1</Menu.Item>
              <Menu.SubMenuTrigger isDisabled>
                <Menu.Item key="submenu1">Disabled Submenu</Menu.Item>
                <Menu onAction={handleAction}>
                  <Menu.Item key="sub1">Won't Open</Menu.Item>
                  <Menu.Item key="sub2">Disabled State</Menu.Item>
                </Menu>
              </Menu.SubMenuTrigger>
              <Menu.Item key="action2">Action 2</Menu.Item>
            </Menu>
          </MenuTrigger>
        </Card>
      </Space>

      <Alert type="info" title="SubMenu Features">
        <Space flow="column">
          <Text>
            • <Text.Strong>Keyboard Navigation:</Text.Strong> Use arrow keys to
            navigate between menus
          </Text>
          <Text>
            • <Text.Strong>Auto-open:</Text.Strong> Right arrow or Enter opens
            submenus
          </Text>
          <Text>
            • <Text.Strong>Auto-close:</Text.Strong> Left arrow or Esc closes
            current submenu
          </Text>
          <Text>
            • <Text.Strong>Visual Indicator:</Text.Strong> Chevron (›)
            automatically added to submenu triggers
          </Text>
          <Text>
            • <Text.Strong>Unlimited Nesting:</Text.Strong> Create as many
            levels as needed
          </Text>
          <Text>
            • <Text.Strong>Custom Positioning:</Text.Strong> Control placement,
            offset, and flip behavior
          </Text>
        </Space>
      </Alert>
    </Flow>
  );
};

// The placement and offset options live in the submenus, so the closed
// triggers show none of them.
SubMenuCustomization.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);

  await userEvent.click(
    canvas.getByRole('button', { name: /Default Placement/ }),
  );

  await waitFor(() => expect(canvas.getByRole('menu')).toBeVisible());
};

export const SubMenuMultipleSelection = () => {
  const [labels, setLabels] = useState(['finance']);

  return (
    <Space placeContent="start start" placeItems="start" height="38x">
      <MenuTrigger>
        <Button size="small" icon={<MoreIcon />}>
          Dashboard actions
        </Button>
        <Menu width="25x">
          <Menu.Item key="rename" icon={<EditIcon />}>
            Rename
          </Menu.Item>
          <Menu.SubMenuTrigger closeOnSelect={false}>
            <Menu.Item key="labels">Labels</Menu.Item>
            <Menu
              selectionMode="multiple"
              selectedKeys={labels}
              onSelectionChange={setLabels}
            >
              <Menu.Item key="finance" icon="checkmark">
                Finance
              </Menu.Item>
              <Menu.Item key="sales" icon="checkmark">
                Sales
              </Menu.Item>
              <Menu.Item key="marketing" icon="checkmark">
                Marketing
              </Menu.Item>
              <Menu.Item key="operations" icon="checkmark">
                Operations
              </Menu.Item>
            </Menu>
          </Menu.SubMenuTrigger>
          <Menu.Item key="delete" icon={<TrashIcon />}>
            Delete
          </Menu.Item>
        </Menu>
      </MenuTrigger>
    </Space>
  );
};

SubMenuMultipleSelection.parameters = {
  docs: {
    description: {
      story:
        'With `closeOnSelect={false}`, a multiple-selection submenu stays open while the user ticks several items. Escape still closes it, and a press outside or Tab closes the menu as it does without the prop.',
    },
  },
};

// Ticks two more labels: the snapshot shows the submenu still open after them.
SubMenuMultipleSelection.play = async ({ canvasElement, viewMode }) => {
  if (viewMode === 'docs') return;

  const canvas = within(canvasElement);
  const page = within(document.body);

  await userEvent.click(
    canvas.getByRole('button', { name: 'Dashboard actions' }),
  );
  // The submenu is placed against its trigger as it opens, so the menu must
  // have stopped scaling in first.
  await waitForOverlay('menu');
  await waitForTransitions();
  await userEvent.click(page.getByRole('menuitem', { name: 'Labels' }));

  const submenu = await page.findByRole('menu', { name: 'Labels' });

  await userEvent.click(
    within(submenu).getByRole('menuitemcheckbox', { name: 'Sales' }),
  );
  await userEvent.click(
    within(submenu).getByRole('menuitemcheckbox', { name: 'Operations' }),
  );

  await waitFor(() =>
    expect(
      within(submenu).getByRole('menuitemcheckbox', { name: 'Operations' }),
    ).toHaveAttribute('aria-checked', 'true'),
  );
  await waitForTransitions();
};

export const WithHeaderAndFooter = (props) => {
  return (
    <Block padding="2.5x" width="340px">
      <Menu
        id="menu-header-footer"
        {...props}
        header="Menu Header"
        footer="Menu Footer"
        headerStyles={{ fill: '#light' }}
        footerStyles={{ fill: '#light' }}
      >
        <Menu.Item key="item1" icon={<IconReload />}>
          First Item
        </Menu.Item>
        <Menu.Item key="item2" icon={<IconBook />}>
          Second Item
        </Menu.Item>
        <Menu.Item key="item3" icon={<IconPlus />}>
          Third Item
        </Menu.Item>
        <Menu.Item key="item4" icon={<IconBulb />}>
          Fourth Item
        </Menu.Item>
      </Menu>
    </Block>
  );
};

WithHeaderAndFooter.parameters = {
  docs: {
    description: {
      story:
        'Menu with both header and footer sections, both styled with light fill background.',
    },
  },
};

// A card about the value the menu acts on, in `header`. `headerStyles` gives
// the header the card's spacing and fill, the card's own `whiteSpace` lets
// its text wrap, and `aria-describedby` reads the card with the menu.
export const CardHeader = (props) => {
  return (
    <Block padding="2.5x" width="36x">
      <Menu
        {...props}
        aria-label="Revenue actions"
        aria-describedby="revenue-card"
        header={
          <Space
            id="revenue-card"
            flow="column"
            gap=".25x"
            styles={{ whiteSpace: 'normal' }}
          >
            <Text preset="t4">Revenue, March 2026</Text>
            <Text preset="h5" color="#surface-text">
              $1,234,567
            </Text>
            <Text preset="t4">
              12% above February, the highest month since the store opened.
            </Text>
          </Space>
        }
        headerStyles={{
          display: 'block',
          padding: '1x 1.5x',
          fill: '#surface-2',
        }}
      >
        <Menu.Item key="copy" icon={<CopyIcon />}>
          Copy value
        </Menu.Item>
        <Menu.Item key="details" icon={<IconBook />}>
          Show details
        </Menu.Item>
        <Menu.Item key="comment" icon={<EditIcon />}>
          Add a comment
        </Menu.Item>
      </Menu>
    </Block>
  );
};

CardHeader.parameters = {
  docs: {
    description: {
      story:
        'A card about the value the menu acts on, as its header: `headerStyles` sets its spacing and fill, and `aria-describedby` reads it with the menu.',
    },
  },
};

export const ComprehensivePopoverSynchronization = () => {
  const MyMenuComponent = ({ onAction }) => (
    <Menu width="200px" aria-label="Item actions" onAction={onAction}>
      <Menu.Item key="option1" icon={<EditIcon />}>
        Edit Item
      </Menu.Item>
      <Menu.Item key="option2" icon={<CopyIcon />}>
        Copy Item
      </Menu.Item>
      <Menu.Item key="option3" icon={<CloseIcon />}>
        Delete Item
      </Menu.Item>
    </Menu>
  );

  const {
    anchorRef: anchorRef1,
    open: open1,
    isOpen: isOpen1,
    rendered: rendered1,
  } = useAnchoredMenu(MyMenuComponent, { placement: 'bottom start' });

  const handleAction = (key) => {
    console.log('Action selected:', key);
  };

  const {
    targetRef: targetRef2,
    open: open2,
    isOpen: isOpen2,
    rendered: rendered2,
  } = useContextMenu(MyMenuComponent, undefined, {
    onAction: handleAction,
  });

  const FooterModalDialog = () => (
    <Dialog>
      <Header>
        <Title>Footer Modal Dialog</Title>
      </Header>
      <Content>
        <Paragraph>
          This modal dialog is opened from the FilterPicker footer via
          useDialogContainer. Opening it closes the FilterPicker and any other
          open popover.
        </Paragraph>
      </Content>
    </Dialog>
  );

  const { open: openFooterModal, rendered: footerModalRendered } =
    useDialogContainer(FooterModalDialog, { type: 'modal' });

  const selectOptions = [
    { value: 'option1', label: 'Option 1' },
    { value: 'option2', label: 'Option 2' },
    { value: 'option3', label: 'Option 3' },
    { value: 'option4', label: 'Option 4' },
  ];

  const comboBoxItems = [
    { id: 'item1', name: 'Item 1' },
    { id: 'item2', name: 'Item 2' },
    { id: 'item3', name: 'Item 3' },
    { id: 'item4', name: 'Item 4' },
  ];

  const filterPickerOptions = [
    { id: 'filter1', name: 'Filter 1' },
    { id: 'filter2', name: 'Filter 2' },
    { id: 'filter3', name: 'Filter 3' },
    { id: 'filter4', name: 'Filter 4' },
  ];

  return (
    <Flow gap="4x" placeContent="start" padding="4x">
      <Title level={3} margin="0 0 2x 0">
        Popover Synchronization
      </Title>
      <Paragraph preset="t4" color="#dark-03" margin="0 0 4x 0">
        Only one popover can be open at a time. Opening any trigger
        automatically closes others. By default, pressing a Button or ItemButton
        inside an open popover dismisses the popover (modals and other Dialogs
        are unaffected). Use <code>data-popover-keep</code> on the button (or
        any ancestor) to opt out — e.g. for toggles inside the popover footer.
        Popover triggers wrapped by MenuTrigger or DialogTrigger
        (type=&quot;popover&quot;) auto-skip the dismiss.
      </Paragraph>

      <Flex gap="2x" placeItems="start">
        {/* MenuTrigger */}
        <MenuTrigger>
          <Button size="small" icon={<MoreIcon />}>
            MenuTrigger
          </Button>
          <Menu width="220px">
            <Menu.Item key="sync-edit" hotkeys="Ctrl+E">
              Edit (Menu)
            </Menu.Item>
            <Menu.Item key="sync-duplicate" hotkeys="Ctrl+D">
              Duplicate (Menu)
            </Menu.Item>
            <Menu.Item key="sync-delete" hotkeys="Del">
              Delete (Menu)
            </Menu.Item>
          </Menu>
        </MenuTrigger>

        {/* Anchored Menu */}
        <Block ref={anchorRef1}>
          {rendered1}
          <Button
            size="small"
            onPress={() => open1({ onAction: handleAction })}
          >
            Anchored Menu
          </Button>
        </Block>

        {/* Context Menu */}
        <Block ref={targetRef2}>
          {rendered2}
          <Button size="small">Context Menu (Right-click)</Button>
        </Block>

        {/* Select */}
        <Select placeholder="Select" defaultSelectedKey="option1" size="small">
          {selectOptions.map((option) => (
            <Select.Item key={option.value}>{option.label}</Select.Item>
          ))}
        </Select>

        {/* Simple Button */}
        <Button size="small">Simple Button</Button>

        {/* ComboBox */}
        <ComboBox placeholder="ComboBox" items={comboBoxItems} size="small">
          {(item) => <ComboBox.Item key={item.id}>{item.name}</ComboBox.Item>}
        </ComboBox>

        {/* FilterPicker - demonstrates the three canonical footer button cases */}
        {footerModalRendered}
        <FilterPicker
          placeholder="FilterPicker"
          items={filterPickerOptions}
          size="small"
          footer={
            <Flex gap="1x">
              {/* Case 1: popover trigger - auto-skips dismiss via
                  data-popover-trigger (DialogTrigger type="popover" sets it).
                  Pressing keeps the FilterPicker open as a nested popover. */}
              <DialogTrigger type="popover" placement="bottom start">
                <Button size="small">Dialog (popover)</Button>
                <Dialog>
                  <Header>
                    <Title>Footer Popover Dialog</Title>
                  </Header>
                  <Content>
                    <Paragraph>
                      Nested popover. The parent FilterPicker stays open because
                      DialogTrigger marks this button as a popover trigger.
                    </Paragraph>
                  </Content>
                </Dialog>
              </DialogTrigger>

              {/* Case 2: plain action - closes the FilterPicker by default
                  while the hoisted modal mounts (EventBus defers via
                  setTimeout(0), so onPress flushes first). */}
              <Button size="small" onPress={() => openFooterModal({})}>
                Dialog (modal)
              </Button>

              {/* Case 3: toggle - opts out of the auto-dismiss with
                  data-popover-keep so multiple presses are possible without
                  reopening the FilterPicker. */}
              <Button
                data-popover-keep
                size="small"
                onPress={() => console.log('Toggle pressed (popover stays)')}
              >
                Toggle (keeps popover)
              </Button>
            </Flex>
          }
        >
          {(item) => (
            <FilterPicker.Item key={item.id}>{item.name}</FilterPicker.Item>
          )}
        </FilterPicker>

        {/* DialogTrigger (popover) */}
        <DialogTrigger type="popover" placement="bottom start">
          <Button size="small">DialogTrigger (popover)</Button>
          <Dialog>
            <Header>
              <Title>Popover Dialog</Title>
            </Header>
            <Content>
              <Paragraph>
                Opening this dialog closes any other open popover, and opening
                another popover closes this dialog.
              </Paragraph>
            </Content>
          </Dialog>
        </DialogTrigger>

        {/* DialogTrigger (modal) */}
        <DialogTrigger>
          <Button size="small">DialogTrigger (modal)</Button>
          <Dialog>
            <Header>
              <Title>Modal Dialog</Title>
            </Header>
            <Content>
              <Paragraph>
                Opening this modal dialog closes any other open popover.
              </Paragraph>
            </Content>
          </Dialog>
        </DialogTrigger>
      </Flex>
    </Flow>
  );
};

// Same as `MenuSynchronization`: the behaviour needs one popover open to
// mean anything.
ComprehensivePopoverSynchronization.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);

  await userEvent.click(canvas.getByRole('button', { name: /MenuTrigger/ }));

  await waitFor(() => expect(canvas.getByRole('menu')).toBeVisible());
};

export const ItemsWithActions = (props) => {
  const handleAction = (key) => {
    console.log('Menu action:', key);
  };

  const handleItemAction = (itemKey, actionKey) => {
    console.log(`Action "${actionKey}" triggered on item "${itemKey}"`);
  };

  return (
    <Block padding="2.5x" width="190px">
      <Menu id="menu-with-actions" {...props} onAction={handleAction}>
        <Menu.Item
          key="file1"
          icon={<IconBook />}
          actions={
            <>
              <ItemAction
                icon={<EditIcon />}
                tooltip="Edit"
                onPress={() => handleItemAction('file1', 'edit')}
              />
              <ItemAction
                icon={<TrashIcon />}
                tooltip="Delete"
                onPress={() => handleItemAction('file1', 'delete')}
              />
            </>
          }
        >
          Document.pdf
        </Menu.Item>
        <Menu.Item
          key="file2"
          icon={<IconReload />}
          actions={
            <>
              <Menu.Item.Action
                icon={<EditIcon />}
                tooltip="Edit"
                theme="danger"
                onPress={() => handleItemAction('file2', 'edit')}
              />
              <Menu.Item.Action
                icon={<TrashIcon />}
                tooltip="Delete"
                theme="danger"
                onPress={() => handleItemAction('file2', 'delete')}
              />
            </>
          }
        >
          Spreadsheet.xlsx
        </Menu.Item>
        <Menu.Item
          key="file3"
          icon={<IconPlus />}
          autoHideActions={true}
          actions={
            <>
              <ItemAction
                icon={<EditIcon />}
                tooltip="Edit"
                theme="success"
                onPress={() => handleItemAction('file3', 'edit')}
              />
              <ItemAction
                icon={<TrashIcon />}
                tooltip="Delete"
                theme="success"
                onPress={() => handleItemAction('file3', 'delete')}
              />
            </>
          }
        >
          Presentation.pptx
        </Menu.Item>
        <Menu.Item key="file4" icon={<IconBulb />}>
          Item without actions
        </Menu.Item>
      </Menu>
    </Block>
  );
};

ItemsWithActions.parameters = {
  docs: {
    description: {
      story:
        'Demonstrates Menu.Item with inline actions. Actions are displayed on the right side of each item and inherit the item type through ItemActionProvider context. Hover over items to see the actions.',
    },
  },
};

export const ActionOpensPanel = () => {
  const [openPanel, setOpenPanel] = useState(null);
  const [isPanelFocused, setIsPanelFocused] = useState(false);
  const panelRef = useRef(null);

  // A single focus() from a mount effect. The closing menu leaves it alone
  // because focus is no longer inside the menu — no retry loop needed.
  useEffect(() => {
    if (openPanel) {
      panelRef.current?.focus({ preventScroll: true });
    }
  }, [openPanel]);

  return (
    <Flow gap="4x" placeContent="start start" padding="3x" height="400px">
      <Paragraph preset="t4" color="#dark-03">
        Pick an item: the panel it opens takes focus on its own container, so
        the ✕ button is not what Enter would hit. Focus stays there instead of
        snapping back to the ⋮ trigger.
      </Paragraph>

      <MenuTrigger>
        <Button icon={<MoreIcon />} aria-label="Configure dimension" />
        <Menu onAction={(key) => setOpenPanel(key)}>
          <Menu.Item key="bins">Bins…</Menu.Item>
          <Menu.Item key="groups">Groups…</Menu.Item>
          <Menu.Item key="tiers">Tiers…</Menu.Item>
        </Menu>
      </MenuTrigger>

      {openPanel ? (
        <Card
          ref={panelRef}
          qa="Panel"
          tabIndex={-1}
          width="320px"
          mods={{ focused: isPanelFocused }}
          styles={{ outline: { '': false, focused: '#purple' } }}
          onFocus={() => setIsPanelFocused(true)}
          onBlur={() => setIsPanelFocused(false)}
        >
          <Flex gap="2x" placeItems="center" justifyContent="space-between">
            <Title level={5}>{openPanel}</Title>
            <Button
              type="clear"
              size="small"
              icon={<CloseIcon />}
              aria-label="Close panel"
              onPress={() => setOpenPanel(null)}
            />
          </Flex>
          <Paragraph preset="t4" color="#dark-03">
            {isPanelFocused
              ? 'This panel holds focus.'
              : 'Focus went somewhere else.'}
          </Paragraph>
        </Card>
      ) : null}
    </Flow>
  );
};

ActionOpensPanel.play = async ({ canvasElement, viewMode }) => {
  if (viewMode === 'docs') return;

  const { findByRole, findByTestId } = within(canvasElement);

  await userEvent.click(
    await findByRole('button', { name: 'Configure dimension' }),
  );
  await userEvent.click(await findByRole('menuitem', { name: 'Bins…' }));

  const panel = await findByTestId('Panel');

  // The panel must hold focus past the trigger's `setTimeout(0)` restore and
  // the popover FocusScope's unmount restore. Note the overlay's exit is
  // driven by `requestAnimationFrame`, so it does not advance at all in a
  // hidden tab — assert on focus rather than on the menu being gone.
  await waitFor(() => expect(panel).toHaveFocus(), { timeout: 1500 });
};

ActionOpensPanel.parameters = {
  docs: {
    description: {
      story:
        'A menu action that opens a surface hands focus off to it. `MenuTrigger` skips its focus restore whenever the action already moved focus outside the closing menu, so the opened panel keeps focus with a single `focus()` call. Use `shouldRestoreFocus={false}` when the surface claims focus later than the restore (async load, entry animation).',
    },
  },
};

export const NavigationLinks = () => (
  <Menu aria-label="Workbooks" styles={{ width: '36x' }}>
    <Menu.Section title="Recent workbooks">
      <Menu.Item
        key="recent"
        to={{ pathname: '/workbooks/42', search: '?chatId=abc' }}
      >
        Recent workbook
      </Menu.Item>
      <Menu.Item key="disabled" to="/workbooks/private" isDisabled>
        Unavailable workbook
      </Menu.Item>
    </Menu.Section>
    <Menu.Item key="browse" to="/workbooks">
      Browse all
    </Menu.Item>
    <Menu.Item
      key="saved"
      to="/workbooks/saved"
      description="Open the saved workbook"
      actions={
        <Menu.Item.Action
          icon={<MoreIcon />}
          aria-label="Actions for Saved workbook"
        />
      }
    >
      Saved workbook
    </Menu.Item>
    <Menu.Item key="docs" to="!https://cube.dev/docs">
      Documentation
    </Menu.Item>
    <Menu.Item key="create" icon={<IconPlus />}>
      Create workbook
    </Menu.Item>
  </Menu>
);

NavigationLinks.storyName = 'Mixed commands and links';
// Link semantics preserve the existing Menu appearance, already photographed.
NavigationLinks.parameters = NO_SNAPSHOT;
NavigationLinks.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const initialLocation = window.location.href;
  await waitFor(() =>
    expect(canvas.getByText('Recent workbook').closest('a')).toHaveAttribute(
      'href',
      '/workbooks/42?chatId=abc',
    ),
  );
  await waitFor(() =>
    expect(canvas.getByText('Saved workbook').closest('a')).toHaveAttribute(
      'href',
      '/workbooks/saved',
    ),
  );
  const recent = canvas.getByRole('menuitem', { name: 'Recent workbook' });
  expect(recent.tagName).toBe('A');
  expect(recent).toHaveAttribute('href', '/workbooks/42?chatId=abc');
  expect(recent).not.toHaveAttribute('aria-hidden');
  expect(recent.closest('li')).toHaveAttribute('role', 'none');
  expect(
    canvas.getByText('Unavailable workbook').closest('a'),
  ).not.toHaveAttribute('href');
  const saved = canvas.getByRole('menuitem', {
    name: 'Saved workbook',
    exact: true,
  });
  const action = canvas.getByRole('menuitem', {
    name: 'Actions for Saved workbook',
  });
  expect(saved).not.toContainElement(action);
  expect(action.parentElement?.closest('[role^="menuitem"]')).toBeNull();
  expect(saved).toHaveAccessibleDescription('Open the saved workbook');
  const browse = canvas.getByRole('menuitem', { name: 'Browse all' });
  const bounds = browse.closest('li')!.getBoundingClientRect();
  expect(
    document
      .elementFromPoint(bounds.right - 8, bounds.top + bounds.height / 2)
      ?.closest('a'),
  ).toHaveAttribute('href', '/workbooks');

  expect(
    canvas.getByRole('menuitem', { name: 'Create workbook' }).tagName,
  ).toBe('LI');

  recent.focus();
  for (const name of [
    // The disabled destination is reached too, so its state is read out.
    'Unavailable workbook',
    'Browse all',
    'Saved workbook',
    'Actions for Saved workbook',
    'Documentation',
    'Create workbook',
  ]) {
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() =>
      expect(canvas.getByRole('menuitem', { name, exact: true })).toHaveFocus(),
    );
    if (name === 'Unavailable workbook')
      expect(
        canvas.getByRole('menuitem', { name, exact: true }),
      ).toHaveAttribute('aria-disabled', 'true');
  }
  await userEvent.keyboard('{Home}');
  expect(window.location.href).toBe(initialLocation);
  await waitFor(() => expect(recent).toHaveFocus());
};

export const NavigationOnly = () => (
  <Menu aria-label="Workbook navigation" styles={{ width: '36x' }}>
    <Menu.Item key="all" to="/workbooks">
      All workbooks
    </Menu.Item>
    <Menu.Item
      key="recent"
      to="/workbooks/recent"
      description="Workbooks you opened recently"
    >
      Recent workbooks
    </Menu.Item>
    <Menu.Item key="docs" to="!https://cube.dev/docs">
      Documentation
    </Menu.Item>
  </Menu>
);

// Native destinations use the same Item layout already covered by visual stories.
NavigationOnly.parameters = NO_SNAPSHOT;
