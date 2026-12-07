import {
  IconEdit,
  IconExternalLink,
  IconFile,
  IconTrash,
} from '@tabler/icons-react';
import { userEvent, within } from 'storybook/test';

import {
  openTooltip,
  waitForOverlay,
  waitForTransitions,
} from '../../stories/interactions';
import { timeout } from '../../utils/promise';
import { Flow } from '../Flow/Flow';
import { Grid } from '../Grid/Grid';
import { ItemAction } from '../ItemAction/ItemAction';
import { Menu } from '../Menu/Menu';
import { Paragraph } from '../Paragraph/Paragraph';
import { Space } from '../Space/Space';
import { Title } from '../Title/Title';

import { ItemButton } from './ItemButton';

import type { Meta, StoryObj } from '@storybook/react-vite';

const meta: Meta<typeof ItemButton> = {
  title: 'Actions/ItemButton',
  component: ItemButton,
  parameters: {
    layout: 'padded',
  },
  argTypes: {
    type: {
      control: 'select',
      options: ['primary', 'outline', 'outline-2', 'clear'],
      description: 'Visual type/variant of the button',
    },
    theme: {
      control: 'select',
      options: ['default', 'danger', 'success', 'special'],
      description: 'Color theme of the button',
    },
    size: {
      control: 'select',
      options: ['xsmall', 'small', 'medium', 'large', 'xlarge', 'inline'],
      description: 'Size of the button',
    },
    hotkeys: {
      control: 'text',
      description:
        'Keyboard shortcut that triggers the button (e.g., "cmd+s", "ctrl+alt+d")',
    },
    tooltip: {
      control: 'object',
      description:
        'Tooltip configuration: string for simple text, true for auto overflow tooltips, or object for advanced config with optional auto property',
    },
    isDisabled: {
      control: 'boolean',
      description: 'Whether the button is disabled',
    },
    isSelected: {
      control: 'boolean',
      description:
        'Whether the button shows as selected (pairs with `icon="checkmark"`)',
    },
    to: {
      control: 'text',
      description: 'URL for link behavior (makes button act as link)',
    },
    htmlType: {
      control: 'select',
      options: ['button', 'submit', 'reset'],
      description: 'HTML button type attribute',
    },
    description: {
      control: 'text',
      description: 'Secondary text shown below the main content',
    },
    isLoading: {
      control: 'boolean',
      description:
        'Whether the button shows loading state with disabled interaction',
    },
    loadingSlot: {
      control: 'select',
      options: ['auto', 'icon', 'rightIcon', 'prefix', 'suffix'],
      description:
        'Which slot to replace with loading icon (auto intelligently selects)',
    },
    autoHideActions: {
      control: 'boolean',
      description:
        'When true, actions are hidden by default and fade in on hover',
    },
    // Icon controls are typically not included in argTypes since they're complex ReactNode objects
    // prefix and suffix are also ReactNode, so omitted from controls
    onPress: {
      action: 'pressed',
      description: 'Callback fired when button is pressed',
    },

    icon: {
      control: { type: null },
      description: 'Icon displayed before the content',
      table: {
        type: { summary: 'ReactNode' },
      },
    },
    prefix: {
      control: { type: null },
      description: 'Content rendered before the label',
      table: {
        type: { summary: 'ReactNode' },
      },
    },
    suffix: {
      control: { type: null },
      description: 'Content rendered after the label',
      table: {
        type: { summary: 'ReactNode' },
      },
    },
    wrapperStyles: {
      control: { type: null },
      description:
        'Custom styles for the outer wrapper element when actions are present',
      table: {
        type: { summary: 'Styles' },
      },
    },
    menu: {
      control: { type: null },
      description:
        "The row's menu items (`Menu.Item`, `Menu.Section`), reached as `contextMenu` says",
      table: {
        type: { summary: 'ReactNode' },
      },
    },
    menuProps: {
      control: { type: null },
      description: "Props for the row's `Menu`, such as `onAction`",
      table: {
        type: { summary: 'Partial<CubeMenuProps>' },
      },
    },
    menuTriggerProps: {
      control: { type: null },
      description: 'Props for the `⋮` action',
      table: {
        type: { summary: 'Partial<CubeItemActionProps>' },
      },
    },
    contextMenu: {
      control: 'select',
      options: [false, true, 'context-only'],
      description:
        'How `menu` is reached: the `⋮` action, a right-click, long press and Shift+F10 too, or those only',
      table: {
        type: { summary: "boolean | 'context-only'" },
        defaultValue: { summary: 'false' },
      },
    },
    menuPlacement: {
      control: 'select',
      options: ['right top', 'bottom start', 'bottom end', 'left top'],
      description:
        'Where the menu opens from the `⋮` action and the keyboard; a right-click opens it at the pointer',
      table: {
        type: { summary: 'Placement' },
        defaultValue: { summary: "'right top'" },
      },
    },
  },
};

