import { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { NO_SNAPSHOT } from '../../stories/chromatic';
import {
  timeout,
  waitForOverlay,
  waitForTransitions,
} from '../../stories/interactions';
import { Flow } from '../Flow/Flow';
import { Paragraph } from '../Paragraph/Paragraph';
import { Space } from '../Space/Space';
import { Switch } from '../Switch/Switch';
import { Text } from '../Text/Text';

import { InfoBadge } from './InfoBadge';

const meta: Meta<typeof InfoBadge> = {
  title: 'Content/InfoBadge',
  component: InfoBadge,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
  },
  args: {
    tooltip: 'Deployments run in the region closest to your data source.',
  },
};

export default meta;
type Story = StoryObj<typeof InfoBadge>;

export const Default: Story = {};

export const AsLink: Story = {
  args: {
    to: '!https://docs.cube.dev',
  },
  // Renders the same icon as `Default` — `to` only changes where a click goes.
  parameters: NO_SNAPSHOT,
};

export const AsButton: Story = {
  args: {
    onPress: () => alert('Pressed'),
  },
  // Renders the same icon as `Default` — `onPress` only changes what a click does.
  parameters: NO_SNAPSHOT,
};

export const WithoutSuffix: Story = {
  args: {
    to: '!https://docs.cube.dev',
    tooltipSuffix: null,
  },
  // `tooltipSuffix` lives inside the tooltip, which never opens here.
  parameters: NO_SNAPSHOT,
};

export const Sizes: Story = {
  render: (args) => (
    <Space placeItems="center">
      <InfoBadge {...args} size="small" />
      <InfoBadge {...args} size="medium" />
      <InfoBadge {...args} size="large" />
    </Space>
  ),
};

/**
 * Every size contributes exactly one line to the text around it, so the badge
 * stays aligned with the label regardless of which one you pick.
 */
export const SizesInText: Story = {
  render: (args) => (
    <Flow gap="1x">
      {(['small', 'medium', 'large'] as const).map((size) => (
        <Paragraph key={size}>
          Deployments are billed per consumption unit{' '}
          <InfoBadge {...args} size={size} />
        </Paragraph>
      ))}
    </Flow>
  ),
};

export const Themes: Story = {
  render: (args) => (
    <Space placeItems="center">
      <InfoBadge {...args} theme="default" />
      <InfoBadge {...args} theme="danger" />
      <InfoBadge {...args} theme="success" />
    </Space>
  ),
};

export const Disabled: Story = {
  render: (args) => (
    <Space placeItems="center">
      <InfoBadge {...args} isDisabled />
      <InfoBadge {...args} isDisabled to="!https://docs.cube.dev" />
      <InfoBadge {...args} isDisabled onPress={() => {}} />
    </Space>
  ),
};

export const Types: Story = {
  render: (args) => (
    <Space placeItems="center">
      <InfoBadge {...args} type="clear" />
      <InfoBadge {...args} type="outline" />
      <InfoBadge {...args} type="primary" />
    </Space>
  ),
};

export const InlineWithText: Story = {
  render: (args) => (
    <Paragraph>
      <Text>Deployments are billed per consumption unit</Text>{' '}
      <InfoBadge {...args} to="!https://docs.cube.dev" />
    </Paragraph>
  ),
};

/**
 * The badge contains its own press events, so it can live inside another click
 * target — here a switch label — without activating it.
 */
export const InsideClickableContainer: Story = {
  render: (args) => (
    <Switch label="Auto-suspend" labelSuffix={<InfoBadge {...args} />} />
  ),
};

/**
 * Every field's `labelTooltip` prop renders an `InfoBadge` next to the label.
 * The badge is a Tab stop: keyboard focus shows its ring and opens the tooltip.
 */
export const InField: Story = {
  render: () => (
    <Switch
      label="Auto-suspend"
      labelTooltip="Suspends the deployment after a period of inactivity."
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // `TooltipProvider` wires the trigger up in a mount effect, so focus that
    // lands before that opens nothing.
    await timeout(250);

    const badge = await canvas.findByTestId('InfoBadge');

    // Tab, as a keyboard user would: React Aria opens a tooltip on focus only
    // when the keyboard moved it there. The label's badge comes before the
    // switch.
    await userEvent.tab();

    await waitFor(() => expect(badge).toHaveFocus());
    await waitForOverlay('tooltip');
    await waitForTransitions();
  },
};
