import { IconBell } from '@tabler/icons-react';

import { Flex } from '../Flex/Flex';
import { Space } from '../Space/Space';

import { Banner, BannerProps } from './Banner';

import type { Meta, StoryFn } from '@storybook/react-vite';

const meta = {
  title: 'Actions/Banner',
  component: Banner,
  subcomponents: { 'Banner.Action': Banner.Action, 'Banner.Link': Banner.Link },
  parameters: { layout: 'centered' },
} satisfies Meta<typeof Banner>;

export default meta;

const Template: StoryFn<BannerProps> = (args) => <Banner {...args} />;

export const Default = Template.bind({});
Default.args = {
  children: 'New features are available for your deployment.',
  theme: 'note',
};

/**
 * Shows all four theme variants with actions and dismissible options.
 */
export const Themes: StoryFn<BannerProps> = () => {
  return (
    <Space direction="vertical" width="100%">
      <Banner
        theme="danger"
        actions={<Banner.Action>Update Payment</Banner.Action>}
      >
        Critical: Payment method expired. Update to avoid service interruption.
      </Banner>
      <Banner
        theme="warning"
        actions={<Banner.Action>View Usage</Banner.Action>}
      >
        Warning: API usage at 85% of monthly limit.
      </Banner>
      {/* oxlint-disable-next-line cube-ui-kit/no-redundant-default-prop -- themed banner list names every theme, note included, so the set reads */}
      <Banner theme="note" actions={<Banner.Action>Learn More</Banner.Action>}>
        Tip: Enable auto-scaling to handle traffic spikes automatically.
      </Banner>
      <Banner isDismissable theme="success">
        Deployment v2.4.1 is now live with improved query performance.
      </Banner>
    </Space>
  );
};

/**
 * Demonstrates Banner.Link for inline links within content and multiple Banner.Action buttons.
 */
export const WithLinks: StoryFn<BannerProps> = () => {
  return (
    <Space direction="vertical" width="100%">
      <Banner
        theme="warning"
        actions={<Banner.Action>Upgrade tier</Banner.Action>}
      >
        The selected time range exceeds{' '}
        <Banner.Link to="!https://example.com/docs">
          the retention period
        </Banner.Link>
        . To extend this period, please upgrade or contact us.
      </Banner>
      <Banner
        theme="danger"
        actions={
          <>
            <Banner.Action to="/billing">Go to Billing</Banner.Action>
            <Banner.Action>Contact us</Banner.Action>
          </>
        }
      >
        <Banner.Link to="!https://example.com/limits">Daily limit</Banner.Link>{' '}
        of 10,000 queries is exceeded. Please upgrade your plan.
      </Banner>
    </Space>
  );
};

/**
 * Use shape="sharp" when stacking multiple banners to remove gaps between them.
 */
export const Stacked: StoryFn<BannerProps> = () => {
  return (
    <Flex flow="column" width="100%">
      <Banner
        theme="danger"
        shape="sharp"
        actions={<Banner.Action>Contact Support</Banner.Action>}
      >
        Critical: Your account has been suspended.
      </Banner>
      <Banner
        theme="warning"
        shape="sharp"
        actions={<Banner.Action>Upgrade</Banner.Action>}
      >
        Warning: You have exceeded 80% of your query limit.
      </Banner>
      {/* oxlint-disable-next-line cube-ui-kit/no-redundant-default-prop -- themed banner list names every theme, note included, so the set reads */}
      <Banner isDismissable theme="note" shape="sharp">
        New deployment features are available.
      </Banner>
      <Banner isDismissable theme="success" shape="sharp">
        All systems operational.
      </Banner>
    </Flex>
  );
};

export const CustomIcon = Template.bind({});
CustomIcon.args = {
  children: 'You have new notifications.',
  theme: 'note',
  icon: <IconBell />,
  isDismissable: true,
};

/**
 * Shows the `description` prop with a long description that overflows.
 * Narrow width triggers text truncation with ellipsis after two lines.
 */
export const WithDescription: StoryFn<BannerProps> = () => {
  return (
    <Banner
      width="300px"
      description="This is an extended description that spans multiple lines to demonstrate text overflow behavior. When the banner container has limited width, the description should show ellipsis after two lines."
    >
      Payment method expiring soon
    </Banner>
  );
};

/**
 * On a phone (`@mobile`) the actions move to a row of their own below the
 * message, lined up with the text, and the dismiss button keeps the top-right
 * corner. `actionsPlacement="below"` shows that layout at any viewport.
 */
export const ActionsBelow: StoryFn<BannerProps> = () => {
  return (
    <Space direction="vertical" width="390px">
      <Banner
        theme="danger"
        shape="sharp"
        actionsPlacement="below"
        isDismissable
        description="Please make sure your data model compiles and try again."
        actions={
          <>
            <Banner.Action>Check logs</Banner.Action>
            <Banner.Action>Upload updated Cube project</Banner.Action>
          </>
        }
      >
        Last build failed
      </Banner>
      <Banner
        theme="warning"
        actionsPlacement="below"
        actions={<Banner.Action>View usage</Banner.Action>}
      >
        API usage at 85% of the monthly limit.
      </Banner>
    </Space>
  );
};
