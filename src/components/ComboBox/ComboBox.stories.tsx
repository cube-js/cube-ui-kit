import { useMemo, useRef, useState } from 'react';
import { userEvent, within } from 'storybook/test';

import { NO_SNAPSHOT } from '../../stories/chromatic';
import { VALIDATION_ARGS } from '../../stories/form-field-args';
import { waitForOverlay, waitForTransitions } from '../../stories/interactions';
import { baseProps } from '../../stories/lists/base-props';
import { Flex } from '../Flex/Flex';
import { Flow } from '../Flow/Flow';
import { Paragraph } from '../Paragraph/Paragraph';
import { Space } from '../Space/Space';
import { Text } from '../Text/Text';

import { ComboBox, CubeComboBoxProps } from './ComboBox';

import type { Meta, StoryObj } from '@storybook/react-vite';

const meta = {
  title: 'Forms/ComboBox',
  component: ComboBox,
  subcomponents: { Item: ComboBox.Item, Section: ComboBox.Section },
  args: {
    fieldStyles: { width: '0 200px 100%' },
    label: 'Choose an option',
  },
  parameters: { controls: { exclude: baseProps }, layout: 'centered' },
  argTypes: {
    /* Content */
    children: {
      control: { type: null },
      description: 'ComboBox.Item elements that define the available options',
    },
    placeholder: {
      control: { type: 'text' },
      description: 'Placeholder text when input is empty',
    },
    icon: {
      control: { type: null },
      description: 'Icon element rendered before the input',
    },
    inputValue: {
      control: { type: 'text' },
      description: 'The current text value in controlled mode',
    },
    defaultInputValue: {
      control: { type: 'text' },
      description: 'The default text value in uncontrolled mode',
    },
    label: {
      control: { type: 'text' },
      description: 'Label text for the combo box',
    },
    description: {
      control: { type: 'text' },
      description: 'Description text displayed below the input',
    },
    message: {
      control: { type: 'text' },
      description:
        'Message text displayed below the input (validation message)',
    },

    /* Selection */
    selectedKey: {
      control: { type: 'text' },
      description: 'The currently selected key (controlled)',
    },
    defaultSelectedKey: {
      control: { type: 'text' },
      description: 'The key of the initially selected item (uncontrolled)',
    },
    allowsCustomValue: {
      control: { type: 'boolean' },
      description: 'Whether the combo box allows custom values to be entered',
      table: {
        defaultValue: { summary: false },
      },
    },
    shouldCommitOnBlur: {
      control: { type: 'boolean' },
      description:
        'Whether to commit custom value on blur in allowsCustomValue mode. When false, blur discards the uncommitted text and the input shows the selected label again',
      table: {
        defaultValue: { summary: true },
      },
    },
    clearOnBlur: {
      control: { type: 'boolean' },
      description:
        'Whether to clear selection and input on blur when the text names no selectable item (only applies to non-custom-value mode)',
      table: {
        defaultValue: { summary: false },
      },
    },
    isClearable: {
      control: { type: 'boolean' },
      description:
        'Whether the combo box is clearable using ESC keyboard button or clear button inside the input',
      table: {
        defaultValue: { summary: false },
      },
    },
    sortSelectedToTop: {
      control: { type: 'boolean' },
      description:
        'Whether to sort selected item to the top when popover opens (only works with items prop)',
      table: {
        defaultValue: { summary: 'true when items provided, false otherwise' },
      },
    },

    /* Behavior */
    popoverTrigger: {
      options: ['focus', 'input', 'manual'],
      control: { type: 'radio' },
      description:
        'When the list opens on its own: on typing or a press in the input (input), on focus as well (focus), or only from the chevron and arrow keys (manual)',
      table: {
        defaultValue: { summary: 'input' },
      },
    },
    isLoading: {
      control: { type: 'boolean' },
      description:
        'Whether the options are loading: the input shows a spinner. With `emptyLabel`, a load also keeps an empty list open',
      table: {
        defaultValue: { summary: false },
      },
    },
    emptyLabel: {
      control: { type: 'text' },
      description:
        'The status the list shows when it has no options: typed text that matches none, no items, or a load with none yet. With it set, the list stays open and shows the label, which is not an option, instead of closing',
      table: {
        type: { summary: 'ReactNode' },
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
        "Whether the page `onLoadMore` asked for is loading. Shows a loading row after the last option and holds `onLoadMore` back. The input's spinner stays for `isLoading`",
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
    filter: {
      control: { type: null },
      description:
        'Custom filter function or false to disable filtering. If not provided, uses default contains filter',
    },
    hideTrigger: {
      control: { type: 'boolean' },
      description: 'Whether to hide the trigger button',
      table: {
        defaultValue: { summary: false },
      },
    },

    /* Presentation */
    size: {
      options: ['small', 'medium', 'large'],
      control: { type: 'radio' },
      description: 'ComboBox size',
      table: {
        defaultValue: { summary: 'medium' },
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

    /* State */
    isDisabled: {
      control: { type: 'boolean' },
      description: 'Whether the input is disabled',
      table: {
        defaultValue: { summary: false },
      },
    },
    isReadOnly: {
      control: { type: 'boolean' },
      description:
        'Whether the input can be selected but not changed: the list does not open',
      table: {
        defaultValue: { summary: false },
      },
    },
    isRequired: {
      control: { type: 'boolean' },
      description: 'Whether user input is required before form submission',
      table: {
        defaultValue: { summary: false },
      },
    },
    ...VALIDATION_ARGS,
    autoFocus: {
      control: { type: 'boolean' },
      description: 'Whether the element should receive focus on render',
      table: {
        defaultValue: { summary: false },
      },
    },
    isIdentifier: {
      control: { type: 'boolean' },
      description:
        'Whether the text is an identifier: no autocapitalization, autocorrect or spellcheck',
      table: { defaultValue: { summary: false } },
    },
    necessityIndicator: {
      options: [undefined, 'label', 'icon'],
      control: { type: 'radio' },
      description: 'How the required state should be indicated',
    },

    /* Events */
    onSelectionChange: {
      action: 'selection-change',
      description: 'Callback fired when the selected option changes',
      control: { type: null },
    },
    onInputChange: {
      action: 'input-change',
      description: 'Callback fired when the input text changes',
      control: { type: null },
    },
    onOpenChange: {
      action: 'open-change',
      description:
        'Callback fired when the list shows or hides. Not called on mount',
      control: { type: null },
    },
    onLoadMore: {
      action: 'load more',
      description:
        'Called when the end of the list comes within `loadMoreMargin` of view, or the options are too few to fill the list, while `hasMore` is true and `isLoadingMore` is false. Append the next page to `items`',
      control: { type: null },
    },
    onFocus: {
      action: 'focus',
      description:
        'Callback fired when focus enters the ComboBox wrapper element',
      control: { type: null },
    },
    onBlur: {
      action: 'blur',
      description:
        'Callback fired when focus leaves the ComboBox wrapper element',
      control: { type: null },
    },
    onKeyDown: {
      action: 'keyDown',
      description:
        'Callback fired when a key is pressed on the input, before the built-in key handling. Call `e.preventDefault()` to skip that handling for the key',
      control: { type: null },
    },

    prefix: {
      control: { type: null },
      description: 'Content rendered before the input',
      table: {
        type: { summary: 'ReactNode' },
      },
    },
    suffix: {
      control: { type: null },
      description: 'Content rendered after the input',
      table: {
        type: { summary: 'ReactNode' },
      },
    },
    suffixPosition: {
      options: ['before', 'after'],
      control: { type: 'radio' },
      description: 'Position of suffix relative to validation/loading icons',
      table: {
        defaultValue: { summary: 'before' },
        type: { summary: "'before' | 'after'" },
      },
    },
    direction: {
      options: ['top', 'bottom'],
      control: { type: 'radio' },
      description: 'Preferred direction for the dropdown',
      table: {
        defaultValue: { summary: 'bottom' },
        type: { summary: "'top' | 'bottom'" },
      },
    },
    shouldFlip: {
      control: 'boolean',
      description: 'Whether the dropdown should flip to fit in viewport',
      table: {
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    overlayOffset: {
      control: { type: 'number' },
      description: 'Distance between input and dropdown in pixels',
      table: {
        defaultValue: { summary: '8' },
        type: { summary: 'number' },
      },
    },
    items: {
      control: { type: null },
      description:
        'Items for the listbox (alternative to children, enables data-driven mode)',
      table: {
        type: { summary: 'Iterable<T>' },
      },
    },
    disabledKeys: {
      control: { type: null },
      description: 'Keys of disabled items that cannot be selected',
      table: {
        type: { summary: 'Iterable<Key>' },
      },
    },
    containerPadding: {
      control: { type: 'number' },
      description:
        'Minimum padding in pixels between the popover and viewport edges',
      table: {
        defaultValue: { summary: '8' },
        type: { summary: 'number' },
      },
    },
    inputStyles: {
      control: { type: null },
      table: {
        type: { summary: 'Styles' },
      },
    },
    triggerStyles: {
      control: { type: null },
      table: {
        type: { summary: 'Styles' },
      },
    },
    listBoxStyles: {
      control: { type: null },
      table: {
        type: { summary: 'Styles' },
      },
    },
    overlayStyles: {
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
  },
} satisfies Meta<typeof ComboBox>;

export default meta;

const Template = (args: CubeComboBoxProps<object>) => <ComboBox {...args} />;

export const Default = (args) => (
  <ComboBox label="Fruit" placeholder="Select a fruit..." {...args}>
    <ComboBox.Item key="apple">Apple</ComboBox.Item>
    <ComboBox.Item key="banana">Banana</ComboBox.Item>
    <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
    <ComboBox.Item key="date">Date</ComboBox.Item>
    <ComboBox.Item key="elderberry">Elderberry</ComboBox.Item>
    <ComboBox.Item key="fig">Fig</ComboBox.Item>
    <ComboBox.Item key="grape">Grape</ComboBox.Item>
  </ComboBox>
);

export const WithDefaultValue = () => (
  <ComboBox
    fieldStyles={{ width: '0 200px 100%' }}
    label="Fruit"
    placeholder="Select a fruit..."
    defaultSelectedKey="banana"
  >
    <ComboBox.Item key="apple">Apple</ComboBox.Item>
    <ComboBox.Item key="banana">Banana</ComboBox.Item>
    <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
    <ComboBox.Item key="date">Date</ComboBox.Item>
  </ComboBox>
);

export const WithDefaultInputValue = () => (
  <ComboBox
    fieldStyles={{ width: '0 200px 100%' }}
    label="Search Query"
    placeholder="Start typing..."
    defaultInputValue="Pre-filled search text"
  >
    <ComboBox.Item key="apple">Apple</ComboBox.Item>
    <ComboBox.Item key="banana">Banana</ComboBox.Item>
    <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
    <ComboBox.Item key="date">Date</ComboBox.Item>
  </ComboBox>
);

export const Controlled = () => {
  const [selectedKey, setSelectedKey] = useState<string | null>('apple');

  return (
    <Flow gap="2x">
      <ComboBox
        fieldStyles={{ width: '0 200px 100%' }}
        label="Controlled Fruit"
        placeholder="Select a fruit..."
        selectedKey={selectedKey}
        onSelectionChange={(key) => setSelectedKey(key)}
      >
        <ComboBox.Item key="apple">Apple</ComboBox.Item>
        <ComboBox.Item key="banana">Banana</ComboBox.Item>
        <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
        <ComboBox.Item key="date">Date</ComboBox.Item>
      </ComboBox>
      <Text>
        Selected: <Text.Strong>{selectedKey || 'none'}</Text.Strong>
      </Text>
    </Flow>
  );
};

export const AllowsCustomValue = () => {
  const [inputValue, setInputValue] = useState('');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  return (
    <Flow gap="2x">
      <ComboBox
        fieldStyles={{ width: '0 200px 100%' }}
        allowsCustomValue
        label="Tags"
        placeholder="Type or select..."
        inputValue={inputValue}
        selectedKey={selectedKey}
        onInputChange={setInputValue}
        onSelectionChange={(key) => {
          setSelectedKey(key);
          console.log('Selection committed:', key);
        }}
      >
        <ComboBox.Item key="react">React</ComboBox.Item>
        <ComboBox.Item key="vue">Vue</ComboBox.Item>
        <ComboBox.Item key="angular">Angular</ComboBox.Item>
        <ComboBox.Item key="svelte">Svelte</ComboBox.Item>
      </ComboBox>
      <Space flow="column">
        <Text>
          Input value: <Text.Strong>{inputValue || 'none'}</Text.Strong>
        </Text>
        <Text>
          Selected (committed):{' '}
          <Text.Strong>{selectedKey || 'none'}</Text.Strong>
        </Text>
        <Paragraph preset="t4" color="#dark-03" margin="1x 0 0 0">
          Type text and press Enter or blur to commit. Select from list to
          commit immediately.
        </Paragraph>
      </Space>
    </Flow>
  );
};

export const AllowsCustomValueNoItems: StoryObj<typeof ComboBox> = {
  render: () => {
    const [inputValue, setInputValue] = useState('');

    return (
      <Flow gap="2x">
        <ComboBox
          fieldStyles={{ width: '0 200px 100%' }}
          isLoading
          allowsCustomValue
          label="Custom Input"
          placeholder="Type anything..."
          inputValue={inputValue}
          onInputChange={setInputValue}
        />
        <Text>
          Value: <Text.Strong>{inputValue || 'none'}</Text.Strong>
        </Text>
      </Flow>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');

    await userEvent.type(input, 'Custom value example', { delay: 100 });
  },
};

export const Clearable = () => (
  <ComboBox
    fieldStyles={{ width: '0 200px 100%' }}
    isClearable
    label="Fruit"
    placeholder="Select a fruit..."
    defaultSelectedKey="apple"
  >
    <ComboBox.Item key="apple">Apple</ComboBox.Item>
    <ComboBox.Item key="banana">Banana</ComboBox.Item>
    <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
    <ComboBox.Item key="date">Date</ComboBox.Item>
  </ComboBox>
);

export const ClearOnBlur = () => {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  return (
    <Flow gap="2x">
      <ComboBox
        fieldStyles={{ width: '0 200px 100%' }}
        clearOnBlur
        label="Fruit"
        placeholder="Select a fruit..."
        selectedKey={selectedKey}
        onSelectionChange={setSelectedKey}
      >
        <ComboBox.Item key="apple">Apple</ComboBox.Item>
        <ComboBox.Item key="banana">Banana</ComboBox.Item>
        <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
        <ComboBox.Item key="date">Date</ComboBox.Item>
      </ComboBox>
      <Space flow="column">
        <Text>
          Selected: <Text.Strong>{selectedKey || 'none'}</Text.Strong>
        </Text>
        <Paragraph preset="t4" color="#dark-03" margin="1x 0 0 0">
          With clearOnBlur, selection and input are cleared when the input loses
          focus with text that names no selectable item. This is useful for
          search-like scenarios where you want to reset after each interaction.
        </Paragraph>
      </Space>
    </Flow>
  );
};

export const WithSections = () => (
  <ComboBox
    fieldStyles={{ width: '0 200px 100%' }}
    label="Food"
    placeholder="Select food..."
  >
    <ComboBox.Section key="fruits" title="Fruits">
      <ComboBox.Item key="apple">Apple</ComboBox.Item>
      <ComboBox.Item key="banana">Banana</ComboBox.Item>
      <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
    </ComboBox.Section>
    <ComboBox.Section key="vegetables" title="Vegetables">
      <ComboBox.Item key="carrot">Carrot</ComboBox.Item>
      <ComboBox.Item key="broccoli">Broccoli</ComboBox.Item>
      <ComboBox.Item key="spinach">Spinach</ComboBox.Item>
    </ComboBox.Section>
  </ComboBox>
);

export const DynamicSections = () => {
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
  ];

  return (
    <ComboBox
      fieldStyles={{ width: '0 200px 100%' }}
      label="Food"
      placeholder="Select food..."
      items={categories}
    >
      {(category: any) => (
        <ComboBox.Section
          key={category.name}
          title={category.name}
          items={category.children}
        >
          {(item: any) => (
            <ComboBox.Item key={item.key}>{item.label}</ComboBox.Item>
          )}
        </ComboBox.Section>
      )}
    </ComboBox>
  );
};
// Renders the same sections as `WithSections`; only the API differs.
DynamicSections.parameters = NO_SNAPSHOT;

export const WithDisabledItems = () => (
  <ComboBox
    fieldStyles={{ width: '0 200px 100%' }}
    label="Fruit"
    placeholder="Select a fruit..."
    disabledKeys={['banana', 'date']}
  >
    <ComboBox.Item key="apple">Apple</ComboBox.Item>
    <ComboBox.Item key="banana">Banana (disabled)</ComboBox.Item>
    <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
    <ComboBox.Item key="date">Date (disabled)</ComboBox.Item>
    <ComboBox.Item key="elderberry">Elderberry</ComboBox.Item>
  </ComboBox>
);
// Disabled items are only visible once the popover opens; closed, this is `Default`.
WithDisabledItems.parameters = NO_SNAPSHOT;

export const Loading = (args) => (
  <ComboBox isLoading label="Fruit" placeholder="Select a fruit..." {...args}>
    <ComboBox.Item key="apple">Apple</ComboBox.Item>
    <ComboBox.Item key="banana">Banana</ComboBox.Item>
    <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
  </ComboBox>
);

export const EmptyLabel: StoryObj<typeof ComboBox> = {
  render: (args) => (
    <ComboBox
      {...args}
      label="Fruit"
      placeholder="Type 'xyz'..."
      emptyLabel="No fruit matches"
    >
      <ComboBox.Item key="apple">Apple</ComboBox.Item>
      <ComboBox.Item key="banana">Banana</ComboBox.Item>
      <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
    </ComboBox>
  ),
  // The label shows only in an open list, on text that matches nothing.
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByRole('combobox'), 'xyz');
    await waitForOverlay('listbox');
    await waitForTransitions();
  },
};

export const EmptyLabelWhileLoading: StoryObj<typeof ComboBox> = {
  render: (args) => (
    <ComboBox
      {...args}
      isLoading
      label="User"
      placeholder="Search people..."
      popoverTrigger="focus"
      emptyLabel="Searching…"
      items={[]}
    >
      {(item: { key: string; name: string }) => (
        <ComboBox.Item key={item.key}>{item.name}</ComboBox.Item>
      )}
    </ComboBox>
  ),
  // The list opens on focus, and a load with no options yet shows the label
  // once it has run for a second.
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole('combobox'));
    await waitForOverlay('listbox');
    await waitForTransitions();
  },
};

const PEOPLE = [
  { key: 'ada', name: 'Ada Lovelace' },
  { key: 'alan', name: 'Alan Turing' },
  { key: 'barbara', name: 'Barbara Liskov' },
  { key: 'donald', name: 'Donald Knuth' },
  { key: 'edsger', name: 'Edsger Dijkstra' },
  { key: 'grace', name: 'Grace Hopper' },
];

export const ServerSearchWithEmptyLabel = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(PEOPLE);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // A fake server search that takes 1.5 seconds and empties the list while
  // it runs.
  const search = (text: string) => {
    setQuery(text);
    setIsSearching(true);
    setResults([]);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      const term = text.trim().toLowerCase();

      setResults(
        PEOPLE.filter((person) => person.name.toLowerCase().includes(term)),
      );
      setIsSearching(false);
    }, 1500);
  };

  return (
    <Flow gap="2x">
      <ComboBox
        fieldStyles={{ width: '0 30x 100%' }}
        label="User"
        placeholder="Search people..."
        filter={false}
        inputValue={query}
        isLoading={isSearching}
        emptyLabel={query && (isSearching ? 'Searching…' : 'No matches')}
        items={results}
        selectedKey={selectedKey}
        onInputChange={search}
        onSelectionChange={setSelectedKey}
      >
        {(person) => (
          <ComboBox.Item key={person.key}>{person.name}</ComboBox.Item>
        )}
      </ComboBox>
      <Paragraph preset="t4" color="#dark-03">
        Type &quot;a&quot;: the list waits a second, then says
        &quot;Searching…&quot; until the results land. Type more while it is
        open: it stays open through the next search. Type &quot;zz&quot; for
        &quot;No matches&quot;.
      </Paragraph>
    </Flow>
  );
};
// A closed field at rest, the same as `Default`; the story is about what
// happens while the user types and the search runs.
ServerSearchWithEmptyLabel.parameters = NO_SNAPSHOT;

