import { IconCalendar } from '@tabler/icons-react';
import { Key, RefObject, useRef, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { DatabaseIcon } from '../../icons/DatabaseIcon';
import { FilterIcon } from '../../icons/FilterIcon';
import { LockIcon } from '../../icons/LockIcon';
import { PlusIcon } from '../../icons/PlusIcon';
import { SettingsIcon } from '../../icons/SettingsIcon';
import { SidebarIcon } from '../../icons/SidebarIcon';
import { UnlockIcon } from '../../icons/UnlockIcon';
import { UserIcon } from '../../icons/UserIcon';
import { NO_SNAPSHOT } from '../../stories/chromatic';
import {
  openContextMenu,
  timeout,
  waitForOverlay,
  waitForTransitions,
} from '../../stories/interactions';
import { Button } from '../Button/Button';
import { Layout } from '../Layout';
import { Menu } from '../Menu/Menu';
import { Paragraph } from '../Paragraph/Paragraph';
import { Space } from '../Space/Space';
import { Text } from '../Text/Text';

import { Tab, Tabs } from './Tabs';

import type { Meta, StoryObj } from '@storybook/react-vite';

const meta = {
  title: 'Navigation/Tabs',
  component: Tabs,
  parameters: {
    layout: 'padded',
  },
  argTypes: {
    /* State */
    activeKey: {
      control: 'text',
      description: 'Controlled active tab key',
      table: {
        type: { summary: 'Key' },
      },
    },
    defaultActiveKey: {
      control: 'text',
      description: 'Initial active tab key for uncontrolled mode',
      table: {
        type: { summary: 'Key' },
      },
    },

    /* Presentation */
    type: {
      control: 'radio',
      options: ['default', 'chip', 'narrow', 'file', 'radio'],
      description: 'Visual style variant',
      table: {
        type: { summary: "'default' | 'chip' | 'narrow' | 'file' | 'radio'" },
        defaultValue: { summary: 'default' },
      },
    },
    size: {
      control: 'radio',
      options: ['xsmall', 'small', 'medium', 'large'],
      description: 'Tab size',
      table: {
        type: { summary: "'xsmall' | 'small' | 'medium' | 'large'" },
        defaultValue: { summary: 'medium' },
      },
    },
    placement: {
      control: 'radio',
      options: ['top', 'bottom', 'left', 'right'],
      description:
        'Where the tab bar sits relative to its panels. `top` / `bottom` keep the bar horizontal; `left` / `right` switch it to a vertical strip.',
      table: {
        type: { summary: "'top' | 'bottom' | 'left' | 'right'" },
        defaultValue: { summary: 'top' },
      },
    },

    /* Behavior */
    prerender: {
      control: 'boolean',
      description: 'If true, all tab panels are rendered but hidden',
      table: {
        type: { summary: 'boolean' },
        defaultValue: { summary: false },
      },
    },
    keepMounted: {
      control: 'boolean',
      description: 'If true, visited tab panels stay in DOM',
      table: {
        type: { summary: 'boolean' },
        defaultValue: { summary: false },
      },
    },

    /* Content */
    label: {
      control: 'text',
      description: 'Accessible label for the tab list',
      table: {
        type: { summary: 'string' },
        defaultValue: { summary: 'Tabs' },
      },
    },
    prefix: {
      control: { type: null },
      description: 'Content rendered before the tab list',
      table: {
        type: { summary: 'ReactNode' },
      },
    },
    suffix: {
      control: { type: null },
      description: 'Content rendered after the tab list',
      table: {
        type: { summary: 'ReactNode' },
      },
    },

    /* Events */
    onChange: {
      action: 'change',
      description: 'Callback when active tab changes',
      table: {
        type: { summary: '(key: Key) => void' },
      },
    },
    onDelete: {
      control: { type: null },
      description:
        'Callback when tab delete button is clicked. Presence enables delete buttons.',
      table: {
        type: { summary: '(key: Key) => void' },
      },
    },

    isEditable: {
      control: 'boolean',
      description: 'Whether tab titles can be inline-edited',
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    menu: {
      control: { type: null },
      description: 'Menu items for all tabs (use `Menu.Item` children)',
      table: {
        type: { summary: 'ReactNode' },
      },
    },
    menuTriggerProps: {
      control: { type: null },
      description: 'Props for the menu trigger button',
      table: {
        type: { summary: 'Partial<CubeItemActionProps>' },
      },
    },
    menuProps: {
      control: { type: null },
      description: 'Props for the Menu component',
      table: {
        type: { summary: 'Partial<CubeMenuProps>' },
      },
    },
    renderPanel: {
      control: { type: null },
      description: 'Render function for lazy panel content',
      table: {
        type: { summary: '(key: string) => ReactNode' },
      },
    },
    panelCacheKeys: {
      control: { type: null },
      description: 'Cache keys for `renderPanel` content',
      table: {
        type: { summary: 'Record<string, any>' },
      },
    },
    isReorderable: {
      control: 'boolean',
      description: 'Enable drag-and-drop tab reordering',
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    keyOrder: {
      control: { type: null },
      description: 'Controlled tab display order',
      table: {
        type: { summary: 'string[]' },
      },
    },
    showTabPicker: {
      control: { type: 'radio' },
      description: 'Show dropdown tab picker',
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: "boolean | 'auto'" },
      },
    },
    showScrollArrows: {
      control: { type: 'radio' },
      description: 'Show scroll navigation arrows',
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: "boolean | 'auto'" },
      },
    },
    tabPickerPosition: {
      options: ['prefix', 'suffix'],
      control: { type: 'radio' },
      description: 'Position of the tab picker',
      table: {
        defaultValue: { summary: 'suffix' },
        type: { summary: "'prefix' | 'suffix'" },
      },
    },
    scrollArrowsPosition: {
      options: ['prefix', 'suffix'],
      control: { type: 'radio' },
      description: 'Position of the scroll arrows',
      table: {
        defaultValue: { summary: 'suffix' },
        type: { summary: "'prefix' | 'suffix'" },
      },
    },
    hideTabListScroll: {
      control: 'boolean',
      description:
        'Visually hide the custom horizontal scrollbar and skip its tracking logic',
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    tabListPadding: {
      control: { type: 'text' },
      description: 'Inline padding for the tab list container (e.g., `"2x"`)',
      table: {
        type: { summary: 'string' },
      },
    },
    barStyles: {
      control: { type: null },
      description: 'Custom styles for the tab bar (Bar sub-element)',
      table: {
        type: { summary: 'Styles' },
      },
    },
    tabListStyles: {
      control: { type: null },
      description: 'Custom styles for the tab list container',
      table: {
        type: { summary: 'Styles' },
      },
    },
    prefixStyles: {
      control: { type: null },
      description: 'Custom styles for the prefix slot',
      table: {
        type: { summary: 'Styles' },
      },
    },
    suffixStyles: {
      control: { type: null },
      description: 'Custom styles for the suffix slot',
      table: {
        type: { summary: 'Styles' },
      },
    },
  },
} satisfies Meta<typeof Tabs>;

export default meta;

type Story = StoryObj<typeof meta>;

