import {
  IconCoin,
  IconEdit,
  IconSettings,
  IconTrash,
  IconUser,
} from '@tabler/icons-react';
import { Fragment, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { DirectionIcon } from '../../icons/DirectionIcon';
import { waitForTransitions } from '../../stories/interactions';
import { baseProps } from '../../stories/lists/base-props';
import { Block } from '../Block/Block';
import { Button } from '../Button/Button';
import { Flow } from '../Flow/Flow';
import { ItemAction } from '../ItemAction/ItemAction';
import { Space } from '../Space/Space';
import { Title } from '../Title/Title';

import { CubeItemProps, Item } from './Item';

// Using any type due to Storybook type compatibility issues
type StoryFn<T = {}> = any;

export default {
  title: 'Content/Item',
  component: Item,
  parameters: {
    controls: {
      exclude: baseProps,
    },
  },
  argTypes: {
    /* Content */
    children: {
      control: { type: 'text' },
      description: 'The content inside the Item',
    },
    icon: {
      control: { type: null },
      description:
        'Icon rendered before the content. Can be: ReactNode, `"checkmark"`, `true` (empty slot), or function `({ selected, loading, ...mods }) => ReactNode | true`',
    },
    rightIcon: {
      control: { type: null },
      description:
        'Icon rendered after the content. Can be: ReactNode, `true` (empty slot), or function `({ selected, loading, ...mods }) => ReactNode | true`',
    },
    prefix: {
      control: { type: null },
      description: 'Element rendered before the content (after icon)',
    },
    suffix: {
      control: { type: null },
      description: 'Element rendered after the content (before rightIcon)',
    },
    description: {
      control: { type: 'text' },
      description: 'Description text displayed with the item',
    },
    descriptionPlacement: {
      options: ['inline', 'block'],
      control: { type: 'radio' },
      description:
        'How the description is positioned relative to the main content',
      table: {
        defaultValue: { summary: 'inline' },
      },
    },
    wrapDescription: {
      control: { type: 'boolean' },
      description:
        'Whether a long description wraps onto more lines instead of ending in an ellipsis',
      table: {
        defaultValue: { summary: 'true for card and header, false otherwise' },
      },
    },

    /* Presentation */
    size: {
      options: ['xsmall', 'small', 'medium', 'large', 'xlarge', 'inline'],
      control: { type: 'radio' },
      description: 'Item size',
      table: {
        defaultValue: { summary: 'medium' },
      },
    },
    shape: {
      options: ['card', 'button', 'sharp', 'pill'],
      control: { type: 'radio' },
      description: 'Shape of the item border radius',
      table: {
        defaultValue: { summary: 'button' },
      },
    },
    autoHideActions: {
      control: { type: 'boolean' },
      description:
        'When true, actions are hidden by default and shown only on hover, focus, or focus-within',
      table: {
        defaultValue: { summary: false },
      },
    },
    hiddenActionsSpace: {
      options: ['collapse', 'preserve', 'suffix'],
      control: { type: 'radio' },
      description:
        'How auto-hidden actions get their space: `collapse` (no width while hidden), `preserve` (keep their width, only fade) or `suffix` (take the suffix’s place when shown). Only applies when autoHideActions is true.',
      table: {
        defaultValue: { summary: 'collapse' },
      },
    },
    preserveActionsSpace: {
      control: { type: 'boolean' },
      description:
        'Deprecated: use `hiddenActionsSpace="preserve"`. When true, preserves the actions width when hidden (only changes opacity). Only applies when autoHideActions is true.',
      table: {
        defaultValue: { summary: false },
      },
    },
    suffixPlacement: {
      options: ['end', 'after-label'],
      control: { type: 'radio' },
      description:
        'Where the suffix sits: `end` (at the end of the row, the label takes the free space) or `after-label` (right after the label, the free space goes after the suffix).',
      table: {
        defaultValue: { summary: 'end' },
      },
    },
    actionsPlacement: {
      options: ['end', 'below'],
      control: { type: 'radio' },
      description:
        'Where the actions sit: at the end, or in a row of their own below the label and description',
      table: {
        defaultValue: { summary: 'end' },
      },
    },
    actionsBelowState: {
      control: { type: 'text' },
      description:
        'When the actions move below, from CSS: true on @mobile, or any state, media or container condition',
      table: {
        type: { summary: 'boolean | string' },
      },
    },
    pinnedActions: {
      control: { type: null },
      description:
        'Controls that keep the end of the first row when the actions move below, such as Item.CloseAction',
    },
    level: {
      options: [1, 2, 3, 4, 5, 6],
      control: { type: 'select' },
      description:
        'Heading level for the Label element when type="header" or type="card". Changes the HTML tag to the corresponding heading (h1-h6).',
      table: {
        defaultValue: { summary: 3 },
      },
    },

    isLoading: {
      control: 'boolean',
      description: 'Show loading indicator and disable the item',
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    hotkeys: {
      control: { type: 'text' },
      description: 'Keyboard shortcut displayed as a badge (e.g. `"cmd+s"`)',
      table: {
        type: { summary: 'string' },
      },
    },
    tooltip: {
      control: { type: 'radio' },
      description:
        'Tooltip content. `true` enables auto tooltip on overflow, a string shows fixed tooltip text, an object supports advanced configuration `{ title, auto, placement, ...tooltipProps }`',
      table: {
        defaultValue: { summary: 'true' },
        type: { summary: 'string | boolean | object' },
      },
    },
  },
};

const DefaultTemplate: StoryFn<CubeItemProps> = (props) => <Item {...props} />;

const Template: StoryFn<CubeItemProps> = (props) => <Item {...props} />;

export const Default = DefaultTemplate.bind({});
Default.args = {
  children: 'Default Item',
};

export const WithIcon = Template.bind({});
WithIcon.args = {
  children: 'Item with icon',
  icon: <IconUser />,
};

export const WithRightIcon = Template.bind({});
WithRightIcon.args = {
  children: 'Item with right icon',
  rightIcon: <IconSettings />,
};

export const WithBothIcons = Template.bind({});
WithBothIcons.args = {
  children: 'Item with both icons',
  icon: <IconUser />,
  rightIcon: <IconSettings />,
};

export const WithPrefix = Template.bind({});
WithPrefix.args = {
  children: 'Item with prefix',
  prefix: '$',
};

export const WithSuffix = Template.bind({});
WithSuffix.args = {
  children: 'Item with suffix',
  suffix: '.00',
};

export const FullConfiguration = Template.bind({});
FullConfiguration.args = {
  children: 'Complete Item',
  icon: <IconCoin />,
  rightIcon: <IconSettings />,
  prefix: '$',
  suffix: '.00',
};

export const DifferentSizes: StoryFn<CubeItemProps> = (args) => (
  <Space gap="2x" flow="column" placeItems="start">
    <Item {...args} size="inline" icon={<IconUser />}>
      Inline size
    </Item>
    <Item {...args} size="xsmall" icon={<IconUser />}>
      XSmall size
    </Item>
    <Item {...args} size="small" icon={<IconUser />}>
      Small size
    </Item>
    <Item {...args} size="medium" icon={<IconUser />}>
      Medium size
    </Item>
    <Item {...args} size="large" icon={<IconUser />}>
      Large size
    </Item>
    <Item {...args} size="xlarge" icon={<IconUser />}>
      XLarge size
    </Item>

    <Item {...args} border size="xsmall" type="header" icon={<IconUser />}>
      XSmall header
    </Item>
    <Item {...args} border size="small" type="header" icon={<IconUser />}>
      Small header
    </Item>
    <Item {...args} border size="medium" type="header" icon={<IconUser />}>
      Medium header
    </Item>
    <Item {...args} border size="large" type="header" icon={<IconUser />}>
      Large header
    </Item>
    <Item {...args} border size="xlarge" type="header" icon={<IconUser />}>
      XLarge header
    </Item>
  </Space>
);

DifferentSizes.args = {
  width: '300px',
};

DifferentSizes.parameters = {
  docs: {
    description: {
      story:
        'Item supports five sizes: `xsmall`, `small`, `medium` (default), `large`, and `xlarge` to accommodate different interface requirements.',
    },
  },
};

export const SizesWithIcons: StoryFn<CubeItemProps> = (args) => (
  <Space gap="2x" flow="column" placeItems="start">
    <Title level={5}>XSmall with Icons</Title>
    <Item
      {...args}
      size="xsmall"
      icon={<IconUser />}
      rightIcon={<DirectionIcon to="bottom" />}
    >
      XSmall with icons
    </Item>

    <Title level={5}>Small with Icons</Title>
    <Item
      {...args}
      size="small"
      icon={<IconUser />}
      rightIcon={<DirectionIcon to="bottom" />}
    >
      Small with icons
    </Item>

    <Title level={5}>Medium with Icons</Title>
    <Item
      {...args}
      size="medium"
      icon={<IconUser />}
      rightIcon={<DirectionIcon to="bottom" />}
    >
      Medium with icons
    </Item>

    <Title level={5}>Large with Icons</Title>
    <Item
      {...args}
      size="large"
      icon={<IconUser />}
      rightIcon={<DirectionIcon to="bottom" />}
    >
      Large with icons
    </Item>

    <Title level={5}>XLarge with Icons</Title>
    <Item
      {...args}
      size="xlarge"
      icon={<IconUser />}
      rightIcon={<DirectionIcon to="bottom" />}
    >
      XLarge with icons
    </Item>
  </Space>
);

SizesWithIcons.args = {
  width: '350px',
};

SizesWithIcons.parameters = {
  docs: {
    description: {
      story:
        'Comparison of all Item sizes when used with icons to show how the component adapts to different content configurations.',
    },
  },
};

export const TextOverflow: StoryFn<CubeItemProps> = (args) => (
  <Space gap="2x" flow="column" placeItems="start">
    <Title level={5}>Text Overflow with Limited Width</Title>
    <Item
      {...args}
      styles={{ width: '200px' }}
      icon={<IconUser />}
      rightIcon={<IconSettings />}
    >
      This is a very long text that should overflow and show ellipsis when the
      container width is limited
    </Item>

    <Title level={5}>Text Overflow with Prefix and Suffix</Title>
    <Item
      {...args}
      styles={{ width: '180px' }}
      icon={<IconCoin />}
      prefix="$"
      suffix=".00"
    >
      Very long product name that exceeds container width
    </Item>

    <Title level={5}>Different Sizes with Text Overflow</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        size="small"
        styles={{ width: '150px' }}
        icon={<IconUser />}
      >
        Long text in small size component
      </Item>
      <Item
        {...args}
        size="medium"
        styles={{ width: '150px' }}
        icon={<IconUser />}
      >
        Long text in medium size component
      </Item>
      <Item
        {...args}
        size="large"
        styles={{ width: '150px' }}
        icon={<IconUser />}
      >
        Long text in large size component
      </Item>
    </Space>
  </Space>
);

TextOverflow.parameters = {
  docs: {
    description: {
      story:
        'Demonstrates how Item handles text overflow with ellipsis when content exceeds the available width. The component uses `text-overflow: ellipsis` and `white-space: nowrap` to gracefully handle long content.',
    },
  },
};

export const ExtraWidth: StoryFn<CubeItemProps> = (args) => (
  <Space gap="2x" flow="column" placeItems="start">
    <Title level={5}>Short Text with Extra Width</Title>
    <Item
      {...args}
      styles={{ width: '500px' }}
      icon={<IconUser />}
      rightIcon={<DirectionIcon to="bottom" />}
    >
      Short text
    </Item>

    <Title level={5}>Medium Text with Extra Width</Title>
    <Item
      {...args}
      styles={{ width: '400px' }}
      icon={<IconCoin />}
      prefix="$"
      suffix=".00"
    >
      Product name
    </Item>

    <Title level={5}>Different Sizes with Extra Width</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        size="small"
        styles={{ width: '350px' }}
        icon={<IconUser />}
      >
        Small size
      </Item>
      <Item
        {...args}
        size="medium"
        styles={{ width: '350px' }}
        icon={<IconUser />}
      >
        Medium size
      </Item>
      <Item
        {...args}
        size="large"
        styles={{ width: '350px' }}
        icon={<IconUser />}
      >
        Large size
      </Item>
    </Space>

    <Title level={5}>Icon Only with Extra Width</Title>
    <Item
      {...args}
      styles={{ width: '300px' }}
      icon={<IconUser />}
      rightIcon={<DirectionIcon to="bottom" />}
    >
      Icon
    </Item>
  </Space>
);

ExtraWidth.parameters = {
  docs: {
    description: {
      story:
        'Shows how Item behaves when given more width than needed for its content. The component maintains its grid layout with proper spacing, and content alignment is controlled by the `placeItems` property.',
    },
  },
};

export const WithCheckbox: StoryFn<CubeItemProps> = (args) => (
  <Space gap="2x" flow="column" placeItems="start">
    <Title level={5}>Selected Items (Checkmark Visible)</Title>
    <Space flow="column" placeItems="start">
      <Item {...args} isSelected={true}>
        Selected item with checkmark
      </Item>
      <Item {...args} isSelected={true} size="small">
        Small selected item
      </Item>
      <Item {...args} isSelected={true} size="large">
        Large selected item
      </Item>
    </Space>

    <Title level={5}>Non-Selected Items (Checkmark Hidden)</Title>
    <Space flow="column" placeItems="start">
      <Item {...args} isSelected={false}>
        Non-selected item with hidden checkmark
      </Item>
      <Item {...args} isSelected={false} size="small">
        Small non-selected item
      </Item>
      <Item {...args} isSelected={false} size="large">
        Large non-selected item
      </Item>
    </Space>

    <Title level={5}>Mixed Selection States</Title>
    <Space flow="column" placeItems="start">
      <Item {...args} isSelected={true} suffix="Selected">
        Item 1
      </Item>
      <Item {...args} isSelected={false} suffix="Not selected">
        Item 2
      </Item>
      <Item {...args} isSelected={true} suffix="Selected">
        Item 3
      </Item>
    </Space>

    <Title level={5}>Comparison: Checkmark vs Regular Icon</Title>
    <Space flow="column" placeItems="start">
      <Item {...args} isSelected={true}>
        With checkmark (selected)
      </Item>
      <Item {...args} isSelected={false}>
        With checkmark (not selected)
      </Item>
      <Item {...args} icon={<IconUser />}>
        With regular icon
      </Item>
    </Space>
  </Space>
);

WithCheckbox.args = {
  icon: 'checkmark',
  width: '300px',
};

WithCheckbox.parameters = {
  docs: {
    description: {
      story:
        'Demonstrates the checkmark functionality when `icon="checkmark"` is used together with `isSelected`. When `isSelected` is `true`, the checkmark is visible (opacity 1, hover opacity 0.8). When `isSelected` is `false`, the checkmark is invisible (opacity 0, hover opacity 0.4).',
    },
  },
};

export const WithHotkeys: StoryFn<CubeItemProps> = (args) => (
  <Space gap="2x" flow="column" placeItems="start">
    <Title level={5}>Item with Hotkeys</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        hotkeys="cmd+s"
        as="button"
        onClick={() => alert('Save action triggered!')}
      >
        Save Document
      </Item>
      <Item
        {...args}
        hotkeys="cmd+shift+n"
        type="primary"
        as="button"
        icon={<IconUser />}
        onClick={() => alert('New action triggered!')}
      >
        New Item
      </Item>
      <Item
        {...args}
        hotkeys="esc"
        type="outline"
        as="button"
        onClick={() => alert('Cancel action triggered!')}
      >
        Cancel
      </Item>
    </Space>

    <Title level={5}>Different Sizes with Hotkeys</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        size="small"
        hotkeys="ctrl+1"
        as="button"
        onClick={() => alert('Small button clicked!')}
      >
        Small with hotkey
      </Item>
      <Item
        {...args}
        size="large"
        hotkeys="ctrl+2"
        as="button"
        onClick={() => alert('Large button clicked!')}
      >
        Large with hotkey
      </Item>
    </Space>

    <Title level={5}>Disabled Item with Hotkeys</Title>
    <Item
      {...args}
      hotkeys="cmd+d"
      isDisabled={true}
      as="button"
      onClick={() => alert('This should not trigger!')}
    >
      Disabled (hotkey won't work)
    </Item>
  </Space>
);

WithHotkeys.args = {
  width: '300px',
};

WithHotkeys.parameters = {
  docs: {
    description: {
      story:
        'Demonstrates the hotkeys functionality when `hotkeys` prop is provided. The hotkey is displayed as a suffix with the HotKeys component, and pressing the specified key combination triggers the onClick handler. Hotkeys are automatically disabled when the component is disabled.',
    },
  },
};

// chromatic-overlay-reviewed: every tooltip here is configured with an explicit
// `title`, and those do not open from a synthetic hover — deterministically, on
// every run, though a real mouse opens them fine. A `play` function here would
// throw and fail the whole Chromatic build. The tooltip *visual* is covered by
// `Overlays/Tooltip`; what this story shows is the set of configurations.
export const WithTooltip: StoryFn<CubeItemProps> = (args) => (
  <Space gap="2x" flow="column" placeItems="start">
    <Title level={5}>Simple String Tooltips</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        tooltip={{ title: 'Simple tooltip text', activeWrap: true, delay: 0 }}
        as="button"
        icon={<IconUser />}
        onClick={() => alert('Button clicked!')}
      >
        Hover for tooltip
      </Item>
      <Item
        {...args}
        tooltip={{
          title: 'This is a primary button with a tooltip',
          activeWrap: true,
        }}
        type="primary"
        as="button"
        onClick={() => alert('Primary button clicked!')}
      >
        Primary with tooltip
      </Item>
    </Space>

    <Title level={5}>Advanced Tooltip Configuration</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        tooltip={{
          title: 'Advanced tooltip with custom placement',
          placement: 'top',
          activeWrap: true,
        }}
        as="button"
        icon={<IconSettings />}
        onClick={() => alert('Top tooltip clicked!')}
      >
        Top placement
      </Item>
      <Item
        {...args}
        tooltip={{
          title: 'Right placed tooltip',
          placement: 'right',
          activeWrap: true,
        }}
        as="button"
        onClick={() => alert('Right tooltip clicked!')}
      >
        Right placement
      </Item>
    </Space>

    <Title level={5}>Tooltip with Hotkeys</Title>
    <Item
      {...args}
      tooltip={{
        title: 'Save your work with Cmd+S',
        placement: 'top',
        activeWrap: true,
      }}
      hotkeys="cmd+s"
      as="button"
      icon={<IconCoin />}
      onClick={() => alert('Save triggered!')}
    >
      Save Document
    </Item>

    <Title level={5}>Different Sizes with Tooltips</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        size="small"
        tooltip={{ title: 'Small button tooltip', activeWrap: true }}
        as="button"
        onClick={() => alert('Small clicked!')}
      >
        Small
      </Item>
      <Item
        {...args}
        size="large"
        tooltip={{ title: 'Large button tooltip', activeWrap: true }}
        as="button"
        onClick={() => alert('Large clicked!')}
      >
        Large
      </Item>
    </Space>
  </Space>
);

WithTooltip.args = {
  width: '250px',
};

WithTooltip.parameters = {
  docs: {
    description: {
      story:
        'Demonstrates the tooltip functionality when `tooltip` prop is provided. Supports both string tooltips and advanced configuration objects with custom placement. Note: `activeWrap: true` is required in the tooltip object to make the item interactive.',
    },
  },
};

export const CombinedFeatures: StoryFn<CubeItemProps> = (args) => (
  <Space gap="2x" flow="column" placeItems="start">
    <Title level={5}>Hotkeys + Tooltip + Icons</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        hotkeys="cmd+n"
        tooltip={{
          title: 'Create a new document (Cmd+N)',
          placement: 'top',
          activeWrap: true,
        }}
        type="primary"
        as="button"
        icon={<IconUser />}
        onClick={() => alert('New document created!')}
      >
        New Document
      </Item>
      <Item
        {...args}
        hotkeys="cmd+o"
        tooltip={{
          title: 'Open an existing document (Cmd+O)',
          activeWrap: true,
        }}
        as="button"
        icon={<IconCoin />}
        rightIcon={<IconSettings />}
        onClick={() => alert('Open document!')}
      >
        Open Document
      </Item>
    </Space>

    <Title level={5}>With Checkmark Selection</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        isSelected={true}
        hotkeys="space"
        tooltip={{
          title: 'Toggle selection (Space)',
          activeWrap: true,
        }}
        as="button"
        onClick={() => alert('Selection toggled!')}
      >
        Selected item
      </Item>
      <Item
        {...args}
        isSelected={false}
        hotkeys="enter"
        tooltip={{
          title: 'Select this item (Enter)',
          activeWrap: true,
        }}
        as="button"
        onClick={() => alert('Item selected!')}
      >
        Unselected item
      </Item>
    </Space>

    <Title level={5}>Complete Configuration</Title>
    <Item
      {...args}
      isSelected
      hotkeys="cmd+shift+s"
      tooltip={{
        title: 'Save document with special options (Cmd+Shift+S)',
        placement: 'bottom',
        activeWrap: true,
      }}
      type="outline"
      as="button"
      icon={<IconCoin />}
      rightIcon={<IconSettings />}
      prefix="$"
      suffix=".doc"
      description="Advanced save operation"
      onClick={() => alert('Special save!')}
    >
      Save Special
    </Item>
  </Space>
);

CombinedFeatures.args = {
  width: '350px',
};

CombinedFeatures.parameters = {
  docs: {
    description: {
      story:
        'Demonstrates the combination of hotkeys, tooltips, icons, checkmarks, and other Item features working together. This shows the full potential of the enhanced Item component.',
    },
  },
};

export const WithLoading: StoryFn<CubeItemProps> = (args) => (
  <Space gap="2x" flow="column" placeItems="start">
    <Title level={5}>Auto Loading Slot Selection</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        isLoading={true}
        // loadingSlot="auto" is default - will use icon slot since icon is present
        icon={<IconUser />}
        rightIcon={<IconSettings />}
      >
        Auto: icon present (loads in icon)
      </Item>
      <Item
        {...args}
        isLoading={true}
        // loadingSlot="auto" is default - will use rightIcon slot since no icon
        rightIcon={<IconSettings />}
      >
        Auto: no icon, rightIcon present (loads in rightIcon)
      </Item>
      <Item
        {...args}
        isLoading={true}
        // loadingSlot="auto" is default - will fallback to icon slot
        prefix="$"
        suffix=".00"
      >
        Auto: no icons present (fallback to icon)
      </Item>
    </Space>

    <Title level={5}>Specific Loading Slots</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        isLoading={true}
        loadingSlot="icon"
        icon={<IconUser />}
        rightIcon={<IconSettings />}
      >
        Explicit icon slot
      </Item>
      <Item
        {...args}
        isLoading={true}
        loadingSlot="rightIcon"
        icon={<IconUser />}
        rightIcon={<IconSettings />}
      >
        Explicit rightIcon slot
      </Item>
      <Item
        {...args}
        isLoading={true}
        loadingSlot="prefix"
        icon={<IconUser />}
        prefix="$"
      >
        Explicit prefix slot
      </Item>
      <Item
        {...args}
        isLoading={true}
        loadingSlot="suffix"
        icon={<IconUser />}
        suffix=".00"
      >
        Explicit suffix slot
      </Item>
    </Space>

    <Title level={5}>Different Sizes with Auto Loading</Title>
    <Space flow="column" placeItems="start">
      <Item {...args} size="small" isLoading={true} icon={<IconUser />}>
        Small size
      </Item>
      <Item {...args} size="medium" isLoading={true} icon={<IconUser />}>
        Medium size
      </Item>
      <Item {...args} size="large" isLoading={true} icon={<IconUser />}>
        Large size
      </Item>
    </Space>

    <Title level={5}>Loading with Different Visual Types</Title>
    <Space flow="column" placeItems="start">
      <Item {...args} type="item" isLoading={true} icon={<IconUser />}>
        Item type
      </Item>
      <Item {...args} type="primary" isLoading={true} icon={<IconUser />}>
        Primary type
      </Item>
      <Item
        {...args}
        isSelected
        type="outline"
        isLoading={true}
        icon={<IconUser />}
      >
        Outline (selected) type
      </Item>
    </Space>
  </Space>
);

WithLoading.args = {
  width: '300px',
};

WithLoading.parameters = {
  docs: {
    description: {
      story:
        'Demonstrates the loading functionality with `isLoading` and `loadingSlot` props. The default "auto" mode intelligently selects the best slot: prefers icon if present, then rightIcon, otherwise falls back to icon. Specific slots can be explicitly set. When loading, the component becomes disabled automatically.',
    },
  },
};

export const WithDescription: StoryFn<CubeItemProps> = (args) => (
  <Space gap="2x" flow="column" placeItems="start">
    <Title level={5}>Description Placement: Inline (Default)</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        type="outline"
        icon={<IconUser />}
        description="Inline description appears next to the label"
        descriptionPlacement="inline"
      >
        User Account
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconSettings />}
        description="Settings"
        descriptionPlacement="inline"
      >
        Application Settings
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconCoin />}
        rightIcon={<DirectionIcon to="bottom" />}
        description="$99.99"
        descriptionPlacement="inline"
      >
        Premium Plan
      </Item>
    </Space>

    <Title level={5}>Description Placement: Block</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        type="outline"
        icon={<IconUser />}
        description="Block description appears below the entire item"
        descriptionPlacement="block"
      >
        User Account
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconSettings />}
        description="Configure your application preferences"
        descriptionPlacement="block"
      >
        Application Settings
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconCoin />}
        rightIcon={<DirectionIcon to="bottom" />}
        description="Access all premium features for $99.99/month"
        descriptionPlacement="block"
      >
        Premium Plan
      </Item>
    </Space>

    <Title level={5}>Comparison: Inline vs Block</Title>
    <Space gap="2x" flow="column" placeItems="start">
      <Item
        {...args}
        type="outline"
        icon={<IconUser />}
        description="Inline: Description next to label"
        descriptionPlacement="inline"
      >
        Inline Placement
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconUser />}
        description="Block: Description below item"
        descriptionPlacement="block"
      >
        Block Placement
      </Item>
    </Space>
  </Space>
);

