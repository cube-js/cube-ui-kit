import { CalendarDate } from '@internationalized/date';
import { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';

import { baseProps } from '../../stories/lists/base-props';
import { Checkbox } from '../Checkbox/Checkbox';
import { ColorPicker } from '../ColorPicker/ColorPicker';
import { ComboBox } from '../ComboBox/ComboBox';
import { MonthPicker } from '../DatePicker/MonthPicker';
import { FileInput } from '../FileInput/FileInput';
import { FilterListBox } from '../FilterListBox/FilterListBox';
import { FilterPicker } from '../FilterPicker/FilterPicker';
import { Input } from '../Input/Input';
import { ListBox } from '../ListBox/ListBox';
import { Picker } from '../Picker/Picker';
import { Radio } from '../RadioGroup/Radio';
import { RadioGroup } from '../RadioGroup/RadioGroup';
import { Select } from '../Select/Select';
import { RangeSlider } from '../Slider/RangeSlider';
import { Slider } from '../Slider/Slider';
import { Space } from '../Space/Space';
import { Switch } from '../Switch/Switch';
import { TextInput } from '../TextInput/TextInput';

import { ResetButton } from './ResetButton';
import { SubmitButton } from './SubmitButton';
import { SubmitError } from './SubmitError';

import { Form } from './index';

import type { CubeFormProps } from './Form';

const meta: Meta<typeof Form> = {
  title: 'Forms/Form',
  component: Form,
  parameters: {
    controls: { exclude: baseProps },
  },
  argTypes: {
    /* Layout */
    orientation: {
      control: { type: 'radio' },
      options: ['vertical', 'horizontal'],
      description: 'Form layout orientation',
      table: {
        defaultValue: { summary: 'vertical' },
      },
    },
    labelPosition: {
      control: { type: 'radio' },
      options: ['top', 'side', 'split'],
      description: 'Where to place labels relative to inputs',
      table: {
        defaultValue: { summary: 'top' },
      },
    },
    labelWidth: {
      control: { type: 'text' },
      description: 'Width of label area for side-positioned labels',
    },

    /* Form State */
    name: {
      control: { type: 'text' },
      description: 'Form name attribute',
    },
    form: {
      control: { type: null },
      description:
        'Required. The controller from Form.useController(), which also takes the defaults',
    },

    /* Field Defaults */
    requiredMark: {
      control: { type: 'boolean' },
      description: 'Whether to show required field indicators',
      table: {
        defaultValue: { summary: true },
      },
    },
    necessityIndicator: {
      control: { type: 'radio' },
      options: ['icon', 'label'],
      description: 'Type of necessity indicator',
      table: {
        defaultValue: { summary: 'icon' },
      },
    },
    isDisabled: {
      control: { type: 'boolean' },
      description:
        'Disables every field in the form, plus Form.Submit and Form.Reset. Other buttons do not inherit it',
    },
    isReadOnly: {
      control: { type: 'boolean' },
      description: 'Whether fields are read-only by default',
      table: {
        defaultValue: { summary: false },
      },
    },
    isInvalid: {
      control: { type: 'boolean' },
      description:
        'Whether the input should display its invalid visual styling. Takes precedence over isValid',
      table: {
        defaultValue: { summary: false },
      },
    },
    isValid: {
      control: { type: 'boolean' },
      description: 'Whether the input should display its valid visual styling',
      table: {
        defaultValue: { summary: false },
      },
    },
    validationState: {
      control: { type: 'radio' },
      options: [undefined, 'valid', 'invalid'],
      description: 'Deprecated. Use isInvalid / isValid instead',
    },
    validateTrigger: {
      control: { type: 'radio' },
      options: ['onBlur', 'onChange', 'onSubmit'],
      description: 'When to trigger validation',
      table: {
        defaultValue: { summary: 'onBlur' },
      },
    },
    showValid: {
      control: { type: 'boolean' },
      description: 'Whether to show valid state indicators',
      table: {
        defaultValue: { summary: false },
      },
    },

    /* HTML Form Properties */
    action: {
      control: { type: 'text' },
      description: 'Form action URL (for server submission)',
    },
    autoComplete: {
      control: { type: 'text' },
      description: 'Browser autocomplete behavior',
    },
    encType: {
      control: { type: 'text' },
      description: 'Form encoding type',
    },
    method: {
      control: { type: 'radio' },
      options: ['get', 'post'],
      description: 'HTTP method for form submission',
    },
    target: {
      control: { type: 'text' },
      description: 'Target for form submission',
    },

    /* Events */
    onSubmit: {
      action: 'submit',
      description: 'Triggered on successful form submission',
      control: { type: null },
    },
    onSubmitFailed: {
      action: 'submitFailed',
      description: 'Triggered when form submission fails',
      control: { type: null },
    },
    onValuesChange: {
      action: 'valuesChange',
      description: 'Triggered when any field value changes',
      control: { type: null },
    },

    labelStyles: {
      control: { type: null },
      description: 'Styles applied to field labels',
      table: {
        type: { summary: 'Styles' },
      },
    },
  },
};

export default meta;
type Story = StoryObj<
  Omit<CubeFormProps<{ email: string; password: string }>, 'form'>
>;

export const Default: Story = {
  render: function Default(args) {
    const form = Form.useController({
      defaultValues: { email: '', password: '' },
    });
    return (
      <Form
        {...args}
        form={form}
        onSubmit={(data) => {
          console.log('Form submitted:', data);
          return new Promise((resolve) => {
            setTimeout(resolve, 1000);
          });
        }}
      >
        <Input.Text
          name="email"
          label="Email"
          type="email"
          placeholder="Enter your email"
          rules={[
            {
              required: true,
              message: 'Email is required',
            },
            {
              type: 'email',
              message: 'Please enter a valid email address',
            },
          ]}
        />

        <Input.Password
          name="password"
          label="Password"
          placeholder="Enter your password"
          rules={[
            {
              required: true,
              message: 'Password is required',
            },
            {
              min: 6,
              message: 'Password must be at least 6 characters',
            },
          ]}
        />

        <SubmitError />

        <Space>
          <SubmitButton>Sign In</SubmitButton>
          <ResetButton>Reset</ResetButton>
        </Space>
      </Form>
    );
  },
  args: {
    orientation: 'vertical',
    labelPosition: 'top',
  },
};

/**
 * The four states of the necessity indicator side by side. The marker is opt-in:
 * a `required` rule validates and sets `aria-required` without touching the
 * label, and `isOptional` is a note that changes no behaviour at all.
 */
export const NecessityIndicators: Story = {
  render: function NecessityIndicators(args) {
    const form = Form.useController({
      defaultValues: { email: '', password: '' },
    });
    return (
      <Form {...args} form={form}>
        <Input.Text
          name="ruleOnly"
          label="Email"
          description="Required by a rule — validated and announced, but not marked"
          rules={[{ required: true }]}
        />

        <Input.Text
          name="required"
          label="Email"
          description="isRequired — adds the rule and marks the label"
          isRequired
        />

        <Input.Text
          name="requiredLabel"
          label="Email"
          description='The same, with necessityIndicator="label"'
          isRequired
          necessityIndicator="label"
        />

        <Input.Text
          name="optional"
          label="Nickname"
          description="isOptional — a note, never a rule"
          isOptional
        />
      </Form>
    );
  },
  args: {
    orientation: 'vertical',
    labelPosition: 'top',
  },
};

export const Horizontal: Story = {
  render: function Horizontal(args) {
    const form = Form.useController({
      defaultValues: { email: '', password: '' },
    });
    return (
      <Form
        {...args}
        form={form}
        orientation="horizontal"
        labelPosition="side"
        requiredMark={false}
        onSubmit={(data) => {
          console.log('Form submitted:', data);
          return new Promise((resolve) => {
            setTimeout(resolve, 1000);
          });
        }}
      >
        <Input.Text
          name="email"
          label="Email"
          type="email"
          size="small"
          placeholder="Enter your email"
          rules={[
            {
              required: true,
              message: 'Email is required',
            },
            {
              type: 'email',
              message: 'Please enter a valid email address',
            },
          ]}
        />

        <Input.Password
          name="password"
          label="Password"
          size="small"
          placeholder="Enter your password"
          rules={[
            {
              required: true,
              message: 'Password is required',
            },
          ]}
        />

        <SubmitButton size="small">Sign In</SubmitButton>
      </Form>
    );
  },
  args: {
    orientation: 'horizontal',
    labelPosition: 'side',
  },
};

const NARROW_ROW_DEFAULTS = {
  name: 'Revenue analytics workspace',
  scope: 'org',
  memory: true,
  summary: false,
};

function NarrowRowFields({
  labelPosition,
}: {
  labelPosition: 'side' | 'split';
}) {
  const form = Form.useController({ defaultValues: NARROW_ROW_DEFAULTS });

  return (
    <Form form={form} labelPosition={labelPosition} width="45x">
      <TextInput
        name="name"
        label="Display name of the agent space"
        description="Shown in the sidebar and in every shared link."
      />
      <Select
        name="scope"
        label="Scope"
        description="Who can see and use this agent space."
      >
        <Select.Item key="org">Whole organization</Select.Item>
        <Select.Item key="me">Only me</Select.Item>
      </Select>
      <Switch
        name="memory"
        label="Remember conversations"
        description="Agents recall earlier chats with the same user."
      />
      <Checkbox name="summary" label="Send a weekly summary" />
    </Form>
  );
}

export const NarrowRows: Story = {
  render: function NarrowRows() {
    return (
      <Space flow="row wrap" gap="6x" placeItems="start">
        <NarrowRowFields labelPosition="split" />
        <NarrowRowFields labelPosition="side" />
      </Space>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Split (left) and side (right) labels in a phone-wide column. A control moves under its label and takes the row: beside a split label when the row cannot hold a 20x label column and the control at its natural width, so a switch and a checkbox stay at the end; beside a side label when its column would be narrower than 25x.',
      },
    },
  },
};