function ReorderableTabsDemo({ storyArgs }: { storyArgs: Story['args'] }) {
  const [tabs] = useState([
    { id: 'tab1', title: 'Tab 1', content: 'Content for Tab 1' },
    { id: 'tab2', title: 'Tab 2', content: 'Content for Tab 2' },
    { id: 'tab3', title: 'Tab 3', content: 'Content for Tab 3' },
    { id: 'tab4', title: 'Tab 4', content: 'Content for Tab 4' },
  ]);
  const [keyOrder, setKeyOrder] = useState<Key[]>([
    'tab1',
    'tab2',
    'tab3',
    'tab4',
  ]);
  const [activeKey, setActiveKey] = useState<string>('tab1');

  const placement = storyArgs?.placement ?? 'top';
  const isVertical = placement === 'left' || placement === 'right';

  const body = (
    <Space flow="column" gap="2x">
      <Paragraph>
        Drag tabs to reorder them. The order is controlled via the `keyOrder`
        prop.
        {isVertical ? (
          <>
            {' '}
            This example uses{' '}
            <Text monospace>placement=&quot;{placement}&quot;</Text> so the
            strip is vertical and drag-and-drop follows the same axis as the
            bar.
          </>
        ) : null}
      </Paragraph>
      <Paragraph preset="t3">
        Current order: {keyOrder.map(String).join(', ')}
      </Paragraph>
      <Tabs
        {...storyArgs}
        isReorderable
        type="file"
        activeKey={activeKey}
        keyOrder={keyOrder}
        onChange={(key) => setActiveKey(String(key))}
        onReorder={(newOrder) => setKeyOrder(newOrder)}
      >
        {tabs.map((tab) => (
          <Tab key={tab.id} title={tab.title}>
            {tab.content}
          </Tab>
        ))}
      </Tabs>
    </Space>
  );

  return isVertical ? <Layout height="40x">{body}</Layout> : body;
}

/**
 * Basic tabs with content panels
 */

/**
 * Opens a tab's `⋮` menu.
 *
 * Only the stories that set `contextMenu` respond to a right-click; the rest
 * expose the menu through this button alone. `autoHideActions` keeps it out of
 * the layout until the tab is hovered, and it is a sibling of the tab button
 * rather than a child (nested buttons would be invalid HTML), so it has to be
 * found through the tab's parent.
 */
async function openTabMenu(canvasElement: HTMLElement, tabName: string) {
  const canvas = within(canvasElement);
  const tab = canvas.getByRole('tab', { name: tabName });

  await userEvent.unhover(tab);
  await userEvent.hover(tab);

  await userEvent.click(within(tab.parentElement!).getByTestId('ItemAction'));

  await waitForOverlay('menu');
}

/**
 * Tabs to `element`, as a keyboard user would. A `clear` button's shape shows
 * only when it is hovered or focused, and its hover fill is too faint for
 * Chromatic's diff to see a change of radius; the focus ring traces it.
 */
async function tabTo(element: HTMLElement) {
  for (let i = 0; i < 8 && document.activeElement !== element; i++) {
    await userEvent.tab();
  }

  await waitFor(() => expect(element).toHaveFocus());
}

export const Default: Story = {
  render: (args) => (
    <Tabs {...args} defaultActiveKey="tab1">
      <Tab key="tab1" title="Overview">
        <Paragraph>
          This is the overview panel. Tabs provide a way to organize content
          into multiple sections, showing one section at a time.
        </Paragraph>
      </Tab>
      <Tab key="tab2" title="Settings">
        <Paragraph>
          Settings panel content. Users can navigate between tabs using keyboard
          or mouse.
        </Paragraph>
      </Tab>
      <Tab key="tab3" title="Advanced">
        <Paragraph>
          Advanced options panel. React Aria provides full accessibility support
          including keyboard navigation.
        </Paragraph>
      </Tab>
    </Tabs>
  ),
};

/**
 * Default visual style with selection indicator below tabs (default)
 */
export const DefaultType: Story = {
  render: (args) => (
    <Tabs {...args} type="default" defaultActiveKey="tab1">
      <Tab key="tab1" title="Tab 1">
        <Paragraph>
          Default tabs have a selection indicator below the active tab.
        </Paragraph>
      </Tab>
      <Tab key="tab2" title="Tab 2">
        <Paragraph>
          The active tab shows a colored indicator line below it.
        </Paragraph>
      </Tab>
      <Tab key="tab3" title="Tab 3">
        <Paragraph>Hover states use a light purple background.</Paragraph>
      </Tab>
    </Tabs>
  ),
};

/**
 * Chip type - the default look without the accent highlight. The selected tab
 * is a chip with `Item`'s neutral selected fill; there is no indicator line.
 * The "All tabs" trigger and a `clear` action keep a button's radius beside
 * the chips. A clear button shows its shape only when hovered or focused, so
 * the story focuses the trigger, which opens its tooltip.
 */
export const ChipType: Story = {
  play: async ({ canvasElement }) => {
    // `TooltipProvider` wires the trigger up in a mount effect, so focus that
    // lands before that opens nothing.
    await timeout(250);

    const trigger = await within(canvasElement).findByRole('button', {
      name: 'All tabs',
    });

    await tabTo(trigger);
    await waitForOverlay('tooltip');
    await waitForTransitions();
  },
  render: function ChipTypeStory(args) {
    const [tabs, setTabs] = useState([
      { key: 'model', title: 'model.yml', icon: <DatabaseIcon /> },
      { key: 'users', title: 'users.yml', icon: <UserIcon /> },
      { key: 'orders', title: 'orders.yml', icon: <DatabaseIcon /> },
    ]);

    return (
      <Tabs
        {...args}
        type="chip"
        defaultActiveKey="model"
        showTabPicker
        prefix={
          <Tabs.Action
            type="clear"
            icon={<SidebarIcon />}
            aria-label="Show file list"
          />
        }
        suffix={
          <Tabs.Action
            icon={<PlusIcon />}
            aria-label="Add tab"
            onPress={() =>
              setTabs((prev) => [
                ...prev,
                {
                  key: `new-${prev.length}`,
                  title: `new-${prev.length}.yml`,
                  icon: <DatabaseIcon />,
                },
              ])
            }
          />
        }
      >
        {tabs.map((tab) => (
          <Tab key={tab.key} icon={tab.icon} title={tab.title}>
            <Paragraph>
              The selected tab is marked by its fill, as a selected item in a
              menu or a list is.
            </Paragraph>
          </Tab>
        ))}
        <Tab key="locked" icon={<LockIcon />} title="locked.yml" isDisabled />
      </Tabs>
    );
  },
};

/**
 * Narrow type - same as default but with collapsed horizontal padding on labels.
 * Useful for compact tab layouts where space is at a premium. A `Tabs.Action`
 * is a `clear` button here; the story focuses it to show its rounded shape.
 */
export const NarrowType: Story = {
  play: async ({ canvasElement }) => {
    await tabTo(await within(canvasElement).findByTestId('NarrowAddTab'));
  },
  render: (args) => (
    <Tabs
      {...args}
      type="narrow"
      defaultActiveKey="tab1"
      suffix={
        <Tabs.Action
          qa="NarrowAddTab"
          icon={<PlusIcon />}
          aria-label="Add tab"
        />
      }
    >
      <Tab key="tab1" title="Tab 1">
        <Paragraph>
          Narrow tabs have collapsed horizontal label padding for a more compact
          appearance.
        </Paragraph>
      </Tab>
      <Tab key="tab2" title="Tab 2">
        <Paragraph>
          Same selection indicator as default type, but tabs take less
          horizontal space.
        </Paragraph>
      </Tab>
      <Tab key="tab3" title="Tab 3">
        <Paragraph>
          Useful when horizontal space is limited or many tabs are needed.
        </Paragraph>
      </Tab>
    </Tabs>
  ),
};