export default meta;

type Story = StoryObj<typeof ItemButton>;

export const Default: Story = {
  args: {
    children: 'Item Button',
  },
};

export const WithIcons: Story = {
  args: {
    children: 'Open',
    icon: <IconFile />,
    rightIcon: <IconExternalLink />,
  },
};

export const AsLink: Story = {
  args: {
    children: 'Go to Docs',
    to: '/docs',
  },
};

export const States: Story = {
  render: (args) => (
    <Space flow="column" placeItems="start">
      <ItemButton
        {...args}
        mods={{ hovered: false, pressed: false, focused: false }}
      >
        Default
      </ItemButton>
      <ItemButton
        {...args}
        mods={{ hovered: true, pressed: false, focused: false }}
      >
        Hovered
      </ItemButton>
      <ItemButton
        {...args}
        mods={{ hovered: false, pressed: true, focused: false }}
      >
        Pressed
      </ItemButton>
      <ItemButton
        {...args}
        mods={{ hovered: true, pressed: true, focused: false }}
      >
        Pressed&Hovered
      </ItemButton>
      <ItemButton
        {...args}
        mods={{ hovered: false, pressed: false, focused: true }}
      >
        Focused
      </ItemButton>
      <ItemButton
        {...args}
        isSelected
        mods={{ hovered: false, pressed: false, focused: false }}
      >
        Selected
      </ItemButton>
      <ItemButton
        {...args}
        isSelected
        mods={{ hovered: true, pressed: false, focused: false }}
      >
        Selected & Hovered
      </ItemButton>
      <ItemButton
        {...args}
        isSelected
        mods={{ hovered: false, pressed: true, focused: false }}
      >
        Selected & Pressed
      </ItemButton>
      <ItemButton
        {...args}
        isSelected
        mods={{ hovered: false, pressed: false, focused: true }}
      >
        Selected & Focused
      </ItemButton>
      <ItemButton {...args} isLoading>
        Loading
      </ItemButton>
      <ItemButton {...args} isDisabled>
        Disabled
      </ItemButton>
      <ItemButton {...args} isSelected isDisabled>
        Selected & Disabled
      </ItemButton>
    </Space>
  ),
};

export const WithHotkeys: Story = {
  render: (args) => (
    <Flow gap="2x" width="max 600px">
      <Flow gap="1x">
        <Title level={4}>Buttons with Keyboard Shortcuts</Title>
        <Paragraph preset="t4" color="#dark-03" margin="0 0 2x 0">
          Try pressing the keyboard shortcuts to trigger the buttons:
        </Paragraph>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            hotkeys="cmd+s"
            onPress={() => alert('Save action triggered!')}
          >
            Save
          </ItemButton>
          <ItemButton
            {...args}
            hotkeys="cmd+o"
            type="outline"
            icon={<IconFile />}
            onPress={() => alert('Open action triggered!')}
          >
            Open File
          </ItemButton>
          <ItemButton
            {...args}
            hotkeys="cmd+shift+e"
            type="primary"
            rightIcon={<IconExternalLink />}
            onPress={() => alert('Export action triggered!')}
          >
            Export
          </ItemButton>
          <ItemButton
            {...args}
            hotkeys="esc"
            type="clear"
            onPress={() => alert('Cancel action triggered!')}
          >
            Cancel
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>With Custom Suffix</Title>
        <Paragraph preset="t4" color="#dark-03" margin="0 0 2x 0">
          When a custom suffix is provided, hotkeys are still functional but the
          shortcut hint is not shown:
        </Paragraph>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            hotkeys="cmd+d"
            suffix="Custom"
            onPress={() => alert('Download with custom suffix triggered!')}
          >
            Download
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>Different Hotkey Formats</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            hotkeys="ctrl+alt+d"
            onPress={() => alert('Multi-modifier triggered!')}
          >
            Multi-modifier
          </ItemButton>
          <ItemButton
            {...args}
            hotkeys="f1"
            type="outline"
            onPress={() => alert('Function key triggered!')}
          >
            Help
          </ItemButton>
          <ItemButton
            {...args}
            hotkeys="shift+enter"
            type="primary"
            onPress={() => alert('Shift+Enter triggered!')}
          >
            Submit
          </ItemButton>
        </Space>
      </Flow>
    </Flow>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "Demonstrates the hotkeys functionality in ItemButton. When the `hotkeys` prop is provided, it automatically displays the keyboard shortcut in the suffix area (unless a custom suffix is provided) and registers a global keyboard listener. The hotkeys work from anywhere on the page and will trigger the button's onPress handler.",
      },
    },
  },
};