WithDescription.args = {
  width: '400px',
};

WithDescription.parameters = {
  docs: {
    description: {
      story:
        'Demonstrates the `description` prop with different `descriptionPlacement` values: "inline" (default, appears next to the label) and "block" (appears below the entire item). Use inline for short secondary text and block for longer descriptions.',
    },
  },
};

export const DescriptionWithSizes: StoryFn<CubeItemProps> = (args) => (
  <Space gap="2x" flow="column" placeItems="start">
    <Title level={5}>Inline Description Across Sizes</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        type="outline"
        size="xsmall"
        icon={<IconUser />}
        description="XSmall"
        descriptionPlacement="inline"
      >
        XSmall Item
      </Item>
      <Item
        {...args}
        type="outline"
        size="small"
        icon={<IconUser />}
        description="Small"
        descriptionPlacement="inline"
      >
        Small Item
      </Item>
      <Item
        {...args}
        type="outline"
        size="medium"
        icon={<IconUser />}
        description="Medium"
        descriptionPlacement="inline"
      >
        Medium Item
      </Item>
      <Item
        {...args}
        type="outline"
        size="large"
        icon={<IconUser />}
        description="Large"
        descriptionPlacement="inline"
      >
        Large Item
      </Item>
      <Item
        {...args}
        type="outline"
        size="xlarge"
        icon={<IconUser />}
        description="XLarge"
        descriptionPlacement="inline"
      >
        XLarge Item
      </Item>
    </Space>

    <Title level={5}>Block Description Across Sizes</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        type="outline"
        size="xsmall"
        icon={<IconUser />}
        description="XSmall size with block description"
        descriptionPlacement="block"
      >
        XSmall Item
      </Item>
      <Item
        {...args}
        type="outline"
        size="small"
        icon={<IconUser />}
        description="Small size with block description"
        descriptionPlacement="block"
      >
        Small Item
      </Item>
      <Item
        {...args}
        type="outline"
        size="medium"
        icon={<IconUser />}
        description="Medium size with block description"
        descriptionPlacement="block"
      >
        Medium Item
      </Item>
      <Item
        {...args}
        type="outline"
        size="large"
        icon={<IconUser />}
        description="Large size with block description"
        descriptionPlacement="block"
      >
        Large Item
      </Item>
      <Item
        {...args}
        type="outline"
        size="xlarge"
        icon={<IconUser />}
        description="XLarge size with block description"
        descriptionPlacement="block"
      >
        XLarge Item
      </Item>
    </Space>
  </Space>
);