const CUSTOMERS = Array.from({ length: 300 }, (_, index) => ({
  key: `customer-${index + 1}`,
  name: `Customer ${index + 1}`,
}));

const PAGE_SIZE = 50;

export const LoadMoreOnScroll = () => {
  const [query, setQuery] = useState('');
  const [customers, setCustomers] = useState(() =>
    CUSTOMERS.slice(0, PAGE_SIZE),
  );
  const [hasMore, setHasMore] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // A fake server that takes 800 ms for each page of the customers matching
  // the text. A new search drops the page in flight and starts from the first.
  const load = (text: string, offset: number) => {
    const term = text.trim().toLowerCase();

    clearTimeout(timerRef.current);

    if (offset === 0) {
      setIsSearching(true);
    } else {
      setIsLoadingMore(true);
    }

    timerRef.current = setTimeout(() => {
      const matches = CUSTOMERS.filter((customer) =>
        customer.name.toLowerCase().includes(term),
      );
      const page = matches.slice(offset, offset + PAGE_SIZE);

      setCustomers((current) => (offset === 0 ? page : [...current, ...page]));
      setHasMore(offset + PAGE_SIZE < matches.length);
      setIsSearching(false);
      setIsLoadingMore(false);
    }, 800);
  };

  return (
    <ComboBox
      fieldStyles={{ width: '0 30x 100%' }}
      label="Customer"
      placeholder="Search customers..."
      filter={false}
      inputValue={query}
      isLoading={isSearching}
      // Not while a search is replacing the list.
      hasMore={hasMore && !isSearching}
      isLoadingMore={isLoadingMore}
      items={customers}
      selectedKey={selectedKey}
      onInputChange={(text) => {
        setQuery(text);
        load(text, 0);
      }}
      onLoadMore={() => load(query, customers.length)}
      onSelectionChange={setSelectedKey}
    >
      {(customer) => (
        <ComboBox.Item key={customer.key}>{customer.name}</ComboBox.Item>
      )}
    </ComboBox>
  );
};
LoadMoreOnScroll.parameters = {
  // A closed field at rest, the same as `Default`: the paging happens in the
  // open list. `ListBox / LoadingMore` captures the loading row.
  ...NO_SNAPSHOT,
  docs: {
    description: {
      story:
        'Loads 50 customers at a time from a simulated server (800 ms) as the list scrolls near its end, with `hasMore`, `isLoadingMore` and `onLoadMore`. The search goes to the server too (`filter={false}`) and starts again from the first page, with the input’s spinner (`isLoading`). A loading row follows the last option while a page loads.',
    },
  },
};

