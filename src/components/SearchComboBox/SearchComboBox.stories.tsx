import { useEffect, useState } from 'react';

import { Provider } from '../../providers/Provider';
import { NO_SNAPSHOT } from '../../stories/chromatic';
import { VALIDATION_ARGS } from '../../stories/form-field-args';
import { baseProps } from '../../stories/lists/base-props';
import { Flow } from '../Flow/Flow';
import { Paragraph } from '../Paragraph/Paragraph';
import { Space } from '../Space/Space';
import { Text } from '../Text/Text';

import { CubeSearchComboBoxProps, SearchComboBox } from './SearchComboBox';

import type { Meta, StoryObj } from '@storybook/react-vite';
import type {
  NavigateLike,
  NavigationAdapter,
} from '../../providers/navigation.types';

const meta = {
  title: 'Forms/SearchComboBox',
  component: SearchComboBox,
  subcomponents: {
    Item: SearchComboBox.Item,
    Section: SearchComboBox.Section,
  },
  args: {
    fieldStyles: { width: '0 260px 100%' },
    label: 'Search',
  },
  parameters: { controls: { exclude: baseProps }, layout: 'centered' },
  argTypes: {
    /* Content */
    children: {
      control: { type: null },
      description:
        'SearchComboBox.Item elements that define the available suggestions',
    },
    placeholder: {
      control: { type: 'text' },
      description: 'Placeholder text when the input is empty',
    },
    icon: {
      control: { type: null },
      description:
        'Icon element rendered before the input (defaults to search)',
    },
    emptyLabel: {
      control: { type: 'text' },
      description: 'Label shown when no results are available',
    },
    inputValue: {
      control: { type: 'text' },
      description: 'The current input value in controlled mode',
    },
    defaultInputValue: {
      control: { type: 'text' },
      description: 'The default input value in uncontrolled mode',
    },
    label: {
      control: { type: 'text' },
      description: 'Label text for the search combobox',
    },
    description: {
      control: { type: 'text' },
      description: 'Description text displayed below the input',
    },
    message: {
      control: { type: 'text' },
      description: 'Message text displayed below the input',
    },

    /* Behavior */
    popoverTrigger: {
      options: ['focus', 'input', 'manual'],
      control: { type: 'radio' },
      description: 'How the popover is triggered',
      table: { defaultValue: { summary: 'input' } },
    },
    filter: {
      control: { type: null },
      description:
        'Custom filter function or false to disable filtering (external/server-side filtering)',
    },
    isClearable: {
      control: { type: 'boolean' },
      description: 'Whether the input is clearable via clear button or Escape',
      table: { defaultValue: { summary: true } },
    },
    hideTrigger: {
      control: { type: 'boolean' },
      description: 'Whether the dropdown trigger button is hidden',
      table: { defaultValue: { summary: true } },
    },
    isLoading: {
      control: { type: 'boolean' },
      description: 'Whether items are being loaded (e.g. from a server)',
      table: { defaultValue: { summary: false } },
    },
    loadingDelay: {
      control: { type: 'number' },
      description: 'Delay in ms before the loading indicator is shown',
      table: { defaultValue: { summary: '1000' } },
    },

    /* Presentation */
    size: {
      options: ['small', 'medium', 'large'],
      control: { type: 'radio' },
      description: 'SearchComboBox size',
      table: { defaultValue: { summary: 'medium' } },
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
      table: { defaultValue: { summary: false } },
    },
    isReadOnly: {
      control: { type: 'boolean' },
      description: 'Whether the input is read-only',
      table: { defaultValue: { summary: false } },
    },
    ...VALIDATION_ARGS,
    autoFocus: {
      control: { type: 'boolean' },
      description: 'Whether the input receives focus on render',
      table: { defaultValue: { summary: false } },
    },

    /* Events */
    onSelect: {
      action: 'select',
      description: 'Callback fired when a suggestion is picked',
      control: { type: null },
    },
    onSubmit: {
      action: 'submit',
      description:
        'Callback fired when Enter is pressed without an available option',
      control: { type: null },
    },
    onInputChange: {
      action: 'input-change',
      description: 'Callback fired when the input text changes',
      control: { type: null },
    },
    onClear: {
      action: 'clear',
      description: 'Callback fired when the input is cleared',
      control: { type: null },
    },
    onOpenChange: {
      action: 'open-change',
      description: 'Callback fired when the popover opens or closes',
      control: { type: null },
    },
    onKeyDown: {
      action: 'key-down',
      description:
        'Callback fired when a key is pressed on the input, before the built-in key handling. Call `e.preventDefault()` to skip that handling for the key',
      control: { type: null },
    },
  },
} satisfies Meta<typeof SearchComboBox>;

export default meta;