/**
 * File-style tabs with border bottom highlight on selection and delimiter between tabs.
 * Useful for file editor interfaces or panel-like navigation where multiple items can be open.
 */
export const FileType: Story = {
  render: (args) => (
    <Tabs {...args} type="file" defaultActiveKey="file1">
      <Tab key="file1" title="index.ts">
        <Paragraph>
          File tabs use a border bottom highlight when selected and a delimiter
          between tabs.
        </Paragraph>
      </Tab>
      <Tab key="file2" title="utils.ts">
        <Paragraph>
          The selected tab shows a purple border at the bottom.
        </Paragraph>
      </Tab>
      <Tab key="file3" title="types.ts">
        <Paragraph>Each tab is separated by a 1px border delimiter.</Paragraph>
      </Tab>
    </Tabs>
  ),
};

/**
 * Radio visual style - compact button-like tabs in a pill container
 */
export const RadioType: Story = {
  render: (args) => (
    <Tabs {...args} type="radio" defaultActiveKey="tab1" width="50x">
      <Tab key="tab1" icon={<IconCalendar />} title="Daily" />
      <Tab key="tab2" title="Weekly" />
      <Tab key="tab3" title="Monthly" />
    </Tabs>
  ),
};

/**
 * Large size tabs for emphasis
 */
export const LargeSize: Story = {
  render: (args) => (
    <Tabs {...args} size="large" defaultActiveKey="tab1">
      <Tab key="tab1" title="Dashboard">
        <Paragraph>
          Large tabs use the t2m typography preset for more prominence.
        </Paragraph>
      </Tab>
      <Tab key="tab2" title="Analytics">
        <Paragraph>Use large tabs for main navigation sections.</Paragraph>
      </Tab>
      <Tab key="tab3" title="Reports">
        <Paragraph>Reports content goes here.</Paragraph>
      </Tab>
    </Tabs>
  ),
};

/**
 * Tabs dressed in the caller's own tokens: the titles, the indicator and the
 * font follow tokens re-declared on the tab list, and one tab sets its own font.
 */
export const Theming: Story = {
  render: (args) => (
    <Tabs
      {...args}
      defaultActiveKey="overview"
      tabListStyles={{
        '#surface-text-soft': '#success-accent-text-soft',
        '#primary-accent-text': '#success-accent-text',
        '#primary-accent-surface': '#success-accent-surface',
        '$font-sans': 'Georgia, serif',
      }}
    >
      <Tab key="overview" title="Overview" />
      <Tab key="activity" title="Activity" />
      <Tab key="query" title="Query" styles={{ font: 'monospace' }} />
    </Tabs>
  ),
};

/**
 * Tabs with a disabled tab
 */
export const DisabledTab: Story = {
  render: (args) => (
    <Tabs {...args} defaultActiveKey="tab1">
      <Tab key="tab1" title="Active Tab">
        <Paragraph>This tab is active and clickable.</Paragraph>
      </Tab>
      <Tab key="tab2" isDisabled title="Disabled Tab">
        <Paragraph>This content is inaccessible.</Paragraph>
      </Tab>
      <Tab key="tab3" title="Another Tab">
        <Paragraph>This tab is also clickable.</Paragraph>
      </Tab>
    </Tabs>
  ),
};

/**
 * Controlled tabs with external state management
 */
export const Controlled: Story = {
  render: function ControlledStory(args) {
    const [activeKey, setActiveKey] = useState<string>('tab1');

    return (
      <Space flow="column" gap="2x">
        <Space>
          <Button onPress={() => setActiveKey('tab1')}>Go to Tab 1</Button>
          <Button onPress={() => setActiveKey('tab2')}>Go to Tab 2</Button>
          <Button onPress={() => setActiveKey('tab3')}>Go to Tab 3</Button>
        </Space>

        <Tabs
          {...args}
          activeKey={activeKey}
          onChange={(key) => setActiveKey(String(key))}
        >
          <Tab key="tab1" title="Tab 1">
            <Paragraph>Currently active: {activeKey}</Paragraph>
          </Tab>
          <Tab key="tab2" title="Tab 2">
            <Paragraph>Currently active: {activeKey}</Paragraph>
          </Tab>
          <Tab key="tab3" title="Tab 3">
            <Paragraph>Currently active: {activeKey}</Paragraph>
          </Tab>
        </Tabs>
      </Space>
    );
  },
};

/**
 * Tabs with prefix and suffix content
 */
export const WithPrefixAndSuffix: Story = {
  render: (args) => (
    <Tabs
      {...args}
      defaultActiveKey="tab1"
      prefix={<Tabs.Action>Menu</Tabs.Action>}
      suffix={<Tabs.Action>Add New</Tabs.Action>}
    >
      <Tab key="tab1" title="Items">
        <Paragraph>List of items here.</Paragraph>
      </Tab>
      <Tab key="tab2" title="Archived">
        <Paragraph>Archived items here.</Paragraph>
      </Tab>
    </Tabs>
  ),
};

/**
 * Per-tab actions using `Tab.Action` — an alias for `ItemAction` that inherits
 * the tab's styling. Rendered in the tab's `actions` slot, before the built-in
 * menu trigger and close button.
 *
 * Note the difference from `Tabs.Action`, which belongs in the `prefix` /
 * `suffix` slots of the tab strip rather than inside a tab.
 */
export const WithTabActions: Story = {
  render: function WithTabActionsStory(args) {
    const [lockedKeys, setLockedKeys] = useState<string[]>(['settings']);

    const toggleLock = (key: string) => {
      setLockedKeys((prev) =>
        prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
      );
    };

    const tabs = [
      { key: 'overview', title: 'Overview' },
      { key: 'settings', title: 'Settings' },
      { key: 'users', title: 'Users' },
    ];

    return (
      <Tabs {...args} defaultActiveKey="overview">
        {tabs.map((tab) => {
          const isLocked = lockedKeys.includes(tab.key);

          return (
            <Tab
              key={tab.key}
              title={tab.title}
              actions={
                <Tab.Action
                  icon={isLocked ? <LockIcon /> : <UnlockIcon />}
                  isSelected={isLocked}
                  aria-label={`${isLocked ? 'Unlock' : 'Lock'} ${tab.title}`}
                  onPress={() => toggleLock(tab.key)}
                />
              }
            >
              <Paragraph>
                {tab.title} is {isLocked ? 'locked' : 'unlocked'}.
              </Paragraph>
            </Tab>
          );
        })}
      </Tabs>
    );
  },
};

/**
 * Deletable tabs with onDelete callback and an "Add" button using Tabs.Action
 */