export const WithCheckbox: Story = {
  args: {
    icon: 'checkmark',
  },
  render: (args) => (
    <Flow gap="2x">
      <Flow gap="1x">
        <Title level={4}>Selected Items (Checkmark Visible)</Title>
        <Space flow="column" placeItems="start">
          <ItemButton {...args} isSelected={true}>
            Selected item with checkmark
          </ItemButton>
          <ItemButton {...args} isSelected={true} type="primary">
            Primary selected button
          </ItemButton>
          <ItemButton {...args} isSelected={true} type="outline">
            Outline selected button
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>Non-Selected Items (Checkmark Hidden)</Title>
        <Space flow="column" placeItems="start">
          <ItemButton {...args} isSelected={false}>
            Non-selected item with hidden checkmark
          </ItemButton>
          <ItemButton {...args} isSelected={false} type="primary">
            Primary non-selected button
          </ItemButton>
          <ItemButton {...args} isSelected={false} type="outline">
            Outline non-selected button
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>Mixed Selection States</Title>
        <Space flow="column" placeItems="start">
          <ItemButton {...args} isSelected={true} type="primary">
            Selected Item 1
          </ItemButton>
          <ItemButton {...args} isSelected={false} type="primary">
            Non-selected Item 2
          </ItemButton>
          <ItemButton {...args} isSelected={true} type="primary">
            Selected Item 3
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>Comparison: Checkmark vs Regular Icon</Title>
        <Space flow="column" placeItems="start">
          <ItemButton {...args} isSelected={true}>
            With checkmark (selected)
          </ItemButton>
          <ItemButton {...args} isSelected={false}>
            With checkmark (not selected)
          </ItemButton>
          <ItemButton {...args} icon={<IconFile />}>
            With regular icon
          </ItemButton>
        </Space>
      </Flow>
    </Flow>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates the checkmark functionality in ItemButton when `icon="checkmark"` is used together with `isSelected`. When `isSelected` is `true`, the checkmark is visible (opacity 1, hover opacity 0.8). When `isSelected` is `false`, the checkmark is invisible (opacity 0, hover opacity 0.4). The checkmark renders via the `icon` prop with the special value `"checkmark"`, inherited from the Item component.',
      },
    },
  },
};

