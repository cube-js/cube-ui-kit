import { Key } from '@react-types/shared';
import { StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';

import { CheckIcon } from '../../icons/CheckIcon';
import { DatabaseIcon } from '../../icons/DatabaseIcon';
import { EditIcon } from '../../icons/EditIcon';
import { FilterIcon } from '../../icons/FilterIcon';
import { PlusIcon } from '../../icons/PlusIcon';
import { RightIcon } from '../../icons/RightIcon';
import { SettingsIcon } from '../../icons/SettingsIcon';
import { UserIcon } from '../../icons/UserIcon';
import { NO_SNAPSHOT } from '../../stories/chromatic';
import {
  IS_READ_ONLY_ARG,
  VALIDATION_ARGS,
} from '../../stories/form-field-args';
import {
  endKeyboardDragAfterStory,
  holdWithKeyboard,
  waitForOverlay,
} from '../../stories/interactions';
import { baseProps } from '../../stories/lists/base-props';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Dialog } from '../Dialog/Dialog';
import { DialogTrigger } from '../Dialog/DialogTrigger';
import { Form } from '../Form';
import { Space } from '../Space/Space';
import { Text } from '../Text/Text';
import { Title } from '../Title/Title';

import { CubeListBoxProps, ListBox } from './ListBox';

// import type { Meta, StoryObj } from '@storybook/react-vite';

const meta: any = {
  title: 'Forms/ListBox',
  component: ListBox,
  args: { fieldStyles: { width: '0 320px 100%' } },
  parameters: {
    controls: {
      exclude: baseProps,
    },
  },
  argTypes: {
    /* Content */
    selectedKey: {
      control: { type: 'text' },
      description: 'The selected key in controlled mode',
    },
    defaultSelectedKey: {
      control: { type: 'text' },
      description: 'The default selected key in uncontrolled mode',
    },
    selectedKeys: {
      control: { type: 'object' },
      description:
        'The selected keys in controlled multiple mode. Use "all" to select all items or an array of keys.',
    },
    defaultSelectedKeys: {
      control: { type: 'object' },
      description:
        'The default selected keys in uncontrolled multiple mode. Use "all" to select all items or an array of keys.',
    },
    selectionMode: {
      options: ['single', 'multiple'],
      control: { type: 'radio' },
      description: 'Selection mode',
      table: {
        defaultValue: { summary: 'single' },
      },
    },
    disallowEmptySelection: {
      control: { type: 'boolean' },
      description: 'Whether to disallow empty selection',
      table: {
        defaultValue: { summary: false },
      },
    },
    disabledKeys: {
      control: { type: 'object' },
      description: 'Array of keys for disabled items',
    },

    /* Presentation */
    size: {
      options: ['medium', 'large'],
      control: { type: 'radio' },
      description: 'ListBox size',
      table: {
        defaultValue: { summary: 'medium' },
      },
    },
    shape: {
      options: ['card', 'plain', 'popover'],
      control: { type: 'radio' },
      description: 'Visual shape of the ListBox',
      table: {
        defaultValue: { summary: 'card' },
      },
    },
    listGap: {
      control: { type: 'number' },
      description: 'Space between options, in pixels',
      table: {
        defaultValue: { summary: '$item-gap' },
        type: { summary: 'number' },
      },
    },
    header: {
      control: { type: 'text' },
      description: 'Custom header content',
    },
    footer: {
      control: { type: 'text' },
      description: 'Custom footer content',
    },

    /* Behavior */
    focusOnHover: {
      control: { type: 'boolean' },
      description:
        'Whether moving the pointer over an option will move DOM focus to that option',
      table: {
        defaultValue: { summary: false },
      },
    },
    shouldUseVirtualFocus: {
      control: { type: 'boolean' },
      description: 'Whether to use virtual focus instead of DOM focus',
      table: {
        defaultValue: { summary: false },
      },
    },
    isFocusWithin: {
      control: { type: 'boolean' },
      description:
        "For a list whose focused option is moved from an input outside it: whether focus is within that input's component",
      table: {
        type: { summary: 'boolean' },
      },
    },
    onFocusedKeyChange: {
      action: 'focused-key-change',
      description:
        'Callback when the focused option changes, whatever moved it',
      table: {
        type: { summary: '(key: Key | null) => void' },
      },
    },
    isCheckable: {
      control: { type: 'boolean' },
      description: 'Whether to show checkboxes for multiple selection mode',
      table: {
        defaultValue: { summary: false },
      },
    },
    shouldFocusWrap: {
      control: { type: 'boolean' },
      description: 'Whether keyboard navigation should wrap around',
      table: {
        defaultValue: { summary: false },
      },
    },
    defaultFocusedKey: {
      control: { type: 'text' },
      description:
        'The option focused first, instead of the first selected option: when the list autofocuses, and when Tab or Shift+Tab enters it before any option has had focus. While it is disabled or missing, the list focuses what it would without it.',
      table: {
        type: { summary: 'Key' },
      },
    },
    hasMore: {
      control: { type: 'boolean' },
      description: 'Whether there are options left for `onLoadMore` to load',
      table: {
        defaultValue: { summary: false },
      },
    },
    isLoadingMore: {
      control: { type: 'boolean' },
      description:
        'Whether the page `onLoadMore` asked for is loading. Shows a loading row after the last option and holds `onLoadMore` back',
      table: {
        defaultValue: { summary: false },
      },
    },
    loadMoreMargin: {
      control: { type: 'number' },
      description:
        'How far before the end of the list to call `onLoadMore`, in pixels',
      table: {
        defaultValue: { summary: "the list's height, at least 200" },
      },
    },

    /* State */
    isDisabled: {
      control: { type: 'boolean' },
      description: 'Whether the ListBox is disabled',
      table: {
        defaultValue: { summary: false },
      },
    },
    isRequired: {
      control: { type: 'boolean' },
      description: 'Whether selection is required',
      table: {
        defaultValue: { summary: false },
      },
    },
    ...IS_READ_ONLY_ARG,
    ...VALIDATION_ARGS,

    /* Field */
    label: {
      control: { type: 'text' },
      description: 'Label text',
    },
    description: {
      control: { type: 'text' },
      description: 'Field description',
    },
    message: {
      control: { type: 'text' },
      description: 'Help or error message',
    },

    /* Events */
    onSelectionChange: {
      action: 'selection changed',
      description: 'Callback when selection changes',
    },
    onEscape: {
      action: 'escape pressed',
      description: 'Callback when Escape key is pressed',
    },
    onOptionClick: {
      action: 'option clicked',
      description: 'Callback when an option is clicked (non-checkbox area)',
    },
    onLoadMore: {
      action: 'load more',
      description:
        'Called when the end of the list comes within `loadMoreMargin` of view, or the options are too few to fill the list, while `hasMore` is true and `isLoadingMore` is false',
    },
    showSelectAll: {
      control: { type: 'boolean' },
      description:
        'Whether to show the "Select All" checkbox in multiple selection mode',
      table: {
        defaultValue: { summary: false },
      },
    },
    selectAllLabel: {
      control: { type: 'text' },
      description: 'Label for the "Select All" option',
      table: {
        defaultValue: { summary: 'Select All' },
      },
    },

    filter: {
      control: { type: null },
      description: 'Filter function for the list items',
      table: {
        type: { summary: '(nodes: Iterable<Node>) => Iterable<Node>' },
      },
    },
    emptyLabel: {
      control: { type: null },
      description: 'Label shown when no items are available',
      table: {
        defaultValue: { summary: 'No items' },
        type: { summary: 'ReactNode' },
      },
    },
    items: {
      control: { type: null },
      description:
        'Array of items for dynamic content with render function pattern',
      table: {
        type: { summary: 'Iterable<T>' },
      },
    },
    listStyles: {
      control: { type: null },
      table: {
        type: { summary: 'Styles' },
      },
    },
    optionStyles: {
      control: { type: null },
      table: {
        type: { summary: 'Styles' },
      },
    },
    sectionStyles: {
      control: { type: null },
      table: {
        type: { summary: 'Styles' },
      },
    },
    headingStyles: {
      control: { type: null },
      table: {
        type: { summary: 'Styles' },
      },
    },
    headerStyles: {
      control: { type: null },
      table: {
        type: { summary: 'Styles' },
      },
    },
    footerStyles: {
      control: { type: null },
      table: {
        type: { summary: 'Styles' },
      },
    },
  },
};

