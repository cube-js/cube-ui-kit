import { useState } from 'react';

import { NO_SNAPSHOT } from '../../stories/chromatic';
import { baseProps } from '../../stories/lists/base-props';
import { Grid } from '../Grid/Grid';
import { Layout } from '../Layout';
import { Text } from '../Text/Text';

import { PanelToggle } from './PanelToggle';

import type { Meta, StoryObj } from '@storybook/react-vite';
import type { CubePanelToggleProps } from './PanelToggle';

const SIDES = ['left', 'top', 'right', 'bottom'] as const;

const meta = {
  title: 'Actions/PanelToggle',
  component: PanelToggle,
  parameters: { controls: { exclude: baseProps } },
  argTypes: {
    /* Content */
    children: {
      control: { type: 'text' },
      description:
        'A visible label beside the icon. Without one, the button names itself after its side',
    },
    tooltip: {
      control: { type: 'text' },
      description:
        'Tooltip content and configuration, as on Button. An icon-only button shows its name by default',
    },

    /* Behavior */
    side: {
      control: { type: 'radio' },
      options: SIDES,
      description: 'The side of the layout the panel is on',
      table: {
        defaultValue: { summary: 'left' },
        type: { summary: "'left' | 'top' | 'right' | 'bottom'" },
      },
    },

    /* Presentation */
    type: {
      control: { type: 'radio' },
      options: ['primary', 'outline', 'outline-2', 'clear'],
      description: 'Button type',
      table: { defaultValue: { summary: 'outline' } },
    },
    size: {
      control: { type: 'radio' },
      options: ['xsmall', 'small', 'medium', 'large', 'xlarge'],
      description: 'Button size',
      table: { defaultValue: { summary: 'medium' } },
    },
    shape: {
      control: { type: 'radio' },
      options: ['button', 'card', 'sharp', 'pill'],
      description: 'Corner shape; `pill` makes the icon-only button a circle',
      table: { defaultValue: { summary: 'button' } },
    },

    /* State */
    isOpen: {
      control: { type: 'boolean' },
      description:
        'Whether the panel is open. Open, the icon’s bar grows into a block',
      table: { defaultValue: { summary: 'false' } },
    },
    isDisabled: {
      control: { type: 'boolean' },
      description: 'Disables the button',
      table: { defaultValue: { summary: 'false' } },
    },

    /* Events */
    onOpenChange: {
      action: 'open-change',
      control: { type: null },
      description: 'Called with the opposite of `isOpen` when pressed',
    },
    onPress: {
      action: 'press',
      control: { type: null },
      description: 'Called when the button is pressed',
    },
  },
} satisfies Meta<typeof PanelToggle>;

export default meta;

type Story = StoryObj<typeof meta>;

function ToggleTemplate(args: CubePanelToggleProps) {
  const [isOpen, setIsOpen] = useState(args.isOpen ?? false);

  return (
    <PanelToggle
      {...args}
      isOpen={isOpen}
      onOpenChange={(nextIsOpen) => {
        setIsOpen(nextIsOpen);
        args.onOpenChange?.(nextIsOpen);
      }}
    />
  );
}

export const Default: Story = {
  render: (args) => <ToggleTemplate {...args} />,
  // A closed left button, which `Sides` shows beside every other side and
  // state. The story is about pressing it.
  parameters: NO_SNAPSHOT,
};

export const Sides: Story = {
  render: (args) => (
    <Grid columns="auto auto" gap="1x" placeContent="start">
      {SIDES.map((side) => [
        <PanelToggle key={`${side}-closed`} {...args} side={side} />,
        <PanelToggle key={`${side}-open`} {...args} isOpen side={side} />,
      ])}
    </Grid>
  ),
};

export const WithLabel: Story = {
  render: (args) => <ToggleTemplate {...args} />,
  args: { side: 'right', children: 'Filters' },
};

export const WithLayout: Story = {
  render: function WithLayoutStory() {
    const [isOpen, setIsOpen] = useState(true);

    return (
      <Layout hasTransition height="50x">
        <Layout.Panel
          id="navigation-panel"
          side="left"
          size={220}
          isOpen={isOpen}
          onOpenChange={setIsOpen}
        >
          <Layout.PanelHeader title="Navigation" />
          <Layout.Content>
            <Text>Panel content</Text>
          </Layout.Content>
        </Layout.Panel>
        <Layout.Toolbar>
          <PanelToggle
            side="left"
            type="clear"
            isOpen={isOpen}
            aria-controls="navigation-panel"
            onOpenChange={setIsOpen}
          />
        </Layout.Toolbar>
        <Layout.Content>Main content area</Layout.Content>
      </Layout>
    );
  },
  // At rest it is an open panel beside an open button: `Layout` photographs
  // the panel, and `Sides` the button. The story is about the two moving
  // together.
  parameters: NO_SNAPSHOT,
};