export const WithLoading: Story = {
  render: (args) => {
    // Extract isDisabled from args to prevent it from interfering with loading state
    const { isDisabled: _, ...cleanArgs } = args;

    return (
      <Flow gap="2x">
        <Flow gap="1x">
          <Title level={4}>Loading States with Auto Slot Selection</Title>
          <Space flow="column" placeItems="start">
            <ItemButton {...cleanArgs} isLoading={false} icon={<IconFile />}>
              Normal state
            </ItemButton>
            <ItemButton {...cleanArgs} isLoading={true} icon={<IconFile />}>
              Loading (auto - replaces icon)
            </ItemButton>
            <ItemButton
              {...cleanArgs}
              isLoading={true}
              rightIcon={<IconExternalLink />}
            >
              Loading (auto - replaces rightIcon)
            </ItemButton>
            <ItemButton {...cleanArgs} isLoading={true} prefix="$" suffix=".00">
              Loading (auto - no icons, fallback to icon)
            </ItemButton>
          </Space>
        </Flow>

        <Flow gap="1x">
          <Title level={4}>Loading with Different Types</Title>
          <Space flow="column" placeItems="start">
            <ItemButton
              {...cleanArgs}
              type="primary"
              isLoading={true}
              icon={<IconFile />}
            >
              Primary Loading
            </ItemButton>
            <ItemButton
              {...cleanArgs}
              isSelected
              type="outline"
              isLoading={true}
              icon={<IconFile />}
            >
              Outline Selected Loading
            </ItemButton>
            <ItemButton
              {...cleanArgs}
              type="outline"
              isLoading={true}
              icon={<IconFile />}
            >
              Outline Loading
            </ItemButton>
          </Space>
        </Flow>

        <Flow gap="1x">
          <Title level={4}>Explicit Loading Slots</Title>
          <Space flow="column" placeItems="start">
            <ItemButton
              {...cleanArgs}
              isLoading={true}
              loadingSlot="rightIcon"
              icon={<IconFile />}
              rightIcon={<IconExternalLink />}
            >
              Loading in rightIcon slot
            </ItemButton>
            <ItemButton
              {...cleanArgs}
              isLoading={true}
              loadingSlot="prefix"
              icon={<IconFile />}
              prefix="$"
            >
              Loading in prefix slot
            </ItemButton>
            <ItemButton
              {...cleanArgs}
              isLoading={true}
              loadingSlot="suffix"
              icon={<IconFile />}
              suffix=".00"
            >
              Loading in suffix slot
            </ItemButton>
          </Space>
        </Flow>

        <Flow gap="1x">
          <Title level={4}>Loading Behavior</Title>
          <Paragraph preset="t4" color="#dark-03" margin="0 0 2x 0">
            Loading buttons are automatically disabled and cannot be interacted
            with:
          </Paragraph>
          <Space flow="column" placeItems="start">
            <ItemButton
              {...cleanArgs}
              isLoading={true}
              icon={<IconFile />}
              onPress={() => alert('This should not trigger!')}
            >
              Loading button (disabled)
            </ItemButton>
            <ItemButton
              {...cleanArgs}
              isLoading={false}
              icon={<IconFile />}
              onPress={() => alert('Normal button clicked!')}
            >
              Normal button (clickable)
            </ItemButton>
          </Space>
        </Flow>
      </Flow>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates the loading functionality in ItemButton. When `isLoading` is true, the button shows a loading icon in the appropriate slot (auto-selected or explicitly specified) and becomes disabled. The auto mode intelligently selects: icon → rightIcon → fallback to icon slot.',
      },
    },
  },
};

export const AutoTooltipOnOverflow: Story = {
  // `tooltip={true}` means "tooltip only when the label is truncated", and the
  // truncation is visible without help — but whether the tooltip actually fires
  // because of it is the claim, and that needs a hover.
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await openTooltip(() =>
      canvas.getByText(
        'This text is long enough to overflow and trigger auto tooltip',
      ),
    );
  },

  render: (args) => (
    <Flow gap="2x">
      <Flow gap="1x">
        <Title level={4}>Auto Tooltip with tooltip=true</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            tooltip={true}
            icon={<IconFile />}
            width="200px"
          >
            This text is long enough to overflow and trigger auto tooltip
          </ItemButton>
          <ItemButton
            {...args}
            tooltip={true}
            icon={<IconExternalLink />}
            width="200px"
          >
            Short text
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>Auto Tooltip with Configuration Object</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            tooltip={{ auto: true, placement: 'top' }}
            icon={<IconFile />}
            width="180px"
          >
            Long text with custom placement that will show tooltip on top
          </ItemButton>
          <ItemButton
            {...args}
            tooltip={{ auto: true, placement: 'bottom', delay: 500 }}
            icon={<IconExternalLink />}
            width="180px"
          >
            Text with custom delay and bottom placement
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>Auto vs Explicit Tooltip</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            tooltip={{ title: 'Custom tooltip text', auto: true }}
            icon={<IconFile />}
            width="150px"
          >
            Explicit title takes priority over auto
          </ItemButton>
          <ItemButton
            {...args}
            tooltip={{ auto: true }}
            icon={<IconExternalLink />}
            width="150px"
          >
            Auto tooltip shows this text when overflowed
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>No Tooltip When Not Overflowed</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            tooltip={true}
            icon={<IconFile />}
            width="300px"
          >
            Short text (no tooltip)
          </ItemButton>
          <ItemButton
            {...args}
            tooltip={{ auto: true, placement: 'top' }}
            icon={<IconExternalLink />}
            width="400px"
          >
            Normal length text (no tooltip)
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>Auto Tooltip with Different Button Types</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            tooltip={true}
            type="primary"
            icon={<IconFile />}
            width="140px"
          >
            Primary button with overflow
          </ItemButton>
          <ItemButton
            {...args}
            tooltip={true}
            type="outline"
            icon={<IconExternalLink />}
            width="140px"
          >
            Outline button with overflow
          </ItemButton>
          <ItemButton
            {...args}
            tooltip={true}
            type="clear"
            icon={<IconFile />}
            width="140px"
          >
            Clear button with overflow
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>Auto Tooltip with Hotkeys</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            tooltip={{ auto: true, placement: 'top' }}
            hotkeys="cmd+s"
            icon={<IconFile />}
            width="160px"
            onPress={() => alert('Save action triggered!')}
          >
            Save with very long descriptive name
          </ItemButton>
          <ItemButton
            {...args}
            tooltip={true}
            hotkeys="cmd+o"
            type="primary"
            icon={<IconExternalLink />}
            width="160px"
            onPress={() => alert('Open action triggered!')}
          >
            Open document with long name
          </ItemButton>
        </Space>
      </Flow>
    </Flow>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates the auto tooltip functionality that shows tooltips only when button text overflows. Use `tooltip={true}` for simple auto tooltips or `tooltip={{ auto: true, ...config }}` for advanced configuration. When text is not overflowed, no tooltip is shown. Explicit `title` in tooltip config takes priority over auto behavior. Auto tooltips work with all button types, hotkeys, and other features.',
      },
    },
  },
};