export default meta;
type Story = any;

// Sample data for stories
const fruits = [
  { key: 'apple', label: 'Apple' },
  { key: 'banana', label: 'Banana' },
  { key: 'cherry', label: 'Cherry' },
  { key: 'date', label: 'Date' },
  { key: 'elderberry', label: 'Elderberry' },
  { key: 'fig', label: 'Fig' },
  { key: 'grape', label: 'Grape' },
  { key: 'honeydew', label: 'Honeydew' },
];

const vegetables = [
  { key: 'carrot', label: 'Carrot' },
  { key: 'broccoli', label: 'Broccoli' },
  { key: 'spinach', label: 'Spinach' },
  { key: 'pepper', label: 'Bell Pepper' },
  { key: 'tomato', label: 'Tomato' },
];

const grains = [
  { key: 'rice', label: 'Rice' },
  { key: 'quinoa', label: 'Quinoa' },
  { key: 'oats', label: 'Oats' },
  { key: 'barley', label: 'Barley' },
];

const permissions = [
  { key: 'read', label: 'Read', description: 'View content and data' },
  { key: 'write', label: 'Write', description: 'Create and edit content' },
  { key: 'delete', label: 'Delete', description: 'Remove content permanently' },
  { key: 'admin', label: 'Admin', description: 'Full administrative access' },
  {
    key: 'moderate',
    label: 'Moderate',
    description: 'Review and approve content',
  },
  { key: 'share', label: 'Share', description: 'Share content with others' },
];

const Template: StoryObj<CubeListBoxProps<any>>['render'] = (args) => (
  <ListBox {...args}>
    <ListBox.Item key="apple">Apple</ListBox.Item>
    <ListBox.Item key="banana">Banana</ListBox.Item>
    <ListBox.Item key="cherry">Cherry</ListBox.Item>
    <ListBox.Item key="date">Date</ListBox.Item>
    <ListBox.Item key="elderberry">Elderberry</ListBox.Item>
  </ListBox>
);

export const Default: Story = {
  render: Template,
  args: {
    label: 'Select a fruit',
    selectionMode: 'single',
  },
};

export const SingleSelection: Story = {
  render: (args) => (
    <ListBox {...args}>
      {fruits.map((fruit) => (
        <ListBox.Item key={fruit.key}>{fruit.label}</ListBox.Item>
      ))}
    </ListBox>
  ),
  args: {
    label: 'Choose your favorite fruit',
    selectionMode: 'single',
    defaultSelectedKey: 'apple',
  },
};

export const MultipleSelection: Story = {
  render: (args) => (
    <ListBox {...args}>
      {permissions.map((permission) => (
        <ListBox.Item
          key={permission.key}
          icon="checkmark"
          description={permission.description}
        >
          {permission.label}
        </ListBox.Item>
      ))}
    </ListBox>
  ),
  args: {
    label: 'Select permissions',
    selectionMode: 'multiple',
    defaultSelectedKeys: ['read', 'write'],
  },
};

export const WithDescriptions: StoryObj<CubeListBoxProps<any>>['render'] = (
  args,
) => (
  <ListBox {...args}>
    <ListBox.Item
      key="react"
      description="A JavaScript library for building user interfaces"
    >
      React
    </ListBox.Item>
    <ListBox.Item key="vue" description="The Progressive JavaScript Framework">
      Vue.js
    </ListBox.Item>
    <ListBox.Item
      key="angular"
      description="Platform for building mobile and desktop web applications"
    >
      Angular
    </ListBox.Item>
    <ListBox.Item key="svelte" description="Cybernetically enhanced web apps">
      Svelte
    </ListBox.Item>
  </ListBox>
);
WithDescriptions.args = {
  label: 'Choose a framework',
  selectionMode: 'single',
};

export const WithSections: StoryObj<CubeListBoxProps<any>>['render'] = (
  args,
) => (
  <ListBox {...args}>
    <ListBox.Section title="Fruits">
      <ListBox.Item key="apple">Apple</ListBox.Item>
      <ListBox.Item key="banana">Banana</ListBox.Item>
      <ListBox.Item key="cherry">Cherry</ListBox.Item>
    </ListBox.Section>
    <ListBox.Section title="Vegetables">
      <ListBox.Item key="carrot">Carrot</ListBox.Item>
      <ListBox.Item key="broccoli">Broccoli</ListBox.Item>
      <ListBox.Item key="spinach">Spinach</ListBox.Item>
    </ListBox.Section>
    <ListBox.Section title="Grains">
      <ListBox.Item key="rice">Rice</ListBox.Item>
      <ListBox.Item key="wheat">Wheat</ListBox.Item>
      <ListBox.Item key="oats">Oats</ListBox.Item>
    </ListBox.Section>
  </ListBox>
);
WithSections.args = {
  label: 'Select food items',
  selectionMode: 'single',
};

