import { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Key } from 'react-aria';
import { userEvent, within } from 'storybook/test';

import { BarChartIcon } from '../../icons/BarChartIcon';
import { ReloadIcon } from '../../icons/ReloadIcon';
import { NO_SNAPSHOT } from '../../stories/chromatic';
import { waitForOverlay, waitForTransitions } from '../../stories/interactions';
import { Flex } from '../Flex/Flex';
import { Text } from '../Text/Text';

import { Picker } from './Picker';

const meta = {
  title: 'Forms/Picker',
  component: Picker,
  args: { fieldStyles: { width: '0 320px 100%' } },
  parameters: {
    layout: 'centered',
  },
  argTypes: {
    /* Content */
    emptyLabel: {
      control: { type: 'text' },
      description: 'Label shown when the list is empty',
      table: {
        defaultValue: { summary: 'No items' },
        type: { summary: 'ReactNode' },
      },
    },
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Picker>;

export default meta;
type Story = StoryObj<typeof meta>;

const fruits = [
  { key: 'apple', label: 'Apple' },
  { key: 'banana', label: 'Banana' },
  { key: 'orange', label: 'Orange' },
  { key: 'strawberry', label: 'Strawberry' },
  { key: 'mango', label: 'Mango' },
  { key: 'pineapple', label: 'Pineapple' },
];

export const SingleSelection: Story = {
  args: {
    placeholder: 'Select a fruit',
    label: 'Favorite Fruit',
    selectionMode: 'single',
    children: fruits.map((fruit) => (
      <Picker.Item key={fruit.key}>{fruit.label}</Picker.Item>
    )),
  },
};

export const MultipleSelection: Story = {
  args: {
    placeholder: 'Select fruits',
    label: 'Favorite Fruits',
    selectionMode: 'multiple',
    isCheckable: true,
    children: fruits.map((fruit) => (
      <Picker.Item key={fruit.key}>{fruit.label}</Picker.Item>
    )),
  },
};

export const IsClearable: Story = {
  render: () => (
    <Flex flow="column" gap="2x">
      <Picker
        fieldStyles={{ width: '0 320px 100%' }}
        placeholder="Select a fruit"
        label="Single Selection (Clearable)"
        isClearable={true}
        defaultSelectedKey="apple"
      >
        {fruits.map((fruit) => (
          <Picker.Item key={fruit.key}>{fruit.label}</Picker.Item>
        ))}
      </Picker>
      <Picker
        fieldStyles={{ width: '0 320px 100%' }}
        placeholder="Select fruits"
        label="Multiple Selection (Clearable)"
        selectionMode="multiple"
        isCheckable={true}
        isClearable={true}
        defaultSelectedKeys={['apple', 'banana']}
      >
        {fruits.map((fruit) => (
          <Picker.Item key={fruit.key}>{fruit.label}</Picker.Item>
        ))}
      </Picker>
    </Flex>
  ),
};

export const WithActions: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Custom actions render inside the trigger, to the left of the built-in clear button and dropdown caret. Pressing one runs its handler without opening the popover \u2014 which is what makes a "Reset" action (restore the default selection, rather than empty it) possible.',
      },
    },
  },
  render: () => {
    const DEFAULT_KEY = 'apple';

    function ResettablePicker() {
      const [selectedKey, setSelectedKey] = useState<Key | null>('mango');

      return (
        <Picker
          fieldStyles={{ width: '0 320px 100%' }}
          isClearable
          label="Favorite Fruit"
          placeholder="Select a fruit"
          selectedKey={selectedKey}
          actions={
            selectedKey !== DEFAULT_KEY ? (
              <Picker.Action
                icon={<ReloadIcon />}
                tooltip="Reset to default"
                aria-label="Reset to default"
                onPress={() => setSelectedKey(DEFAULT_KEY)}
              />
            ) : null
          }
          onSelectionChange={(key) => setSelectedKey(key as Key | null)}
        >
          {fruits.map((fruit) => (
            <Picker.Item key={fruit.key}>{fruit.label}</Picker.Item>
          ))}
        </Picker>
      );
    }

    return <ResettablePicker />;
  },
};

