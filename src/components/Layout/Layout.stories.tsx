import { IconFilter, IconFilterFilled } from '@tabler/icons-react';
import { mergeStyles } from '@tenphi/tasty';
import { useEffect, useRef, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { ClearSlots } from '../../providers/SlotProvider';
import { NO_SNAPSHOT } from '../../stories/chromatic';
import { waitForTransitions } from '../../stories/interactions';
import { baseProps } from '../../stories/lists/base-props';
import { Block } from '../Block/Block';
import { Button } from '../Button/Button';
import { ButtonGroup } from '../ButtonGroup/ButtonGroup';
import { Card } from '../Card/Card';
import { ItemButton } from '../ItemButton/ItemButton';
import { Space } from '../Space/Space';
import { Text } from '../Text/Text';
import { TextArea } from '../TextArea/TextArea';
import { Title } from '../Title/Title';

import { GridLayout } from './GridLayout';

import { Layout } from './index';

import type { Meta, StoryObj } from '@storybook/react-vite';
import type { CubeLayoutPanelProps } from './LayoutPanel';

const meta: Meta<typeof Layout> = {
  title: 'Content/Layout',
  component: Layout,
  parameters: {
    layout: 'fullscreen',
    controls: { exclude: baseProps },
  },
  argTypes: {
    /* Content */
    children: {
      control: { type: null },
      description:
        'Layout sub-components (Layout.Header, Layout.Content, Layout.Panel, etc.)',
      table: {
        type: { summary: 'ReactNode' },
      },
    },

    /* Grid Mode */
    isGrid: {
      control: 'boolean',
      description: 'Switch to grid display mode',
      table: {
        type: { summary: 'boolean' },
        defaultValue: { summary: false },
      },
    },
    columns: {
      control: 'text',
      description: 'Grid template columns (when isGrid=true)',
      table: {
        type: { summary: 'string' },
      },
    },
    rows: {
      control: 'text',
      description: 'Grid template rows (when isGrid=true)',
      table: {
        type: { summary: 'string' },
      },
    },
    template: {
      control: 'text',
      description: 'Grid template shorthand',
      table: {
        type: { summary: 'string' },
      },
    },

    /* Behavior */
    contentPadding: {
      control: 'text',
      description:
        'Padding for content areas (Layout.Content components). Default: "1x"',
      table: {
        type: { summary: 'string' },
        defaultValue: { summary: '1x' },
      },
    },
    hasTransition: {
      control: 'boolean',
      description:
        'Enable transition animation for Inner content when panels open/close',
      table: {
        type: { summary: 'boolean' },
        defaultValue: { summary: false },
      },
    },
    doNotOverflow: {
      control: 'boolean',
      description:
        'When true, applies overflow: hidden to the root element. By default, overflow is visible.',
      table: {
        type: { summary: 'boolean' },
        defaultValue: { summary: false },
      },
    },

    /* Inner Element */
    innerRef: {
      control: { type: null },
      description: 'Ref for the inner content element',
      table: {
        type: { summary: 'ForwardedRef<HTMLDivElement>' },
      },
    },
    innerProps: {
      control: { type: null },
      description: 'Props to spread on the Inner sub-element',
      table: {
        type: { summary: 'HTMLAttributes<HTMLDivElement>' },
      },
    },

    /* Styles */
    styles: {
      control: { type: null },
      description: 'Styles for wrapper and Inner sub-element',
      table: {
        type: { summary: 'Styles' },
      },
    },

    minContentSize: {
      control: { type: 'number' },
      description:
        'Minimum size in pixels reserved for the content area between panels',
      table: {
        defaultValue: { summary: '320' },
        type: { summary: 'number' },
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof Layout>;

export const Default: Story = {
  render: () => (
    <Layout height="100dvh" contentPadding="2x">
      <Layout.Header title="Dashboard" subtitle="Overview of your data" />
      <Layout.Content>
        <Text>Main content area</Text>
      </Layout.Content>
      <Layout.Footer>
        <Text preset="t4" color="#dark-03">
          © 2024 Company
        </Text>
      </Layout.Footer>
    </Layout>
  ),
};

export const WithToolbar: Story = {
  render: () => (
    <Layout height="100dvh">
      <Layout.Toolbar>
        <Space>
          <Title level={4}>App Name</Title>
        </Space>
        <Space>
          <Button>Settings</Button>
          <Button type="primary">Profile</Button>
        </Space>
      </Layout.Toolbar>
      <Layout.Content>
        <Text>Main content with toolbar above</Text>
      </Layout.Content>
    </Layout>
  ),
};

export const WithBreadcrumbs: Story = {
  render: () => (
    <Layout height="100dvh">
      <Layout.Header
        title="Analytics"
        breadcrumbs={[
          ['Home', '/'],
          ['Reports', '/reports'],
        ]}
        extra={
          <Space>
            <Button>Export</Button>
            <Button type="primary">New Report</Button>
          </Space>
        }
      />
      <Layout.Content>
        <Text>Analytics content</Text>
      </Layout.Content>
    </Layout>
  ),
};

export const HeaderTitlePreset: Story = {
  render: () => (
    <Layout height="100dvh">
      <Layout.Header
        title="Page title"
        level={1}
        titlePreset="h3"
        subtitle="An h1 in the document outline that looks like an h3"
      />
      <Layout.Content>
        <Text>
          `titlePreset` sizes the title apart from its `level`, so the page
          keeps one h1 without a larger title.
        </Text>
      </Layout.Content>
    </Layout>
  ),
};

export const WithBackButton: Story = {
  render: () => (
    <Layout height="100dvh">
      <Layout.Header
        title="Report Details"
        extra={
          <Space>
            <Button>Export</Button>
            <Button type="primary">Edit</Button>
          </Space>
        }
        onBack={() => console.log('Back pressed')}
      />
      <Layout.Content>
        <Text>Page content with a back button in the header</Text>
      </Layout.Content>
    </Layout>
  ),
};

export const WithSidePanel: Story = {
  render: function WithSidePanelStory() {
    const [isPanelOpen, setIsPanelOpen] = useState(true);

    return (
      <Layout height="100dvh">
        <Layout.Panel
          side="left"
          size={200}
          isOpen={isPanelOpen}
          onOpenChange={setIsPanelOpen}
        >
          <Layout.PanelHeader
            isClosable
            title="Navigation"
            onClose={() => setIsPanelOpen(false)}
          />
          <Layout.Content gap="0.5x">
            <Button type="clear" width="100%">
              Dashboard
            </Button>
            <Button type="clear" width="100%">
              Reports
            </Button>
            <Button type="clear" width="100%">
              Settings
            </Button>
          </Layout.Content>
        </Layout.Panel>
        <Layout.Toolbar padding=".5x 1x">
          <Button onPress={() => setIsPanelOpen(!isPanelOpen)}>
            Toggle Panel
          </Button>
          <Title level={4}>App</Title>
        </Layout.Toolbar>
        <Layout.Content>
          <Text>Main content area</Text>
        </Layout.Content>
      </Layout>
    );
  },
};

export const ResizablePanel: Story = {
  render: function ResizablePanelStory() {
    const [size, setSize] = useState(250);

    return (
      <Layout height="100dvh">
        <Layout.Panel
          isResizable
          side="left"
          size={size}
          minSize={150}
          maxSize={400}
          onSizeChange={setSize}
        >
          <Layout.PanelHeader title="Resizable" icon={<IconFilter />} />
          <Layout.Content>
            <Text>Drag the edge to resize (current: {size}px)</Text>
          </Layout.Content>
        </Layout.Panel>
        <Layout.Content>Main content area</Layout.Content>
      </Layout>
    );
  },
};

/**
 * `isCollapsible` lets the user collapse a resizable panel from its edge: a
 * click on it, or a drag past the minimum size to the Layout's edge. The
 * panel opens again at the size it had.
 */
export const CollapsiblePanel: Story = {
  render: function CollapsiblePanelStory() {
    const [isOpen, setIsOpen] = useState(true);

    return (
      <Layout hasTransition height="100dvh">
        <Layout.Panel
          isResizable
          isCollapsible
          side="left"
          defaultSize={250}
          minSize={150}
          isOpen={isOpen}
          onOpenChange={setIsOpen}
        >
          <Layout.PanelHeader title="Navigation" icon={<IconFilter />} />
          <Layout.Content>
            <Text>
              Click the edge to collapse the panel, or drag it to the left.
            </Text>
          </Layout.Content>
        </Layout.Panel>
        <Layout.Toolbar>
          <Button onPress={() => setIsOpen(!isOpen)}>
            {isOpen ? 'Hide panel' : 'Show panel'}
          </Button>
        </Layout.Toolbar>
        <Layout.Content>Main content area</Layout.Content>
      </Layout>
    );
  },
  // A press held on the edge shows the hint with the gestures, which no
  // snapshot at rest can.
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const handle = await canvas.findByRole('separator', {
      name: 'Resize left panel',
    });
    const rect = handle.getBoundingClientRect();

    await userEvent.pointer({
      keys: '[MouseLeft>]',
      target: handle,
      coords: {
        clientX: rect.x + rect.width / 2,
        clientY: rect.y + rect.height / 2,
      },
    });

    await waitFor(
      () =>
        expect(
          within(canvasElement.ownerDocument.body).getByRole('tooltip'),
        ).toBeVisible(),
      { timeout: 3000 },
    );
    // Not mid-fade in the snapshot.
    await waitForTransitions();
  },
};

export const PanelWithTransition: Story = {
  render: function PanelWithTransitionStory() {
    const [isPanelOpen, setIsPanelOpen] = useState(true);

    return (
      <Layout hasTransition height="100dvh">
        <Layout.Panel
          side="left"
          size={250}
          isOpen={isPanelOpen}
          onOpenChange={setIsPanelOpen}
        >
          <Layout.PanelHeader
            isClosable
            title="Details"
            onClose={() => setIsPanelOpen(false)}
          />
          <Layout.Content>
            <Text>Panel content with slide transition</Text>
          </Layout.Content>
        </Layout.Panel>
        <Layout.Toolbar>
          <Button onPress={() => setIsPanelOpen(!isPanelOpen)}>
            {isPanelOpen ? 'Close' : 'Open'} Panel
          </Button>
        </Layout.Toolbar>
        <Layout.Content>
          <Text>Main content area</Text>
        </Layout.Content>
      </Layout>
    );
  },
};

// hideOnClose paints nothing at rest: the panel starts closed, and the kept
// draft shows only after a close and reopen.
export const PanelHideOnClose: Story = {
  parameters: NO_SNAPSHOT,
  render: function PanelHideOnCloseStory() {
    const [isOpen, setIsOpen] = useState(false);
    const messageRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
      if (isOpen) messageRef.current?.focus({ preventScroll: true });
    }, [isOpen]);

    return (
      <Layout hasTransition height="100dvh">
        <Layout.Panel
          hideOnClose
          side="right"
          size={320}
          isOpen={isOpen}
          onOpenChange={setIsOpen}
        >
          <Layout.PanelHeader
            isClosable
            title="Chat"
            onClose={() => setIsOpen(false)}
          />
          <Layout.Content>
            <TextArea label="Message" inputRef={messageRef} />
          </Layout.Content>
        </Layout.Panel>
        <Layout.Toolbar>
          <Button onPress={() => setIsOpen(!isOpen)}>
            {isOpen ? 'Close' : 'Open'} Chat
          </Button>
        </Layout.Toolbar>
        <Layout.Content>
          <Text>Type a message, close the chat and open it again.</Text>
        </Layout.Content>
      </Layout>
    );
  },
};

export const ScrollableContent: Story = {
  render: () => (
    <Layout height="100dvh">
      <Layout.Header title="Scrollable Content" />
      <Layout.Content scrollbar="thin">
        {Array.from({ length: 20 }, (_, i) => (
          <Block key={i} padding="1x">
            <Text>
              Line {i + 1}: Lorem ipsum dolor sit amet, consectetur adipiscing
              elit.
            </Text>
          </Block>
        ))}
      </Layout.Content>
    </Layout>
  ),
};

export const TinyScrollbar: Story = {
  render: () => (
    <Layout height="100dvh">
      <Layout.Header title="Tiny Scrollbar" />
      <Layout.Content scrollbar="tiny">
        {Array.from({ length: 20 }, (_, i) => (
          <Block key={i} padding="1x">
            <Text>
              Line {i + 1}: Hover over the content to see the scrollbar
              indicator.
            </Text>
          </Block>
        ))}
      </Layout.Content>
    </Layout>
  ),
};

export const FooterWithInvertedOrder: Story = {
  render: () => (
    <Layout height="100dvh">
      <Layout.Header title="Footer Actions" />
      <Layout.Content>
        <Text>Content area</Text>
      </Layout.Content>
      <Layout.Footer invertOrder>
        <ButtonGroup flow="row-reverse">
          <Button type="primary">Save</Button>
          <Button>Cancel</Button>
        </ButtonGroup>
        <Text color="#dark-03">Draft saved automatically</Text>
      </Layout.Footer>
    </Layout>
  ),
};

export const GridLayoutExample: Story = {
  render: () => (
    <GridLayout
      height="100dvh"
      columns="repeat(2, 1fr)"
      rows="auto auto 1fr"
      gap="2x"
      padding="2x"
    >
      <Layout.Header gridColumn="1 / 3" title="Grid Dashboard" />
      <Card gridColumn="1 / 3">Full-width card</Card>
      <Card>Left card</Card>
      <Card>Right card</Card>
    </GridLayout>
  ),
};

export const AllPanelSides: Story = {
  render: () => (
    <GridLayout
      height="100dvh"
      columns="1fr 1fr"
      rows="1fr 1fr"
      gap="1x"
      padding="1x"
      fill="#border"
    >
      <Layout fill="#surface" contentPadding="2x">
        <Layout.Panel
          isResizable
          side="left"
          defaultSize={100}
          minSize={60}
          maxSize={160}
        >
          <Layout.PanelHeader title="Left" />
          <Layout.Content>
            <Text>Panel content</Text>
          </Layout.Content>
        </Layout.Panel>
        <Layout.Content>
          <Text>side=&quot;left&quot;</Text>
        </Layout.Content>
      </Layout>

      <Layout fill="#surface">
        <Layout.Panel
          isResizable
          side="right"
          defaultSize={100}
          minSize={60}
          maxSize={160}
        >
          <Layout.PanelHeader title="Right" />
          <Layout.Content>
            <Text>Panel content</Text>
          </Layout.Content>
        </Layout.Panel>
        <Layout.Content>
          <Text>side=&quot;right&quot;</Text>
        </Layout.Content>
      </Layout>

      <Layout fill="#surface">
        <Layout.Panel
          isResizable
          side="top"
          defaultSize={80}
          minSize={50}
          maxSize={120}
        >
          <Layout.PanelHeader title="Top" />
          <Layout.Content>
            <Text>Panel content</Text>
          </Layout.Content>
        </Layout.Panel>
        <Layout.Content>
          <Text>side=&quot;top&quot;</Text>
        </Layout.Content>
      </Layout>

      <Layout fill="#surface">
        <Layout.Panel
          isResizable
          side="bottom"
          defaultSize={80}
          minSize={50}
          maxSize={120}
        >
          <Layout.PanelHeader title="Bottom" />
          <Layout.Content>
            <Text>Panel content</Text>
          </Layout.Content>
        </Layout.Panel>
        <Layout.Content>
          <Text>side=&quot;bottom&quot;</Text>
        </Layout.Content>
      </Layout>
    </GridLayout>
  ),
};

export const NestedLayouts: Story = {
  render: () => (
    <Layout height="100dvh">
      <Layout.Header title="Nested Layouts" />
      <Layout flow="row">
        <Layout width="200px" border="right">
          <Layout.Content>
            <Text>Left sidebar</Text>
          </Layout.Content>
        </Layout>
        <Layout>
          <Layout.Toolbar>Inner toolbar</Layout.Toolbar>
          <Layout.Content>Main content</Layout.Content>
        </Layout>
      </Layout>
    </Layout>
  ),
};

export const MultiplePanels: Story = {
  render: function MultiplePanelsStory() {
    const [leftOpen, setLeftOpen] = useState(true);
    const [rightOpen, setRightOpen] = useState(true);

    return (
      <Layout height="100dvh">
        <Layout.Panel hasTransition side="left" size={180} isOpen={leftOpen}>
          <Layout.PanelHeader
            isClosable
            title="Left"
            onClose={() => setLeftOpen(false)}
          />
          <Layout.Content>
            <Text>Left panel</Text>
          </Layout.Content>
        </Layout.Panel>
        <Layout.Panel hasTransition side="right" size={180} isOpen={rightOpen}>
          <Layout.PanelHeader
            isClosable
            title="Right"
            onClose={() => setRightOpen(false)}
          />
          <Layout.Content>
            <Text>Right panel</Text>
          </Layout.Content>
        </Layout.Panel>
        <Layout.Toolbar>
          <Button onPress={() => setLeftOpen(!leftOpen)}>Left</Button>
          <Button onPress={() => setRightOpen(!rightOpen)}>Right</Button>
        </Layout.Toolbar>
        <Layout.Content>
          <Text>Main content between two panels</Text>
        </Layout.Content>
      </Layout>
    );
  },
};

export const HorizontalScrollableContent: Story = {
  render: () => (
    <Layout width="500px" flow="row" height="100px">
      <Layout.Flex fill="#light" placeItems="center">
        Fixed Left
      </Layout.Flex>
      <Layout.Content scrollbar="tiny" placeContent="center">
        <Text nowrap>
          This is a very long line of text that should not wrap and will cause
          horizontal scrolling when it exceeds the container width →→→→→→→→→→→
          Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do
          eiusmod tempor incididunt ut labore et dolore magna aliqua →→→→→→→→
        </Text>
      </Layout.Content>
      <Layout.Flex fill="#light" placeItems="center">
        Fixed Right
      </Layout.Flex>
    </Layout>
  ),
};

export const CompleteApplicationShell: Story = {
  render: function CompleteApplicationShellStory() {
    const [sidebarOpen, setSidebarOpen] = useState(true);

    return (
      <Layout height="100dvh">
        <Layout.Panel
          hasTransition
          isResizable
          side="right"
          defaultSize={240}
          isOpen={sidebarOpen}
          minSize={180}
          maxSize={350}
          onOpenChange={setSidebarOpen}
        >
          <Layout.PanelHeader
            isClosable
            title="Navigation"
            onClose={() => setSidebarOpen(false)}
          />
          <Layout.Content padding=".5x" scrollbar="tiny" gap="$item-gap">
            {['Dashboard', 'Analytics', 'Reports', 'Users', 'Settings'].map(
              (item) => (
                <ItemButton key={item} type="clear" width="100%">
                  {item}
                </ItemButton>
              ),
            )}
          </Layout.Content>
          <Layout.Footer>
            <Text preset="t4" color="#dark-03">
              v2.4.1
            </Text>
            <Button type="link" size="small">
              Help
            </Button>
          </Layout.Footer>
        </Layout.Panel>

        <Layout.Header
          title="Dashboard"
          level={2}
          breadcrumbs={[
            ['Home', '/'],
            ['Analytics', '/analytics'],
          ]}
          subtitle="Real-time overview of your metrics"
          suffix={
            <Button
              type="clear"
              aria-label="Toggle sidebar"
              onPress={() => setSidebarOpen(!sidebarOpen)}
            >
              ☰
            </Button>
          }
          extra={
            <>
              <Button flexShrink={1} width="min 0">
                Export
              </Button>
              <Button type="primary" flexShrink={1} width="min 0">
                Create Report
              </Button>
            </>
          }
        />

        <Layout.Content gap="1x">
          {Array.from({ length: 10 }, (_, i) => (
            <Card key={i}>
              <Title level={5}>Card {i + 1}</Title>
              <Text>
                Lorem ipsum dolor sit amet, consectetur adipiscing elit.
              </Text>
            </Card>
          ))}
        </Layout.Content>

        <Layout.Footer>
          <Text preset="t4" color="#dark-03">
            © 2024 Your Company
          </Text>
          <Space>
            <Button type="link" size="small">
              Privacy
            </Button>
            <Button type="link" size="small">
              Terms
            </Button>
          </Space>
        </Layout.Footer>
      </Layout>
    );
  },
};

export const FlexSubComponent: Story = {
  render: () => (
    <Layout height="300px">
      <Layout.Header title="Layout.Flex Example" />
      <Layout.Flex
        flow="row"
        gap="1x"
        placeItems="center"
        placeContent="center"
        padding="1x"
      >
        <Card width="100px" height="80px">
          Item 1
        </Card>
        <Card width="100px" height="80px">
          Item 2
        </Card>
        <Card width="100px" height="80px">
          Item 3
        </Card>
      </Layout.Flex>
    </Layout>
  ),
};

export const FlexWithScrolling: Story = {
  render: () => (
    <Layout height="200px">
      <Layout.Header title="Scrollable Flex Container" />
      <Layout.Flex flow="row" gap="1x" placeItems="start" padding="1x">
        {Array.from({ length: 20 }, (_, i) => (
          <Card key={i} width="100px" height="100px" flexShrink={0}>
            Item {i + 1}
          </Card>
        ))}
      </Layout.Flex>
    </Layout>
  ),
};

export const GridSubComponent: Story = {
  render: () => (
    <Layout height="400px">
      <Layout.Header title="Layout.Grid Example" />
      <Layout.Grid
        columns="repeat(3, 1fr)"
        rows="repeat(2, 1fr)"
        gap="1x"
        flexGrow={1}
        padding="1x"
      >
        <Card>Cell 1</Card>
        <Card>Cell 2</Card>
        <Card>Cell 3</Card>
        <Card>Cell 4</Card>
        <Card>Cell 5</Card>
        <Card>Cell 6</Card>
      </Layout.Grid>
    </Layout>
  ),
};

export const GridWithTemplate: Story = {
  render: () => (
    <Layout height="400px">
      <Layout.Header title="Grid with Template" />
      <Layout.Grid
        template={`
          "header header header" auto
          "sidebar main main" 1fr
          "footer footer footer" auto
          / 200px 1fr 1fr
        `}
        gap="1x"
        padding="1x"
      >
        <Card gridArea="header">Header</Card>
        <Card gridArea="sidebar">Sidebar</Card>
        <Card gridArea="main">Main Content</Card>
        <Card gridArea="footer">Footer</Card>
      </Layout.Grid>
    </Layout>
  ),
};

export const GridWithScrolling: Story = {
  render: () => (
    <Layout height="300px">
      <Layout.Header title="Scrollable Grid" />
      <Layout.Grid gap="1x" flow="column" padding="1x">
        {Array.from({ length: 16 }, (_, i) => (
          <Card key={i} width="100px" height="80px" whiteSpace="nowrap">
            Card {i + 1}
          </Card>
        ))}
      </Layout.Grid>
    </Layout>
  ),
};

/**
 * Layout automatically applies height: 100% when it detects it has collapsed
 * to 0 height. This happens when the Layout is placed in a container without
 * a defined height and no explicit height prop is provided.
 *
 * This story demonstrates the auto-height behavior where the Layout is inside
 * a container that has height defined, so it stretches to fill it.
 */
export const AutoHeight: Story = {
  render: () => (
    <Block height="300px" border="1bw dashed #dark-04" padding="1x">
      <Text preset="t4" color="#dark-03">
        Parent container with height: 300px
      </Text>
      <Layout fill="#light">
        <Layout.Header title="Auto-Height Layout" />
        <Layout.Content>
          <Text>
            This Layout has no explicit height prop but stretches to fill the
            parent container because the parent has a defined height.
          </Text>
        </Layout.Content>
      </Layout>
    </Block>
  ),
};

/**
 * When a Layout collapses to 0 height (no parent height, no height prop),
 * and the auto-height fallback (100%) still results in 0 height,
 * the Layout shows a development warning and sets a minimum height.
 *
 * The warning is overlaid on the content, not swapped in for it - `children`
 * stay mounted, because a zero-height measurement is not proof of a mistake.
 *
 * This warning is only visible in development mode or when `_forceShowDevWarning`
 * is enabled (used here for storybook which runs in production mode).
 */
export const CollapsedWithWarning: Story = {
  render: () => (
    <Block border="1bw dashed #dark-04" padding="1x">
      <Text preset="t4" color="#dark-03">
        Parent container with no height defined
      </Text>
      <Layout _forceShowDevWarning fill="#light">
        <Layout.Header title="Collapsed Layout" />
        <Layout.Content>
          <Text>This content stays mounted behind the warning</Text>
        </Layout.Content>
      </Layout>
    </Block>
  ),
};

/**
 * Layout.Pane allows creating resizable inline sections within a layout.
 * Unlike Layout.Panel (which is absolutely positioned), Pane participates
 * in the normal flex/grid flow and can be resized via drag handles.
 */
export const ResizablePanes: Story = {
  render: function ResizablePanesRender() {
    const [leftSize, setLeftSize] = useState(250);
    const [middleSize, setMiddleSize] = useState(400);

    return (
      <Layout height="100dvh">
        <Layout.Header
          title="Resizable Panes"
          subtitle="Drag the handles between panes to resize"
        />
        <Layout.Flex>
          <Layout.Pane
            isResizable
            resizeEdge="right"
            size={leftSize}
            minSize={150}
            maxSize={400}
            fill={{ '': '#surface', 'drag | focused': '#purple.08' }}
            onSizeChange={setLeftSize}
          >
            <Title level={5}>Left Pane</Title>
            <Text>Width: {leftSize}px</Text>
            <Text preset="t3" color="#dark-02">
              Drag the right edge to resize. Double-click to reset.
            </Text>
          </Layout.Pane>

          <Layout.Pane
            isResizable
            resizeEdge="right"
            size={middleSize}
            minSize={200}
            fill={{ '': '#surface', 'drag | focused': '#purple.08' }}
            onSizeChange={setMiddleSize}
          >
            <Title level={5}>Middle Pane</Title>
            <Text>Width: {middleSize}px</Text>
            <Text preset="t3" color="#dark-02">
              This pane has no maximum size constraint.
            </Text>
          </Layout.Pane>

          <Layout.Content fill="#light" width="min 150px">
            <Title level={5}>Flexible Content</Title>
            <Text>This area fills the remaining space.</Text>
          </Layout.Content>
        </Layout.Flex>
      </Layout>
    );
  },
  // Keyboard focus shows what no pointer-free snapshot can: the handle's edge
  // line in use, and the pane's own `focused` fill. The other edges show the
  // handle at rest.
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [handle] = await canvas.findAllByRole('separator', {
      name: 'Resize pane right',
    });

    for (
      let step = 0;
      step < 5 && canvasElement.ownerDocument.activeElement !== handle;
      step++
    ) {
      await userEvent.tab();
    }

    await waitFor(() => expect(handle).toHaveFocus());
  },
};

/**
 * Panes can also be resized vertically using the bottom edge.
 */
export const VerticalResizablePanes: Story = {
  render: function VerticalResizablePanesRender() {
    const [topSize, setTopSize] = useState(200);

    return (
      <Layout height="100dvh">
        <Layout.Header title="Vertical Panes" />
        <Layout.Flex flow="column" flexShrink={1}>
          <Layout.Pane
            isResizable
            resizeEdge="bottom"
            size={topSize}
            minSize={100}
            maxSize={400}
            fill="#light"
            onSizeChange={setTopSize}
          >
            <Title level={5}>Top Pane</Title>
            <Text>Height: {topSize}px</Text>
            <Text preset="t3" color="#dark-02">
              Drag the bottom edge to resize.
            </Text>
          </Layout.Pane>

          <Layout.Content fill="#surface" flexShrink={0}>
            <Title level={5}>Bottom Content</Title>
            <Text>This area fills the remaining vertical space.</Text>
          </Layout.Content>
        </Layout.Flex>
      </Layout>
    );
  },
};

/**
 * Layout.Panel can render as a Dialog instead of an inline panel.
 * This is useful for responsive designs where you want the panel
 * to appear as a modal dialog on mobile devices.
 *
 * When `isDialog={true}`, the panel content renders inside a DialogContainer
 * with standard Dialog styling (backdrop, centered positioning, animations).
 */
export const PanelAsDialog: Story = {
  // The only Layout panel story that starts closed, so the dialog it is named for needs opening.
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      canvas.getByRole('button', { name: 'Open Panel Dialog' }),
    );

    await waitFor(() => expect(canvas.getByRole('dialog')).toBeVisible());
  },

  render: function PanelAsDialogStory() {
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    return (
      <Layout height="100dvh">
        <Layout.Panel
          isDialog
          side="left"
          size={300}
          isDialogOpen={isDialogOpen}
          onDialogOpenChange={setIsDialogOpen}
        >
          <Layout.PanelHeader
            isClosable
            title="Panel as Dialog"
            onClose={() => setIsDialogOpen(false)}
          />
          <Layout.Content gap="1x">
            <Text>
              This panel renders as a Dialog overlay instead of an inline side
              panel.
            </Text>
            <Text preset="t3" color="#dark-02">
              Useful for mobile-responsive layouts where side panels should
              become modal dialogs on smaller screens.
            </Text>
            <Space direction="vertical" gap="$item-gap">
              <ItemButton type="clear">Menu Item 1</ItemButton>
              <ItemButton type="clear">Menu Item 2</ItemButton>
              <ItemButton type="clear">Menu Item 3</ItemButton>
            </Space>
          </Layout.Content>
          <Layout.Footer invertOrder>
            <Button type="primary" onPress={() => setIsDialogOpen(false)}>
              Done
            </Button>
          </Layout.Footer>
        </Layout.Panel>

        <Layout.Toolbar>
          <Space>
            <Button type="primary" onPress={() => setIsDialogOpen(true)}>
              Open Panel Dialog
            </Button>
            <Title level={4}>Dialog Mode Demo</Title>
          </Space>
        </Layout.Toolbar>

        <Layout.Content gap="2x">
          <Text>
            Click the button above to open the panel as a dialog overlay.
          </Text>
          <Text preset="t3" color="#dark-02">
            The panel uses <Text monospace>isDialog=true</Text> to render inside
            a DialogContainer instead of being positioned absolutely within the
            Layout.
          </Text>
        </Layout.Content>
      </Layout>
    );
  },
};