DescriptionWithSizes.args = {
  width: '400px',
};

DescriptionWithSizes.parameters = {
  docs: {
    description: {
      story:
        'Shows how descriptions render across all Item sizes with both inline and block placements. Notice how the description scales appropriately with each size while maintaining readability and proper spacing.',
    },
  },
};

export const DescriptionWithTypes: StoryFn<CubeItemProps> = (args) => (
  <Space gap="2x" flow="column" placeItems="start">
    <Title level={5}>Inline Description with Different Types</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        type="item"
        icon={<IconUser />}
        description="Item type"
        descriptionPlacement="inline"
      >
        Item Type
      </Item>
      <Item
        {...args}
        type="primary"
        icon={<IconUser />}
        description="Primary type"
        descriptionPlacement="inline"
      >
        Primary Type
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconUser />}
        description="Outline type"
        descriptionPlacement="inline"
      >
        Outline Type
      </Item>
      <Item
        {...args}
        isSelected
        type="outline"
        icon={<IconUser />}
        description="Outline (selected) type"
        descriptionPlacement="inline"
      >
        Outline (selected) Type
      </Item>
      <Item
        {...args}
        type="clear"
        icon={<IconUser />}
        description="Clear type"
        descriptionPlacement="inline"
      >
        Clear Type
      </Item>
      <Item
        {...args}
        type="link"
        icon={<IconUser />}
        description="Link type"
        descriptionPlacement="inline"
      >
        Link Type
      </Item>
    </Space>

    <Title level={5}>Block Description with Different Types</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        type="item"
        icon={<IconUser />}
        description="Item type with block description"
        descriptionPlacement="block"
      >
        Item Type
      </Item>
      <Item
        {...args}
        type="primary"
        icon={<IconUser />}
        description="Primary type with block description"
        descriptionPlacement="block"
      >
        Primary Type
      </Item>
      <Item
        {...args}
        isSelected
        type="outline"
        icon={<IconUser />}
        description="Outline (selected) type with block description"
        descriptionPlacement="block"
      >
        Outline (selected) Type
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconUser />}
        description="Outline type with block description"
        descriptionPlacement="block"
      >
        Outline Type
      </Item>
    </Space>
  </Space>
);