export const DynamicSections: StoryObj<CubeListBoxProps<any>>['render'] = (
  args,
) => {
  const categories = [
    {
      name: 'Fruits',
      children: [
        { key: 'apple', label: 'Apple' },
        { key: 'banana', label: 'Banana' },
        { key: 'cherry', label: 'Cherry' },
      ],
    },
    {
      name: 'Vegetables',
      children: [
        { key: 'carrot', label: 'Carrot' },
        { key: 'broccoli', label: 'Broccoli' },
        { key: 'spinach', label: 'Spinach' },
      ],
    },
    {
      name: 'Grains',
      children: [
        { key: 'rice', label: 'Rice' },
        { key: 'oats', label: 'Oats' },
        { key: 'barley', label: 'Barley' },
      ],
    },
  ];

  return (
    <ListBox {...args} items={categories}>
      {(category: any) => (
        <ListBox.Section
          key={category.name}
          title={category.name}
          items={category.children}
        >
          {(item: any) => (
            <ListBox.Item key={item.key}>{item.label}</ListBox.Item>
          )}
        </ListBox.Section>
      )}
    </ListBox>
  );
};
DynamicSections.args = {
  label: 'Select food items',
  selectionMode: 'single',
};
// Renders the same sections as `WithSections`; only the API differs.
DynamicSections.parameters = NO_SNAPSHOT;

export const WithHeaderAndFooter: StoryObj<CubeListBoxProps<any>>['render'] = (
  args,
) => (
  <ListBox
    {...args}
    header={
      <>
        <Space flow="row" placeItems="center">
          <Title level={6}>Programming Languages</Title>
          <Badge type="purple">12</Badge>
        </Space>
        <Button
          type="clear"
          size="small"
          icon={<FilterIcon />}
          aria-label="Filter languages"
        />
      </>
    }
    footer={
      <>
        <Text color="#dark.50" preset="t4">
          Popular languages shown
        </Text>
        <Button type="link" size="small" rightIcon={<RightIcon />}>
          View all
        </Button>
      </>
    }
  >
    <ListBox.Item
      key="javascript"
      description="Dynamic, interpreted programming language"
    >
      JavaScript
    </ListBox.Item>
    <ListBox.Item
      key="python"
      description="High-level, general-purpose programming language"
    >
      Python
    </ListBox.Item>
    <ListBox.Item
      key="typescript"
      description="Strongly typed programming language based on JavaScript"
    >
      TypeScript
    </ListBox.Item>
    <ListBox.Item
      key="rust"
      description="Systems programming language focused on safety and performance"
    >
      Rust
    </ListBox.Item>
    <ListBox.Item
      key="go"
      description="Open source programming language supported by Google"
    >
      Go
    </ListBox.Item>
  </ListBox>
);
WithHeaderAndFooter.args = {
  label: 'Choose your preferred programming language',
  selectionMode: 'single',
  size: 'large',
};

// A filled header and footer meet the list's corners in every shape: inside
// a card's border, a popover's own radius, and the square corners of a plain
// list. One image, so a shape whose corners drift stands out.
export const HeaderAndFooterFill: StoryObj<CubeListBoxProps<any>>['render'] = (
  args,
) => (
  <Space gap="2x" placeItems="start">
    {(['card', 'popover', 'plain'] as const).map((shape) => (
      <ListBox
        key={shape}
        {...args}
        label={`Shape: ${shape}`}
        shape={shape}
        width="20x"
        header="Fruits"
        footer="3 fruits"
        headerStyles={{ fill: '#surface-2' }}
        footerStyles={{ fill: '#surface-2' }}
      >
        <ListBox.Item key="apple">Apple</ListBox.Item>
        <ListBox.Item key="banana">Banana</ListBox.Item>
        <ListBox.Item key="cherry">Cherry</ListBox.Item>
      </ListBox>
    ))}
  </Space>
);
HeaderAndFooterFill.args = {
  selectionMode: 'single',
};

export const CheckableMultipleSelection: Story = {
  render: (args) => (
    <ListBox {...args}>
      {permissions.map((permission) => (
        <ListBox.Item key={permission.key} description={permission.description}>
          {permission.label}
        </ListBox.Item>
      ))}
    </ListBox>
  ),
  args: {
    label: 'Select user permissions',
    selectionMode: 'multiple',
    isCheckable: true,
    defaultSelectedKeys: ['read', 'write'],
  },
  parameters: {
    docs: {
      description: {
        story:
          'When `isCheckable={true}` and `selectionMode="multiple"`, checkboxes appear on the left of each option. The checkbox is only visible when the item is hovered or selected.',
      },
    },
  },
};

export const DifferentSizes: Story = {
  render: (args) => (
    <Space gap="2x" flow="column" placeItems="start">
      <ListBox
        {...args}
        size="small"
        label="Small ListBox"
        fieldStyles={{ width: '0 150px 100%' }}
      >
        {fruits.slice(0, 4).map((fruit) => (
          <ListBox.Item key={fruit.key}>{fruit.label}</ListBox.Item>
        ))}
      </ListBox>

      <ListBox
        {...args}
        size="medium"
        label="Medium ListBox"
        fieldStyles={{ width: '0 150px 100%' }}
      >
        {fruits.slice(0, 4).map((fruit) => (
          <ListBox.Item key={fruit.key}>{fruit.label}</ListBox.Item>
        ))}
      </ListBox>

      <ListBox
        {...args}
        size="large"
        label="Large ListBox"
        fieldStyles={{ width: '0 150px 100%' }}
      >
        {fruits.slice(0, 4).map((fruit) => (
          <ListBox.Item key={fruit.key}>{fruit.label}</ListBox.Item>
        ))}
      </ListBox>
    </Space>
  ),
  args: {
    selectionMode: 'single',
  },
  parameters: {
    docs: {
      description: {
        story:
          'ListBox supports two sizes: `medium` (32px item height, default) for standard use and `large` (40px item height) for emphasized sections.',
      },
    },
  },
};

export const DisabledItems: Story = {
  render: (args) => (
    <ListBox {...args}>
      <ListBox.Item key="available1">Available Option 1</ListBox.Item>
      <ListBox.Item key="disabled1">Disabled Option 1</ListBox.Item>
      <ListBox.Item key="available2">Available Option 2</ListBox.Item>
      <ListBox.Item key="disabled2">Disabled Option 2</ListBox.Item>
      <ListBox.Item key="available3">Available Option 3</ListBox.Item>
    </ListBox>
  ),
  args: {
    label: 'Select an option',
    selectionMode: 'single',
    disabledKeys: ['disabled1', 'disabled2'],
  },
  parameters: {
    docs: {
      description: {
        story:
          'Individual items can be disabled using the `disabledKeys` prop. Disabled items cannot be selected and are visually distinguished.',
      },
    },
  },
};

