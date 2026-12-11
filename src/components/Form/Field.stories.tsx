import { StoryFn } from '@storybook/react-vite';

import { baseProps } from '../../stories/lists/base-props';
import { Block } from '../Block/Block';
import { CopySnippet } from '../CopySnippet/CopySnippet';

import { CubeFieldProps, Field } from './Field';

export default {
  title: 'Forms/Field',
  component: Field,
  parameters: {
    docs: {
      description: {
        component:
          'A label, description and messages around content that is not an input: a value, a snippet, a group of controls. An input takes its label, description and messages itself.',
      },
    },
    controls: {
      exclude: baseProps,
    },
  },
  argTypes: {
    /* Content */
    label: {
      control: { type: 'text' },
      description: 'Field label text',
    },
    description: {
      control: { type: 'text' },
      description: 'Field description text',
    },
    extra: {
      control: { type: 'text' },
      description: 'Additional content at the end of the label row',
    },
    labelTooltip: {
      control: { type: 'text' },
      description: 'Info badge content next to the field label',
    },
    errorMessage: {
      control: { type: 'text' },
      description: 'Error message',
    },
    message: {
      control: { type: 'text' },
      description: 'Message below the content',
    },

    /* Presentation */
    labelPosition: {
      options: ['top', 'side', 'split'],
      control: { type: 'radio' },
      description: 'Position of the field label',
      table: {
        defaultValue: { summary: 'top' },
      },
    },
    necessityIndicator: {
      options: ['icon', 'label'],
      control: { type: 'radio' },
      description: 'Type of necessity indicator',
    },
    /* State */
    isRequired: {
      control: { type: 'boolean' },
      description:
        'Whether the field is required. Marks the label, unlike a bare `required` rule',
      table: {
        defaultValue: { summary: false },
      },
    },
    isOptional: {
      control: { type: 'boolean' },
      description: 'Marks the label with an `(optional)` note',
      table: {
        defaultValue: { summary: false },
      },
    },
    isDisabled: {
      control: { type: 'boolean' },
      description: "Whether the field is disabled. Defaults to the form's",
    },
    requiredMark: {
      control: { type: 'boolean' },
      description: 'Whether `isRequired` shows its mark',
      table: {
        defaultValue: { summary: "the form's, else true" },
      },
    },
    isHidden: {
      control: { type: 'boolean' },
      description: 'Whether the field is hidden',
      table: {
        defaultValue: { summary: false },
      },
    },
    isInvalid: {
      control: { type: 'boolean' },
      description:
        "Whether the field shows the invalid state. Takes precedence over isValid. Defaults to the form's",
    },
    isValid: {
      control: { type: 'boolean' },
      description:
        "Whether the field shows the valid state. Defaults to the form's",
    },
    validationState: {
      control: { type: 'radio' },
      options: [undefined, 'valid', 'invalid'],
      description: 'Deprecated. Use isInvalid / isValid instead',
    },

    /* Styling */
    styles: {
      control: { type: null },
      description: 'Style map for the field wrapper',
    },
    labelStyles: {
      control: { type: null },
      description: 'Style map for the field label',
    },
    labelProps: {
      control: { type: null },
      description: 'Additional props for the label element',
    },
    labelSuffix: {
      control: { type: null },
      description: 'Content to display after the label',
    },

    /* Advanced */
    id: {
      control: { type: 'text' },
      description: 'Id of the element the label points at',
    },
    children: {
      control: { type: null },
      description: 'The content the label describes. Not an input',
    },
  },
};

const Template: StoryFn<CubeFieldProps> = (args) => <Field {...args} />;

export const Default = Template.bind({});
Default.args = {
  label: 'Install command',
  description: 'Run it in your project folder',
  children: <CopySnippet code="npm install @cube-dev/ui-kit" prefix="$ " />,
};

export const ReadOnlyContent = Template.bind({});
ReadOnlyContent.args = {
  label: 'Status',
  description: 'Current system status',
  isValid: true,
  children: (
    <Block padding="2x" border="#purple-text.10" radius="1r">
      System online
    </Block>
  ),
};

export const WithError = Template.bind({});
WithError.args = {
  label: 'Region',
  isRequired: true,
  isInvalid: true,
  errorMessage: 'Pick a region before you deploy',
  children: (
    <Block padding="2x" border="#purple-text.10" radius="1r">
      No region selected
    </Block>
  ),
};