export const WithValidationError: Story = {
  render: function WithValidationError(args) {
    const form = Form.useController({
      defaultValues: { email: '', password: '' },
    });
    return (
      <Form
        {...args}
        form={form}
        requiredMark={false}
        onSubmit={(data) => {
          console.log('Form submitted:', data);
          // Simulate server error
          return Promise.reject('Invalid credentials. Please try again.');
        }}
      >
        <Input.Text
          name="email"
          label="Email"
          type="email"
          placeholder="Enter your email"
          rules={[
            {
              required: true,
              message: 'Email is required',
            },
            {
              type: 'email',
              message: 'Please enter a valid email address',
            },
          ]}
        />

        <Input.Password
          name="password"
          label="Password"
          placeholder="Enter your password"
          rules={[
            {
              required: true,
              message: 'Password is required',
            },
          ]}
        />

        <SubmitError />

        <Space>
          <SubmitButton>Sign In</SubmitButton>
          <ResetButton>Reset</ResetButton>
        </Space>
      </Form>
    );
  },
  args: {
    orientation: 'vertical',
    labelPosition: 'top',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(
      canvas.getByRole('textbox', { name: 'Email' }),
      'user@example.com',
    );
    await userEvent.type(
      canvas.getByLabelText('Password', { selector: 'input' }),
      'password',
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Sign In' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'Invalid credentials',
    );
  },
};