export const DisallowEmptySelection: Story = {
  render: (args) => (
    <ListBox {...args}>
      {fruits.slice(0, 4).map((fruit) => (
        <ListBox.Item key={fruit.key}>{fruit.label}</ListBox.Item>
      ))}
    </ListBox>
  ),
  args: {
    label: 'Must select one option',
    selectionMode: 'single',
    disallowEmptySelection: true,
    defaultSelectedKey: 'apple',
  },
  parameters: {
    // Renders the same selected list as `SingleSelection`; the prop only blocks a deselect.
    ...NO_SNAPSHOT,
    docs: {
      description: {
        story:
          'When `disallowEmptySelection={true}`, the user cannot deselect the last selected item, ensuring at least one item is always selected.',
      },
    },
  },
};

export const WithTextValue: Story = {
  render: (args) => (
    <ListBox {...args}>
      <ListBox.Item
        key="basic"
        textValue="Basic Plan - Free with limited features"
      >
        <Space flow="column">
          <Text weight="600">Basic Plan</Text>
          <Badge type="disabled">Free</Badge>
        </Space>
      </ListBox.Item>
      <ListBox.Item
        key="pro"
        textValue="Pro Plan - Monthly subscription with all features"
      >
        <Space flow="column">
          <Text weight="600">Pro Plan</Text>
          <Badge type="purple">$19/month</Badge>
        </Space>
      </ListBox.Item>
      <ListBox.Item
        key="enterprise"
        textValue="Enterprise Plan - Custom pricing for large teams"
      >
        <Space flow="column">
          <Text weight="600">Enterprise Plan</Text>
          <Badge type="note">Custom</Badge>
        </Space>
      </ListBox.Item>
    </ListBox>
  ),
  args: {
    label: 'Choose your plan',
    selectionMode: 'single',
  },
  parameters: {
    docs: {
      description: {
        story:
          'Use the `textValue` prop when option content is complex (JSX) to provide accessible text for screen readers and keyboard navigation.',
      },
    },
  },
};

export const DisabledState: StoryObj<CubeListBoxProps<any>>['render'] = (
  args,
) => (
  <ListBox {...args}>
    <ListBox.Item key="option1">Option 1</ListBox.Item>
    <ListBox.Item key="option2">Option 2</ListBox.Item>
    <ListBox.Item key="option3">Option 3</ListBox.Item>
  </ListBox>
);
DisabledState.args = {
  label: 'Disabled ListBox',
  isDisabled: true,
  selectionMode: 'single',
};

export const Validation: StoryObj<CubeListBoxProps<any>>['render'] = () => (
  <Space gap="3x" flow="column">
    <ListBox
      fieldStyles={{ width: '0 320px 100%' }}
      label="Valid Selection"
      isValid
      defaultSelectedKey="option1"
      message="Great choice!"
    >
      <ListBox.Item key="option1">Valid Option</ListBox.Item>
      <ListBox.Item key="option2">Another Option</ListBox.Item>
    </ListBox>

    <ListBox
      fieldStyles={{ width: '0 320px 100%' }}
      label="Invalid Selection"
      isInvalid
      defaultSelectedKey="option1"
      message="Please select a different option"
    >
      <ListBox.Item key="option1">Option 1</ListBox.Item>
      <ListBox.Item key="option2">Option 2</ListBox.Item>
    </ListBox>
  </Space>
);

export const ControlledExample: StoryObj<
  CubeListBoxProps<any>
>['render'] = () => {
  const [selectedKey, setSelectedKey] = useState<string | null>('apple');

  return (
    <Space gap="2x" flow="column">
      <ListBox
        fieldStyles={{ width: '0 320px 100%' }}
        label="Controlled ListBox"
        selectedKey={selectedKey}
        onSelectionChange={(key) => setSelectedKey(key as string | null)}
      >
        <ListBox.Item key="apple">Apple</ListBox.Item>
        <ListBox.Item key="banana">Banana</ListBox.Item>
        <ListBox.Item key="cherry">Cherry</ListBox.Item>
        <ListBox.Item key="date">Date</ListBox.Item>
      </ListBox>

      <Text>
        Selected: <Text.Strong>{selectedKey || 'None'}</Text.Strong>
      </Text>

      <Space flow="row">
        <Button size="small" onClick={() => setSelectedKey('banana')}>
          Select Banana
        </Button>
        <Button size="small" onClick={() => setSelectedKey(null)}>
          Clear Selection
        </Button>
      </Space>
    </Space>
  );
};
// A `useState` wrapper around `Default` plus two buttons; the state is not visible.
ControlledExample.parameters = NO_SNAPSHOT;

export const MultipleControlledExample: StoryObj<
  CubeListBoxProps<any>
>['render'] = () => {
  const [selectedKeys, setSelectedKeys] = useState<string[]>(['read', 'write']);

  return (
    <Space gap="2x" flow="column">
      <ListBox
        fieldStyles={{ width: '0 320px 100%' }}
        label="Controlled Multiple Selection"
        selectedKeys={selectedKeys}
        selectionMode="multiple"
        isCheckable={true}
        onSelectionChange={(keys) => setSelectedKeys(keys as string[])}
      >
        {permissions.map((permission) => (
          <ListBox.Item
            key={permission.key}
            description={permission.description}
          >
            {permission.label}
          </ListBox.Item>
        ))}
      </ListBox>

      <Text>
        Selected:{' '}
        <Text.Strong>
          {selectedKeys.length ? selectedKeys.join(', ') : 'None'}
        </Text.Strong>
      </Text>

      <Space flow="row">
        <Button
          size="small"
          onClick={() => setSelectedKeys(['read', 'write', 'admin'])}
        >
          Select Admin Set
        </Button>
        <Button size="small" onClick={() => setSelectedKeys([])}>
          Clear All
        </Button>
      </Space>
    </Space>
  );
};
// A `useState` wrapper around `CheckableMultipleSelection` plus two buttons.
MultipleControlledExample.parameters = NO_SNAPSHOT;