export const Disabled = () => (
  <ComboBox
    fieldStyles={{ width: '0 200px 100%' }}
    isDisabled
    label="Fruit"
    placeholder="Select a fruit..."
    defaultSelectedKey="apple"
  >
    <ComboBox.Item key="apple">Apple</ComboBox.Item>
    <ComboBox.Item key="banana">Banana</ComboBox.Item>
    <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
  </ComboBox>
);

export const Validation = () => (
  <Flex flow="column" gap="2x">
    <ComboBox
      fieldStyles={{ width: '0 200px 100%' }}
      label="Valid"
      isValid
      defaultSelectedKey="apple"
      message="Good choice!"
    >
      <ComboBox.Item key="apple">Apple</ComboBox.Item>
      <ComboBox.Item key="banana">Banana</ComboBox.Item>
      <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
    </ComboBox>
    <ComboBox
      fieldStyles={{ width: '0 200px 100%' }}
      label="Invalid"
      isInvalid
      defaultSelectedKey="apple"
      message="This fruit is not available"
    >
      <ComboBox.Item key="apple">Apple</ComboBox.Item>
      <ComboBox.Item key="banana">Banana</ComboBox.Item>
      <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
    </ComboBox>
  </Flex>
);

// chromatic-overlay-reviewed: three closed fields is the comparison; which gesture opens each cannot be photographed
export const PopoverTriggers = () => (
  <Flex flow="column" gap="2x">
    <ComboBox
      fieldStyles={{ width: '0 200px 100%' }}
      label="Trigger on Input (default)"
      // oxlint-disable-next-line cube-ui-kit/no-redundant-default-prop -- labelled "Trigger on Input (default)" - the trigger is what it demonstrates
      popoverTrigger="input"
    >
      <ComboBox.Item key="apple">Apple</ComboBox.Item>
      <ComboBox.Item key="banana">Banana</ComboBox.Item>
      <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
    </ComboBox>
    <ComboBox
      fieldStyles={{ width: '0 200px 100%' }}
      label="Trigger on Focus"
      popoverTrigger="focus"
    >
      <ComboBox.Item key="apple">Apple</ComboBox.Item>
      <ComboBox.Item key="banana">Banana</ComboBox.Item>
      <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
    </ComboBox>
    <ComboBox
      fieldStyles={{ width: '0 200px 100%' }}
      label="Manual Trigger"
      popoverTrigger="manual"
    >
      <ComboBox.Item key="apple">Apple</ComboBox.Item>
      <ComboBox.Item key="banana">Banana</ComboBox.Item>
      <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
    </ComboBox>
  </Flex>
);