export const Deletable: Story = {
  render: function DeletableStory(args) {
    const [tabs, setTabs] = useState([
      { key: 'tab1', title: 'Tab 1', content: 'Content for Tab 1' },
      { key: 'tab2', title: 'Tab 2', content: 'Content for Tab 2' },
      { key: 'tab3', title: 'Tab 3', content: 'Content for Tab 3' },
    ]);
    const [activeKey, setActiveKey] = useState('tab1');
    const [counter, setCounter] = useState(4);

    const handleDelete = (key: Key) => {
      setTabs((prev) => prev.filter((tab) => tab.key !== key));

      if (activeKey === key) {
        const remaining = tabs.filter((tab) => tab.key !== key);

        if (remaining.length > 0) {
          setActiveKey(remaining[0].key);
        }
      }
    };

    const handleAdd = () => {
      const newKey = `tab${counter}`;
      setTabs((prev) => [
        ...prev,
        {
          key: newKey,
          title: `Tab ${counter}`,
          content: `Content for Tab ${counter}`,
        },
      ]);
      setActiveKey(newKey);
      setCounter((c) => c + 1);
    };

    return (
      <Tabs
        {...args}
        activeKey={activeKey}
        suffix={
          <Tabs.Action
            icon={<PlusIcon />}
            aria-label="Add tab"
            onPress={handleAdd}
          />
        }
        onChange={(key) => setActiveKey(String(key))}
        onDelete={handleDelete}
      >
        {tabs.map((tab) => (
          <Tab key={tab.key} title={tab.title}>
            <Paragraph>{tab.content}</Paragraph>
          </Tab>
        ))}
      </Tabs>
    );
  },
};

/**
 * Navigation-only tabs without panel content
 */
export const NavigationOnly: Story = {
  render: function NavigationOnlyStory(args) {
    const [activeTab, setActiveTab] = useState('overview');

    return (
      <Space flow="column" gap="2x">
        <Tabs
          {...args}
          activeKey={activeTab}
          onChange={(key) => setActiveTab(String(key))}
        >
          <Tab key="overview" title="Overview" />
          <Tab key="settings" title="Settings" />
          <Tab key="users" title="Users" />
        </Tabs>

        <Paragraph>
          Current view: <Text.Strong>{activeTab}</Text.Strong>
        </Paragraph>
      </Space>
    );
  },
};

/**
 * Explicit panels using Tabs.List and Tabs.Panel
 */
export const ExplicitPanels: Story = {
  render: (args) => (
    <Tabs {...args} defaultActiveKey="panel1">
      <Tabs.List>
        <Tab key="panel1" title="First Panel" />
        <Tab key="panel2" title="Second Panel" />
        <Tab key="panel3" title="Third Panel" />
      </Tabs.List>
      <Tabs.Panel key="panel1">
        <Paragraph>
          Using explicit Tabs.Panel allows for more control over panel placement
          and styling.
        </Paragraph>
      </Tabs.Panel>
      <Tabs.Panel key="panel2">
        <Paragraph>Second panel content with explicit API.</Paragraph>
      </Tabs.Panel>
      <Tabs.Panel key="panel3">
        <Paragraph>Third panel using the separated panels pattern.</Paragraph>
      </Tabs.Panel>
    </Tabs>
  ),
};

/**
 * Prerender mode - all panels rendered but hidden
 */
export const Prerender: Story = {
  render: (args) => (
    <Tabs {...args} prerender defaultActiveKey="tab1">
      <Tab key="tab1" title="Tab 1">
        <Paragraph>
          With prerender enabled, all tab panels are rendered on mount but
          hidden with display: none.
        </Paragraph>
      </Tab>
      <Tab key="tab2" title="Tab 2">
        <Paragraph>
          This panel exists in the DOM even when not visible.
        </Paragraph>
      </Tab>
      <Tab key="tab3" title="Tab 3">
        <Paragraph>
          Useful when tab content needs to maintain state or when you want
          faster tab switching.
        </Paragraph>
      </Tab>
    </Tabs>
  ),
};

/**
 * Keep mounted mode - visited panels stay in DOM
 */
export const KeepMounted: Story = {
  render: (args) => (
    <Tabs {...args} keepMounted defaultActiveKey="tab1">
      <Tab key="tab1" title="Tab 1">
        <Paragraph>
          With keepMounted, panels stay in the DOM once visited.
        </Paragraph>
      </Tab>
      <Tab key="tab2" title="Tab 2">
        <Paragraph>
          Visit this tab, then switch away. The content will remain mounted.
        </Paragraph>
      </Tab>
      <Tab key="tab3" title="Tab 3">
        <Paragraph>
          Useful for preserving form state or component state across tab
          switches.
        </Paragraph>
      </Tab>
    </Tabs>
  ),
};

/**
 * Tabs with menu - demonstrates the simplified menu API with predefined actions
 */
export const WithMenu: Story = {
  // The shared tab menu lives behind the `⋮` button and nowhere else.
  play: async ({ canvasElement }) => {
    await openTabMenu(canvasElement, 'Tab 1');
  },

  render: function WithMenuRender(args) {
    const [tabs, setTabs] = useState([
      { id: 'tab1', title: 'Tab 1', content: 'Content for Tab 1' },
      { id: 'tab2', title: 'Tab 2', content: 'Content for Tab 2' },
      { id: 'tab3', title: 'Tab 3', content: 'Content for Tab 3' },
    ]);
    const [activeKey, setActiveKey] = useState<string>('tab1');

    const handleDuplicate = (tabId: string) => {
      const tabToDuplicate = tabs.find((t) => t.id === tabId);
      if (!tabToDuplicate) return;

      const newId = `tab${Date.now()}`;
      const newTab = {
        id: newId,
        title: `${tabToDuplicate.title} (copy)`,
        content: `${tabToDuplicate.content} (duplicated)`,
      };

      const index = tabs.findIndex((t) => t.id === tabId);
      const newTabs = [...tabs];
      newTabs.splice(index + 1, 0, newTab);
      setTabs(newTabs);
      setActiveKey(newId);
    };

    const handleDelete = (key: Key) => {
      const tabId = String(key);
      const newTabs = tabs.filter((t) => t.id !== tabId);
      setTabs(newTabs);

      // If we deleted the active tab, select the first remaining tab
      if (activeKey === tabId && newTabs.length > 0) {
        setActiveKey(newTabs[0].id);
      }
    };

    return (
      <Tabs
        autoHideActions
        {...args}
        type="file"
        activeKey={activeKey}
        // Define menu at Tabs level - all tabs share this menu
        menu={
          <>
            <Menu.Item key="duplicate">Duplicate</Menu.Item>
            <Menu.Item key="delete">Delete</Menu.Item>
          </>
        }
        onChange={(key) => setActiveKey(String(key))}
        onAction={(action, tabKey) => {
          if (action === 'duplicate') {
            handleDuplicate(String(tabKey));
          }
        }}
        onDelete={handleDelete}
      >
        {tabs.map((tab) => (
          <Tab key={tab.id} title={tab.title}>
            {tab.content}
          </Tab>
        ))}
      </Tabs>
    );
  },
};

/**
 * Editable tabs with title editing - demonstrates inline tab renaming via double-click or menu action
 */
