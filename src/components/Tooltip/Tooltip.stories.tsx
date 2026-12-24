import { ComponentMeta, Story, StoryFn } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { CheckCircleIcon } from '../../icons/CheckCircleIcon';
import { WarningIcon } from '../../icons/WarningIcon';
import { NO_SNAPSHOT } from '../../stories/chromatic';
import { waitForOverlay, waitForTransitions } from '../../stories/interactions';
import { baseProps } from '../../stories/lists/base-props';
import { Block } from '../Block/Block';
import { Button } from '../Button/Button';
import { ItemBadge } from '../ItemBadge/ItemBadge';
import { ItemButton } from '../ItemButton/ItemButton';
import { Paragraph } from '../Paragraph/Paragraph';
import { Radio } from '../RadioGroup/Radio';
import { Space } from '../Space/Space';
import { Text } from '../Text/Text';

import { Tooltip } from './Tooltip';
import { CubeTooltipProviderProps, TooltipProvider } from './TooltipProvider';
import { CubeTooltipTriggerProps, TooltipTrigger } from './TooltipTrigger';

export default {
  title: 'Overlays/Tooltip',
  component: Tooltip,
  parameters: {
    layout: 'centered',
    controls: {
      exclude: baseProps,
    },
  },
} as ComponentMeta<typeof Button>;

const Template: Story<CubeTooltipTriggerProps> = (args) => (
  <TooltipTrigger {...args}>
    <Button>Hover to show a tooltip</Button>
    <Tooltip>Tooltip content</Tooltip>
  </TooltipTrigger>
);

const ViaProviderTemplate: Story<CubeTooltipProviderProps> = (args) => (
  <TooltipProvider title="Tooltip content" {...args}>
    <Button>Hover to show a tooltip</Button>
  </TooltipProvider>
);

export const Default: typeof Template = Template.bind({});
Default.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const button = await canvas.getByRole('button');
  // this is a weird hack that makes tooltip working properly on page load
  await userEvent.unhover(button);
  await userEvent.hover(button);

  await waitFor(() => expect(canvas.getByRole('tooltip')).toBeInTheDocument());
};

export const Side: typeof Template = Template.bind({});
Side.args = { placement: 'right' };
Side.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const button = await canvas.getByRole('button');
  // this is a weird hack that makes tooltip working properly on page load
  await userEvent.unhover(button);
  await userEvent.hover(button);

  await waitFor(() => expect(canvas.getByRole('tooltip')).toBeInTheDocument());
};

export const ViaProvider: typeof ViaProviderTemplate = ViaProviderTemplate.bind(
  {},
);
ViaProvider.args = {
  delay: 0,
};
ViaProvider.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const button = await canvas.findByRole('button');
  // this is hack that makes tooltip working properly on page load
  await userEvent.unhover(button);
  await userEvent.hover(button);

  await waitFor(() => expect(canvas.getByRole('tooltip')).toBeVisible());
};
// Opens the same tooltip `Default` does — the difference is which API wires the trigger.
ViaProvider.parameters = NO_SNAPSHOT;

export const ViaProviderWithActiveWrap: typeof ViaProviderTemplate =
  ViaProviderTemplate.bind({});
ViaProviderWithActiveWrap.args = { activeWrap: true, delay: 0 };
ViaProviderWithActiveWrap.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const button = await canvas.findByRole('button');
  // this is a weird hack that makes tooltip working properly on page load
  await userEvent.unhover(button);
  await userEvent.hover(button);

  await waitFor(() => expect(canvas.getByRole('tooltip')).toBeVisible());
};
// `activeWrap` changes which element carries the trigger, not what the open tooltip looks like — same image as `Default`.
ViaProviderWithActiveWrap.parameters = NO_SNAPSHOT;

export const Light: typeof Template = Template.bind({});
Light.args = { isLight: true };
Light.play = Default.play;

const UnbreakableContentTemplate: Story<CubeTooltipTriggerProps> = (args) => (
  <TooltipTrigger {...args}>
    <Button qa="UnbreakableTrigger">Hover to show a tooltip</Button>
    <Tooltip>
      https://cubecloud.example.com/deployments/12345/scheme/files/model/cubes/very_long_cube_name.yml
    </Tooltip>
  </TooltipTrigger>
);

export const UnbreakableContent: typeof UnbreakableContentTemplate =
  UnbreakableContentTemplate.bind({});
UnbreakableContent.args = { delay: 0 };
UnbreakableContent.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const button = await canvas.findByTestId('UnbreakableTrigger');
  // this is a weird hack that makes tooltip working properly on page load
  await userEvent.unhover(button);
  await userEvent.hover(button);

  await waitFor(() => expect(canvas.getByRole('tooltip')).toBeVisible());
};

const FunctionPatternTemplate: Story<CubeTooltipProviderProps> = (args) => (
  <Block padding="2.5x">
    <Paragraph>This should show a div with tooltip below:</Paragraph>
    <TooltipProvider title="Tooltip with function pattern" {...args}>
      {(triggerProps, ref) => (
        <Block
          ref={ref as any}
          {...triggerProps}
          display="inline-block"
          padding="1x 2x"
          border="2bw solid #purple"
          radius="0.5r"
          fill="#purple.10"
          color="#dark"
          styles={{ fontWeight: 'bold', cursor: 'pointer' }}
        >
          Hover over this non-focusable element
        </Block>
      )}
    </TooltipProvider>
    <Paragraph>The div should be visible above this text.</Paragraph>
  </Block>
);