/**
 * This example demonstrates a responsive pattern where the panel switches
 * between inline panel mode (desktop) and dialog mode (mobile).
 *
 * Use a toggle to simulate the responsive behavior - in a real app,
 * you would use a media query hook like `useMediaQuery('(max-width: 768px)')`.
 */
// chromatic-overlay-reviewed: starts in desktop mode with the panel inline, which is what it compares against
export const ResponsivePanelToDialog: Story = {
  render: function ResponsivePanelToDialogStory() {
    const [isMobileMode, setIsMobileMode] = useState(false);
    const [isPanelOpen, setIsPanelOpen] = useState(true);

    return (
      <Layout height="100dvh">
        {/* Panel switches between inline and dialog mode based on isMobileMode */}
        <Layout.Panel
          hasTransition
          side="left"
          size={260}
          isOpen={isPanelOpen}
          isDialog={isMobileMode}
          isDialogOpen={isPanelOpen}
          onOpenChange={setIsPanelOpen}
          onDialogOpenChange={setIsPanelOpen}
        >
          <Layout.PanelHeader
            isClosable
            title="Filters"
            onClose={() => setIsPanelOpen(false)}
          />
          <Layout.Content padding=".5x" gap="$item-gap">
            <Title level={5} preset="c2" color="#dark-04" padding=".5x">
              Categories
            </Title>
            <ItemButton type="clear" width="100%">
              Electronics
            </ItemButton>
            <ItemButton type="clear" width="100%">
              Clothing
            </ItemButton>
            <ItemButton type="clear" width="100%">
              Home & Garden
            </ItemButton>
            <Title level={5} preset="c2" color="#dark-04" padding=".5x">
              Price Range
            </Title>
            <ItemButton type="clear" width="100%">
              Under $50
            </ItemButton>
            <ItemButton type="clear" width="100%">
              $50 - $100
            </ItemButton>
            <ItemButton type="clear" width="100%">
              Over $100
            </ItemButton>
          </Layout.Content>
        </Layout.Panel>

        <Layout.Toolbar>
          <Space>
            <Button
              type={isMobileMode ? 'primary' : 'clear'}
              icon={!isPanelOpen ? <IconFilter /> : <IconFilterFilled />}
              onPress={() => setIsPanelOpen(!isPanelOpen)}
            />
            <Title level={4}>Product Catalog</Title>
          </Space>
          <Button
            type={isMobileMode ? 'primary' : 'clear'}
            onPress={() => setIsMobileMode(!isMobileMode)}
          >
            {isMobileMode ? '📱 Mobile' : '🖥️ Desktop'}
          </Button>
        </Layout.Toolbar>

        <Layout.Content gap="2x">
          <Card>
            <Title level={5}>
              Current Mode:{' '}
              {isMobileMode ? 'Mobile (Dialog)' : 'Desktop (Inline Panel)'}
            </Title>
            <Text preset="t3" color="#dark-02">
              Toggle the mode button in the toolbar to switch between inline
              panel and dialog mode. In a real app, this would be controlled by
              a media query.
            </Text>
          </Card>
          <Layout.Grid columns="repeat(auto-fill, minmax(200px, 1fr))" gap="1x">
            {Array.from({ length: 6 }, (_, i) => (
              <Card key={i}>
                <Title level={6}>Product {i + 1}</Title>
                <Text preset="t3" color="#dark-02">
                  $99.99
                </Text>
              </Card>
            ))}
          </Layout.Grid>
        </Layout.Content>
      </Layout>
    );
  },
};