export const WithEditableTabs: Story = {
  render: function WithEditableTabsRender(args) {
    const [tabs, setTabs] = useState([
      { id: 'tab1', title: 'Tab 1', content: 'Content for Tab 1' },
      { id: 'tab2', title: 'Tab 2', content: 'Content for Tab 2' },
      { id: 'tab3', title: 'Tab 3', content: 'Content for Tab 3' },
    ]);
    const [activeKey, setActiveKey] = useState<string>('tab1');

    const handleTitleChange = (key: Key, newTitle: string) => {
      const tabId = String(key);
      setTabs((prev) =>
        prev.map((t) => (t.id === tabId ? { ...t, title: newTitle } : t)),
      );
    };

    const handleDuplicate = (tabId: string) => {
      const tabToDuplicate = tabs.find((t) => t.id === tabId);
      if (!tabToDuplicate) return;

      const newId = `tab${Date.now()}`;
      const newTab = {
        id: newId,
        title: `${tabToDuplicate.title} (copy)`,
        content: `${tabToDuplicate.content} (duplicated)`,
      };

      const index = tabs.findIndex((t) => t.id === tabId);
      const newTabs = [...tabs];
      newTabs.splice(index + 1, 0, newTab);
      setTabs(newTabs);
      setActiveKey(newId);
    };

    const handleDelete = (key: Key) => {
      const tabId = String(key);
      const newTabs = tabs.filter((t) => t.id !== tabId);
      setTabs(newTabs);

      if (activeKey === tabId && newTabs.length > 0) {
        setActiveKey(newTabs[0].id);
      }
    };

    return (
      <Tabs
        autoHideActions
        {...args}
        isEditable
        type="file"
        activeKey={activeKey}
        menu={
          <>
            <Menu.Item key="rename">Rename</Menu.Item>
            <Menu.Item key="duplicate">Duplicate</Menu.Item>
            <Menu.Item key="delete">Delete</Menu.Item>
          </>
        }
        onChange={(key) => setActiveKey(String(key))}
        onTitleChange={handleTitleChange}
        onDelete={handleDelete}
        onAction={(action, tabKey) => {
          console.log(`Action: ${String(action)}, Tab: ${String(tabKey)}`);
          if (action === 'duplicate') {
            handleDuplicate(String(tabKey));
          }
        }}
      >
        {tabs.map((tab) => (
          <Tab key={tab.id} title={tab.title} width="max 30x">
            {tab.content}
          </Tab>
        ))}
      </Tabs>
    );
  },
  // Renaming happens on double-click, so at rest this is the same tab row `WithMenu` photographs.
  parameters: NO_SNAPSHOT,
};

/**
 * Context menu - demonstrates right-click menu on tabs
 */
export const WithContextMenu: Story = {
  // The context menu is the subject; without this the snapshot is a plain tab row.
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await openContextMenu(
      canvasElement,
      canvas.getByRole('tab', { name: 'Tab 1' }),
    );
  },

  render: function WithContextMenuRender(args) {
    const [tabs, setTabs] = useState([
      { id: 'tab1', title: 'Tab 1', content: 'Content for Tab 1' },
      { id: 'tab2', title: 'Tab 2', content: 'Content for Tab 2' },
      { id: 'tab3', title: 'Tab 3', content: 'Content for Tab 3' },
    ]);
    const [activeKey, setActiveKey] = useState<string>('tab1');

    const handleTitleChange = (key: Key, newTitle: string) => {
      const tabId = String(key);
      setTabs((prev) =>
        prev.map((t) => (t.id === tabId ? { ...t, title: newTitle } : t)),
      );
    };

    const handleDelete = (key: Key) => {
      const tabId = String(key);
      const newTabs = tabs.filter((t) => t.id !== tabId);
      setTabs(newTabs);

      if (activeKey === tabId && newTabs.length > 0) {
        setActiveKey(newTabs[0].id);
      }
    };

    return (
      <Space flow="column" gap="2x">
        <Paragraph>
          Right-click on any tab to open the context menu. The same menu is also
          accessible via the ⋮ button.
        </Paragraph>
        <Tabs
          {...args}
          isEditable
          contextMenu
          type="file"
          activeKey={activeKey}
          menu={
            <>
              <Menu.Item key="rename">Rename</Menu.Item>
              <Menu.Item key="delete">Delete</Menu.Item>
            </>
          }
          onChange={(key) => setActiveKey(String(key))}
          onTitleChange={handleTitleChange}
          onDelete={handleDelete}
        >
          {tabs.map((tab) => (
            <Tab key={tab.id} title={tab.title}>
              {tab.content}
            </Tab>
          ))}
        </Tabs>
      </Space>
    );
  },
};

/**
 * Context-only menu — right-click / Shift+F10; no ⋮ trigger; inline close when onDelete
 */
export const WithContextMenuOnly: Story = {
  // Rename and the rest live only in the context menu.
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await openContextMenu(
      canvasElement,
      canvas.getByRole('tab', { name: 'Tab 1' }),
    );
  },

  render: function WithContextMenuOnlyRender(args) {
    const [tabs, setTabs] = useState([
      { id: 'tab1', title: 'Tab 1', content: 'Content for Tab 1' },
      { id: 'tab2', title: 'Tab 2', content: 'Content for Tab 2' },
      { id: 'tab3', title: 'Tab 3', content: 'Content for Tab 3' },
    ]);
    const [activeKey, setActiveKey] = useState<string>('tab1');

    const handleTitleChange = (key: Key, newTitle: string) => {
      const tabId = String(key);
      setTabs((prev) =>
        prev.map((t) => (t.id === tabId ? { ...t, title: newTitle } : t)),
      );
    };

    const handleDelete = (key: Key) => {
      const tabId = String(key);
      const newTabs = tabs.filter((t) => t.id !== tabId);
      setTabs(newTabs);

      if (activeKey === tabId && newTabs.length > 0) {
        setActiveKey(newTabs[0].id);
      }
    };

    return (
      <Space flow="column" gap="2x">
        <Paragraph>
          File-style tabs: close button in the tab row, rename (and other items)
          only in the menu. Open the menu via right-click or Shift+F10 — there
          is no ⋮ overflow button.
        </Paragraph>
        <Tabs
          {...args}
          isEditable
          contextMenu="context-only"
          type="file"
          activeKey={activeKey}
          menu={
            <>
              <Menu.Item key="rename">Rename</Menu.Item>
            </>
          }
          onChange={(key) => setActiveKey(String(key))}
          onTitleChange={handleTitleChange}
          onDelete={handleDelete}
        >
          {tabs.map((tab) => (
            <Tab key={tab.id} title={tab.title}>
              {tab.content}
            </Tab>
          ))}
        </Tabs>
      </Space>
    );
  },
};

/**
 * Per-tab menu override - demonstrates overriding or disabling menu per tab
 */
export const WithPerTabMenuOverride: Story = {
  // Tab 2 carries the overridden menu, so that is the one worth opening.
  play: async ({ canvasElement }) => {
    await openTabMenu(canvasElement, 'Custom Menu');
  },

  render: function WithPerTabMenuOverrideRender(args) {
    return (
      <Space flow="column" gap="2x">
        <Paragraph>
          Tab 1 uses the default menu, Tab 2 has a custom menu, Tab 3 has no
          menu (set to null).
        </Paragraph>
        <Tabs
          {...args}
          isEditable
          type="file"
          defaultActiveKey="tab1"
          menu={
            <>
              <Menu.Item key="rename">Rename</Menu.Item>
              <Menu.Item key="info">Show Info</Menu.Item>
            </>
          }
          onAction={(action, tabKey) => {
            console.log(`Action: ${String(action)}, Tab: ${String(tabKey)}`);
          }}
        >
          <Tab key="tab1" title="Default Menu">
            This tab uses the default menu from Tabs.
          </Tab>
          <Tab
            key="tab2"
            title="Custom Menu"
            menu={
              <>
                <Menu.Item key="special">Special Action</Menu.Item>
                <Menu.Item key="export">Export</Menu.Item>
              </>
            }
          >
            This tab has its own custom menu.
          </Tab>
          <Tab key="tab3" title="No Menu" menu={null}>
            This tab has no menu (explicitly disabled).
          </Tab>
        </Tabs>
      </Space>
    );
  },
};