DescriptionWithTypes.args = {
  width: '400px',
};

DescriptionWithTypes.parameters = {
  docs: {
    description: {
      story:
        "Demonstrates how descriptions work with all Item type variants. The description inherits the color scheme and adapts to each type's visual style, ensuring consistent readability across different type configurations.",
    },
  },
};

export const DescriptionWithComplexContent: StoryFn<CubeItemProps> = (args) => (
  <Flow gap="2x">
    <Title level={5}>Inline Description with All Elements</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        type="outline"
        icon={<IconCoin />}
        rightIcon={<IconSettings />}
        description="With both icons"
        descriptionPlacement="inline"
      >
        Complete Item
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconCoin />}
        prefix="$"
        suffix=".99"
        description="Price information"
        descriptionPlacement="inline"
      >
        Product Name
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconUser />}
        hotkeys="cmd+u"
        description="Keyboard shortcut"
        descriptionPlacement="inline"
      >
        User Settings
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconUser />}
        rightIcon={<DirectionIcon to="bottom" />}
        prefix="+"
        suffix="more"
        description="Full configuration"
        descriptionPlacement="inline"
      >
        All Elements
      </Item>
    </Space>

    <Title level={5}>Block Description with All Elements</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        type="outline"
        icon={<IconCoin />}
        rightIcon={<IconSettings />}
        description="Block description with both icons providing more context"
        descriptionPlacement="block"
      >
        Complete Item
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconCoin />}
        prefix="$"
        suffix=".99"
        description="Premium pricing tier with annual billing discount"
        descriptionPlacement="block"
      >
        Product Name
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconUser />}
        hotkeys="cmd+u"
        description="Access user settings and preferences quickly with keyboard shortcut"
        descriptionPlacement="block"
      >
        User Settings
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconUser />}
        rightIcon={<DirectionIcon to="bottom" />}
        prefix="+"
        suffix="more"
        description="This item demonstrates the full configuration with all available slots and a detailed description"
        descriptionPlacement="block"
      >
        All Elements
      </Item>
    </Space>

    <Title level={5}>Description with Actions</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        type="outline"
        icon={<IconUser />}
        description="Inline with actions"
        descriptionPlacement="inline"
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        User Record
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconUser />}
        description="Block description below the item with inline actions"
        descriptionPlacement="block"
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        User Record
      </Item>
    </Space>
  </Flow>
);

DescriptionWithComplexContent.args = {
  width: '500px',
};

DescriptionWithComplexContent.parameters = {
  docs: {
    description: {
      story:
        'Demonstrates descriptions combined with complex Item configurations including icons, prefix/suffix, hotkeys, and actions. Shows how inline descriptions fit within the grid layout versus block descriptions that span below the entire item.',
    },
  },
};

export const DescriptionOverflow: StoryFn<CubeItemProps> = (args) => (
  <Space gap="2x" flow="column" placeItems="start">
    <Title level={5}>Long Inline Descriptions (with overflow)</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        styles={{ width: '300px' }}
        type="outline"
        icon={<IconUser />}
        description="This is a very long inline description that will be truncated with ellipsis when it exceeds the available width"
        descriptionPlacement="inline"
      >
        Short Label
      </Item>
      <Item
        {...args}
        styles={{ width: '250px' }}
        type="outline"
        icon={<IconSettings />}
        description="Another example of text overflow with even narrower container width"
        descriptionPlacement="inline"
      >
        Settings
      </Item>
    </Space>

    <Title level={5}>Long Block Descriptions (with wrapping)</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        styles={{ width: '300px' }}
        type="outline"
        icon={<IconUser />}
        description="This is a very long block description that will wrap naturally to multiple lines when it exceeds the available container width, providing a better reading experience for detailed information"
        descriptionPlacement="block"
      >
        Short Label
      </Item>
      <Item
        {...args}
        styles={{ width: '250px' }}
        type="outline"
        icon={<IconSettings />}
        description="Another example with narrower container demonstrating how block descriptions wrap text naturally without truncation, making them ideal for longer explanatory content that needs to be fully visible"
        descriptionPlacement="block"
      >
        Settings
      </Item>
    </Space>

    <Title level={5}>Comparison: Inline vs Block with Long Text</Title>
    <Space gap="2x" flow="column" placeItems="start">
      <Block>
        <Item
          {...args}
          styles={{ width: '350px' }}
          type="outline"
          icon={<IconCoin />}
          description="This is a comprehensive description that demonstrates how inline placement handles longer text content by truncating it with an ellipsis to maintain the single-line layout"
          descriptionPlacement="inline"
        >
          Inline Example
        </Item>
      </Block>
      <Block>
        <Item
          {...args}
          styles={{ width: '350px' }}
          type="outline"
          icon={<IconCoin />}
          description="This is a comprehensive description that demonstrates how block placement handles longer text content by allowing it to wrap naturally across multiple lines for better readability"
          descriptionPlacement="block"
        >
          Block Example
        </Item>
      </Block>
    </Space>
  </Space>
);

DescriptionOverflow.parameters = {
  docs: {
    description: {
      story:
        'Demonstrates how descriptions handle overflow: inline descriptions use text-overflow ellipsis to truncate long content while maintaining single-line layout, whereas block descriptions wrap text naturally across multiple lines for full visibility. Choose inline for compact layouts and block for detailed descriptions.',
    },
  },
};

export const WithActions: StoryFn<CubeItemProps> = (args) => (
  <Space gap="2x" flow="column" placeItems="start">
    <Title level={5}>Basic Item with Inline Actions</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        type="outline"
        icon={<IconUser />}
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        Item with actions
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconCoin />}
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
          </>
        }
      >
        Single action
      </Item>
    </Space>

    <Title level={5}>Different Sizes with Actions</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        type="outline"
        size="xsmall"
        icon={<IconUser />}
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        XSmall item
      </Item>
      <Item
        {...args}
        type="outline"
        size="small"
        icon={<IconUser />}
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        Small item
      </Item>
      <Item
        {...args}
        type="outline"
        size="medium"
        icon={<IconUser />}
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        Medium item
      </Item>
      <Item
        {...args}
        type="outline"
        size="large"
        icon={<IconUser />}
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        Large item
      </Item>
      <Item
        {...args}
        type="outline"
        size="xlarge"
        icon={<IconUser />}
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        XLarge item
      </Item>
    </Space>

    <Title level={5}>Different Types with Actions</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        type="item"
        icon={<IconUser />}
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        Item type
      </Item>
      <Item
        {...args}
        type="primary"
        icon={<IconUser />}
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        Primary type
      </Item>
      <Item
        {...args}
        isSelected
        type="outline"
        icon={<IconUser />}
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        Outline (selected) type
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconUser />}
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        Outline type
      </Item>
    </Space>

    <Title level={5}>With Complex Configurations</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        type="outline"
        icon={<IconCoin />}
        rightIcon={<IconSettings />}
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        With both icons
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconCoin />}
        prefix="$"
        suffix=".99"
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        Product Item
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconUser />}
        description="Additional information"
        descriptionPlacement="inline"
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        With inline description
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconUser />}
        description="Additional information"
        descriptionPlacement="block"
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        With block description
      </Item>
    </Space>

    <Title level={5}>Long Text with Actions</Title>
    <Item
      {...args}
      styles={{ width: '400px' }}
      type="outline"
      icon={<IconUser />}
      actions={
        <>
          <ItemAction icon={<IconEdit />} aria-label="Edit" />
          <ItemAction icon={<IconTrash />} aria-label="Delete" />
        </>
      }
    >
      This is a very long item name that demonstrates how the actions are
      positioned inline as part of the grid layout
    </Item>
  </Space>
);