/**
 * In `sticky` mode, the panel floats over the content without pushing it aside.
 * The main content area is not affected by the panel's size.
 *
 * This is useful for temporary overlays, quick actions, or panels that should
 * not disturb the layout of the main content.
 */
export const StickyPanel: Story = {
  render: function StickyPanelStory() {
    const [isPanelOpen, setIsPanelOpen] = useState(true);

    return (
      <Layout height="100dvh">
        <Layout.Panel
          hasTransition
          mode="sticky"
          side="right"
          size={260}
          isOpen={isPanelOpen}
          onOpenChange={setIsPanelOpen}
        >
          <Layout.PanelHeader
            isClosable
            title="Sticky Panel"
            onClose={() => setIsPanelOpen(false)}
          />
          <Layout.Content gap="1x">
            <Text>
              This panel floats over the content without pushing it aside.
            </Text>
            <Text preset="t3" color="#dark-02">
              Notice how the main content behind remains at its original
              position.
            </Text>
          </Layout.Content>
        </Layout.Panel>

        <Layout.Toolbar>
          <Space>
            <Button onPress={() => setIsPanelOpen(!isPanelOpen)}>
              {isPanelOpen ? 'Close' : 'Open'} Sticky Panel
            </Button>
            <Title level={4}>Sticky Mode Demo</Title>
          </Space>
        </Layout.Toolbar>

        <Layout.Content gap="2x">
          <Card>
            <Title level={5}>Main Content</Title>
            <Text>
              This content stays in place when the sticky panel opens. Compare
              this with the default panel mode where content is pushed aside.
            </Text>
          </Card>
          <Card>
            <Text preset="t3" color="#dark-02">
              Use <Text monospace>mode=&quot;sticky&quot;</Text> for panels that
              should overlay content temporarily without affecting layout.
            </Text>
          </Card>
        </Layout.Content>
      </Layout>
    );
  },
};