export const Sizes = () => (
  <Flex flow="column" gap="2x">
    <ComboBox
      fieldStyles={{ width: '0 200px 100%' }}
      label="Small"
      size="small"
      placeholder="Small size"
    >
      <ComboBox.Item key="apple">Apple</ComboBox.Item>
      <ComboBox.Item key="banana">Banana</ComboBox.Item>
      <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
    </ComboBox>
    <ComboBox
      fieldStyles={{ width: '0 200px 100%' }}
      label="Medium (default)"
      // oxlint-disable-next-line cube-ui-kit/no-redundant-default-prop -- labelled "Medium (default)" - the size is what it demonstrates
      size="medium"
      placeholder="Medium size"
    >
      <ComboBox.Item key="apple">Apple</ComboBox.Item>
      <ComboBox.Item key="banana">Banana</ComboBox.Item>
      <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
    </ComboBox>
    <ComboBox
      fieldStyles={{ width: '0 200px 100%' }}
      label="Large"
      size="large"
      placeholder="Large size"
    >
      <ComboBox.Item key="apple">Apple</ComboBox.Item>
      <ComboBox.Item key="banana">Banana</ComboBox.Item>
      <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
    </ComboBox>
  </Flex>
);

export const WithItemsArray = () => {
  interface Fruit {
    key: string;
    label: string;
  }

  const fruits: Fruit[] = [
    { key: 'apple', label: 'Apple' },
    { key: 'banana', label: 'Banana' },
    { key: 'cherry', label: 'Cherry' },
    { key: 'date', label: 'Date' },
    { key: 'elderberry', label: 'Elderberry' },
  ];

  return (
    <ComboBox<Fruit>
      fieldStyles={{ width: '0 200px 100%' }}
      label="Fruit"
      placeholder="Select a fruit..."
      items={fruits}
    >
      {(item) => <ComboBox.Item key={item.key}>{item.label}</ComboBox.Item>}
    </ComboBox>
  );
};
// Same closed field as `Default` — the difference is which API builds the list.
WithItemsArray.parameters = NO_SNAPSHOT;