export const WithActionsLayouts: Story = {
  render: (args) => (
    <Flow gap="2x" width="max 600px">
      <Flow gap="1x">
        <Title level={4}>Different Sizes</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            type="outline"
            size="xsmall"
            icon={<IconFile />}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            XSmall Size
          </ItemButton>
          <ItemButton
            {...args}
            type="outline"
            size="small"
            icon={<IconFile />}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Small Size
          </ItemButton>
          <ItemButton
            {...args}
            type="outline"
            size="medium"
            icon={<IconFile />}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Medium Size
          </ItemButton>
          <ItemButton
            {...args}
            type="outline"
            size="large"
            icon={<IconFile />}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Large Size
          </ItemButton>
          <ItemButton
            {...args}
            type="outline"
            size="xlarge"
            icon={<IconFile />}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            XLarge Size
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>Only Actions</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            type="outline"
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Item with Actions
          </ItemButton>
          <ItemButton
            {...args}
            type="outline"
            wrapperStyles={{ width: 'max 250px' }}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Very long item name that should truncate properly with actions
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>With Left Icon</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            type="outline"
            icon={<IconFile />}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Item with Icon
          </ItemButton>
          <ItemButton
            {...args}
            type="outline"
            icon={<IconFile />}
            wrapperStyles={{ width: 'max 250px' }}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Very long item name with icon that should truncate properly
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>With Prefix</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            type="outline"
            prefix="$"
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Item with Prefix
          </ItemButton>
          <ItemButton
            {...args}
            type="outline"
            prefix="$"
            wrapperStyles={{ width: 'max 250px' }}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Very long item name with prefix that should truncate properly
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>With Left Icon and Prefix</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            type="outline"
            icon={<IconFile />}
            prefix="$"
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Item with Both
          </ItemButton>
          <ItemButton
            {...args}
            type="outline"
            icon={<IconFile />}
            prefix="$"
            wrapperStyles={{ width: 'max 250px' }}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Very long item name with icon and prefix that should truncate
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>With Inline Description</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            type="outline"
            description="Additional info"
            descriptionPlacement="inline"
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Item with Inline Description
          </ItemButton>
          <ItemButton
            {...args}
            type="outline"
            description="Additional info"
            descriptionPlacement="inline"
            wrapperStyles={{ width: 'max 250px' }}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Very long item name with inline description that should truncate
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>With Inline Description and Left Icon</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            type="outline"
            icon={<IconFile />}
            description="Additional info"
            descriptionPlacement="inline"
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Item with Both
          </ItemButton>
          <ItemButton
            {...args}
            type="outline"
            icon={<IconFile />}
            description="Additional info"
            descriptionPlacement="inline"
            wrapperStyles={{ width: 'max 250px' }}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Very long item name with icon and inline description
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>With Block Description</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            type="outline"
            description="Additional information"
            descriptionPlacement="block"
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Item with Block Description
          </ItemButton>
          <ItemButton
            {...args}
            type="outline"
            description="Additional information"
            descriptionPlacement="block"
            wrapperStyles={{ width: 'max 250px' }}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Very long item name with block description that should truncate
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>With Block Description and Left Icon</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            type="outline"
            icon={<IconFile />}
            description="Additional information"
            descriptionPlacement="block"
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Item with Both
          </ItemButton>
          <ItemButton
            {...args}
            type="outline"
            icon={<IconFile />}
            description="Additional information"
            descriptionPlacement="block"
            wrapperStyles={{ width: 'max 250px' }}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Very long item name with icon and block description
          </ItemButton>
        </Space>
      </Flow>
    </Flow>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates ItemButton with actions in various layouts. Each layout shows a regular version and a truncated version (with long text and limited width). The actions are absolutely positioned on the right side, and the button automatically reserves space for them to prevent content overlap.',
      },
    },
  },
};