/**
 * In `overlay` mode, a semi-transparent backdrop appears behind the panel.
 * The panel closes (when `isDismissable` is true) when:
 * - Clicking the backdrop overlay
 * - Pressing Escape anywhere in the Layout, unless a control inside already
 *   handled it (prevented its default)
 * - Moving focus to the main content area
 *
 * This mode is ideal for panels that require user attention and should
 * dim the background content.
 */
// chromatic-overlay-reviewed: the panel starts open
export const OverlayPanel: Story = {
  render: function OverlayPanelStory() {
    const [isPanelOpen, setIsPanelOpen] = useState(true);

    return (
      <Layout height="100dvh">
        <Layout.Panel
          hasTransition
          mode="overlay"
          side="right"
          size={300}
          isOpen={isPanelOpen}
          onOpenChange={setIsPanelOpen}
        >
          <Layout.PanelHeader
            isClosable
            title="Overlay Panel"
            onClose={() => setIsPanelOpen(false)}
          />
          <Layout.Content gap="1x">
            <Text>
              This panel has a backdrop overlay behind it. Click the overlay,
              press Escape, or focus the main content to close.
            </Text>
            <Text preset="t3" color="#dark-02">
              The overlay dims the main content to draw attention to the panel.
            </Text>
            <Button type="primary" onPress={() => setIsPanelOpen(false)}>
              Done
            </Button>
          </Layout.Content>
        </Layout.Panel>

        <Layout.Toolbar>
          <Space>
            <Button type="primary" onPress={() => setIsPanelOpen(true)}>
              Open Overlay Panel
            </Button>
            <Title level={4}>Overlay Mode Demo</Title>
          </Space>
        </Layout.Toolbar>

        <Layout.Content gap="2x">
          <Card>
            <Title level={5}>Background Content</Title>
            <Text>
              When the overlay panel is open, this content is dimmed. Click the
              backdrop, press Escape, or Shift+Tab from the panel into this
              content to dismiss the panel.
            </Text>
          </Card>
          <Card>
            <Text preset="t3" color="#dark-02">
              Use <Text monospace>mode=&quot;overlay&quot;</Text> for panels
              that need user attention and should visually separate from
              background content.
            </Text>
          </Card>
        </Layout.Content>
      </Layout>
    );
  },
};