export const SortSelectedToTop = () => {
  interface Fruit {
    key: string;
    label: string;
  }

  const fruits: Fruit[] = [
    { key: 'apple', label: 'Apple' },
    { key: 'banana', label: 'Banana' },
    { key: 'cherry', label: 'Cherry' },
    { key: 'date', label: 'Date' },
    { key: 'elderberry', label: 'Elderberry' },
    { key: 'fig', label: 'Fig' },
    { key: 'grape', label: 'Grape' },
  ];

  return (
    <Flex flow="column" gap="2x">
      <ComboBox<Fruit>
        fieldStyles={{ width: '0 200px 100%' }}
        label="With sorting (default)"
        placeholder="Select a fruit..."
        defaultSelectedKey="grape"
        items={fruits}
      >
        {(item) => <ComboBox.Item key={item.key}>{item.label}</ComboBox.Item>}
      </ComboBox>
      <ComboBox<Fruit>
        fieldStyles={{ width: '0 200px 100%' }}
        label="Without sorting"
        placeholder="Select a fruit..."
        defaultSelectedKey="grape"
        sortSelectedToTop={false}
        items={fruits}
      >
        {(item) => <ComboBox.Item key={item.key}>{item.label}</ComboBox.Item>}
      </ComboBox>
      <Paragraph preset="t4" color="#dark-03" margin="1x 0 0 0">
        Open both dropdowns. The first one shows "Grape" at the top (default
        behavior with items prop). The second one keeps the original order.
      </Paragraph>
    </Flex>
  );
};