/**
 * Menu with sections - demonstrates using Menu.Section for organized menus
 */
export const WithMenuSections: Story = {
  // The sections this story is named for are inside the menu.
  play: async ({ canvasElement }) => {
    await openTabMenu(canvasElement, 'Document.txt');
  },

  render: function WithMenuSectionsRender(args) {
    const [tabs, setTabs] = useState([
      { id: 'tab1', title: 'Document.txt' },
      { id: 'tab2', title: 'Report.pdf' },
    ]);
    const [activeKey, setActiveKey] = useState<string>('tab1');

    const handleDelete = (key: Key) => {
      const tabId = String(key);
      const newTabs = tabs.filter((t) => t.id !== tabId);
      setTabs(newTabs);

      if (activeKey === tabId && newTabs.length > 0) {
        setActiveKey(newTabs[0].id);
      }
    };

    return (
      <Tabs
        {...args}
        isEditable
        type="file"
        activeKey={activeKey}
        menu={
          <>
            <Menu.Item key="rename">Rename</Menu.Item>
            <Menu.Item key="duplicate">Duplicate</Menu.Item>
            <Menu.Item key="copy-path">Copy Path</Menu.Item>
            <Menu.Section title="Danger Zone">
              <Menu.Item key="delete">Delete</Menu.Item>
            </Menu.Section>
          </>
        }
        onChange={(key) => setActiveKey(String(key))}
        onDelete={handleDelete}
        onAction={(action, tabKey) => {
          console.log(`Action: ${String(action)}, Tab: ${String(tabKey)}`);
        }}
      >
        {tabs.map((tab) => (
          <Tab key={tab.id} title={tab.title}>
            Content for {tab.title}
          </Tab>
        ))}
      </Tabs>
    );
  },
};

// Component that tracks and displays its own render count
function RenderCountPanel({
  tabKey,
  countsRef,
}: {
  tabKey: string;
  countsRef: RefObject<Record<string, number>>;
}) {
  // Increment the count on each render
  countsRef.current[tabKey] = (countsRef.current[tabKey] || 0) + 1;
  const count = countsRef.current[tabKey];

  return (
    <Space qa={`panel-${tabKey}`} flow="column">
      <Text.Strong>
        {tabKey.charAt(0).toUpperCase() + tabKey.slice(1)} Content
      </Text.Strong>
      <Paragraph qa={`render-count-${tabKey}`}>
        This panel has been rendered <Text.Strong>{count}</Text.Strong> time
        {count !== 1 ? 's' : ''}.
      </Paragraph>
      <Paragraph>
        {tabKey === 'tab1' &&
          'The active tab always gets fresh content on each render.'}
        {tabKey === 'tab2' &&
          'Inactive tabs use cached content - no re-render!'}
        {tabKey === 'tab3' &&
          'Switch between tabs to see the caching in action.'}
      </Paragraph>
    </Space>
  );
}

/**
 * Use `renderPanel` for optimized lazy rendering of tab content.
 * This prevents expensive content from being evaluated on every render -
 * only the active tab's content is computed, while inactive tabs use cached content.
 *
 * **How it works:**
 * - When you switch to a tab, its `renderPanel` function is called
 * - When you switch away, the content is cached
 * - Switching back to a previously visited tab uses the cached content
 * - Use `panelCacheKeys` to invalidate specific panels when dependencies change
 *
 * Run the play function to see the render counts update as tabs are navigated.
 */