export const InForm: StoryObj<CubeListBoxProps<any>>['render'] = () => {
  const form = Form.useController<{ technology: string | null }>({
    defaultValues: { technology: null },
  });
  const handleSubmit = (data: { readonly technology?: string | null }) => {
    console.log('Form submitted:', data);
    alert(`Selected: ${data.technology || 'None'}`);
  };

  return (
    <Form form={form} styles={{ maxWidth: '50x' }} onSubmit={handleSubmit}>
      <ListBox
        fieldStyles={{ width: '0 320px 100%' }}
        isRequired
        name="technology"
        label="Preferred Technology"
        description="Select your preferred technology stack"
      >
        <ListBox.Section title="Frontend">
          <ListBox.Item
            key="react"
            description="JavaScript library for building UIs"
          >
            React
          </ListBox.Item>
          <ListBox.Item
            key="vue"
            description="Progressive JavaScript framework"
          >
            Vue.js
          </ListBox.Item>
          <ListBox.Item
            key="angular"
            description="Platform for web applications"
          >
            Angular
          </ListBox.Item>
        </ListBox.Section>
        <ListBox.Section title="Backend">
          <ListBox.Item
            key="nodejs"
            description="JavaScript runtime environment"
          >
            Node.js
          </ListBox.Item>
          <ListBox.Item
            key="python"
            description="High-level programming language"
          >
            Python
          </ListBox.Item>
          <ListBox.Item
            key="java"
            description="Object-oriented programming language"
          >
            Java
          </ListBox.Item>
        </ListBox.Section>
      </ListBox>

      <Form.Submit>Submit</Form.Submit>
    </Form>
  );
};

export const InPopover: StoryObj<CubeListBoxProps<any>>['render'] = () => {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  return (
    <Space gap="2x" flow="column" placeItems="start">
      <Text>
        Selected technology: <Text.Strong>{selectedKey || 'None'}</Text.Strong>
      </Text>

      <DialogTrigger type="popover" placement="bottom start">
        <Button>Choose Technology</Button>
        <Dialog>
          <ListBox
            width="0 320px 100%"
            selectedKey={selectedKey}
            styles={{
              height: '300px',
              border: false,
              fill: '#clear',
            }}
            onSelectionChange={(key) => setSelectedKey(key as string | null)}
          >
            <ListBox.Section title="Frontend">
              <ListBox.Item
                key="react"
                description="JavaScript library for building UIs"
              >
                React
              </ListBox.Item>
              <ListBox.Item
                key="vue"
                description="Progressive JavaScript framework"
              >
                Vue.js
              </ListBox.Item>
              <ListBox.Item
                key="angular"
                description="Platform for web applications"
              >
                Angular
              </ListBox.Item>
              <ListBox.Item
                key="svelte"
                description="Cybernetically enhanced web apps"
              >
                Svelte
              </ListBox.Item>
            </ListBox.Section>
            <ListBox.Section title="Backend">
              <ListBox.Item
                key="nodejs"
                description="JavaScript runtime environment"
              >
                Node.js
              </ListBox.Item>
              <ListBox.Item
                key="python"
                description="High-level programming language"
              >
                Python
              </ListBox.Item>
              <ListBox.Item
                key="java"
                description="Object-oriented programming language"
              >
                Java
              </ListBox.Item>
              <ListBox.Item
                key="csharp"
                description="Modern object-oriented language"
              >
                C#
              </ListBox.Item>
            </ListBox.Section>
            <ListBox.Section title="Database">
              <ListBox.Item
                key="postgresql"
                description="Advanced open source database"
              >
                PostgreSQL
              </ListBox.Item>
              <ListBox.Item
                key="mongodb"
                description="Document-oriented database"
              >
                MongoDB
              </ListBox.Item>
              <ListBox.Item
                key="redis"
                description="In-memory data structure store"
              >
                Redis
              </ListBox.Item>
              <ListBox.Item
                key="mysql"
                description="Popular relational database"
              >
                MySQL
              </ListBox.Item>
            </ListBox.Section>
          </ListBox>
        </Dialog>
      </DialogTrigger>
    </Space>
  );
};

// The popover is the whole story and it starts closed, so without this the
// snapshot is the trigger button and nothing else.
InPopover.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);

  await userEvent.click(
    await canvas.findByRole('button', { name: 'Choose Technology' }),
  );

  await waitForOverlay('dialog');
};

InPopover.parameters = {
  docs: {
    description: {
      story:
        'ListBox can be used inside a Dialog controlled by DialogTrigger to create popover-style selection interfaces.',
    },
  },
};

export const VirtualizedList: StoryObj<CubeListBoxProps<any>>['render'] = (
  args,
) => {
  const [selected, setSelected] = useState<string | null>(null);

  // Generate a large list of items with varying content to test virtualization
  // Mix items with and without descriptions to test dynamic sizing
  const items = Array.from({ length: 100 }, (_, i) => ({
    key: `item-${i}`,
    name: `Item ${i + 1}${i % 7 === 0 ? ' - This is a longer item name to test dynamic sizing' : ''}`,
    description:
      i % 3 === 0
        ? `This is a description for item ${i + 1}. It varies in length to test virtualization with dynamic item heights.`
        : undefined,
  }));

  return (
    <Space gap="2x" flow="column" height="450px" width="50x">
      <Text>
        Large list with {items.length} items with varying heights.
        Virtualization is automatically enabled when there are no sections.
        Scroll down and back up to test smooth virtualization.
      </Text>

      <ListBox
        {...args}
        items={items}
        label="Virtualized List with Mixed Content"
        selectedKey={selected}
        height="300px"
        onSelectionChange={setSelected}
      >
        {(item: any) => (
          <ListBox.Item key={item.key} description={item.description}>
            {item.name}
          </ListBox.Item>
        )}
      </ListBox>

      <Text>
        Selected: <Text.Strong>{selected || 'None'}</Text.Strong>
      </Text>
    </Space>
  );
};

VirtualizedList.parameters = {
  docs: {
    description: {
      story:
        'When a ListBox has no sections and is not reorderable, virtualization is automatically enabled to improve performance. Only visible items are rendered in the DOM, providing smooth scrolling even with large datasets. This story includes items with varying heights to demonstrate stable virtualization without scroll jumping.',
    },
  },
};

export const LoadingMore: StoryObj<CubeListBoxProps<any>>['render'] = (
  args,
) => (
  <ListBox
    {...args}
    label="Clients"
    items={Array.from({ length: 4 }, (_, index) => ({
      key: `client-${index + 1}`,
      name: `Client ${index + 1}`,
    }))}
    hasMore
    isLoadingMore
  >
    {(item: { key: string; name: string }) => (
      <ListBox.Item key={item.key}>{item.name}</ListBox.Item>
    )}
  </ListBox>
);

LoadingMore.parameters = {
  docs: {
    description: {
      story:
        "While `isLoadingMore` is true, a loading row follows the last option. It is not an option: it can't be focused or selected, and a status region tells screen readers that more options are loading.",
    },
  },
};

