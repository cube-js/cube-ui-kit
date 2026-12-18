import { Meta, StoryObj } from '@storybook/react-vite';

import { Block } from '../Block/Block';
import { Flow } from '../Flow/Flow';
import { Space } from '../Space/Space';
import { Text } from '../Text/Text';

import { CubeFullLogo, CubeLogo, CubeWordmark } from './CubeLogo';

const meta: Meta<typeof CubeLogo> = {
  title: 'Other/CubeLogo',
  component: CubeLogo,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
  },
};

export default meta;
type Story = StoryObj<typeof CubeLogo>;

export const Default: Story = {};

export const FullLogo: StoryObj<typeof CubeFullLogo> = {
  render: (args) => <CubeFullLogo {...args} />,
};

/**
 * `size` drives both axes on the mark, and height only on the full logo and the
 * wordmark. The logos are inline, so the wide ones stack in a flex column: a
 * block `Flow` would set them side by side on one line.
 */
export const Sizes: Story = {
  render: () => (
    <Flow gap="3x">
      <Space gap="2x" placeItems="center start">
        {['16px', '24px', '32px', '48px'].map((size) => (
          <CubeLogo key={size} size={size} />
        ))}
      </Space>
      <Space flow="column" gap="2x" placeItems="start">
        {['16px', '24px', '32px', '48px'].map((size) => (
          <CubeFullLogo key={size} size={size} />
        ))}
      </Space>
      <Space flow="column" gap="2x" placeItems="start">
        {['16px', '24px', '32px', '48px'].map((size) => (
          <CubeWordmark key={size} size={size} />
        ))}
      </Space>
    </Flow>
  ),
};

/**
 * Both marks inherit `currentColor`, so they take the surrounding text colour
 * unless given an explicit one.
 */
export const Colors: Story = {
  render: () => (
    <Flow gap="2x">
      <Space gap="2x" placeItems="center start">
        <CubeFullLogo size="24px" />
        <Text>inherits `currentColor`</Text>
      </Space>
      <Space gap="2x" placeItems="center start">
        <CubeFullLogo color="#purple" size="24px" />
        <Text>color="#purple"</Text>
      </Space>
      <Space gap="2x" placeItems="center start">
        <CubeFullLogo color="#danger" size="24px" />
        <Text>color="#danger"</Text>
      </Space>
    </Flow>
  ),
};

/**
 * `@dark` follows the *document*, so a panel whose background does **not** follow
 * it has to pin the mark itself. Both fills here are fixed (`#white` is a tasty
 * named color, `#surface-inverse` is `mode: 'fixed'`), so flipping the toolbar
 * scheme switch must leave both panels exactly as they are.
 */
export const PinnedScheme: Story = {
  render: () => (
    <Space gap="2x" placeItems="stretch">
      <Block fill="#white" padding="2x" radius="1r">
        <CubeFullLogo color="#surface-inverse" scheme="light" size="24px" />
      </Block>
      <Block fill="#surface-inverse" padding="2x" radius="1r">
        <CubeFullLogo color="#white" scheme="dark" size="24px" />
      </Block>
    </Space>
  ),
};