WithActions.args = {
  width: '450px',
};

WithActions.parameters = {
  docs: {
    description: {
      story:
        'Demonstrates the `actions` prop which allows rendering action buttons inline as part of the grid layout. Unlike ItemButton which positions actions absolutely, Item renders actions as a native grid column that automatically sizes to fit the content. Actions are rendered using the ItemAction component for consistent styling.',
    },
  },
};

// chromatic-overlay-reviewed: `autoHideActions` reveals the actions through the
// `@interacted` state, which resolves to CSS `:hover` — synthetic pointer events
// cannot set that, so no play function can capture the revealed state. The
// always-visible comparison row in the same story is what carries the coverage.
export const WithActionsOnHover: StoryFn<CubeItemProps> = (args) => (
  <Space gap="2x" flow="column" placeItems="start">
    <Title level={5}>Actions Shown on Hover</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        qa="HoverActionsItem"
        type="outline"
        icon={<IconUser />}
        autoHideActions={true}
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        Hover to show actions
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconCoin />}
        autoHideActions={true}
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        Another item with hover actions
      </Item>
    </Space>

    <Title level={5}>Comparison: Always Visible vs On Hover</Title>
    <Space gap="2x" flow="column" placeItems="start">
      <Item
        {...args}
        type="outline"
        icon={<IconUser />}
        autoHideActions={false}
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        Actions always visible
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconUser />}
        autoHideActions={true}
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        Actions shown on hover
      </Item>
    </Space>

    <Title level={5}>Different Sizes with Hover Actions</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        type="outline"
        size="small"
        icon={<IconUser />}
        autoHideActions={true}
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        Small with hover actions
      </Item>
      <Item
        {...args}
        type="outline"
        size="medium"
        icon={<IconUser />}
        autoHideActions={true}
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        Medium with hover actions
      </Item>
      <Item
        {...args}
        type="outline"
        size="large"
        icon={<IconUser />}
        autoHideActions={true}
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        Large with hover actions
      </Item>
    </Space>

    <Title level={5}>With Description and Hover Actions</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        type="outline"
        icon={<IconUser />}
        description="Inline description"
        descriptionPlacement="inline"
        autoHideActions={true}
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        Item with inline description
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconUser />}
        description="Block description below the item"
        descriptionPlacement="block"
        autoHideActions={true}
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        Item with block description
      </Item>
    </Space>
  </Space>
);

WithActionsOnHover.args = {
  width: '250px',
};

WithActionsOnHover.parameters = {
  docs: {
    description: {
      story:
        'Demonstrates the `autoHideActions` prop which hides actions by default and reveals them smoothly on hover, focus, or focus-within states using opacity transitions. This provides a cleaner interface while keeping actions easily accessible. By default hidden actions take no width; `hiddenActionsSpace` changes how they get their space.',
    },
  },
};

const HIDDEN_ACTIONS_SPACE_ROWS = [
  { mode: 'collapse', title: 'Collapse (default)' },
  { mode: 'preserve', title: 'Preserve' },
  { mode: 'suffix', title: 'Suffix' },
] as const;

// Every row has a suffix, so the three modes differ: at rest `collapse` and
// `suffix` look alike and `preserve` leaves a gap for the hidden action. The
// play function focuses the `suffix` row's action, which reveals it in the
// suffix's place: hover reveals it the same way, but no synthetic pointer
// event can set `:hover`, while focus sets `:focus-within`.
export const HiddenActionsSpace: StoryFn<CubeItemProps> = (args) => (
  <Space flow="column" placeItems="start">
    {HIDDEN_ACTIONS_SPACE_ROWS.map(({ mode, title }) => (
      <Item
        key={mode}
        {...args}
        qa={`HiddenActionsSpace-${mode}`}
        type="outline"
        icon={<IconUser />}
        suffix="TIMESTAMPTZ"
        autoHideActions
        hiddenActionsSpace={mode}
        actions={
          <ItemAction
            qa={`HiddenActionsSpace-${mode}-action`}
            icon={<IconEdit />}
            aria-label="Edit"
          />
        }
      >
        {title}
      </Item>
    ))}
  </Space>
);

HiddenActionsSpace.args = {
  width: '280px',
};

HiddenActionsSpace.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const row = await canvas.findByTestId('HiddenActionsSpace-suffix');
  const suffix = row.querySelector('[data-element="Suffix"]') as HTMLElement;

  (await canvas.findByTestId('HiddenActionsSpace-suffix-action')).focus();

  await waitFor(() => expect(getComputedStyle(suffix).opacity).toBe('0'));
  await waitForTransitions(canvasElement);
};

HiddenActionsSpace.parameters = {
  docs: {
    description: {
      story:
        "How auto-hidden actions get their space, with `hiddenActionsSpace`. `collapse` (default): hidden actions take no width, and shown they narrow the label. `preserve`: hidden actions keep their width and only fade. `suffix`: shown actions take the suffix's place and the suffix fades out, so the label keeps its room. The `suffix` row is shown with its action focused.",
    },
  },
};

// The rows differ at rest, so the snapshot shows the placement; the play
// function focuses the last row's action to show it landing in the free space
// an `after-label` suffix leaves, with the label and suffix staying put.
export const SuffixPlacement: StoryFn<CubeItemProps> = (args) => (
  <Space flow="column" placeItems="start">
    <Item {...args} type="outline" icon={<IconCoin />} suffix="Beta">
      End (default)
    </Item>
    <Item
      {...args}
      type="outline"
      icon={<IconCoin />}
      suffix="Beta"
      suffixPlacement="after-label"
    >
      After label
    </Item>
    <Item
      {...args}
      type="outline"
      icon={<IconCoin />}
      suffix="Beta"
      suffixPlacement="after-label"
    >
      A long label truncates before the suffix does
    </Item>
    <Item
      {...args}
      type="outline"
      icon={<IconCoin />}
      suffix="Beta"
      suffixPlacement="after-label"
      description="The description sits under the label"
      descriptionPlacement="block"
    >
      With a description
    </Item>
    <Item
      {...args}
      type="outline"
      icon={<IconCoin />}
      suffix="Beta"
      suffixPlacement="after-label"
      description="A longer inline description runs under both"
    >
      Inline
    </Item>
    <Item
      {...args}
      qa="SuffixPlacement-actions"
      type="outline"
      icon={<IconCoin />}
      suffix="Beta"
      suffixPlacement="after-label"
      autoHideActions
      actions={
        <ItemAction
          qa="SuffixPlacement-action"
          icon={<IconEdit />}
          aria-label="Edit"
        />
      }
    >
      With actions
    </Item>
  </Space>
);

SuffixPlacement.args = {
  width: '280px',
};

SuffixPlacement.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const row = await canvas.findByTestId('SuffixPlacement-actions');
  const actions = row.querySelector('[data-element="Actions"]') as HTMLElement;

  (await canvas.findByTestId('SuffixPlacement-action')).focus();

  await waitFor(() => expect(getComputedStyle(actions).opacity).toBe('1'));
  await waitForTransitions(canvasElement);
};

SuffixPlacement.parameters = {
  docs: {
    description: {
      story:
        'Where the suffix sits, with `suffixPlacement`. `end` (default): at the end of the row, and the label takes the free space. `after-label`: right after the label, and the free space goes after the suffix, so shown actions can take it without moving the label or the suffix. A long label still truncates first. The last row is shown with its action focused.',
    },
  },
};

const timeout = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

/**
 * `actionsPlacement="below"` puts the actions in a row of their own below the
 * label and description, lined up with the text, and lets them wrap. Pinned
 * actions keep the end of the first row. `actionsBelowState` does the same from
 * a CSS condition, such as `@mobile`, without a re-render.
 */
export const ActionsBelow: StoryFn<CubeItemProps> = (args) => {
  const actions = (
    <>
      <ItemAction type="outline">Open logs</ItemAction>
      <ItemAction type="outline">Retry the build</ItemAction>
    </>
  );

  return (
    <Space gap="2x" flow="column" width="320px">
      <Item
        {...args}
        type="outline"
        icon={<IconCoin />}
        description="Squeezed by the actions at the end"
        actions={actions}
        pinnedActions={<Item.CloseAction />}
      >
        Build is running
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconCoin />}
        description="The whole width goes to the text"
        actionsPlacement="below"
        actions={actions}
        pinnedActions={<Item.CloseAction />}
      >
        Build is running
      </Item>
      <Item
        {...args}
        type="card"
        theme="note"
        icon={<IconSettings />}
        description="A card lines its actions up with its description."
        actionsPlacement="below"
        actions={actions}
        pinnedActions={<Item.CloseAction />}
      >
        Build is running
      </Item>
    </Space>
  );
};