export const WithIcons: Story = {
  render: (args) => (
    <ListBox {...args}>
      <ListBox.Section title="User Management">
        <ListBox.Item key="users" icon={<UserIcon />}>
          Users
        </ListBox.Item>
        <ListBox.Item key="permissions" icon={<CheckIcon />}>
          Permissions
        </ListBox.Item>
      </ListBox.Section>
      <ListBox.Section title="System">
        <ListBox.Item key="database" icon={<DatabaseIcon />}>
          Database
        </ListBox.Item>
        <ListBox.Item key="settings" icon={<SettingsIcon />}>
          Settings
        </ListBox.Item>
      </ListBox.Section>
    </ListBox>
  ),
  args: {
    label: 'System Administration',
    selectionMode: 'single',
  },
  parameters: {
    docs: {
      description: {
        story:
          'ListBox options can include icons to improve visual clarity and help users quickly identify options.',
      },
    },
  },
};

export const FocusBehavior: Story = {
  render: (args) => (
    <Space gap="3x" flow="column">
      <Space flow="column">
        <Text preset="t3" weight="600">
          Focus on Hover (focusOnHover=true)
        </Text>
        <Text preset="t4" color="#dark.60">
          Moving pointer over options will focus them
        </Text>
        <Space height="1x" />
        <ListBox {...args} focusOnHover={true} label="Focus on Hover">
          {fruits.slice(0, 4).map((fruit) => (
            <ListBox.Item key={fruit.key}>{fruit.label}</ListBox.Item>
          ))}
        </ListBox>
      </Space>

      <Space flow="column">
        <Text preset="t3" weight="600">
          No Focus on Hover (default, focusOnHover=false)
        </Text>
        <Text preset="t4" color="#dark.60">
          Use keyboard or click to focus options
        </Text>
        <Space height="1x" />
        <ListBox {...args} focusOnHover={false} label="No Focus on Hover">
          {fruits.slice(0, 4).map((fruit) => (
            <ListBox.Item key={fruit.key}>{fruit.label}</ListBox.Item>
          ))}
        </ListBox>
      </Space>
    </Space>
  ),
  args: {
    selectionMode: 'single',
  },
  parameters: {
    // `focusOnHover` only changes what a hover does; both lists render identically at rest.
    ...NO_SNAPSHOT,
    docs: {
      description: {
        story:
          'The `focusOnHover` prop controls whether moving the pointer over an option automatically focuses it. It is off by default; leave it off for components where focus should remain elsewhere (like searchable lists).',
      },
    },
  },
};

export const EscapeKeyHandling: StoryObj<
  CubeListBoxProps<any>
>['render'] = () => {
  const [selectedKey, setSelectedKey] = useState<string | null>('apple');
  const [escapeCount, setEscapeCount] = useState(0);

  return (
    <Space gap="2x" flow="column">
      <ListBox
        fieldStyles={{ width: '0 320px 100%' }}
        label="Custom Escape Handling"
        selectedKey={selectedKey}
        onSelectionChange={(key) => setSelectedKey(key as string | null)}
        onEscape={() => {
          setEscapeCount((prev) => prev + 1);
          // Custom escape behavior - could close a parent modal, etc.
        }}
      >
        <ListBox.Item key="apple">Apple</ListBox.Item>
        <ListBox.Item key="banana">Banana</ListBox.Item>
        <ListBox.Item key="cherry">Cherry</ListBox.Item>
      </ListBox>

      <Text>
        Selected: <Text.Strong>{selectedKey || 'None'}</Text.Strong>
      </Text>
      <Text>
        Escape key pressed: <Text.Strong>{escapeCount} times</Text.Strong>
      </Text>
      <Text preset="t4" color="#dark.60">
        Focus the ListBox and press Escape to trigger custom handling
      </Text>
    </Space>
  );
};

EscapeKeyHandling.parameters = {
  // Counts Escape presses — nothing about the list itself differs from `Default`.
  ...NO_SNAPSHOT,
  docs: {
    description: {
      story:
        'Use the `onEscape` prop to provide custom behavior when the Escape key is pressed, such as closing a parent modal. When provided, this prevents the default selection clearing behavior.',
    },
  },
};

export const WithItemsProp: Story = {
  render: (args) => (
    <ListBox {...args} items={fruits}>
      {(item: any) => <ListBox.Item key={item.key}>{item.label}</ListBox.Item>}
    </ListBox>
  ),
  args: {
    label: 'Select a fruit using items prop',
    selectionMode: 'single',
    defaultSelectedKey: 'apple',
  },
  parameters: {
    // Same list as `SingleSelection` — the difference is which API builds it.
    ...NO_SNAPSHOT,
    docs: {
      description: {
        story:
          'ListBox supports the `items` prop pattern where you provide an array of data objects and use a render function to create the items. This is useful when working with dynamic data or when you want to separate data from presentation.',
      },
    },
  },
};

export const WithSelectAll: Story = {
  render: (args) => (
    <ListBox {...args}>
      {permissions.map((permission) => (
        <ListBox.Item key={permission.key} description={permission.description}>
          {permission.label}
        </ListBox.Item>
      ))}
    </ListBox>
  ),
  args: {
    label: 'Select permissions with Select All',
    selectionMode: 'multiple',
    isCheckable: true,
    showSelectAll: true,
    selectAllLabel: 'All Permissions',
    defaultSelectedKeys: ['read'],
  },
  parameters: {
    docs: {
      description: {
        story:
          'When `showSelectAll={true}` is used with multiple selection mode, a "Select All" checkbox appears above the list. It shows indeterminate state when some items are selected, checked when every selectable item is selected, and unchecked when none are selected. It is a Tab stop of its own, toggled with Space.',
      },
    },
  },
};

export const WithHotkeys: Story = {
  render: (args) => (
    <Space gap="2x" flow="column">
      <Text>
        Try pressing <Text.Strong>Ctrl+1</Text.Strong>,{' '}
        <Text.Strong>Ctrl+2</Text.Strong>, or <Text.Strong>Ctrl+3</Text.Strong>{' '}
        to select options via hotkeys
      </Text>
      <ListBox {...args}>
        <ListBox.Item key="new" hotkeys="ctrl+1">
          <Space flow="row" placeItems="center">
            <PlusIcon />
            New Project
          </Space>
        </ListBox.Item>
        <ListBox.Item key="edit" hotkeys="ctrl+2">
          <Space flow="row" placeItems="center">
            <EditIcon />
            Edit Project
          </Space>
        </ListBox.Item>
        <ListBox.Item key="settings" hotkeys="ctrl+3">
          <Space flow="row" placeItems="center">
            <SettingsIcon />
            Project Settings
          </Space>
        </ListBox.Item>
      </ListBox>
    </Space>
  ),
  args: {
    label: 'Project Actions',
    selectionMode: 'single',
  },
  parameters: {
    docs: {
      description: {
        story:
          'ListBox options now support hotkeys via the Item integration. Press the specified keyboard shortcuts to select options. The hotkey hint is automatically displayed as a suffix.',
      },
    },
  },
};