type Story = StoryObj<typeof SearchComboBox>;

const fruits = [
  'Apple',
  'Apricot',
  'Banana',
  'Cherry',
  'Date',
  'Elderberry',
  'Fig',
  'Grape',
];

export const Default: Story = {
  render: (args: CubeSearchComboBoxProps<object>) => (
    <SearchComboBox placeholder="Search a fruit..." {...args}>
      {fruits.map((fruit) => (
        <SearchComboBox.Item key={fruit.toLowerCase()}>
          {fruit}
        </SearchComboBox.Item>
      ))}
    </SearchComboBox>
  ),
};

export const ClearsOnSelect = () => {
  const [log, setLog] = useState<string[]>([]);

  return (
    <Flow gap="2x">
      <SearchComboBox
        fieldStyles={{ width: '0 260px 100%' }}
        label="Add a fruit"
        placeholder="Search a fruit..."
        onSelect={(key, textValue) =>
          setLog((prev) => [...prev, `${textValue} (${key})`])
        }
      >
        {fruits.map((fruit) => (
          <SearchComboBox.Item key={fruit.toLowerCase()}>
            {fruit}
          </SearchComboBox.Item>
        ))}
      </SearchComboBox>
      <Text>
        Picked:{' '}
        <Text.Strong>{log.length ? log.join(', ') : 'nothing yet'}</Text.Strong>
      </Text>
      <Paragraph preset="t4" color="#dark-03">
        Selecting an option fires onSelect and clears the input so you can
        search again immediately.
      </Paragraph>
    </Flow>
  );
};

export const WithSubmit = () => {
  const [submitted, setSubmitted] = useState<string[]>([]);

  return (
    <Flow gap="2x">
      <SearchComboBox
        fieldStyles={{ width: '0 260px 100%' }}
        label="Search or add a tag"
        placeholder="Type and press Enter..."
        onSubmit={(value) => setSubmitted((prev) => [...prev, value])}
      >
        {fruits.map((fruit) => (
          <SearchComboBox.Item key={fruit.toLowerCase()}>
            {fruit}
          </SearchComboBox.Item>
        ))}
      </SearchComboBox>
      <Text>
        Submitted:{' '}
        <Text.Strong>
          {submitted.length ? submitted.join(', ') : 'nothing yet'}
        </Text.Strong>
      </Text>
      <Paragraph preset="t4" color="#dark-03">
        With onSubmit, typing a value that matches nothing and pressing Enter
        submits the raw text.
      </Paragraph>
    </Flow>
  );
};

const workbooks = [
  { key: 'sales', name: 'Sales overview' },
  { key: 'marketing', name: 'Marketing funnel' },
  { key: 'finance', name: 'Finance forecast' },
];

export const NavigationItems = () => {
  const [log, setLog] = useState<string[]>([]);
  const navigate = ((to: unknown) =>
    setLog((prev) => [...prev, `navigate ${String(to)}`])) as NavigateLike;
  // Stands in for the app's router, so picking a workbook keeps the frame on
  // this story.
  const navigation: NavigationAdapter = {
    useHref: (to) => (typeof to === 'string' ? to : (to.pathname ?? '')),
    useNavigate: () => navigate,
  };

  return (
    <Provider navigation={navigation}>
      <Flow gap="2x">
        <SearchComboBox
          fieldStyles={{ width: '0 260px 100%' }}
          label="Quick find"
          placeholder="Search workbooks..."
          onSelect={(key) => setLog((prev) => [...prev, `onSelect ${key}`])}
        >
          {workbooks.map((workbook) => (
            <SearchComboBox.Item
              key={workbook.key}
              to={`/workbooks/${workbook.key}`}
            >
              {workbook.name}
            </SearchComboBox.Item>
          ))}
          <SearchComboBox.Item key="docs" to="!https://cube.dev/docs">
            Documentation
          </SearchComboBox.Item>
        </SearchComboBox>
        <Text>
          Log:{' '}
          <Text.Strong>
            {log.length ? log.join(', ') : 'nothing yet'}
          </Text.Strong>
        </Text>
        <Paragraph preset="t4" color="#dark-03">
          A click or Enter routes through the app's navigation, then fires
          onSelect. Cmd/Ctrl-click, a middle click or Cmd/Ctrl+Enter opens the
          link in a new tab instead, and the search stays.
        </Paragraph>
      </Flow>
    </Provider>
  );
};

// At rest it paints the field `Default` paints, and a suggestion that leads
// somewhere looks like any other: the story is about what picking one does.
NavigationItems.parameters = NO_SNAPSHOT;