/**
 * A row's menu from `menu`: the `⋮` action after the row's other actions, and
 * the same items on a right-click with `contextMenu`. The snapshot shows the
 * menu open beside its row, where `menuPlacement` puts it by default.
 */
export const WithMenu: Story = {
  render: () => {
    const menu = [
      <Menu.Item key="rename">Rename</Menu.Item>,
      <Menu.Item key="duplicate">Duplicate</Menu.Item>,
      <Menu.Item key="delete" theme="danger">
        Delete
      </Menu.Item>,
    ];

    return (
      <Flow gap="1x" width="max 40x">
        <ItemButton
          qa="MenuRow"
          type="clear"
          icon={<IconFile />}
          menu={menu}
          menuTriggerProps={{ 'aria-label': 'File actions' }}
          contextMenu
        >
          report.csv
        </ItemButton>
        <ItemButton
          type="clear"
          icon={<IconFile />}
          actions={<ItemAction icon={<IconEdit />} aria-label="Edit" />}
          menu={menu}
          menuTriggerProps={{ 'aria-label': 'File actions' }}
          contextMenu
        >
          summary.pdf
        </ItemButton>
        <ItemButton
          type="clear"
          icon={<IconFile />}
          menu={menu}
          menuTriggerProps={{ 'aria-label': 'File actions' }}
          contextMenu="context-only"
        >
          notes.txt (right-click)
        </ItemButton>
      </Flow>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const row = await canvas.findByTestId('MenuRow');
    const more = within(row.parentElement!).getByRole('button', {
      name: 'File actions',
    });

    await userEvent.click(more);
    await waitForOverlay('menu');
    await waitForTransitions();
  },
};

export const WithHighlight: Story = {
  render: (args) => (
    <Flow gap="2x" width="max 600px">
      <Flow gap="1x">
        <Title level={4}>Basic Highlight</Title>
        <Space flow="column" placeItems="start">
          <ItemButton {...args} icon={<IconFile />} highlight="file">
            File management options
          </ItemButton>
          <ItemButton
            {...args}
            type="outline"
            icon={<IconEdit />}
            highlight="edit"
          >
            Edit document settings
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>Case Sensitivity</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            type="outline"
            icon={<IconFile />}
            highlight="FILE"
          >
            Case-insensitive: FILE and file match
          </ItemButton>
          <ItemButton
            {...args}
            highlightCaseSensitive
            type="outline"
            icon={<IconFile />}
            highlight="FILE"
          >
            Case-sensitive: FILE matches, file does not
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>Multiple Matches</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            type="outline"
            icon={<IconFile />}
            highlight="the"
          >
            The quick brown fox jumps over the lazy dog
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>With Custom Highlight Styles</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            type="outline"
            icon={<IconFile />}
            highlight="custom"
            highlightStyles={{ fill: '#success', color: '#success-text' }}
          >
            Item with custom highlight style
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>Combined with Other Features</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            type="outline"
            icon={<IconFile />}
            rightIcon={<IconExternalLink />}
            description="Product details"
            descriptionPlacement="inline"
            highlight="product"
          >
            Product name with highlight
          </ItemButton>
          <ItemButton
            {...args}
            type="outline"
            icon={<IconFile />}
            highlight="actions"
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Item with actions and highlight
          </ItemButton>
        </Space>
      </Flow>
    </Flow>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates the `highlight`, `highlightCaseSensitive`, and `highlightStyles` props for highlighting text within the ItemButton label. Only works when children is a plain string. By default, matching is case-insensitive.',
      },
    },
  },
};