export const WithCustomFilter = () => (
  <ComboBox
    fieldStyles={{ width: '0 200px 100%' }}
    label="Fruit (starts with filter)"
    placeholder="Type to filter..."
    filter={(textValue: string, inputValue: string) => {
      return textValue.toLowerCase().startsWith(inputValue.toLowerCase());
    }}
  >
    <ComboBox.Item key="apple">Apple</ComboBox.Item>
    <ComboBox.Item key="apricot">Apricot</ComboBox.Item>
    <ComboBox.Item key="banana">Banana</ComboBox.Item>
    <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
    <ComboBox.Item key="date">Date</ComboBox.Item>
  </ComboBox>
);

export const NoFilter = () => (
  <ComboBox
    fieldStyles={{ width: '0 200px 100%' }}
    label="Fruit (no filtering)"
    placeholder="Type anything..."
    filter={false}
  >
    <ComboBox.Item key="apple">Apple</ComboBox.Item>
    <ComboBox.Item key="banana">Banana</ComboBox.Item>
    <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
    <ComboBox.Item key="date">Date</ComboBox.Item>
  </ComboBox>
);

export const LongList = () => (
  <ComboBox
    fieldStyles={{ width: '0 200px 100%' }}
    label="Countries"
    placeholder="Select a country..."
  >
    <ComboBox.Item key="us">United States</ComboBox.Item>
    <ComboBox.Item key="uk">United Kingdom</ComboBox.Item>
    <ComboBox.Item key="canada">Canada</ComboBox.Item>
    <ComboBox.Item key="australia">Australia</ComboBox.Item>
    <ComboBox.Item key="germany">Germany</ComboBox.Item>
    <ComboBox.Item key="france">France</ComboBox.Item>
    <ComboBox.Item key="spain">Spain</ComboBox.Item>
    <ComboBox.Item key="italy">Italy</ComboBox.Item>
    <ComboBox.Item key="japan">Japan</ComboBox.Item>
    <ComboBox.Item key="china">China</ComboBox.Item>
    <ComboBox.Item key="india">India</ComboBox.Item>
    <ComboBox.Item key="brazil">Brazil</ComboBox.Item>
    <ComboBox.Item key="mexico">Mexico</ComboBox.Item>
    <ComboBox.Item key="argentina">Argentina</ComboBox.Item>
    <ComboBox.Item key="south-africa">South Africa</ComboBox.Item>
    <ComboBox.Item key="egypt">Egypt</ComboBox.Item>
    <ComboBox.Item key="russia">Russia</ComboBox.Item>
    <ComboBox.Item key="south-korea">South Korea</ComboBox.Item>
    <ComboBox.Item key="thailand">Thailand</ComboBox.Item>
    <ComboBox.Item key="vietnam">Vietnam</ComboBox.Item>
  </ComboBox>
);