export const WithAutoTooltip: StoryFn<CubeItemProps> = () => (
  <Item
    qa="AutoTooltipItem"
    icon={<IconUser />}
    width="25x"
    tooltip={{ delay: 0 }}
  >
    This is a very long label that will overflow and trigger the auto tooltip
  </Item>
);

WithAutoTooltip.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);

  await timeout(250);

  const item = await canvas.findByTestId('AutoTooltipItem');
  // this is a weird hack that makes tooltip working properly on page load
  await userEvent.unhover(item);
  await userEvent.hover(item);

  // Wait for the tooltip to appear - getByRole will throw if not found
  await waitFor(() => expect(canvas.getByRole('tooltip')).toBeVisible());
};

WithAutoTooltip.parameters = {
  docs: {
    description: {
      story:
        'Demonstrates the auto tooltip feature that automatically shows a tooltip when the label text overflows. The tooltip is triggered on hover and displays the full text content.',
    },
  },
};

// chromatic-overlay-reviewed: its `tooltip={{ delay: 0 }}` is the object form,
// which does not open reliably from a synthetic hover even once the label has
// been resized into overflow — it opened on one run in three. A `play` that
// fails intermittently fails the Chromatic build intermittently, which is worse
// than no play at all. The resize button and the overflowing label are captured.
export const DynamicAutoTooltip: StoryFn<CubeItemProps> = () => {
  const [width, setWidth] = useState('400px');

  return (
    <Block>
      <Item
        qa="DynamicTooltipItem"
        icon={<IconUser />}
        width={width}
        tooltip={{ delay: 0 }}
      >
        This is a very long label that will eventually overflow
      </Item>
      <Button
        qa="ResizeButton"
        onPress={() =>
          width === '400px' ? setWidth('150px') : setWidth('400px')
        }
      >
        Resize
      </Button>
    </Block>
  );
};

// DynamicAutoTooltip.play = async ({ canvasElement }) => {
//   const canvas = within(canvasElement);
//   await timeout(250);

//   const item = await canvas.findByTestId('DynamicTooltipItem');

//   // Test 1: No tooltip when wide
//   // this is a weird hack that makes tooltip working properly on page load
//   await userEvent.unhover(item);
//   await userEvent.hover(item);
//   await timeout(1000);
//   expect(canvas.queryByRole('tooltip')).toBe(null);

//   // Change width to trigger overflow
//   await userEvent.unhover(item);
//   const resizeButton = await canvas.findByTestId('ResizeButton');
//   await userEvent.click(resizeButton);
//   // Unhover button after clicking to clear any hover state
//   await userEvent.unhover(resizeButton);
//   await timeout(1000);

//   // Test 2: Tooltip appears when narrow
//   // this is a weird hack that makes tooltip working properly
//   await userEvent.unhover(item);
//   await userEvent.hover(item);

//   await waitFor(() => expect(canvas.getByRole('tooltip')).toBeVisible());
// };

DynamicAutoTooltip.parameters = {
  docs: {
    description: {
      story:
        'Tests the dynamic auto tooltip behavior that responds to width changes. Initially the item is wide and no tooltip appears. When the width is reduced, the label overflows and the tooltip automatically appears on hover.',
    },
  },
};

export const DifferentShapes: StoryFn<CubeItemProps> = (args) => (
  <Space gap="2x" flow="column" placeItems="start">
    <Title level={5}>Card Shape</Title>
    <Item {...args} type="outline" shape="card" icon={<IconUser />}>
      Card shape with larger border radius
    </Item>

    <Title level={5}>Button Shape (Default)</Title>
    <Item {...args} type="outline" shape="button" icon={<IconUser />}>
      Button shape with default border radius
    </Item>

    <Title level={5}>Sharp Shape</Title>
    <Item {...args} type="outline" shape="sharp" icon={<IconUser />}>
      Sharp shape with no border radius
    </Item>

    <Title level={5}>Pill Shape</Title>
    <Item {...args} type="outline" shape="pill" icon={<IconUser />}>
      Pill shape with fully rounded ends
    </Item>

    <Title level={5}>All Shapes Comparison</Title>
    <Space flow="column" placeItems="start">
      <Item {...args} type="outline" shape="card" icon={<IconCoin />}>
        Card shape
      </Item>
      <Item {...args} type="outline" shape="button" icon={<IconCoin />}>
        Button shape
      </Item>
      <Item {...args} type="outline" shape="sharp" icon={<IconCoin />}>
        Sharp shape
      </Item>
      <Item {...args} type="outline" shape="pill" icon={<IconCoin />}>
        Pill shape
      </Item>
    </Space>
  </Space>
);

DifferentShapes.args = {
  width: '300px',
};

DifferentShapes.parameters = {
  docs: {
    description: {
      story:
        'Demonstrates the four shape variants: `card` (larger border radius), `button` (default border radius), `sharp` (no border radius), and `pill` (fully rounded ends). Use card for card-like interfaces, button for interactive elements, sharp for minimal or technical interfaces, and pill for tag or chip-like appearances.',
    },
  },
};

export const WithHighlight: StoryFn<CubeItemProps> = (args) => (
  <Space gap="2x" flow="column" placeItems="start">
    <Title level={5}>Basic Highlight</Title>
    <Space flow="column" placeItems="start">
      <Item {...args} type="outline" icon={<IconUser />} highlight="user">
        User account settings
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconSettings />}
        highlight="settings"
      >
        Application settings panel
      </Item>
    </Space>

    <Title level={5}>Case Sensitivity</Title>
    <Space flow="column" placeItems="start">
      <Item {...args} type="outline" icon={<IconUser />} highlight="USER">
        Case-insensitive: USER and user match
      </Item>
      <Item
        {...args}
        highlightCaseSensitive
        type="outline"
        icon={<IconUser />}
        highlight="USER"
      >
        Case-sensitive: USER matches, user does not
      </Item>
    </Space>

    <Title level={5}>Multiple Matches</Title>
    <Item {...args} type="outline" icon={<IconCoin />} highlight="the">
      The quick brown fox jumps over the lazy dog
    </Item>

    <Title level={5}>With Custom Highlight Styles</Title>
    <Item
      {...args}
      type="outline"
      icon={<IconUser />}
      highlight="custom"
      highlightStyles={{ fill: '#success', color: '#success-text' }}
    >
      Item with custom highlight style
    </Item>

    <Title level={5}>Combined with Other Features</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        type="outline"
        icon={<IconCoin />}
        rightIcon={<DirectionIcon to="bottom" />}
        description="Product details"
        descriptionPlacement="inline"
        highlight="product"
      >
        Product name with highlight
      </Item>
      <Item
        {...args}
        type="outline"
        icon={<IconUser />}
        highlight="actions"
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        Item with actions and highlight
      </Item>
    </Space>
  </Space>
);

WithHighlight.args = {
  width: '400px',
};

WithHighlight.parameters = {
  docs: {
    description: {
      story:
        'Demonstrates the `highlight`, `highlightCaseSensitive`, and `highlightStyles` props for highlighting text within the Item label. Only works when children is a plain string. By default, matching is case-insensitive.',
    },
  },
};

export const CustomSize: StoryFn<CubeItemProps> = (args) => (
  <Space gap="2x" flow="column" placeItems="start">
    <Title level={5}>Custom Size: String Value (8x)</Title>
    <Item {...args} size="8x" icon={<IconUser />}>
      Custom size with 8x
    </Item>

    <Title level={5}>Custom Size: Number Value (64px)</Title>
    <Item {...args} size={64} icon={<IconUser />}>
      Custom size with 64px
    </Item>
  </Space>
);

CustomSize.args = {
  width: '300px',
};

CustomSize.parameters = {
  docs: {
    description: {
      story:
        'Demonstrates custom size values using the `size` prop. Supports both string values (like `8x`) and number values (converted to pixels, like `64`). Custom sizes override the default size token via the `tokens` prop.',
    },
  },
};