export const WithActionsHoverBehavior: Story = {
  render: (args) => (
    <Flow gap="2x" width="max 600px">
      <Flow gap="1x">
        <Title level={4}>Only Actions</Title>
        <Paragraph preset="t4" color="#dark-03" margin="0 0 2x 0">
          Hover over the buttons to see the difference in action visibility
        </Paragraph>
        <Grid columns="1fr 1fr" gap="1x">
          <ItemButton
            {...args}
            type="outline"
            autoHideActions={false}
            wrapperStyles={{ width: 'max 250px' }}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Long item name always showing actions
          </ItemButton>
          <ItemButton
            {...args}
            type="outline"
            autoHideActions={true}
            wrapperStyles={{ width: 'max 250px' }}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Long item name with hover actions
          </ItemButton>
        </Grid>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>With Left Icon</Title>
        <Grid columns="1fr 1fr" gap="1x">
          <ItemButton
            {...args}
            type="outline"
            icon={<IconFile />}
            autoHideActions={false}
            wrapperStyles={{ width: 'max 250px' }}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Long item name with icon always showing actions
          </ItemButton>
          <ItemButton
            {...args}
            type="outline"
            icon={<IconFile />}
            autoHideActions={true}
            wrapperStyles={{ width: 'max 250px' }}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Long item name with icon and hover actions
          </ItemButton>
        </Grid>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>With Left Icon and Inline Description</Title>
        <Grid columns="1fr 1fr" gap="1x">
          <ItemButton
            {...args}
            type="outline"
            icon={<IconFile />}
            description="Additional info"
            descriptionPlacement="inline"
            autoHideActions={false}
            wrapperStyles={{ width: 'max 250px' }}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Long item name with icon and inline description
          </ItemButton>
          <ItemButton
            {...args}
            type="outline"
            icon={<IconFile />}
            description="Additional info"
            descriptionPlacement="inline"
            autoHideActions={true}
            wrapperStyles={{ width: 'max 250px' }}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Long item name with icon and inline description
          </ItemButton>
        </Grid>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>With Left Icon and Block Description</Title>
        <Grid columns="1fr 1fr" gap="1x">
          <ItemButton
            {...args}
            type="outline"
            icon={<IconFile />}
            description="Additional information"
            descriptionPlacement="block"
            autoHideActions={false}
            wrapperStyles={{ width: 'max 250px' }}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Long item name with icon and block description
          </ItemButton>
          <ItemButton
            {...args}
            type="outline"
            icon={<IconFile />}
            description="Additional information"
            descriptionPlacement="block"
            autoHideActions={true}
            wrapperStyles={{ width: 'max 250px' }}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Long item name with icon and block description
          </ItemButton>
        </Grid>
      </Flow>
    </Flow>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const buttons = canvas.getAllByRole('button');

    // Find the first button with autoHideActions={true}
    // It should be the second button in the first row
    if (buttons[3]) {
      await userEvent.hover(buttons[3]);
    }
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates the `autoHideActions` flag behavior. Each row compares two buttons side-by-side: one with actions always visible (left) and one with actions shown only on hover (right). The play function automatically hovers over the first button with `autoHideActions={true}` to demonstrate the hover behavior.',
      },
    },
  },
};