export const LazyRenderingWithRenderPanel: Story = {
  render: (args) => {
    // Use a ref to track render counts without causing re-renders
    const countsRef = useRef<Record<string, number>>({});

    return (
      <Space gap="2x" flow="column">
        <Paragraph>
          This example demonstrates lazy rendering with{' '}
          <Text monospace>renderPanel</Text> and{' '}
          <Text monospace>panelCacheKeys</Text>. Each panel shows how many times
          it has been rendered. With caching enabled, each tab renders only
          once!
        </Paragraph>

        <Tabs
          {...args}
          keepMounted
          defaultActiveKey="tab1"
          renderPanel={(key) => (
            <RenderCountPanel tabKey={String(key)} countsRef={countsRef} />
          )}
          // Enable caching for all panels with a static cache key
          panelCacheKeys={{
            tab1: 'cached',
            tab2: 'cached',
            tab3: 'cached',
          }}
        >
          <Tab key="tab1" title="Tab 1" />
          <Tab key="tab2" title="Tab 2" />
          <Tab key="tab3" title="Tab 3" />
        </Tabs>
      </Space>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // Wait for initial render
    await new Promise((r) => setTimeout(r, 500));

    // Helper to extract render count from text
    const getRenderCount = (element: HTMLElement): number => {
      const match = element.textContent?.match(/(\d+)\s*time/);
      return match ? parseInt(match[1], 10) : 0;
    };

    // Get tabs
    const tab1 = canvas.getByRole('tab', { name: 'Tab 1' });
    const tab2 = canvas.getByRole('tab', { name: 'Tab 2' });
    const tab3 = canvas.getByRole('tab', { name: 'Tab 3' });

    // Verify Tab 1 is initially active and has been rendered exactly once
    expect(canvas.getByTestId('panel-tab1')).toBeInTheDocument();
    expect(getRenderCount(canvas.getByTestId('render-count-tab1'))).toBe(1);

    // Switch to Tab 2
    await userEvent.click(tab2);
    await new Promise((r) => setTimeout(r, 300));

    // Tab 2 should now be rendered exactly once
    expect(canvas.getByTestId('panel-tab2')).toBeInTheDocument();
    expect(getRenderCount(canvas.getByTestId('render-count-tab2'))).toBe(1);

    // Tab 1 should still be 1 (cached)
    expect(getRenderCount(canvas.getByTestId('render-count-tab1'))).toBe(1);

    // Switch to Tab 3
    await userEvent.click(tab3);
    await new Promise((r) => setTimeout(r, 300));

    // Tab 3 should now be rendered exactly once
    expect(canvas.getByTestId('panel-tab3')).toBeInTheDocument();
    expect(getRenderCount(canvas.getByTestId('render-count-tab3'))).toBe(1);

    // Switch back to Tab 1 - should use cached content
    await userEvent.click(tab1);
    await new Promise((r) => setTimeout(r, 300));

    // All tabs should still have count of 1 (all cached)
    expect(getRenderCount(canvas.getByTestId('render-count-tab1'))).toBe(1);
    expect(getRenderCount(canvas.getByTestId('render-count-tab2'))).toBe(1);
    expect(getRenderCount(canvas.getByTestId('render-count-tab3'))).toBe(1);

    // Switch to Tab 2 again - should use cached content
    await userEvent.click(tab2);
    await new Promise((r) => setTimeout(r, 300));

    // All tabs should still have count of 1 (all cached)
    expect(getRenderCount(canvas.getByTestId('render-count-tab1'))).toBe(1);
    expect(getRenderCount(canvas.getByTestId('render-count-tab2'))).toBe(1);
    expect(getRenderCount(canvas.getByTestId('render-count-tab3'))).toBe(1);
  },
};

/**
 * Tabs inside a Layout - demonstrates that tab panels stretch to fill remaining space.
 * The Layout has a fixed height, and the Tabs component is inside Layout.Content.
 * Each tab panel contains a nested Layout with a colored background to visualize stretching.
 */
export const InsideLayout: Story = {
  parameters: {
    layout: 'fullscreen',
  },
  render: (args) => (
    <Layout height="400px" fill="#surface-2">
      <Tabs {...args} defaultActiveKey="tab1">
        <Tab key="tab1" title="Dashboard">
          <Layout fill="#purple.15">
            <Layout.Content>
              <Paragraph>
                This is the Dashboard panel. The purple background should fill
                all remaining space below the tabs bar.
              </Paragraph>
            </Layout.Content>
          </Layout>
        </Tab>
        <Tab key="tab2" title="Analytics">
          <Layout fill="#success.15">
            <Layout.Content>
              <Paragraph>
                This is the Analytics panel. The green background should also
                stretch to fill all available space.
              </Paragraph>
            </Layout.Content>
          </Layout>
        </Tab>
        <Tab key="tab3" title="Settings">
          <Layout fill="#warning.15">
            <Layout.Content>
              <Paragraph>
                This is the Settings panel. The yellow background demonstrates
                consistent stretching behavior across all tabs.
              </Paragraph>
            </Layout.Content>
          </Layout>
        </Tab>
      </Tabs>
    </Layout>
  ),
};

/**
 * Reorderable tabs - demonstrates drag-and-drop tab reordering
 */
export const Reorderable: Story = {
  render: (args) => <ReorderableTabsDemo storyArgs={args} />,
};

/**
 * Same as `Reorderable`, with `placement="left"` (vertical strip) so
 * drag-and-drop uses vertical collection orientation.
 */
export const ReorderableLeft: Story = {
  args: { placement: 'left' },
  render: (args) => <ReorderableTabsDemo storyArgs={args} />,
};

/**
 * Reorderable tabs with delete and menu - demonstrates combining reordering with other features
 */
export const ReorderableWithMenu: Story = {
  // Reordering is a drag and cannot be photographed; the menu can.
  play: async ({ canvasElement }) => {
    await openTabMenu(canvasElement, 'Document 1');
  },

  render: function ReorderableWithMenuRender(args) {
    const [tabs, setTabs] = useState([
      { id: 'tab1', title: 'Document 1' },
      { id: 'tab2', title: 'Document 2' },
      { id: 'tab3', title: 'Document 3' },
    ]);
    const [keyOrder, setKeyOrder] = useState<Key[]>(['tab1', 'tab2', 'tab3']);
    const [activeKey, setActiveKey] = useState<string>('tab1');

    const handleDelete = (key: Key) => {
      const tabId = String(key);
      const newTabs = tabs.filter((t) => t.id !== tabId);
      const newOrder = keyOrder.filter((k) => String(k) !== tabId);

      setTabs(newTabs);
      setKeyOrder(newOrder);

      if (activeKey === tabId && newTabs.length > 0) {
        setActiveKey(newTabs[0].id);
      }
    };

    const handleDuplicate = (tabId: string) => {
      const tab = tabs.find((t) => t.id === tabId);

      if (!tab) return;

      const newId = `tab${Date.now()}`;
      const newTab = { ...tab, id: newId, title: `${tab.title} (copy)` };
      const insertIndex = tabs.findIndex((t) => t.id === tabId) + 1;

      const newTabs = [...tabs];
      newTabs.splice(insertIndex, 0, newTab);
      setTabs(newTabs);

      // Also insert in keyOrder after the original
      const orderIndex = keyOrder.findIndex((k) => String(k) === tabId);
      const newOrder = [...keyOrder];
      newOrder.splice(orderIndex + 1, 0, newId);
      setKeyOrder(newOrder);

      setActiveKey(newId);
    };

    return (
      <Space flow="column" gap="2x">
        <Paragraph>
          Tabs can be reordered, duplicated, and deleted. Menu actions work
          alongside drag-and-drop.
        </Paragraph>
        <Tabs
          {...args}
          isReorderable
          isEditable
          autoHideActions
          type="file"
          activeKey={activeKey}
          keyOrder={keyOrder}
          menu={
            <>
              <Menu.Item key="rename">Rename</Menu.Item>
              <Menu.Item key="duplicate">Duplicate</Menu.Item>
              <Menu.Item key="delete">Delete</Menu.Item>
            </>
          }
          onChange={(key) => setActiveKey(String(key))}
          onReorder={(newOrder) => setKeyOrder(newOrder)}
          onDelete={handleDelete}
          onAction={(action, tabKey) => {
            if (action === 'duplicate') {
              handleDuplicate(String(tabKey));
            }
          }}
        >
          {tabs.map((tab) => (
            <Tab key={tab.id} title={tab.title}>
              Content for {tab.title}
            </Tab>
          ))}
        </Tabs>
      </Space>
    );
  },
};

/**
 * Tabs with scroll arrows - shows left/right navigation arrows for scrolling tabs
 */
export const WithScrollArrows: Story = {
  render: function WithScrollArrowsRender(args) {
    const tabs = Array.from({ length: 15 }, (_, i) => ({
      id: `tab${i + 1}`,
      title: `Tab ${i + 1}`,
      content: `Content for Tab ${i + 1}`,
    }));

    return (
      <Tabs
        {...args}
        defaultActiveKey="tab1"
        showScrollArrows="auto"
        styles={{ width: '500px' }}
      >
        {tabs.map((tab) => (
          <Tab key={tab.id} title={tab.title}>
            <Paragraph>{tab.content}</Paragraph>
          </Tab>
        ))}
      </Tabs>
    );
  },
};

/**
 * Tabs with scroll arrows and tab picker combined
 */
export const WithScrollArrowsAndPicker: Story = {
  render: function WithScrollArrowsAndPickerRender(args) {
    const tabs = Array.from({ length: 15 }, (_, i) => ({
      id: `tab${i + 1}`,
      title: `Tab ${i + 1}`,
      content: `Content for Tab ${i + 1}`,
    }));

    return (
      <Tabs
        {...args}
        defaultActiveKey="tab1"
        showScrollArrows="auto"
        showTabPicker="auto"
        type="file"
        styles={{ width: '500px' }}
      >
        {tabs.map((tab) => (
          <Tab key={tab.id} title={tab.title}>
            <Paragraph>{tab.content}</Paragraph>
          </Tab>
        ))}
      </Tabs>
    );
  },
};

/**
 * Tabs with scroll arrows and tab picker in the prefix slot
 */
export const ActionsInPrefix: Story = {
  render: function ActionsInPrefixRender(args) {
    const tabs = Array.from({ length: 15 }, (_, i) => ({
      id: `tab${i + 1}`,
      title: `Tab ${i + 1}`,
      content: `Content for Tab ${i + 1}`,
    }));

    return (
      <Tabs
        {...args}
        showTabPicker
        showScrollArrows
        defaultActiveKey="tab1"
        tabPickerPosition="prefix"
        scrollArrowsPosition="prefix"
        type="file"
        styles={{ width: '500px' }}
      >
        {tabs.map((tab) => (
          <Tab key={tab.id} title={tab.title}>
            <Paragraph>{tab.content}</Paragraph>
          </Tab>
        ))}
      </Tabs>
    );
  },
};

/**
 * Reorderable tabs with a tab picker dropdown that also supports reordering.
 * When `isReorderable` is enabled and a tab picker is shown, the picker dropdown
 * automatically supports drag-and-drop reordering as well.
 * Use Alt+Arrow keys to reorder via keyboard.
 */
export const ReorderableTabPicker: Story = {
  render: function ReorderableTabPickerRender(args) {
    const INITIAL_TABS = [
      { key: 'overview', title: 'Overview', icon: <DatabaseIcon /> },
      { key: 'analytics', title: 'Analytics', icon: <FilterIcon /> },
      { key: 'reports', title: 'Reports', icon: <UserIcon /> },
      { key: 'settings', title: 'Settings', icon: <SettingsIcon /> },
      { key: 'users', title: 'Users' },
      { key: 'billing', title: 'Billing' },
      { key: 'security', title: 'Security' },
      { key: 'integrations', title: 'Integrations' },
      { key: 'notifications', title: 'Notifications' },
      { key: 'logs', title: 'Logs' },
      { key: 'api-keys', title: 'API Keys' },
      { key: 'webhooks', title: 'Webhooks' },
    ];

    const [tabs, setTabs] = useState(INITIAL_TABS);
    const [keyOrder, setKeyOrder] = useState<Key[]>(
      INITIAL_TABS.map((t) => t.key),
    );
    const [activeKey, setActiveKey] = useState('overview');

    const handleDelete = (key: string) => {
      setTabs((prev) => prev.filter((t) => t.key !== key));
      setKeyOrder((prev) => prev.filter((k) => k !== key));

      if (activeKey === key) {
        const idx = keyOrder.indexOf(key);
        const next = keyOrder[idx + 1] || keyOrder[idx - 1];

        if (next) {
          setActiveKey(String(next));
        }
      }
    };

    return (
      <Space gap="2x" flow="column" placeItems="start">
        <Paragraph preset="t3">
          Current order: {keyOrder.map(String).join(', ')}
        </Paragraph>
        <Tabs
          {...args}
          isReorderable
          showTabPicker
          type="file"
          activeKey={activeKey}
          keyOrder={keyOrder}
          styles={{ width: '500px' }}
          onDelete={handleDelete}
          onChange={(key) => setActiveKey(String(key))}
          onReorder={(newOrder) => setKeyOrder(newOrder)}
        >
          {tabs.map((tab) => (
            <Tab
              key={tab.key}
              title={tab.title}
              icon={'icon' in tab ? tab.icon : undefined}
            >
              <Paragraph>{tab.title} content</Paragraph>
            </Tab>
          ))}
        </Tabs>
      </Space>
    );
  },
};

// =============================================================================
// Placement / Vertical Tabs
// =============================================================================
//
// Note: `placement="top"` is the default and is already covered by every other
// story above (including `Default`, `DefaultType`, `FileType`, etc.), so it
// doesn't need a dedicated `PlacementTop` story.

/**
 * `placement="bottom"` — the tab bar sits below the panels. DOM order is still
 * "bar then panels"; the visual order is controlled with `flex-direction: column-reverse`.
 */
export const PlacementBottom: Story = {
  args: { placement: 'bottom' },
  render: (args) => (
    <Layout height="40x">
      <Tabs {...args} defaultActiveKey="tab1">
        <Tab key="tab1" title="Overview">
          <Paragraph>Overview content for the bottom-placed tabs.</Paragraph>
        </Tab>
        <Tab key="tab2" title="Settings">
          <Paragraph>Settings content.</Paragraph>
        </Tab>
        <Tab key="tab3" title="Advanced">
          <Paragraph>Advanced options.</Paragraph>
        </Tab>
      </Tabs>
    </Layout>
  ),
};

/**
 * `placement="left"` — vertical strip on the left, panels on the right.
 * The selection indicator, scroll behaviour, and per-type visuals all rotate.
 */
export const PlacementLeft: Story = {
  args: { placement: 'left' },
  render: (args) => (
    <Layout height="40x">
      <Tabs {...args} defaultActiveKey="tab1">
        <Tab key="tab1" title="Overview">
          <Paragraph>Overview content for the left-placed tabs.</Paragraph>
        </Tab>
        <Tab key="tab2" title="Settings">
          <Paragraph>Settings content.</Paragraph>
        </Tab>
        <Tab key="tab3" title="Advanced">
          <Paragraph>Advanced options.</Paragraph>
        </Tab>
      </Tabs>
    </Layout>
  ),
};

/**
 * `placement="right"` — vertical strip on the right.
 */
export const PlacementRight: Story = {
  args: { placement: 'right' },
  render: (args) => (
    <Layout height="40x">
      <Tabs {...args} defaultActiveKey="tab1">
        <Tab key="tab1" title="Overview">
          <Paragraph>Overview content for the right-placed tabs.</Paragraph>
        </Tab>
        <Tab key="tab2" title="Settings">
          <Paragraph>Settings content.</Paragraph>
        </Tab>
        <Tab key="tab3" title="Advanced">
          <Paragraph>Advanced options.</Paragraph>
        </Tab>
      </Tabs>
    </Layout>
  ),
};

/**
 * `file` type laid out vertically — selection shadow flips to the edge that
 * faces the panel area, dividers run between rows instead of columns.
 */
export const VerticalFile: Story = {
  args: { placement: 'left', type: 'file' },
  render: (args) => (
    <Layout height="40x">
      <Tabs {...args} defaultActiveKey="file1">
        <Tab key="file1" title="index.ts">
          <Paragraph>File 1 content.</Paragraph>
        </Tab>
        <Tab key="file2" title="utils.ts">
          <Paragraph>File 2 content.</Paragraph>
        </Tab>
        <Tab key="file3" title="types.ts">
          <Paragraph>File 3 content.</Paragraph>
        </Tab>
      </Tabs>
    </Layout>
  ),
};

/**
 * Vertical icon-only tabs. `title` is omitted; each tab uses `icon` plus an
 * `aria-label` and `tooltip` for accessibility. `tabListPadding="1x"` gives
 * the strip a compact inset.
 */
export const VerticalIconOnly: Story = {
  args: { placement: 'left', tabListPadding: '1x' },
  render: (args) => (
    <Layout height="40x">
      <Tabs {...args} defaultActiveKey="overview">
        <Tab
          key="overview"
          qa="Tab-overview"
          icon={<DatabaseIcon />}
          aria-label="Overview"
          tooltip={{ title: 'Overview', placement: 'right' }}
        />
        <Tab
          key="analytics"
          qa="Tab-analytics"
          icon={<FilterIcon />}
          aria-label="Analytics"
          tooltip={{ title: 'Analytics', placement: 'right' }}
        />
        <Tab
          key="users"
          qa="Tab-users"
          icon={<UserIcon />}
          aria-label="Users"
          tooltip={{ title: 'Users', placement: 'right' }}
        />
        <Tab
          key="settings"
          qa="Tab-settings"
          icon={<SettingsIcon />}
          aria-label="Settings"
          tooltip={{ title: 'Settings', placement: 'right' }}
        />
      </Tabs>
    </Layout>
  ),
};

/**
 * `radio` type in a vertical layout — the pill container wraps its tabs in a
 * column and each tab fills the width of the strip.
 */
export const VerticalRadio: Story = {
  args: { placement: 'left', type: 'radio' },
  render: (args) => (
    <Layout height="40x">
      <Tabs {...args} defaultActiveKey="tab1">
        <Tab key="tab1" icon={<IconCalendar />} title="Daily" />
        <Tab key="tab2" title="Weekly" />
        <Tab key="tab3" title="Monthly" />
      </Tabs>
    </Layout>
  ),
};