/**
 * The overlay backdrop can be customized using the `overlayStyles` prop.
 * This example shows a darker overlay with custom fill color.
 */
// chromatic-overlay-reviewed: the panel starts open
export const OverlayPanelCustomStyling: Story = {
  render: function OverlayPanelCustomStylingStory() {
    const [isPanelOpen, setIsPanelOpen] = useState(true);

    return (
      <Layout height="100dvh">
        <Layout.Panel
          hasTransition
          mode="overlay"
          side="left"
          size={280}
          overlayStyles={{ fill: '#dark.5' }}
          isOpen={isPanelOpen}
          onOpenChange={setIsPanelOpen}
        >
          <Layout.PanelHeader
            isClosable
            title="Dark Overlay"
            onClose={() => setIsPanelOpen(false)}
          />
          <Layout.Content>
            <Text>
              This overlay uses a darker backdrop with{' '}
              <Text monospace>
                overlayStyles=&#123;&#123; fill: &apos;#dark.5&apos;
                &#125;&#125;
              </Text>
            </Text>
          </Layout.Content>
        </Layout.Panel>

        <Layout.Toolbar>
          <Button onPress={() => setIsPanelOpen(!isPanelOpen)}>
            Toggle Dark Overlay Panel
          </Button>
        </Layout.Toolbar>

        <Layout.Content>
          <Card>
            <Text>
              The <Text monospace>overlayStyles</Text> prop accepts any valid
              tasty styles.
            </Text>
          </Card>
        </Layout.Content>
      </Layout>
    );
  },
};