export const TypesAndThemes: StoryFn<CubeItemProps> = (args) => {
  // Valid type+theme combinations:
  // - title: only 'default'
  // - card: 'default', 'success', 'danger', 'warning', 'note', 'current'
  // - all other types: 'default', 'success', 'danger', 'warning', 'note',
  //   'special', 'current'
  //
  // `current` is swept by `CurrentTheme` / `CurrentStates` instead of here: it
  // mixes its colors from the inherited text color, so it only means anything
  // inside a container that paints one, and a bare cell would show nothing the
  // `default` cell next to it does not.
  const standardTypes = [
    'item',
    'primary',
    'outline',
    'outline-2',
    'clear',
  ] as const;
  const standardThemes = [
    'default',
    'danger',
    'success',
    'warning',
    'note',
    'special',
  ] as const;
  const cardThemes = [
    'default',
    'danger',
    'success',
    'warning',
    'note',
  ] as const;

  return (
    <Space gap="4x" flow="column" placeItems="start">
      <Title level={4}>All Type + Theme Combinations</Title>

      <Space gap="2x" flow="column" placeItems="start">
        <Title level={5}>Type: header (default theme only)</Title>
        <Space flow="row wrap" placeItems="start">
          <Item {...args} type="header" theme="default" icon={<IconUser />}>
            default
          </Item>
        </Space>
      </Space>

      {standardTypes.map((type) => (
        <Space key={type} gap="2x" flow="column" placeItems="start">
          <Title level={5}>Type: {type}</Title>
          <Space flow="row wrap" placeItems="start">
            {standardThemes.map((theme) => {
              const item = (
                <Item {...args} type={type} theme={theme} icon={<IconUser />}>
                  {theme}
                </Item>
              );

              if (theme === 'special') {
                return (
                  <Block
                    key={`${type}-${theme}`}
                    padding="1x"
                    fill="#dark"
                    radius="1cr"
                  >
                    {item}
                  </Block>
                );
              }

              return <Fragment key={`${type}-${theme}`}>{item}</Fragment>;
            })}
          </Space>
        </Space>
      ))}

      <Space gap="2x" flow="column" placeItems="start">
        <Title level={5}>Type: card</Title>
        <Space flow="row wrap" placeItems="start">
          {cardThemes.map((theme) => (
            <Item
              key={`card-${theme}`}
              {...args}
              type="card"
              theme={theme}
              description="Card description"
              icon={<IconUser />}
            >
              {theme}
            </Item>
          ))}
        </Space>
      </Space>
    </Space>
  );
};

TypesAndThemes.parameters = {
  docs: {
    description: {
      story:
        'Showcases all valid type and theme combinations. Valid combinations: `title` type only supports `default` theme; `card` type supports `default`, `success`, `danger`, `warning`, `note` and `current` themes; all other types (`item`, `primary`, `outline`, `outline-2`, `clear`, `link`) support `default`, `success`, `danger`, `warning`, `note`, `special` and `current` themes (the `outline-2` + `special` combination falls back to `outline` since `outline-2` paints over `#surface-3`, which has no analogue on the special theme). The `current` theme is swept by `CurrentTheme` and `CurrentStates` instead of shown here, since it only means anything inside a container that paints its own text color. The `link` type does not support icons or loading state (`isLoading`). Using an invalid type+theme combination, icons with `link` type, or `isLoading` with `link` type will trigger a console warning.',
    },
  },
};

// Contexts the `current` theme is meant to live in: each one paints its own text
// color, and the item is expected to adopt it whatever its type.
const CURRENT_CONTEXTS = [
  { label: 'Page surface (inherited)', fill: undefined, color: undefined },
  { label: 'Danger', fill: '#danger-surface', color: '#danger-accent-text' },
  { label: 'Success', fill: '#success-surface', color: '#success-accent-text' },
  { label: 'Note', fill: '#note-surface', color: '#note-accent-text' },
  { label: 'Warning', fill: '#warning-surface', color: '#warning-accent-text' },
  { label: 'Dark banner', fill: '#fixed-dark', color: '#white' },
  { label: 'Brand', fill: '#primary', color: '#white' },
] as const;

// `hovered` / `pressed` / `focused` are plain tasty mods, so the whole ramp can
// be rendered statically side by side instead of one hover at a time.
const CURRENT_STATES = [
  { label: 'default', mods: {} },
  { label: 'hovered', mods: { hovered: true } },
  { label: 'focused', mods: { focused: true } },
  { label: 'pressed', mods: { pressed: true } },
  { label: 'selected', mods: { selected: true } },
  { label: 'selected + hovered', mods: { selected: true, hovered: true } },
  { label: 'selected + pressed', mods: { selected: true, pressed: true } },
  { label: 'disabled', mods: { disabled: true } },
] as const;

export const CurrentTheme: StoryFn<CubeItemProps> = (args) => (
  <Flow gap="4x">
    <Flow gap="2x">
      <Title level={5}>Inherited Colors</Title>
      <Space gap="2x" flow="row wrap" placeItems="start">
        {CURRENT_CONTEXTS.map(({ label, fill, color }) => (
          <Block
            key={label}
            padding="1.5x"
            radius="1cr"
            border={fill ? undefined : true}
            fill={fill}
            color={color}
          >
            <Flow gap="1x" placeItems="start">
              <Block preset="c2">{label}</Block>
              <Space flow="row wrap" placeItems="start">
                <Item {...args} theme="current" icon={<IconUser />}>
                  Default
                </Item>
                <Item {...args} isSelected theme="current" icon={<IconUser />}>
                  Selected
                </Item>
                <Item {...args} isDisabled theme="current" icon={<IconUser />}>
                  Disabled
                </Item>
              </Space>
            </Flow>
          </Block>
        ))}
      </Space>
    </Flow>

    <Flow gap="2x">
      <Title level={5}>State Ramp</Title>
      {[
        { label: 'On page surface', fill: undefined, color: undefined },
        { label: 'On dark', fill: '#fixed-dark', color: '#white' },
        {
          label: 'On danger surface',
          fill: '#danger-surface',
          color: '#danger-accent-text',
        },
      ].map(({ label, fill, color }) => (
        <Block
          key={label}
          padding="1.5x"
          radius="1cr"
          border={fill ? undefined : true}
          fill={fill}
          color={color}
        >
          <Flow gap="1x" placeItems="start">
            <Block preset="c2">{label}</Block>
            <Space flow="row wrap" placeItems="start">
              {CURRENT_STATES.map(({ label: stateLabel, mods }) => (
                <Item
                  key={stateLabel}
                  {...args}
                  mods={mods}
                  theme="current"
                  icon={<IconUser />}
                >
                  {stateLabel}
                </Item>
              ))}
            </Space>
          </Flow>
        </Block>
      ))}
    </Flow>

    <Flow gap="2x">
      <Title level={5}>Against the Default Theme</Title>
      <Block preset="t4">
        Same ramp, same steps — `current` only swaps the fixed `#surface-text`
        anchor for the inherited color, so on the page surface the two are
        near-identical, and only `current` follows a colored container.
      </Block>
      {[
        { label: 'On page surface', fill: undefined, color: undefined },
        {
          label: 'On note surface',
          fill: '#note-surface',
          color: '#note-accent-text',
        },
        { label: 'On dark', fill: '#fixed-dark', color: '#white' },
      ].map(({ label, fill, color }) => (
        <Block
          key={label}
          padding="1.5x"
          radius="1cr"
          border={fill ? undefined : true}
          fill={fill}
          color={color}
        >
          <Flow gap="1x" placeItems="start">
            <Block preset="c2">{label}</Block>
            {(['default', 'current'] as const).map((itemTheme) => (
              <Space key={itemTheme} flow="row wrap" placeItems="center">
                <Block preset="c2" width="8x">
                  {itemTheme}
                </Block>
                {CURRENT_STATES.map(({ label: stateLabel, mods }) => (
                  <Item
                    key={stateLabel}
                    {...args}
                    mods={mods}
                    theme={itemTheme}
                  >
                    {stateLabel}
                  </Item>
                ))}
              </Space>
            ))}
          </Flow>
        </Block>
      ))}
    </Flow>

    <Flow gap="2x">
      <Title level={5}>Content and Size</Title>
      <Block
        padding="1.5x"
        radius="1cr"
        fill="#note-surface"
        color="#note-accent-text"
      >
        <Flow gap="1x" placeItems="start">
          <Space flow="row wrap" placeItems="start">
            {(['xsmall', 'small', 'medium', 'large', 'xlarge'] as const).map(
              (size) => (
                <Item
                  key={size}
                  {...args}
                  icon={<IconUser />}
                  size={size}
                  theme="current"
                >
                  {size}
                </Item>
              ),
            )}
          </Space>
          <Space flow="row wrap" placeItems="start">
            <Item {...args} theme="current" icon={<IconUser />} />
            <Item {...args} theme="current" icon={<IconCoin />} shape="pill">
              Pill
            </Item>
            <Item
              {...args}
              theme="current"
              icon={<IconUser />}
              rightIcon={<IconSettings />}
            >
              Both icons
            </Item>
            <Item {...args} theme="current" hotkeys="cmd+k">
              With hotkeys
            </Item>
            <Item {...args} isLoading theme="current" icon={<IconUser />}>
              Loading
            </Item>
          </Space>
          <Item
            {...args}
            description="Actions and description inherit the same color"
            icon={<IconUser />}
            theme="current"
            width="40x"
            actions={
              <>
                <ItemAction icon={<IconEdit />} tooltip="Edit" />
                <ItemAction icon={<IconTrash />} tooltip="Delete" />
              </>
            }
          >
            With actions
          </Item>
        </Flow>
      </Block>
    </Flow>
  </Flow>
);

CurrentTheme.parameters = {
  docs: {
    description: {
      story:
        'The `current` theme derives every color — fill and label — from the inherited text color (`currentcolor`), so an item adopts whatever color its context paints with. It sits on the `theme` axis rather than the `type` axis because it is a color source, not a shape: every type except `header` has a `current` flavour, so the shape is still chosen the usual way. The default `item` type keeps its borderless shape — nothing painted at rest, the fill stepping in on hover (`.04`), pressed (`.06`) and selected (`.18` → `.30`) — and the label stays fully opaque. Use it inside colored containers — alerts, banners, dark overlays, tooltips — where a brand theme would either clash with the container or have to be picked to match it. `CurrentStates` below sweeps every type and state on one container.',
    },
  },
};