export const Required = () => (
  <ComboBox
    fieldStyles={{ width: '0 200px 100%' }}
    isRequired
    label="Fruit"
    placeholder="Select a fruit..."
    necessityIndicator="label"
  >
    <ComboBox.Item key="apple">Apple</ComboBox.Item>
    <ComboBox.Item key="banana">Banana</ComboBox.Item>
    <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
  </ComboBox>
);

export const WithDescription = () => (
  <ComboBox
    fieldStyles={{ width: '0 200px 100%' }}
    label="Fruit"
    placeholder="Select a fruit..."
    description="Choose your favorite fruit from the list"
  >
    <ComboBox.Item key="apple">Apple</ComboBox.Item>
    <ComboBox.Item key="banana">Banana</ComboBox.Item>
    <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
  </ComboBox>
);

// chromatic-overlay-reviewed: the absent trigger button is the subject
export const HiddenTrigger = () => (
  <ComboBox
    fieldStyles={{ width: '0 200px 100%' }}
    hideTrigger
    label="Fruit (no trigger button)"
    placeholder="Type to search..."
  >
    <ComboBox.Item key="apple">Apple</ComboBox.Item>
    <ComboBox.Item key="banana">Banana</ComboBox.Item>
    <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
  </ComboBox>
);

export const IndependentControls = () => {
  const [inputValue, setInputValue] = useState('');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  return (
    <Flow gap="2x">
      <ComboBox
        fieldStyles={{ width: '0 200px 100%' }}
        label="Fruit"
        placeholder="Type to filter..."
        inputValue={inputValue}
        selectedKey={selectedKey}
        onInputChange={setInputValue}
        onSelectionChange={setSelectedKey}
      >
        <ComboBox.Item key="apple">Apple</ComboBox.Item>
        <ComboBox.Item key="banana">Banana</ComboBox.Item>
        <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
        <ComboBox.Item key="date">Date</ComboBox.Item>
        <ComboBox.Item key="elderberry">Elderberry</ComboBox.Item>
      </ComboBox>
      <Space flow="column">
        <Text>
          Input value: <Text.Strong>{inputValue || 'empty'}</Text.Strong>
        </Text>
        <Text>
          Selected key: <Text.Strong>{selectedKey || 'none'}</Text.Strong>
        </Text>
        <Paragraph preset="t4" color="#dark-03" margin="1x 0 0 0">
          inputValue and selectedKey are independent. Typing updates input and
          clears selection. Selecting from list updates both.
        </Paragraph>
      </Space>
    </Flow>
  );
};