/**
 * When `isDismissable` is set to `false`, clicking the overlay, pressing Escape
 * or moving focus into the main content will not close the panel. The user must
 * use explicit controls to close it.
 */
// chromatic-overlay-reviewed: the panel starts open
export const OverlayPanelNotDismissable: Story = {
  render: function OverlayPanelNotDismissableStory() {
    const [isPanelOpen, setIsPanelOpen] = useState(true);

    return (
      <Layout height="100dvh">
        <Layout.Panel
          hasTransition
          mode="overlay"
          side="right"
          size={300}
          isDismissable={false}
          isOpen={isPanelOpen}
          onOpenChange={setIsPanelOpen}
        >
          <Layout.PanelHeader title="Required Action" />
          <Layout.Content gap="1x">
            <Text>
              This panel cannot be dismissed by clicking the overlay or pressing
              Escape.
            </Text>
            <Text preset="t3" color="#dark-02">
              Use this pattern when user must complete an action before
              continuing.
            </Text>
            <Button type="primary" onPress={() => setIsPanelOpen(false)}>
              Complete Action
            </Button>
          </Layout.Content>
        </Layout.Panel>

        <Layout.Toolbar>
          <Space>
            <Button type="primary" onPress={() => setIsPanelOpen(true)}>
              Open Non-Dismissable Panel
            </Button>
            <Title level={4}>Non-Dismissable Overlay</Title>
          </Space>
        </Layout.Toolbar>

        <Layout.Content>
          <Card>
            <Text>
              Set <Text monospace>isDismissable=&#123;false&#125;</Text> when
              the panel requires explicit user action to close.
            </Text>
          </Card>
        </Layout.Content>
      </Layout>
    );
  },
};