export const WithDefaultValues: Story = {
  render: function WithDefaultValues(args) {
    const form = Form.useController({
      defaultValues: { email: 'user@example.com', password: '' },
    });
    return (
      <Form
        {...args}
        form={form}
        requiredMark={false}
        onSubmit={(data) => {
          console.log('Form submitted:', data);
          return new Promise((resolve) => {
            setTimeout(resolve, 1000);
          });
        }}
      >
        <Input.Text
          name="email"
          label="Email"
          type="email"
          placeholder="Enter your email"
          rules={[
            {
              required: true,
              message: 'Email is required',
            },
            {
              type: 'email',
              message: 'Please enter a valid email address',
            },
          ]}
        />

        <Input.Password
          name="password"
          label="Password"
          placeholder="Enter your password"
          rules={[
            {
              required: true,
              message: 'Password is required',
            },
          ]}
        />

        <SubmitError />

        <Space>
          <SubmitButton>Sign In</SubmitButton>
          <ResetButton>Reset</ResetButton>
        </Space>
      </Form>
    );
  },
  args: {
    orientation: 'vertical',
    labelPosition: 'top',
  },
};

/**
 * A read-only form: every field keeps its value at full contrast in a recessed
 * box, checked controls and sliders show a dark mark instead of the brand
 * color, and nothing takes a hover state. Each field's `readonly` mod comes from
 * the form's `isReadOnly`. A DatePicker is left out: its two-digit segments fail
 * axe's target size. Its own stories carry that in the a11y baseline, and this
 * one has to stay clean.
 */