export const AllowsCustomValueNoCommitOnBlur = () => {
  const [inputValue, setInputValue] = useState('');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  return (
    <Flow gap="2x">
      <ComboBox
        fieldStyles={{ width: '0 200px 100%' }}
        allowsCustomValue
        shouldCommitOnBlur={false}
        label="Tags (Enter only)"
        placeholder="Type or select..."
        inputValue={inputValue}
        selectedKey={selectedKey}
        onInputChange={setInputValue}
        onSelectionChange={(key) => {
          setSelectedKey(key);
          console.log('Selection committed:', key);
        }}
      >
        <ComboBox.Item key="react">React</ComboBox.Item>
        <ComboBox.Item key="vue">Vue</ComboBox.Item>
        <ComboBox.Item key="angular">Angular</ComboBox.Item>
        <ComboBox.Item key="svelte">Svelte</ComboBox.Item>
      </ComboBox>
      <Space flow="column">
        <Text>
          Input value: <Text.Strong>{inputValue || 'none'}</Text.Strong>
        </Text>
        <Text>
          Selected (committed):{' '}
          <Text.Strong>{selectedKey || 'none'}</Text.Strong>
        </Text>
        <Paragraph preset="t4" color="#dark-03" margin="1x 0 0 0">
          With shouldCommitOnBlur=false, custom values only commit on Enter key.
          Leaving the input discards the uncommitted text.
        </Paragraph>
      </Space>
    </Flow>
  );
};

export const ShowAllOnNoResults: StoryObj<typeof ComboBox> = {
  render: () => (
    <Flow gap="1x">
      <ComboBox
        fieldStyles={{ width: '0 200px 100%' }}
        label="Search Fruits"
        placeholder="Type 'xyz' to see behavior..."
      >
        <ComboBox.Item key="apple">Apple</ComboBox.Item>
        <ComboBox.Item key="banana">Banana</ComboBox.Item>
        <ComboBox.Item key="cherry">Cherry</ComboBox.Item>
        <ComboBox.Item key="date">Date</ComboBox.Item>
        <ComboBox.Item key="elderberry">Elderberry</ComboBox.Item>
      </ComboBox>
      <Paragraph preset="t4" color="#dark-03" margin="1x 0 0 0">
        Type text that matches no items (e.g., "xyz"), then click the dropdown
        arrow or press Down/Up to see all options.
      </Paragraph>
    </Flow>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');

    // Type text that yields no results
    await userEvent.type(input, 'xyz', { delay: 100 });

    // Wait a moment
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Click the trigger to show all items
    const trigger = canvas.getByTestId('ComboBoxTrigger');
    await userEvent.click(trigger);
  },
};

export const VirtualizedList = () => {
  const [selected, setSelected] = useState<string | null>(null);

  interface Item {
    key: string;
    name: string;
  }

  // Generate a large list of items with varying content to test virtualization
  const items: Item[] = Array.from({ length: 1000 }, (_, i) => ({
    key: `item-${i}`,
    name: `Item ${i + 1}${i % 7 === 0 ? ' - This is a longer item name to test dynamic sizing' : ''}`,
  }));

  return (
    <Flow gap="2x">
      <Paragraph preset="t4" color="#dark-03">
        Large list with {items.length} items. Virtualization is automatically
        enabled in the ListBox. Type to filter or scroll through the dropdown to
        test performance.
      </Paragraph>
      <ComboBox<Item>
        fieldStyles={{ width: '0 200px 100%' }}
        label="Virtualized List"
        placeholder="Search from 1000 items..."
        items={items}
        selectedKey={selected}
        onSelectionChange={setSelected}
      >
        {(item) => <ComboBox.Item key={item.key}>{item.name}</ComboBox.Item>}
      </ComboBox>
      <Text>
        Selected: <Text.Strong>{selected || 'None'}</Text.Strong>
      </Text>
    </Flow>
  );
};