export const Disabled: Story = {
  render: (args) => (
    <Flow gap="2x" width="max 600px">
      <Flow gap="1x">
        <Title level={4}>Basic Disabled Buttons</Title>
        <Space flow="column" placeItems="start">
          <ItemButton {...args} isDisabled={true}>
            Disabled button
          </ItemButton>
          <ItemButton {...args} isDisabled={false}>
            Enabled button
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>Disabled with Icons</Title>
        <Space flow="column" placeItems="start">
          <ItemButton {...args} isDisabled={true} icon={<IconFile />}>
            Disabled with icon
          </ItemButton>
          <ItemButton
            {...args}
            isDisabled={true}
            icon={<IconFile />}
            rightIcon={<IconExternalLink />}
          >
            Disabled with both icons
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>Disabled Across Different Types</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            type="primary"
            isDisabled={true}
            icon={<IconFile />}
          >
            Disabled primary
          </ItemButton>
          <ItemButton
            {...args}
            type="outline"
            isDisabled={true}
            icon={<IconFile />}
          >
            Disabled outline
          </ItemButton>
          <ItemButton
            {...args}
            isSelected
            type="outline"
            isDisabled={true}
            icon={<IconFile />}
          >
            Disabled outline (selected)
          </ItemButton>
          <ItemButton
            {...args}
            type="clear"
            isDisabled={true}
            icon={<IconFile />}
          >
            Disabled clear
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>Disabled Across Different Sizes</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            size="xsmall"
            isDisabled={true}
            icon={<IconFile />}
          >
            Disabled xsmall
          </ItemButton>
          <ItemButton
            {...args}
            size="small"
            isDisabled={true}
            icon={<IconFile />}
          >
            Disabled small
          </ItemButton>
          <ItemButton
            {...args}
            size="medium"
            isDisabled={true}
            icon={<IconFile />}
          >
            Disabled medium
          </ItemButton>
          <ItemButton
            {...args}
            size="large"
            isDisabled={true}
            icon={<IconFile />}
          >
            Disabled large
          </ItemButton>
          <ItemButton
            {...args}
            size="xlarge"
            isDisabled={true}
            icon={<IconFile />}
          >
            Disabled xlarge
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>Disabled with Description</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            type="outline"
            isDisabled={true}
            icon={<IconFile />}
            description="Inline description"
            descriptionPlacement="inline"
          >
            Disabled with inline description
          </ItemButton>
          <ItemButton
            {...args}
            type="outline"
            isDisabled={true}
            icon={<IconFile />}
            description="Block description"
            descriptionPlacement="block"
          >
            Disabled with block description
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>Disabled with Actions</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            type="outline"
            isDisabled={true}
            icon={<IconFile />}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Disabled with actions
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>Disabled with Hotkeys</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            isDisabled={true}
            hotkeys="cmd+s"
            icon={<IconFile />}
            onPress={() => alert('This should not trigger!')}
          >
            Disabled with hotkeys (won't work)
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>Comparison: Enabled vs Disabled</Title>
        <Space flow="column" placeItems="start">
          <ItemButton
            {...args}
            type="primary"
            icon={<IconFile />}
            isDisabled={false}
          >
            Enabled primary button
          </ItemButton>
          <ItemButton
            {...args}
            type="primary"
            icon={<IconFile />}
            isDisabled={true}
          >
            Disabled primary button
          </ItemButton>
          <ItemButton
            {...args}
            type="outline"
            icon={<IconExternalLink />}
            isDisabled={false}
          >
            Enabled outline button
          </ItemButton>
          <ItemButton
            {...args}
            type="outline"
            icon={<IconExternalLink />}
            isDisabled={true}
          >
            Disabled outline button
          </ItemButton>
        </Space>
      </Flow>
    </Flow>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates the disabled state of ItemButton components. When `isDisabled={true}`, the button becomes non-interactive, shows reduced opacity, prevents all click/hover interactions, and disables hotkeys. Disabled state works across all types, sizes, and configurations including icons, descriptions, actions, and hotkeys.',
      },
    },
  },
};

export const ActionsVerticalAlignment: Story = {
  render: (args) => (
    <Flow gap="2x" width="max 600px">
      <Flow gap="1x">
        <Title level={4}>Centred on the row's own height</Title>
        <Space flow="column" placeItems="stretch">
          <ItemButton
            {...args}
            type="outline"
            icon={<IconFile />}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Single line
          </ItemButton>
          <ItemButton
            {...args}
            type="outline"
            icon={<IconFile />}
            description="An inline description puts a second line under the label"
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Inline description
          </ItemButton>
          <ItemButton
            {...args}
            type="outline"
            icon={<IconFile />}
            styles={{ height: '8x' }}
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Caller-set height
          </ItemButton>
        </Space>
      </Flow>

      <Flow gap="1x">
        <Title level={4}>Pinned to the first line</Title>
        <Space flow="column" placeItems="stretch">
          <ItemButton
            {...args}
            type="outline"
            icon={<IconFile />}
            description="A block description can make the row arbitrarily tall, so the actions stay beside the label instead of floating to the middle."
            descriptionPlacement="block"
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Block description
          </ItemButton>
          <ItemButton
            {...args}
            type="card"
            icon={<IconFile />}
            description="A card with a label defaults to a block description."
            actions={
              <>
                <ItemAction icon={<IconEdit />} aria-label="Edit" />
                <ItemAction icon={<IconTrash />} aria-label="Delete" />
              </>
            }
          >
            Card
          </ItemButton>
        </Space>
      </Flow>
    </Flow>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "Actions are rendered outside the button, in a run laid over its trailing end, and they are centred on the row's own height — so a row with an inline description, or one whose height the caller set, keeps them on its centre line. The exception is a block description, which can make the row arbitrarily tall: there the run is pinned to the first line, beside the label. An action is always `$action-size` whatever the row's height, so a tall row does not get oversized buttons.",
      },
    },
  },
};