export const ReadOnly: Story = {
  render: function ReadOnly(args) {
    const form = Form.useController({
      defaultValues: {
        name: 'Ada Lovelace',
        seats: 3,
        region: 'eu',
        role: 'admin',
        team: 'data',
        tags: ['beta', 'internal'],
        accent: '#7a4dbf',
        month: new CalendarDate(2026, 8, 1),
        plan: 'pro',
        newsletter: true,
        alerts: true,
        quota: 40,
        hours: [9, 17],
        days: ['mon', 'tue'],
        owner: 'ada',
        contract: 'contract.pdf',
      },
    });

    return (
      <Form
        form={form}
        isReadOnly={args.isReadOnly}
        labelPosition={args.labelPosition}
      >
        <Input.Text name="name" label="Name" />
        <Input.Number name="seats" label="Seats" />
        <ComboBox name="region" label="Region">
          <ComboBox.Item key="eu">Europe</ComboBox.Item>
          <ComboBox.Item key="us">United States</ComboBox.Item>
        </ComboBox>
        <Select name="role" label="Role">
          <Select.Item key="admin">Admin</Select.Item>
          <Select.Item key="viewer">Viewer</Select.Item>
        </Select>
        <Picker name="team" label="Team">
          <Picker.Item key="data">Data</Picker.Item>
          <Picker.Item key="product">Product</Picker.Item>
        </Picker>
        <FilterPicker name="tags" label="Tags" selectionMode="multiple">
          <FilterPicker.Item key="beta">Beta</FilterPicker.Item>
          <FilterPicker.Item key="internal">Internal</FilterPicker.Item>
        </FilterPicker>
        <ColorPicker name="accent" label="Accent color" />
        <MonthPicker name="month" label="Billing month" />
        <RadioGroup name="plan" label="Plan" orientation="horizontal">
          <Radio value="free">Free</Radio>
          <Radio value="pro">Pro</Radio>
        </RadioGroup>
        <Checkbox name="newsletter">Send the newsletter</Checkbox>
        <Switch name="alerts">Alerts</Switch>
        <Slider name="quota" label="Quota" />
        <RangeSlider name="hours" label="Hours" maxValue={24} />
        <ListBox
          isCheckable
          showSelectAll
          name="days"
          label="Days"
          selectionMode="multiple"
        >
          <ListBox.Item key="mon">Monday</ListBox.Item>
          <ListBox.Item key="tue">Tuesday</ListBox.Item>
          <ListBox.Item key="wed">Wednesday</ListBox.Item>
        </ListBox>
        <FilterListBox name="owner" label="Owner">
          <FilterListBox.Item key="ada">Ada Lovelace</FilterListBox.Item>
          <FilterListBox.Item key="alan">Alan Turing</FilterListBox.Item>
        </FilterListBox>
        <FileInput name="contract" label="Contract" />
      </Form>
    );
  },
  args: {
    isReadOnly: true,
    labelPosition: 'top',
  },
};