export const WithSuffixAndRightIcon: Story = {
  render: (args) => (
    <ListBox {...args}>
      <ListBox.Item
        key="users"
        suffix={<Badge type="note">5</Badge>}
        rightIcon={<UserIcon />}
      >
        User Management
      </ListBox.Item>
      <ListBox.Item
        key="database"
        suffix={<Badge type="success">Online</Badge>}
        rightIcon={<DatabaseIcon />}
      >
        Database Status
      </ListBox.Item>
      <ListBox.Item
        key="settings"
        suffix={<Badge type="warning">2</Badge>}
        rightIcon={<SettingsIcon />}
      >
        System Settings
      </ListBox.Item>
    </ListBox>
  ),
  args: {
    label: 'System Dashboard',
    selectionMode: 'single',
    size: 'large',
  },
  parameters: {
    docs: {
      description: {
        story:
          'ListBox options now support suffix content and right icons via Item integration. This allows for rich option layouts with status indicators, counts, and action icons.',
      },
    },
  },
};

export const WithTooltips: Story = {
  render: (args) => (
    <ListBox {...args}>
      <ListBox.Item
        key="create"
        tooltip="Create a new project with default settings"
        icon={<PlusIcon />}
      >
        Create Project
      </ListBox.Item>
      <ListBox.Item
        key="import"
        tooltip={{
          title: 'Import an existing project from file or URL',
          placement: 'right',
        }}
        icon={<DatabaseIcon />}
      >
        Import Project
      </ListBox.Item>
      <ListBox.Item
        key="configure"
        tooltip="Configure project settings and preferences"
        icon={<SettingsIcon />}
      >
        Configure
      </ListBox.Item>
    </ListBox>
  ),
  args: {
    label: 'Project Actions',
    selectionMode: 'single',
  },
  parameters: {
    docs: {
      description: {
        story:
          'ListBox options now support tooltips via Item integration. Provide either a simple string or a full tooltip configuration object.',
      },
    },
  },
};

export const RichContentOptions: Story = {
  render: (args) => (
    <ListBox {...args}>
      <ListBox.Item
        key="admin"
        description="Full system administration access"
        prefix={<Badge type="danger">Admin</Badge>}
        suffix={<Badge type="note">3</Badge>}
        rightIcon={<SettingsIcon />}
        hotkeys="ctrl+a"
      >
        System Administrator
      </ListBox.Item>
      <ListBox.Item
        key="editor"
        description="Content creation and editing permissions"
        prefix={<Badge type="warning">Editor</Badge>}
        suffix={<Badge type="note">12</Badge>}
        rightIcon={<EditIcon />}
        hotkeys="ctrl+e"
      >
        Content Editor
      </ListBox.Item>
      <ListBox.Item
        key="viewer"
        description="Read-only access to system content"
        prefix={<Badge type="success">Viewer</Badge>}
        suffix={<Badge type="note">45</Badge>}
        rightIcon={<UserIcon />}
        hotkeys="ctrl+v"
      >
        Content Viewer
      </ListBox.Item>
    </ListBox>
  ),
  args: {
    label: 'User Roles',
    selectionMode: 'single',
    size: 'large',
  },
  parameters: {
    docs: {
      description: {
        story:
          'This story demonstrates the full capabilities of ListBox options with Item integration: descriptions, prefix/suffix content, right icons, and hotkeys all working together.',
      },
    },
  },
};

export const TooltipsWithActions: Story = {
  render: (args) => (
    <ListBox {...args} fieldStyles={{ width: '0 300px 100%' }}>
      <ListBox.Section title="Database Operations">
        <ListBox.Item
          key="backup"
          tooltip="Create a backup of the current database state"
          icon={<DatabaseIcon />}
          suffix={<Badge type="note">Daily</Badge>}
        >
          Backup Database
        </ListBox.Item>
        <ListBox.Item
          key="restore"
          tooltip={{
            title:
              'Restore database from a previous backup. This action cannot be undone.',
            placement: 'right',
          }}
          icon={<DatabaseIcon />}
          suffix={<Badge type="warning">Destructive</Badge>}
        >
          Restore Database
        </ListBox.Item>
        <ListBox.Item
          key="optimize"
          tooltip="Optimize database performance by rebuilding indexes and cleaning up unused data"
          icon={<SettingsIcon />}
          suffix={<Badge type="success">Safe</Badge>}
        >
          Optimize Database
        </ListBox.Item>
      </ListBox.Section>
      <ListBox.Section title="User Management">
        <ListBox.Item
          key="invite"
          tooltip="Send invitation to new team members"
          icon={<UserIcon />}
          suffix={<Badge type="note">+</Badge>}
        >
          Invite User
        </ListBox.Item>
        <ListBox.Item
          key="permissions"
          tooltip={{
            title:
              'Configure user roles and access permissions for different system areas',
            placement: 'right',
          }}
          icon={<CheckIcon />}
          suffix={<Badge type="purple">5 users</Badge>}
        >
          Manage Permissions
        </ListBox.Item>
      </ListBox.Section>
    </ListBox>
  ),
  args: {
    label: 'System Actions',
    selectionMode: 'single',
    size: 'large',
  },
  parameters: {
    docs: {
      description: {
        story:
          'This story demonstrates tooltips in a practical context with action items. Tooltips provide additional context about what each action does, including warnings for destructive operations.',
      },
    },
  },
};

export const AllValuePropsExample: Story = {
  render: (args) => (
    <ListBox {...args}>
      {permissions.map((permission) => (
        <ListBox.Item key={permission.key} description={permission.description}>
          {permission.label}
        </ListBox.Item>
      ))}
    </ListBox>
  ),
  args: {
    label: 'Select permissions with styled "Select All"',
    selectionMode: 'multiple',
    isCheckable: true,
    showSelectAll: true,
    selectAllLabel: 'All Permissions',
    allValueProps: {
      styles: {
        preset: 't3m',
        color: '#purple-text',
      },
    },
    defaultSelectedKeys: ['read'],
  },
  parameters: {
    docs: {
      description: {
        story:
          'The `allValueProps` prop allows you to customize the styling and behavior of the "Select All" option. In this example, the "Select All" option uses the `t3m` preset and purple text color.',
      },
    },
  },
};