// Every shape the `current` theme has a flavour for. `header` is the one type
// left out: it is theme-agnostic and folds onto `item` visuals on the default
// theme whatever theme it is given.
//
// `primary` is worth a close look here: it is the one flavour that needs a color
// the theme does not inherit, so its label and rim come from `#current-fill`.
const CURRENT_TYPES = [
  'item',
  'primary',
  'outline',
  'outline-2',
  'clear',
  'link',
] as const;

export const CurrentStates: StoryFn<CubeItemProps> = (args) => (
  <Flow gap="4x">
    {[
      {
        label: 'On note surface',
        fill: '#note-surface',
        color: '#note-accent-text',
      },
      { label: 'On dark', fill: '#fixed-dark', color: '#white' },
    ].map(({ label, fill, color }) => (
      <Block key={label} padding="1.5x" radius="1cr" fill={fill} color={color}>
        <Flow gap="2x" placeItems="start">
          <Block preset="c2">{label}</Block>
          {CURRENT_TYPES.map((type) => (
            <Flow key={type} gap="1x" placeItems="start">
              <Block preset="c2">{type}</Block>
              <Space
                flow="row wrap"
                placeItems="start"
                // `outline-2` is drawn for a container one rung up the surface
                // ladder. `current` has no opaque base to swap, so the stand-in
                // is a tint of the inherited color.
                fill={type === 'outline-2' ? '#current.08' : undefined}
                padding={type === 'outline-2' ? '1x' : undefined}
                radius={type === 'outline-2' ? '1cr' : undefined}
              >
                {CURRENT_STATES.map(({ label: stateLabel, mods }) => (
                  <Item
                    key={stateLabel}
                    {...args}
                    mods={mods}
                    theme="current"
                    type={type}
                  >
                    {stateLabel}
                  </Item>
                ))}
              </Space>
            </Flow>
          ))}
          <Flow gap="1x" placeItems="start">
            <Block preset="c2">card</Block>
            <Item
              {...args}
              theme="current"
              type="card"
              description="Every color mixed from the inherited one"
              icon={<IconUser />}
            >
              Card
            </Item>
          </Flow>
        </Flow>
      </Block>
    ))}
  </Flow>
);

CurrentStates.parameters = {
  docs: {
    description: {
      story:
        'Every type, every state, on the `current` theme — the matrix the other themes get from `TypesAndThemes`, run on the one theme whose colors are not its own. Nothing in the grid names a color: each block paints a text color and every item mixes its fill, border and label from it. `primary` is the exception that proves the rule: it fills with the inherited color at full strength, so its label and rim cannot also come from that color and are read from `#current-fill` instead, which defaults to the page (`#surface`). `outline-2` sits in a `#current.08` panel, the `current` stand-in for the `#surface-2` container it is drawn for. `link` carries no chip at all: it goes soft (`#current.8`) at rest and full strength on hover.',
    },
  },
};

export const SemanticHeadingLevel: StoryFn<CubeItemProps> = (args) => (
  <Space gap="2x" flow="column" placeItems="start">
    <Title level={5}>Header and Card with Semantic Heading Level</Title>
    <Space flow="column" placeItems="start">
      <Item {...args} type="header" level={2} icon={<IconUser />}>
        Header (renders as h2)
      </Item>
      <Item
        {...args}
        type="card"
        level={2}
        icon={<IconUser />}
        description="Card description text"
      >
        Card (renders as h2)
      </Item>
    </Space>
  </Space>
);

SemanticHeadingLevel.args = {
  width: '400px',
};

SemanticHeadingLevel.parameters = {
  docs: {
    description: {
      story:
        'The `level` prop controls the semantic HTML heading tag (h1-h6) for `type="header"` and `type="card"`. This affects document structure and accessibility, not visual appearance. Visual styling is controlled by the `size` prop. Default is `level={3}` (h3). Inspect the DOM to see the heading tags.',
    },
  },
};

export const Disabled: StoryFn<CubeItemProps> = (args) => (
  <Space gap="2x" flow="column" placeItems="start">
    <Title level={5}>Basic Disabled Items</Title>
    <Space flow="column" placeItems="start">
      <Item {...args} isDisabled={true}>
        Disabled item
      </Item>
      <Item {...args} isDisabled={false}>
        Enabled item
      </Item>
    </Space>

    <Title level={5}>Disabled with Icons</Title>
    <Space flow="column" placeItems="start">
      <Item {...args} isDisabled={true} icon={<IconUser />}>
        Disabled with icon
      </Item>
      <Item
        {...args}
        isDisabled={true}
        icon={<IconUser />}
        rightIcon={<IconSettings />}
      >
        Disabled with both icons
      </Item>
    </Space>

    <Title level={5}>Disabled Across Different Types</Title>
    <Space flow="column" placeItems="start">
      <Item {...args} type="primary" isDisabled={true} icon={<IconUser />}>
        Disabled primary
      </Item>
      <Item {...args} type="outline" isDisabled={true} icon={<IconUser />}>
        Disabled outline
      </Item>
      <Item
        {...args}
        isSelected
        type="outline"
        isDisabled={true}
        icon={<IconUser />}
      >
        Disabled outline (selected)
      </Item>
      <Item {...args} type="clear" isDisabled={true} icon={<IconUser />}>
        Disabled clear
      </Item>
    </Space>

    <Title level={5}>Disabled Across Different Sizes</Title>
    <Space flow="column" placeItems="start">
      <Item {...args} size="xsmall" isDisabled={true} icon={<IconUser />}>
        Disabled xsmall
      </Item>
      <Item {...args} size="small" isDisabled={true} icon={<IconUser />}>
        Disabled small
      </Item>
      <Item {...args} size="medium" isDisabled={true} icon={<IconUser />}>
        Disabled medium
      </Item>
      <Item {...args} size="large" isDisabled={true} icon={<IconUser />}>
        Disabled large
      </Item>
      <Item {...args} size="xlarge" isDisabled={true} icon={<IconUser />}>
        Disabled xlarge
      </Item>
    </Space>

    <Title level={5}>Disabled with Description</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        type="outline"
        isDisabled={true}
        icon={<IconUser />}
        description="Inline description"
        descriptionPlacement="inline"
      >
        Disabled with inline description
      </Item>
      <Item
        {...args}
        type="outline"
        isDisabled={true}
        icon={<IconUser />}
        description="Block description"
        descriptionPlacement="block"
      >
        Disabled with block description
      </Item>
    </Space>

    <Title level={5}>Disabled with Actions</Title>
    <Space flow="column" placeItems="start">
      <Item
        {...args}
        type="outline"
        isDisabled={true}
        icon={<IconUser />}
        actions={
          <>
            <ItemAction icon={<IconEdit />} aria-label="Edit" />
            <ItemAction icon={<IconTrash />} aria-label="Delete" />
          </>
        }
      >
        Disabled with actions
      </Item>
    </Space>

    <Title level={5}>Comparison: Enabled vs Disabled</Title>
    <Space flow="column" placeItems="start">
      <Item {...args} type="primary" icon={<IconUser />} isDisabled={false}>
        Enabled primary button
      </Item>
      <Item {...args} type="primary" icon={<IconUser />} isDisabled={true}>
        Disabled primary button
      </Item>
      <Item {...args} type="outline" icon={<IconSettings />} isDisabled={false}>
        Enabled outline button
      </Item>
      <Item {...args} type="outline" icon={<IconSettings />} isDisabled={true}>
        Disabled outline button
      </Item>
    </Space>
  </Space>
);

Disabled.args = {
  width: '300px',
};

Disabled.parameters = {
  docs: {
    description: {
      story:
        'Demonstrates the disabled state of Item components. When `isDisabled={true}`, the item becomes non-interactive, shows reduced opacity, and prevents all click/hover interactions. Disabled state works across all types, sizes, and configurations including icons, descriptions, and actions.',
    },
  },
};

export const DisabledWithTooltip: StoryFn<CubeItemProps> = (args) => (
  <Space gap="2x" flow="column" placeItems="start">
    <Item {...args} isDisabled tooltip="Available on the Enterprise plan">
      Row-level security
    </Item>
    <Item
      {...args}
      qa="DisabledItemButton"
      as="button"
      isDisabled
      icon={<IconUser />}
      // `delay: 0` only so the snapshot does not depend on the open delay
      tooltip={{
        title: 'Only the workspace owner can transfer a project',
        delay: 0,
      }}
    >
      Transfer project
    </Item>
  </Space>
);

DisabledWithTooltip.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);

  // `TooltipProvider` wires the trigger up in a mount effect, so a hover fired
  // before that lands is dropped with nothing to replay it.
  await timeout(250);

  // The `as="button"` item is the interesting one: it is the case where the
  // native `disabled` attribute used to swallow this hover.
  const item = await canvas.findByTestId('DisabledItemButton');

  // React Aria opens a tooltip only when the last interaction came from a
  // pointer, and it learns that from a mouse move — which the leading
  // `unhover` provides. Without it the first hover of the page is ignored.
  await userEvent.unhover(item);
  await userEvent.hover(item);

  await waitFor(() => expect(canvas.getByRole('tooltip')).toBeVisible());
};

DisabledWithTooltip.args = {
  width: '300px',
};

DisabledWithTooltip.parameters = {
  docs: {
    description: {
      story:
        'A disabled item keeps showing its tooltip, which is usually where the reason for being unavailable is written. The disabled state is expressed with `aria-disabled` in that case, because the native `disabled` attribute would stop the browser from dispatching the hover that opens the tooltip. The item stays inert either way.',
    },
  },
};