export const CustomEmptyLabel: Story = {
  render: () => (
    <SearchComboBox
      fieldStyles={{ width: '0 260px 100%' }}
      label="Search a fruit"
      placeholder="Try typing 'xyz'..."
      emptyLabel="No fruit matches your search"
    >
      {fruits.map((fruit) => (
        <SearchComboBox.Item key={fruit.toLowerCase()}>
          {fruit}
        </SearchComboBox.Item>
      ))}
    </SearchComboBox>
  ),
};

// chromatic-overlay-reviewed: the trigger button itself is the subject — `Default` hides it
export const WithTrigger: Story = {
  render: () => (
    <SearchComboBox
      fieldStyles={{ width: '0 260px 100%' }}
      hideTrigger={false}
      label="Search a fruit"
      placeholder="Search or browse..."
    >
      {fruits.map((fruit) => (
        <SearchComboBox.Item key={fruit.toLowerCase()}>
          {fruit}
        </SearchComboBox.Item>
      ))}
    </SearchComboBox>
  ),
};

const ALL_COUNTRIES = [
  'Argentina',
  'Australia',
  'Brazil',
  'Canada',
  'China',
  'Egypt',
  'France',
  'Germany',
  'India',
  'Italy',
  'Japan',
  'Mexico',
  'Spain',
  'United Kingdom',
  'United States',
];

export const ServerSideFiltering = () => {
  const [value, setValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<string[]>([]);

  // Simulated debounced server fetch.
  useEffect(() => {
    if (!value.trim()) {
      setResults([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const handle = setTimeout(() => {
      setResults(
        ALL_COUNTRIES.filter((c) =>
          c.toLowerCase().includes(value.toLowerCase()),
        ),
      );
      setIsLoading(false);
    }, 600);

    return () => clearTimeout(handle);
  }, [value]);

  return (
    <Flow gap="2x">
      <SearchComboBox
        fieldStyles={{ width: '0 260px 100%' }}
        filter={false}
        label="Country"
        placeholder="Search countries..."
        inputValue={value}
        isLoading={isLoading}
        items={results.map((name) => ({ key: name, name }))}
        emptyLabel={
          !value.trim()
            ? 'Type to search'
            : isLoading
              ? 'Searching…'
              : 'No countries found'
        }
        onInputChange={setValue}
        onSelect={(key) => console.log('selected', key)}
      >
        {(item: { key: string; name: string }) => (
          <SearchComboBox.Item key={item.key}>{item.name}</SearchComboBox.Item>
        )}
      </SearchComboBox>
      <Space flow="column">
        <Paragraph preset="t4" color="#dark-03">
          Items are provided by the parent based on the query with `filter=
          {'{false}'}`. The loading indicator only appears if the fetch takes
          longer than `loadingDelay` (1s by default). A list on screen stays
          while the next search runs, so type &quot;zz&quot; and keep typing: it
          says &quot;Searching…&quot;, then &quot;No countries found&quot;.
        </Paragraph>
      </Space>
    </Flow>
  );
};

export const Sizes = () => (
  <Flow gap="2x">
    {(['small', 'medium', 'large'] as const).map((size) => (
      <SearchComboBox
        fieldStyles={{ width: '0 260px 100%' }}
        key={size}
        size={size}
        label={size}
        placeholder={`${size} size`}
      >
        {fruits.map((fruit) => (
          <SearchComboBox.Item key={fruit.toLowerCase()}>
            {fruit}
          </SearchComboBox.Item>
        ))}
      </SearchComboBox>
    ))}
  </Flow>
);

export const Validation: Story = {
  render: () => (
    <Flow gap="2x">
      <SearchComboBox
        fieldStyles={{ width: '0 260px 100%' }}
        isValid
        label="Valid"
        defaultInputValue="Apple"
        message="Good choice!"
      >
        {fruits.map((fruit) => (
          <SearchComboBox.Item key={fruit.toLowerCase()}>
            {fruit}
          </SearchComboBox.Item>
        ))}
      </SearchComboBox>
      <SearchComboBox
        fieldStyles={{ width: '0 260px 100%' }}
        isInvalid
        label="Invalid"
        placeholder="Search"
        message="This fruit is not available"
      >
        {fruits.map((fruit) => (
          <SearchComboBox.Item key={fruit.toLowerCase()}>
            {fruit}
          </SearchComboBox.Item>
        ))}
      </SearchComboBox>
    </Flow>
  ),
};

export const Disabled: Story = {
  render: () => (
    <SearchComboBox
      fieldStyles={{ width: '0 260px 100%' }}
      isDisabled
      label="Search"
      placeholder="Disabled"
    >
      {fruits.map((fruit) => (
        <SearchComboBox.Item key={fruit.toLowerCase()}>
          {fruit}
        </SearchComboBox.Item>
      ))}
    </SearchComboBox>
  ),
};