export const DifferentShapes: Story = {
  render: () => (
    <Space gap="4x" flow="column">
      <ListBox
        fieldStyles={{ width: '0 320px 100%' }}
        // oxlint-disable-next-line cube-ui-kit/no-redundant-default-prop -- DifferentShapes story labels this one "Card Shape (default)"
        shape="card"
        label="Card Shape (default)"
        description="Standard card styling with border and margin"
        defaultSelectedKey="apple"
      >
        {fruits.slice(0, 4).map((fruit) => (
          <ListBox.Item key={fruit.key}>{fruit.label}</ListBox.Item>
        ))}
      </ListBox>

      <ListBox
        fieldStyles={{ width: '0 320px 100%' }}
        shape="plain"
        label="Plain Shape"
        description="No border, no margin, no radius - suitable for embedded use"
        defaultSelectedKey="banana"
      >
        {fruits.slice(0, 4).map((fruit) => (
          <ListBox.Item key={fruit.key}>{fruit.label}</ListBox.Item>
        ))}
      </ListBox>

      <ListBox
        fieldStyles={{ width: '0 320px 100%' }}
        shape="popover"
        label="Popover Shape"
        description="No border, but keeps margin and radius - suitable for overlay use"
        defaultSelectedKey="cherry"
      >
        {fruits.slice(0, 4).map((fruit) => (
          <ListBox.Item key={fruit.key}>{fruit.label}</ListBox.Item>
        ))}
      </ListBox>

      <ListBox
        fieldStyles={{ width: '0 320px 100%' }}
        shape="plain"
        label="Plain Shape with Sections"
        description="Section margins are preserved even with plain shape"
        defaultSelectedKey="carrot"
      >
        <ListBox.Section title="Fruits">
          <ListBox.Item key="apple">Apple</ListBox.Item>
          <ListBox.Item key="banana">Banana</ListBox.Item>
        </ListBox.Section>
        <ListBox.Section title="Vegetables">
          <ListBox.Item key="carrot">Carrot</ListBox.Item>
          <ListBox.Item key="broccoli">Broccoli</ListBox.Item>
        </ListBox.Section>
      </ListBox>
    </Space>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'The `shape` prop controls the visual styling of the ListBox. Use `card` for standalone use, `plain` for embedded use without decoration, and `popover` for use inside overlays where borders are handled by the container.',
      },
    },
  },
};

export const OptionGap: Story = {
  render: () => {
    const cards = permissions.slice(0, 3).map(({ key, label, description }) => (
      <ListBox.Item
        key={key}
        type="outline"
        shape="card"
        description={description}
      >
        {label}
      </ListBox.Item>
    ));

    return (
      <Space gap="4x" flow="column">
        <ListBox
          fieldStyles={{ width: '0 320px 100%' }}
          label="Default gap"
          defaultSelectedKey="read"
        >
          {cards}
        </ListBox>

        <ListBox
          fieldStyles={{ width: '0 320px 100%' }}
          label="listGap={4}"
          listGap={4}
          defaultSelectedKey="read"
        >
          {cards}
        </ListBox>

        <ListBox
          fieldStyles={{ width: '0 320px 100%' }}
          label="listGap={4}, in sections"
          listGap={4}
          defaultSelectedKey="write"
        >
          <ListBox.Section title="Content">
            {permissions.slice(0, 3).map(({ key, label }) => (
              <ListBox.Item key={key} type="outline" shape="card">
                {label}
              </ListBox.Item>
            ))}
          </ListBox.Section>
          <ListBox.Section title="Access">
            {permissions.slice(3, 5).map(({ key, label }) => (
              <ListBox.Item key={key} type="outline" shape="card">
                {label}
              </ListBox.Item>
            ))}
          </ListBox.Section>
        </ListBox>
      </Space>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          '`listGap` sets the space between options, in pixels. It defaults to a hairline, which suits plain options. Card-like options usually want more, so each reads as its own choice.',
      },
    },
  },
};

/**
 * ListBox with drag-and-drop reordering enabled.
 * Items can be reordered by dragging the grip handle or pressing Alt+↑/↓.
 */
export const Reorderable: StoryObj = {
  render: function ReorderableRender() {
    const INITIAL_ITEMS = [
      { key: 'revenue', label: 'Revenue', icon: <DatabaseIcon /> },
      { key: 'orders', label: 'Orders', icon: <FilterIcon /> },
      { key: 'customers', label: 'Customers', icon: <UserIcon /> },
      { key: 'avg-order', label: 'Avg Order Value', icon: <SettingsIcon /> },
      { key: 'conversion', label: 'Conversion Rate' },
      { key: 'sessions', label: 'Sessions' },
      { key: 'bounce-rate', label: 'Bounce Rate' },
      { key: 'retention', label: 'Retention' },
      { key: 'churn', label: 'Churn Rate' },
      { key: 'ltv', label: 'Lifetime Value' },
    ];

    const [keyOrder, setKeyOrder] = useState<Key[]>(
      INITIAL_ITEMS.map((i) => i.key),
    );

    const orderedItems = [...INITIAL_ITEMS].sort(
      (a, b) => keyOrder.indexOf(a.key) - keyOrder.indexOf(b.key),
    );

    return (
      <Space gap="2x" flow="column" placeItems="start">
        <ListBox
          fieldStyles={{ width: '0 300px 100%' }}
          isReorderable
          selectionMode="multiple"
          defaultSelectedKeys={['revenue', 'orders']}
          label="Metrics"
          styles={{ maxHeight: '400px' }}
          onReorder={(newOrder) => setKeyOrder(newOrder)}
        >
          {orderedItems.map((item) => (
            <ListBox.Item
              key={item.key}
              icon={'icon' in item ? item.icon : undefined}
            >
              {item.label}
            </ListBox.Item>
          ))}
        </ListBox>
        <Text preset="t4" color="#dark.60">
          Current order: {keyOrder.map(String).join(', ')}
        </Text>
      </Space>
    );
  },
  beforeEach: endKeyboardDragAfterStory,
  // The snapshot shows what exists only in a keyboard drag: the option held,
  // and the line where it would land.
  play: async ({ canvasElement }) => {
    await holdWithKeyboard(
      await within(canvasElement).findByRole('option', { name: 'Customers' }),
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'ListBox with drag-and-drop reordering. Items can be reordered by dragging the grip handle or pressing Alt+↑/↓. Virtualization is automatically disabled when reordering is enabled.',
      },
    },
  },
};
