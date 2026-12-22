import { Meta, StoryFn } from '@storybook/react-vite';

import {
  IS_READ_ONLY_ARG,
  VALIDATION_ARGS,
} from '../../stories/form-field-args';
import { baseProps } from '../../stories/lists/base-props';
import { Space } from '../Space/Space';

import { CubeRangeSliderProps, RangeSlider } from './RangeSlider';

export default {
  title: 'Forms/RangeSlider',
  component: RangeSlider,
  args: {
    id: 'name',
    fieldStyles: { width: '0 320px 100%' },
    defaultValue: [4, 12],
    minValue: 0,
    maxValue: 20,
    step: 2,
  },
  parameters: { controls: { exclude: baseProps } },
  argTypes: { ...IS_READ_ONLY_ARG, ...VALIDATION_ARGS },
} as Meta<CubeRangeSliderProps>;

const Template: StoryFn<CubeRangeSliderProps> = (args) => (
  <RangeSlider {...args} />
);

export const Default = Template.bind({});
Default.args = {
  label: 'Slider',
};

export const Validation: StoryFn<CubeRangeSliderProps> = (args) => (
  <Space gap="2x" flow="column" placeItems="stretch">
    <RangeSlider {...args} label="Valid" isValid />
    <RangeSlider {...args} label="Invalid" isInvalid />
  </Space>
);

export const Disabled = Template.bind({});
Disabled.args = {
  isDisabled: true,
};

export const WithGradation = Template.bind({});
WithGradation.args = {
  gradation: ['0', '50', '100'],
};

export const WithoutValue = Template.bind({});
WithoutValue.args = {
  label: 'Slider',
  showValueLabel: false,
};

export const Vertical = Template.bind({});
Vertical.args = {
  label: 'Slider',
  orientation: 'vertical',
  fieldStyles: { width: '0 max-content 100%' },
};