/**
 * Container centers content horizontally with constrained width (min: 40x, max: 120x).
 * Useful for forms, articles, and content that shouldn't span the full width.
 */
export const Container: Story = {
  render: () => (
    <Layout height="400px" fill="#dark.04">
      <Layout.Header title="Form Page" />
      <Layout.Container width="80%">
        <Card gap="1x">
          <Title level={4}>Sign Up Form</Title>
          <Text>
            This content is horizontally centered with a constrained max-width.
            It works well for forms, articles, and focused content.
          </Text>
          <Space flow="column">
            <Text preset="t3">• Min width: 40x (320px at default gap)</Text>
            <Text preset="t3">• Max width: 120x (960px at default gap)</Text>
            <Text preset="t3">• Content scrolls vertically when needed</Text>
          </Space>
          <Button type="primary">Submit</Button>
        </Card>
      </Layout.Container>
    </Layout>
  ),
};

/**
 * Center places content in the middle both horizontally and vertically.
 * Ideal for empty states, loading screens, and hero sections.
 */
export const Center: Story = {
  render: () => (
    <Layout height="400px" fill="#dark.04">
      <Layout.Center width="400px" gap="1x">
        <Title level={3}>!Welcome!</Title>
        <Text>
          This content is centered both horizontally and vertically.&#8203; Text
          is also center-aligned by default.
        </Text>
        <Space>
          <Button>Learn More</Button>
          <Button type="primary">Get Started</Button>
        </Space>
      </Layout.Center>
    </Layout>
  ),
};

/**
 * `Layout.Center` with `isGoldenRatio` shifts the content slightly above the
 * geometric center: ~38.2% of the empty space sits above the content and
 * ~61.8% below, following the golden ratio. The placement only kicks in while
 * the content fits inside the container; otherwise the regular centering and
 * scrolling behavior is preserved.
 */
export const CenterGoldenRatio: Story = {
  render: () => (
    <Layout flow="row" height="400px" fill="#dark.04" gap="1bw">
      <Layout.Center width="50%" gap="1x" fill="#white">
        <Title level={5} color="#dark-03">
          Default centering
        </Title>
        <Title level={3}>!Welcome!</Title>
        <Text>Content is placed at the geometric center.</Text>
        <Space>
          <Button>Learn More</Button>
          <Button type="primary">Get Started</Button>
        </Space>
      </Layout.Center>
      <Layout.Center isGoldenRatio width="50%" gap="1x" fill="#white">
        <Title level={5} color="#dark-03">
          isGoldenRatio
        </Title>
        <Title level={3}>!Welcome!</Title>
        <Text>Content sits slightly above the center (~38.2% / 61.8%).</Text>
        <Space>
          <Button>Learn More</Button>
          <Button type="primary">Get Started</Button>
        </Space>
      </Layout.Center>
    </Layout>
  ),
};

/**
 * The `doNotOverflow` prop controls the overflow behavior of the Layout root element.
 * By default, overflow is visible. When `doNotOverflow` is true, overflow is hidden.
 *
 * This is useful when you want to clip content that exceeds the Layout boundaries.
 */