export const ClearableThemes: Story = {
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        story:
          'Verifies that the clear button inherits the trigger\u2019s `type` and `theme` via `ItemActionProvider`, so its text color always matches the trigger label across every trigger variant \u2014 including `type="primary"`, `theme="special"`, and `isInvalid`.',
      },
    },
  },
  render: () => {
    const triggerVariants = [
      {
        type: 'outline' as const,
        theme: 'default' as const,
        label: 'outline / default',
      },
      {
        type: 'outline-2' as const,
        theme: 'default' as const,
        label: 'outline-2 / default',
      },
      {
        type: 'clear' as const,
        theme: 'default' as const,
        label: 'clear / default',
      },
      {
        type: 'primary' as const,
        theme: 'default' as const,
        label: 'primary / default',
      },
      {
        type: 'outline' as const,
        theme: 'special' as const,
        label: 'outline / special',
      },
      {
        type: 'outline-2' as const,
        theme: 'special' as const,
        label: 'outline-2 / special',
      },
      {
        type: 'clear' as const,
        theme: 'special' as const,
        label: 'clear / special',
      },
      {
        type: 'primary' as const,
        theme: 'special' as const,
        label: 'primary / special',
      },
    ];

    return (
      <Flex flow="column" gap="2x">
        {triggerVariants.map(({ type, theme, label }) => (
          <Picker
            fieldStyles={{ width: '0 320px 100%' }}
            key={`${type}-${theme}`}
            isClearable
            placeholder="Select a fruit"
            label={label}
            type={type}
            theme={theme}
            defaultSelectedKey="apple"
          >
            {fruits.map((fruit) => (
              <Picker.Item key={fruit.key}>{fruit.label}</Picker.Item>
            ))}
          </Picker>
        ))}
        <Picker
          fieldStyles={{ width: '0 320px 100%' }}
          isClearable
          placeholder="Select a fruit"
          label="outline / default + invalid"
          defaultSelectedKey="apple"
          isInvalid
          message="This selection is invalid"
        >
          {fruits.map((fruit) => (
            <Picker.Item key={fruit.key}>{fruit.label}</Picker.Item>
          ))}
        </Picker>
      </Flex>
    );
  },
};

export const WithSelectAll: Story = {
  args: {
    placeholder: 'Select fruits',
    label: 'Favorite Fruits',
    selectionMode: 'multiple',
    isCheckable: true,
    showSelectAll: true,
    selectAllLabel: 'All Fruits',
    children: fruits.map((fruit) => (
      <Picker.Item key={fruit.key}>{fruit.label}</Picker.Item>
    )),
  },
  // The Select All row lives in the popover, which never opens — closed, this is `MultipleSelection`.
  parameters: NO_SNAPSHOT,
};

export const Disabled: Story = {
  args: {
    placeholder: 'Select a fruit',
    label: 'Favorite Fruit',
    selectionMode: 'single',
    isDisabled: true,
    defaultSelectedKey: 'apple',
    children: fruits.map((fruit) => (
      <Picker.Item key={fruit.key}>{fruit.label}</Picker.Item>
    )),
  },
};

export const WithCustomRenderSummary: Story = {
  args: {
    placeholder: 'Select fruits',
    label: 'Favorite Fruits',
    selectionMode: 'multiple',
    isCheckable: true,
    defaultSelectedKeys: ['apple', 'banana'],
    renderSummary: ({ selectedLabels }) => {
      if (!selectedLabels || selectedLabels.length === 0) return null;
      if (selectedLabels.length === 1) return selectedLabels[0];
      return `${selectedLabels.length} fruits selected`;
    },
    children: fruits.map((fruit) => (
      <Picker.Item key={fruit.key}>{fruit.label}</Picker.Item>
    )),
  },
};