export const FunctionPattern: typeof FunctionPatternTemplate =
  FunctionPatternTemplate.bind({});
FunctionPattern.args = { delay: 1000 };
FunctionPattern.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const div = await canvas.findByText('Hover over this non-focusable element');
  // this is hack that makes tooltip working properly on page load
  await userEvent.unhover(div);
  await userEvent.hover(div);

  await waitFor(() => expect(canvas.getByRole('tooltip')).toBeVisible());
};

const TapOnTouchTemplate: Story<CubeTooltipProviderProps> = (args) => (
  <Block padding="2.5x">
    <TooltipProvider title="Marketing leads have full access" {...args}>
      {(triggerProps, ref) => (
        <Text ref={ref as any} {...triggerProps} qa="LeadsTrigger" tabIndex={0}>
          3 leads
        </Text>
      )}
    </TooltipProvider>
  </Block>
);

/** On a touch screen, a tap on a trigger with no action toggles its tooltip. */
export const TapOnTouch: typeof TapOnTouchTemplate = TapOnTouchTemplate.bind(
  {},
);
TapOnTouch.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);

  await userEvent.pointer({
    keys: '[TouchA]',
    target: await canvas.findByTestId('LeadsTrigger'),
  });

  await waitFor(() => expect(canvas.getByRole('tooltip')).toBeVisible());
};
// The open tooltip looks as in `FunctionPattern`; the story is about the tap,
// which `TooltipProvider.browser.test.tsx` checks with a real touch.
TapOnTouch.parameters = NO_SNAPSHOT;

/**
 * On a touch screen, a tap on a disabled control toggles the tooltip that says
 * why it is disabled: the control's own, or one around it.
 */
export const TapOnDisabledControl: StoryFn = () => (
  <Space gap="2x" padding="5x 2.5x" placeItems="center start">
    <Button isDisabled tooltip="Nothing to export yet" qa="ExportButton">
      Export
    </Button>
    <TooltipProvider title="Freeze is off while the table is pivoted">
      {(triggerProps, ref) => (
        <Block ref={ref as any} {...triggerProps}>
          <Radio.Group isDisabled type="button" aria-label="Freeze">
            <Radio value="columns">Columns</Radio>
            <Radio value="rows">Rows</Radio>
          </Radio.Group>
        </Block>
      )}
    </TooltipProvider>
  </Space>
);
TapOnDisabledControl.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);

  await userEvent.pointer({
    keys: '[TouchA]',
    target: await canvas.findByTestId('ExportButton'),
  });

  await waitFor(() => expect(canvas.getByRole('tooltip')).toBeVisible());
};
// The open tooltip looks as in `Button`'s `DisabledWithTooltip`; the story is
// about the tap, as `TapOnTouch` is.
TapOnDisabledControl.parameters = NO_SNAPSHOT;

const REPORTS = [
  { name: 'Weekly orders', status: 'Published', note: 'Updated an hour ago' },
  { name: 'Refunds', status: 'Needs review', note: 'Two charts are empty' },
  { name: 'Shipping times', status: 'Published', note: 'Updated yesterday' },
];

/**
 * A status icon opens its tooltip beside the whole row, so it covers neither
 * the row nor its neighbours. The rest of the row opens nothing.
 */
export const AnchoredToItem: StoryFn = () => (
  <Space flow="column" gap="1bw" width="30x" padding="4x 0">
    {REPORTS.map(({ name, status, note }) => (
      <ItemButton
        key={name}
        width="100%"
        suffix={
          <ItemBadge
            qa={`${name} status`}
            aria-label={status}
            icon={
              status === 'Published' ? <CheckCircleIcon /> : <WarningIcon />
            }
            tooltip={{
              title: (
                <>
                  {status}
                  <div data-element="Description">{note}</div>
                </>
              ),
              anchor: 'item',
              delay: 0,
            }}
          />
        }
      >
        {name}
      </ItemButton>
    ))}
  </Space>
);
AnchoredToItem.play = async ({ canvasElement }) => {
  const badge = await within(canvasElement).findByTestId('Refunds status');

  await userEvent.unhover(badge);
  await userEvent.hover(badge);

  await waitForOverlay('tooltip');
  await waitForTransitions();
};

const DirectFunctionPatternTemplate: Story<CubeTooltipTriggerProps> = (
  args,
) => (
  <Block padding="2.5x">
    <Paragraph>Direct TooltipTrigger with function pattern:</Paragraph>
    <TooltipTrigger {...args}>
      {(triggerProps, ref) => (
        <Text
          ref={ref as any}
          {...triggerProps}
          display="inline-block"
          fill="#danger.10"
          styles={{
            padding: '0.5x 1x',
            border: '1bw solid #danger',
            radius: '0.5r',
            cursor: 'pointer',
          }}
        >
          Direct function trigger
        </Text>
      )}
      <Tooltip>Direct tooltip content</Tooltip>
    </TooltipTrigger>
  </Block>
);

export const DirectFunctionPattern: typeof DirectFunctionPatternTemplate =
  DirectFunctionPatternTemplate.bind({});
DirectFunctionPattern.args = { delay: 1000 };
DirectFunctionPattern.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const span = await canvas.findByText('Direct function trigger');
  await userEvent.unhover(span);
  await userEvent.hover(span);
  await waitFor(() => expect(canvas.getByRole('tooltip')).toBeVisible());
};