export const OverflowControl: Story = {
  render: function OverflowControlStory() {
    const [doNotOverflow, setDoNotOverflow] = useState(false);

    return (
      <Block height="300px" padding="4x" fill="#dark.04">
        <Layout
          height="100%"
          width="300px"
          fill="#surface"
          doNotOverflow={doNotOverflow}
        >
          <Layout.Toolbar>
            <Button onPress={() => setDoNotOverflow(!doNotOverflow)}>
              {doNotOverflow ? 'Allow Overflow' : 'Prevent Overflow'}
            </Button>
            <Text>
              doNotOverflow:{' '}
              <Text.Strong>{doNotOverflow ? 'true' : 'false'}</Text.Strong>
            </Text>
          </Layout.Toolbar>
          <Block
            position="relative"
            width="150%"
            height="150px"
            fill="#purple.2"
            radius="1r"
            padding="1x"
            margin="1x"
          >
            <Text>
              This block is wider than the Layout. Toggle the button to see the
              difference between overflow: visible (default) and overflow:
              hidden.
            </Text>
          </Block>
        </Layout>
      </Block>
    );
  },
};

/**
 * Panels support CSS string values for `maxSize` like percentages.
 * This example sets `maxSize="50%"` to limit the panel to half the layout width.
 */
export const ResizablePanelWithPercentMax: Story = {
  render: function ResizablePanelWithPercentMaxStory() {
    const [size, setSize] = useState(250);

    return (
      <Layout height="100dvh">
        <Layout.Panel
          isResizable
          side="left"
          size={size}
          minSize={150}
          maxSize="50%"
          onSizeChange={setSize}
        >
          <Layout.PanelHeader title="Max 50%" />
          <Layout.Content>
            <Text>
              This panel is limited to 50% of the layout width. Drag the edge to
              resize (current: {size}px).
            </Text>
          </Layout.Content>
        </Layout.Panel>
        <Layout.Content>
          <Text>Main content area — always at least 50% wide.</Text>
        </Layout.Content>
      </Layout>
    );
  },
};

/**
 * When two resizable panels are on opposite sides, they enforce natural
 * boundaries so they never overlap. A minimum content area (default 320px)
 * is always reserved between them. Panels auto-shrink on container resize.
 */
export const NaturalBoundaries: Story = {
  render: function NaturalBoundariesStory() {
    const [leftSize, setLeftSize] = useState(300);
    const [rightSize, setRightSize] = useState(300);

    return (
      <Layout height="100dvh">
        <Layout.Panel
          isResizable
          side="left"
          size={leftSize}
          minSize={150}
          onSizeChange={setLeftSize}
        >
          <Layout.PanelHeader title="Left Panel" />
          <Layout.Content>
            <Text>Width: {leftSize}px</Text>
            <Text preset="t3" color="#dark-02">
              Try dragging — this panel cannot overlap the right panel, and at
              least 320px is reserved for the content area.
            </Text>
          </Layout.Content>
        </Layout.Panel>
        <Layout.Panel
          isResizable
          side="right"
          size={rightSize}
          minSize={150}
          onSizeChange={setRightSize}
        >
          <Layout.PanelHeader title="Right Panel" />
          <Layout.Content>
            <Text>Width: {rightSize}px</Text>
            <Text preset="t3" color="#dark-02">
              Both panels respect natural boundaries. Resize the browser window
              to see them auto-shrink.
            </Text>
          </Layout.Content>
        </Layout.Panel>
        <Layout.Content>
          <Card>
            <Title level={5}>Content Area</Title>
            <Text>
              This area is guaranteed to be at least 320px wide (the default{' '}
              <Text monospace>minContentSize</Text>). Neither panel can grow
              beyond the natural boundary.
            </Text>
          </Card>
        </Layout.Content>
      </Layout>
    );
  },
};

export const PanelAsTray: StoryObj<typeof Layout.Panel> = {
  args: {
    side: 'right',
    dialogProps: { type: 'tray' },
    dialogStyles: { padding: 0 },
  },
  argTypes: {
    dialogProps: {
      control: { type: 'object' },
      description:
        'DialogContainer props, including tray type and overlay-shell styles',
      table: { type: { summary: 'CubeDialogContainerProps' } },
    },
    dialogStyles: {
      control: { type: 'object' },
      description:
        'Styles for the inner Dialog root, separate from inline panel styles',
      table: { type: { summary: 'Styles' } },
    },
  },
  render: function PanelAsTrayStory({
    dialogProps,
    dialogStyles,
    side = 'right',
    ...args
  }: CubeLayoutPanelProps) {
    const [isOpen, setOpen] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const dimensions = {
      width: expanded ? '100dvw' : '(100dvw - 2x)',
      height: expanded ? '100dvh' : '60dvh',
    };

    return (
      <Layout height="100dvh">
        <Layout.Content>
          <Title level={3}>Workbook</Title>
          <Text>The page stays visible behind the modal tray.</Text>
          <Button onPress={() => setOpen(true)}>Open chat tray</Button>
        </Layout.Content>
        <Layout.Panel
          {...args}
          side={side}
          mode="dialog"
          aria-label="Chat"
          isDialogOpen={isOpen}
          onDialogOpenChange={setOpen}
          dialogProps={{
            ...dialogProps,
            styles: mergeStyles(dimensions, dialogProps?.styles),
          }}
          dialogStyles={mergeStyles(
            dimensions,
            { radius: expanded ? 0 : '1cr top' },
            dialogStyles,
          )}
        >
          <Layout height="100%">
            <Layout.Toolbar>
              <Title>Chat</Title>
              <Space>
                <Button type="clear" onPress={() => setExpanded(!expanded)}>
                  {expanded ? 'Collapse' : 'Expand'}
                </Button>
                <Button type="clear" onPress={() => setOpen(false)}>
                  Close chat
                </Button>
              </Space>
            </Layout.Toolbar>
            <ClearSlots>
              <Layout.Content>
                {Array.from({ length: 20 }, (_, index) => (
                  <Text key={index}>
                    Reply {index + 1}: explore the workbook without losing your
                    draft.
                  </Text>
                ))}
              </Layout.Content>
              <Layout.Footer>
                <TextArea
                  aria-label="Message"
                  autoFocus
                  fieldStyles={{ width: '100%' }}
                  width="100%"
                  placeholder="Ask about this workbook"
                />
              </Layout.Footer>
            </ClearSlots>
          </Layout>
        </Layout.Panel>
      </Layout>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Open chat tray' }),
    );
    const dialog = await within(document.body).findByRole('dialog', {
      name: 'Chat',
    });
    await waitFor(() => {
      expect(dialog).toBeVisible();
      expect(dialog.getBoundingClientRect().height).toBeCloseTo(
        window.innerHeight * 0.6,
        0,
      );
    });
  },
};