export const WithSections: Story = {
  args: {
    placeholder: 'Select a food',
    label: 'Favorite Food',
    selectionMode: 'single',
    children: (
      <>
        <Picker.Section title="Fruits">
          <Picker.Item key="apple">Apple</Picker.Item>
          <Picker.Item key="banana">Banana</Picker.Item>
          <Picker.Item key="orange">Orange</Picker.Item>
        </Picker.Section>
        <Picker.Section title="Vegetables">
          <Picker.Item key="carrot">Carrot</Picker.Item>
          <Picker.Item key="broccoli">Broccoli</Picker.Item>
          <Picker.Item key="spinach">Spinach</Picker.Item>
        </Picker.Section>
      </>
    ),
  },
};

export const DynamicSections: Story = {
  args: {
    placeholder: 'Select a food',
    label: 'Favorite Food',
    selectionMode: 'single',
  },
  render: (args) => {
    const categories = [
      {
        name: 'Fruits',
        children: [
          { key: 'apple', label: 'Apple' },
          { key: 'banana', label: 'Banana' },
          { key: 'orange', label: 'Orange' },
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
    ];

    return (
      <Picker {...args} items={categories}>
        {(category: any) => (
          <Picker.Section
            key={category.name}
            title={category.name}
            items={category.children}
          >
            {(item: any) => (
              <Picker.Item key={item.key}>{item.label}</Picker.Item>
            )}
          </Picker.Section>
        )}
      </Picker>
    );
  },
  // Renders the same sections as `WithSections`; only the API differs.
  parameters: NO_SNAPSHOT,
};

export const WithItemsArray: Story = {
  args: {
    placeholder: 'Select a fruit',
    label: 'Favorite Fruit',
    selectionMode: 'single',
    items: fruits,
    children: (item: { key: string; label: string }) => (
      <Picker.Item key={item.key}>{item.label}</Picker.Item>
    ),
  },
  // Same closed trigger as `SingleSelection`; only the API that builds the list differs.
  parameters: NO_SNAPSHOT,
};

export const Controlled = () => {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  return (
    <Flex flow="column" gap="2x">
      <Picker
        fieldStyles={{ width: '0 320px 100%' }}
        placeholder="Select a fruit"
        label="Favorite Fruit"
        selectedKey={selectedKey}
        onSelectionChange={(key) => setSelectedKey(key as string | null)}
      >
        {fruits.map((fruit) => (
          <Picker.Item key={fruit.key}>{fruit.label}</Picker.Item>
        ))}
      </Picker>
      <Text>Selected: {selectedKey || 'None'}</Text>
    </Flex>
  );
};

export const ControlledMultiple = () => {
  const [selectedKeys, setSelectedKeys] = useState<string[]>(['apple']);

  return (
    <Flex flow="column" gap="2x">
      <Picker
        fieldStyles={{ width: '0 320px 100%' }}
        placeholder="Select fruits"
        label="Favorite Fruits"
        selectionMode="multiple"
        isCheckable={true}
        isClearable={true}
        selectedKeys={selectedKeys}
        items={fruits}
        onSelectionChange={(keys) => {
          if (keys === 'all') {
            setSelectedKeys(fruits.map((f) => f.key));
          } else {
            setSelectedKeys(keys as string[]);
          }
        }}
      >
        {(fruit) => <Picker.Item key={fruit.key}>{fruit.label}</Picker.Item>}
      </Picker>
      <Text>Selected: {selectedKeys.join(', ') || 'None'}</Text>
    </Flex>
  );
};

export const DifferentSizes: Story = {
  render: () => (
    <Flex flow="column" gap="2x">
      <Picker
        fieldStyles={{ width: '0 320px 100%' }}
        placeholder="Select a fruit"
        label="Small Picker"
        size="small"
      >
        {fruits.map((fruit) => (
          <Picker.Item key={fruit.key}>{fruit.label}</Picker.Item>
        ))}
      </Picker>
      <Picker
        fieldStyles={{ width: '0 320px 100%' }}
        placeholder="Select a fruit"
        label="Medium Picker"
      >
        {fruits.map((fruit) => (
          <Picker.Item key={fruit.key}>{fruit.label}</Picker.Item>
        ))}
      </Picker>
      <Picker
        fieldStyles={{ width: '0 320px 100%' }}
        placeholder="Select a fruit"
        label="Large Picker"
        size="large"
      >
        {fruits.map((fruit) => (
          <Picker.Item key={fruit.key}>{fruit.label}</Picker.Item>
        ))}
      </Picker>
    </Flex>
  ),
};

export const Validation: Story = {
  args: {
    placeholder: 'Select a fruit',
    selectionMode: 'single',
    children: fruits.map((fruit) => (
      <Picker.Item key={fruit.key}>{fruit.label}</Picker.Item>
    )),
  },
  render: (args) => (
    <Flex flow="column" gap="3x" placeItems="start">
      <Picker
        {...args}
        label="Valid State"
        isValid
        defaultSelectedKey="apple"
        message="Good choice!"
      />
      <Picker
        {...args}
        label="Invalid State"
        isInvalid
        isRequired
        message="Please select a fruit"
      />
    </Flex>
  ),
};

export const WithDescription: Story = {
  args: {
    placeholder: 'Select a fruit',
    label: 'Favorite Fruit',
    description: 'Choose your favorite fruit from the list',
    selectionMode: 'single',
    children: fruits.map((fruit) => (
      <Picker.Item key={fruit.key}>{fruit.label}</Picker.Item>
    )),
  },
};

export const LoadingState: Story = {
  args: {
    placeholder: 'Loading...',
    label: 'Favorite Fruit',
    selectionMode: 'single',
    isLoading: true,
    children: fruits.map((fruit) => (
      <Picker.Item key={fruit.key}>{fruit.label}</Picker.Item>
    )),
  },
};

export const EmptyLabel: Story = {
  args: {
    // An icon, not a placeholder, whose grey falls short of the contrast a new
    // story must meet (see `scripts/a11y-baseline.json`).
    'aria-label': 'Charts',
    icon: <BarChartIcon />,
    rightIcon: null,
    renderSummary: false,
    emptyLabel: 'No charts are available',
    children: [],
  },
  // The label shows only in the open list.
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button'));
    await waitForOverlay('listbox');
    await waitForTransitions();
  },
};

const customers = Array.from({ length: 300 }, (_, index) => ({
  key: `customer-${index + 1}`,
  label: `Customer ${index + 1}`,
}));

const PAGE_SIZE = 50;

export const LoadMoreOnScroll: Story = {
  render: function LoadMoreOnScrollRender(args) {
    const [items, setItems] = useState(() => customers.slice(0, PAGE_SIZE));
    const [isLoadingMore, setIsLoadingMore] = useState(false);

    // A simulated server that takes 800 ms for each page.
    const loadMore = () => {
      setIsLoadingMore(true);
      setTimeout(() => {
        setItems((current) => customers.slice(0, current.length + PAGE_SIZE));
        setIsLoadingMore(false);
      }, 800);
    };

    return (
      <Picker
        {...args}
        label="Customer"
        // A selection rather than a placeholder, whose grey falls short of
        // the contrast a new story must meet (see `scripts/a11y-baseline.json`).
        defaultSelectedKey="customer-1"
        items={items}
        hasMore={items.length < customers.length}
        isLoadingMore={isLoadingMore}
        onLoadMore={loadMore}
      >
        {(item: (typeof customers)[number]) => (
          <Picker.Item key={item.key}>{item.label}</Picker.Item>
        )}
      </Picker>
    );
  },
  parameters: {
    // At rest a closed trigger, as in `SingleSelection`: the paging happens
    // in the open popover. `ListBox / LoadingMore` captures the loading row.
    ...NO_SNAPSHOT,
    docs: {
      description: {
        story:
          'Loads 50 customers at a time from a simulated server (800 ms) as the list scrolls near its end, with `hasMore`, `isLoadingMore` and `onLoadMore`. A loading row follows the last option while a page loads.',
      },
    },
  },
};
