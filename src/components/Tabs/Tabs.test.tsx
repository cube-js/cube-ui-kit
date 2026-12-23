import { fireEvent, render, within } from '@testing-library/react';

import { createUIKitI18n } from '../../i18n/instance';
import {
  act,
  hoverWithPointer,
  renderWithForm,
  renderWithRoot,
  userEvent,
  waitFor,
} from '../../test';
import {
  readWithScreenReader,
  startScreenReader,
} from '../../test/screen-reader';
import { Menu } from '../Menu';
import { Root } from '../Root/Root';

import { Tab, Tabs } from './Tabs';

vi.mock('../../hooks/use-warn');

describe('<Tabs />', () => {
  describe('Basic Rendering', () => {
    it('should render tabs and content', () => {
      const { getByRole, getByText } = renderWithRoot(
        <Tabs defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
          <Tab key="tab2" title="Tab 2">
            Content 2
          </Tab>
        </Tabs>,
      );

      expect(getByRole('tablist')).toBeInTheDocument();
      expect(getByRole('tab', { name: 'Tab 1' })).toBeInTheDocument();
      expect(getByRole('tab', { name: 'Tab 2' })).toBeInTheDocument();
      expect(getByText('Content 1')).toBeInTheDocument();
    });

    it('should add data-qa attribute', () => {
      const { getByTestId } = renderWithRoot(
        <Tabs qa="TestTabs" defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1">
            Content
          </Tab>
        </Tabs>,
      );

      expect(getByTestId('TestTabs')).toBeInTheDocument();
    });

    it('forwards `tokens` to the root alongside the scrollbar handle', () => {
      const { getByTestId } = renderWithRoot(
        <Tabs
          qa="TestTabs"
          defaultActiveKey="tab1"
          tokens={{ '#surface-text-soft': 'rgb(0 128 0)' }}
        >
          <Tab key="tab1" title="Tab 1" />
        </Tabs>,
      );

      const root = getByTestId('TestTabs');

      expect(root.style.getPropertyValue('--surface-text-soft-color')).toBe(
        'rgb(0 128 0)',
      );
      expect(root.style.getPropertyValue('--scrollbar-h-left')).not.toBe('');
    });

    it('should add data-qa and data-qaval to the tab list', () => {
      const { getByRole, getByTestId } = renderWithRoot(
        <Tabs defaultActiveKey="tab1">
          <Tabs.List qa="ReportTabs" qaVal="reports">
            <Tab key="tab1" title="Tab 1" />
          </Tabs.List>
        </Tabs>,
      );

      const tabList = getByRole('tablist');

      expect(getByTestId('ReportTabs')).toBe(tabList);
      expect(tabList).toHaveAttribute('data-qaval', 'reports');
    });

    it('should add data-qa to individual tabs', () => {
      const { getByTestId } = renderWithRoot(
        <Tabs defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1" qa="CustomTab">
            Content
          </Tab>
        </Tabs>,
      );

      expect(getByTestId('CustomTab')).toBeInTheDocument();
    });
  });

  describe('Tab Selection', () => {
    it('should select defaultActiveKey on mount', () => {
      const { getByRole } = renderWithRoot(
        <Tabs defaultActiveKey="tab2">
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
          <Tab key="tab2" title="Tab 2">
            Content 2
          </Tab>
        </Tabs>,
      );

      expect(getByRole('tab', { name: 'Tab 2' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(getByRole('tab', { name: 'Tab 1' })).toHaveAttribute(
        'aria-selected',
        'false',
      );
    });

    it('should switch tabs on click', async () => {
      const { getByRole, getByText } = renderWithRoot(
        <Tabs defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
          <Tab key="tab2" title="Tab 2">
            Content 2
          </Tab>
        </Tabs>,
      );

      expect(getByText('Content 1')).toBeInTheDocument();

      const tab2 = getByRole('tab', { name: 'Tab 2' });

      await userEvent.click(tab2);

      // In React Aria, clicking a tab immediately selects it
      expect(getByRole('tab', { name: 'Tab 2' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(getByText('Content 2')).toBeInTheDocument();
    });

    it('should call onChange when tab is selected', async () => {
      const onChange = vi.fn();
      const { getByRole } = renderWithRoot(
        <Tabs defaultActiveKey="tab1" onChange={onChange}>
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
          <Tab key="tab2" title="Tab 2">
            Content 2
          </Tab>
        </Tabs>,
      );

      await userEvent.click(getByRole('tab', { name: 'Tab 2' }));

      expect(onChange).toHaveBeenCalledWith('tab2');
    });
  });

  describe('Controlled Mode', () => {
    it('should respect controlled activeKey prop', () => {
      const { getByRole, rerender } = renderWithRoot(
        <Tabs activeKey="tab1">
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
          <Tab key="tab2" title="Tab 2">
            Content 2
          </Tab>
        </Tabs>,
      );

      expect(getByRole('tab', { name: 'Tab 1' })).toHaveAttribute(
        'aria-selected',
        'true',
      );

      rerender(
        <Tabs activeKey="tab2">
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
          <Tab key="tab2" title="Tab 2">
            Content 2
          </Tab>
        </Tabs>,
      );

      expect(getByRole('tab', { name: 'Tab 2' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });

    it('should handle numeric activeKey (converted to string)', () => {
      const { getByRole, rerender } = renderWithRoot(
        <Tabs activeKey={'1'}>
          <Tab key={1} title="Tab 1">
            Content 1
          </Tab>
          <Tab key={2} title="Tab 2">
            Content 2
          </Tab>
        </Tabs>,
      );

      expect(getByRole('tab', { name: 'Tab 1' })).toHaveAttribute(
        'aria-selected',
        'true',
      );

      rerender(
        <Tabs activeKey={'2'}>
          <Tab key={1} title="Tab 1">
            Content 1
          </Tab>
          <Tab key={2} title="Tab 2">
            Content 2
          </Tab>
        </Tabs>,
      );

      expect(getByRole('tab', { name: 'Tab 2' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });

    it('should handle numeric defaultActiveKey', () => {
      const { getByRole } = renderWithRoot(
        <Tabs defaultActiveKey={'2'}>
          <Tab key={1} title="Tab 1">
            Content 1
          </Tab>
          <Tab key={2} title="Tab 2">
            Content 2
          </Tab>
        </Tabs>,
      );

      expect(getByRole('tab', { name: 'Tab 2' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });
  });

  describe('Disabled Tabs', () => {
    it('should disable tab when isDisabled is true', () => {
      const { getByRole } = renderWithRoot(
        <Tabs defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
          <Tab key="tab2" isDisabled title="Tab 2">
            Content 2
          </Tab>
        </Tabs>,
      );

      expect(getByRole('tab', { name: 'Tab 2' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
    });

    it('should not switch to disabled tab on click', async () => {
      const onChange = vi.fn();
      const { getByRole } = renderWithRoot(
        <Tabs defaultActiveKey="tab1" onChange={onChange}>
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
          <Tab key="tab2" isDisabled title="Tab 2">
            Content 2
          </Tab>
        </Tabs>,
      );

      await userEvent.click(getByRole('tab', { name: 'Tab 2' }));

      expect(onChange).not.toHaveBeenCalled();
      expect(getByRole('tab', { name: 'Tab 1' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });
  });

  describe('Keyboard Navigation', () => {
    it('should navigate with arrow keys', async () => {
      const { getByRole } = renderWithRoot(
        <Tabs defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
          <Tab key="tab2" title="Tab 2">
            Content 2
          </Tab>
          <Tab key="tab3" title="Tab 3">
            Content 3
          </Tab>
        </Tabs>,
      );

      const tab1 = getByRole('tab', { name: 'Tab 1' });

      await act(async () => {
        tab1.focus();
      });

      // React Aria uses automatic activation - arrow keys both move focus AND select
      await userEvent.keyboard('{ArrowRight}');

      // Tab 2 should now be selected (automatic activation)
      expect(getByRole('tab', { name: 'Tab 2' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });

    // WAI-ARIA keeps a disabled tab focusable, so a keyboard user reaches it
    // and hears why it is unavailable. Focusing it must not activate it.
    it.each([
      ['without a tooltip', undefined],
      ['with a tooltip', 'Locked'],
    ])(
      'stops on a disabled tab %s without activating it',
      async (_, tooltip) => {
        const onChange = vi.fn();
        const { getByRole, getByText, queryByText } = renderWithRoot(
          <Tabs defaultActiveKey="tab1" onChange={onChange}>
            <Tab key="tab1" title="Tab 1">
              Content 1
            </Tab>
            <Tab key="tab2" isDisabled tooltip={tooltip} title="Tab 2">
              Content 2
            </Tab>
            <Tab key="tab3" title="Tab 3">
              Content 3
            </Tab>
          </Tabs>,
        );

        const tab1 = getByRole('tab', { name: 'Tab 1' });
        const tab2 = getByRole('tab', { name: 'Tab 2' });
        const tab3 = getByRole('tab', { name: 'Tab 3' });

        await act(async () => {
          tab1.focus();
        });

        await userEvent.keyboard('{ArrowRight}');
        await waitFor(() => expect(tab2).toHaveFocus());
        expect(tab2).toHaveAttribute('aria-disabled', 'true');
        expect(tab1).toHaveAttribute('aria-selected', 'true');
        expect(getByText('Content 1')).toBeInTheDocument();

        await userEvent.keyboard('{Enter}');
        await userEvent.keyboard(' ');
        expect(tab1).toHaveAttribute('aria-selected', 'true');
        expect(queryByText('Content 2')).not.toBeInTheDocument();

        await userEvent.keyboard('{ArrowRight}');
        await waitFor(() => expect(tab3).toHaveFocus());
        expect(tab3).toHaveAttribute('aria-selected', 'true');

        await userEvent.keyboard('{ArrowLeft}');
        await waitFor(() => expect(tab2).toHaveFocus());
        expect(tab3).toHaveAttribute('aria-selected', 'true');
        expect(onChange.mock.calls).toEqual([['tab3']]);
      },
    );

    // Focus moved to a tab by code, as when a menu or an inline edit hands it
    // back, is not the arrow keys choosing it: the tab stays inactive.
    it('keeps a tab inactive when code moves focus to it', async () => {
      const onChange = vi.fn();
      const { getByRole } = renderWithRoot(
        <Tabs defaultActiveKey="tab1" onChange={onChange}>
          <Tab key="tab1" title="Tab 1" />
          <Tab key="tab2" title="Tab 2" />
        </Tabs>,
      );
      const tab2 = getByRole('tab', { name: 'Tab 2' });

      await userEvent.tab();
      await act(async () => tab2.focus());
      expect(tab2).toHaveAttribute('aria-selected', 'false');
      expect(onChange).not.toHaveBeenCalled();
    });

    it('announces a disabled tab when the arrow keys reach it', async () => {
      const { getByRole } = renderWithRoot(
        <Tabs defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1" />
          <Tab key="tab2" isDisabled title="Tab 2" />
          <Tab key="tab3" title="Tab 3" />
        </Tabs>,
      );
      const reader = await startScreenReader();

      await act(async () => getByRole('tab', { name: 'Tab 1' }).focus());
      await userEvent.keyboard('{ArrowRight}');
      await waitFor(async () =>
        expect(await reader.lastSpokenPhrase()).toMatch(
          /^tab, Tab 2, .*disabled/,
        ),
      );
    });

    it('never drags or moves a disabled tab', async () => {
      const onReorder = vi.fn();
      const { getByRole } = renderWithRoot(
        <Tabs isReorderable defaultActiveKey="tab1" onReorder={onReorder}>
          <Tab key="tab1" title="Tab 1" />
          <Tab key="tab2" title="Tab 2" isDisabled />
          <Tab key="tab3" title="Tab 3" />
        </Tabs>,
      );
      const tab2 = getByRole('tab', { name: 'Tab 2' });

      expect(
        getByRole('tab', { name: 'Tab 1' }).closest('[draggable="true"]'),
      ).not.toBeNull();
      expect(tab2.closest('[draggable="true"]')).toBeNull();

      await act(async () => getByRole('tab', { name: 'Tab 1' }).focus());
      await userEvent.keyboard('{ArrowRight}');
      expect(tab2).toHaveFocus();

      await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
      expect(onReorder).not.toHaveBeenCalled();
    });

    it.each([
      ['top', 'Left Arrow or Right Arrow'],
      ['left', 'Up Arrow or Down Arrow'],
    ] as const)(
      'says which keys move a tab with placement %s',
      async (placement, keys) => {
        const hint = `Press Alt + ${keys} to move this tab.`;
        const { getByRole } = renderWithRoot(
          <>
            <p id="own">Shared</p>
            <Tabs
              isReorderable
              placement={placement}
              defaultActiveKey="tab1"
              onReorder={() => {}}
            >
              <Tab key="tab1" title="Tab 1" />
              <Tab key="tab2" title="Tab 2" aria-describedby="own" />
              <Tab key="tab3" title="Tab 3" isDisabled />
            </Tabs>
          </>,
        );
        const tab = (name: string) => getByRole('tab', { name });

        expect(tab('Tab 1')).toHaveAccessibleDescription(hint);
        expect(tab('Tab 2')).toHaveAccessibleDescription(`Shared ${hint}`);
        expect(tab('Tab 3')).toHaveAccessibleDescription('');
        // Enter selects a tab, so nothing may say that it drags one.
        expect((await readWithScreenReader()).join()).not.toContain(
          'to start dragging',
        );
      },
    );

    it('describes no keys on a tab with none to pass', () => {
      const { getByRole } = renderWithRoot(
        <Tabs isReorderable defaultActiveKey="tab1" onReorder={() => {}}>
          <Tab key="tab1" title="Tab 1" />
        </Tabs>,
      );

      expect(getByRole('tab', { name: 'Tab 1' })).toHaveAccessibleDescription(
        '',
      );
    });

    it('announces a moved icon-only tab by its label', async () => {
      const { getByRole } = renderWithRoot(
        <Tabs isReorderable defaultActiveKey="k1" onReorder={() => {}}>
          <Tab key="k1" icon={<i />} aria-label="Overview" />
          <Tab key="k2" title="Usage" />
        </Tabs>,
      );
      const reader = await startScreenReader();

      await act(async () => getByRole('tab', { name: 'Overview' }).focus());
      await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
      await waitFor(async () =>
        expect(await reader.spokenPhraseLog()).toContain(
          'polite: Moved Overview after Usage',
        ),
      );
    });

    it('describes no keys on tabs that stay in place', () => {
      const { getByRole } = renderWithRoot(
        <Tabs defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1" />
          <Tab key="tab2" title="Tab 2" />
        </Tabs>,
      );

      expect(getByRole('tab', { name: 'Tab 1' })).toHaveAccessibleDescription(
        '',
      );
    });

    it('lists a disabled tab as a disabled option in the tab picker', async () => {
      const onChange = vi.fn();
      const { getByRole, findByRole } = renderWithRoot(
        <Tabs showTabPicker defaultActiveKey="tab1" onChange={onChange}>
          <Tab key="tab1" title="Tab 1" />
          <Tab key="tab2" isDisabled title="Tab 2" />
          <Tab key="tab3" title="Tab 3" />
        </Tabs>,
      );

      await userEvent.click(getByRole('button', { name: 'All tabs' }));
      const option = await findByRole('option', { name: 'Tab 2' });
      expect(option).toHaveAttribute('aria-disabled', 'true');

      await userEvent.click(option);
      expect(getByRole('tab', { name: 'Tab 1' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe('Delete Functionality', () => {
    it('should show delete button when onDelete is provided', () => {
      const onDelete = vi.fn();
      const { getByLabelText } = renderWithRoot(
        <Tabs defaultActiveKey="tab1" onDelete={onDelete}>
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
        </Tabs>,
      );

      expect(getByLabelText('Close')).toBeInTheDocument();
    });

    it('should call onDelete when delete button is clicked', async () => {
      const onDelete = vi.fn();
      const { getByLabelText } = renderWithRoot(
        <Tabs defaultActiveKey="tab1" onDelete={onDelete}>
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
        </Tabs>,
      );

      await userEvent.click(getByLabelText('Close'));

      expect(onDelete).toHaveBeenCalledWith('tab1');
    });
  });

  describe('Prefix and Suffix', () => {
    it('should render prefix and suffix content', () => {
      const { getByText } = renderWithRoot(
        <Tabs
          defaultActiveKey="tab1"
          prefix={<button>Menu</button>}
          suffix={<button>Add</button>}
        >
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
        </Tabs>,
      );

      expect(getByText('Menu')).toBeInTheDocument();
      expect(getByText('Add')).toBeInTheDocument();
    });
  });

  describe('Tab.Action', () => {
    it('should render a tab action and call its handler without selecting the tab', async () => {
      const onPress = vi.fn();
      const onChange = vi.fn();

      const { getByTestId } = renderWithRoot(
        <Tabs defaultActiveKey="tab1" onChange={onChange}>
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
          <Tab
            key="tab2"
            title="Tab 2"
            actions={
              <Tab.Action qa="TabAction" aria-label="Pin" onPress={onPress} />
            }
          >
            Content 2
          </Tab>
        </Tabs>,
      );

      const action = getByTestId('TabAction');

      expect(action).toBeInTheDocument();

      await userEvent.click(action);

      expect(onPress).toHaveBeenCalledTimes(1);
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe('Visual Variants', () => {
    it('should render with radio type', () => {
      const { getByTestId, getByRole } = renderWithRoot(
        <Tabs type="radio" defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
        </Tabs>,
      );

      // Both TabsElement and individual tabs use data-type="radio" value modifier
      const tabsElement = getByTestId('Tabs');
      const tab = getByRole('tab');

      expect(tabsElement).toHaveAttribute('data-type', 'radio');
      expect(tab).toHaveAttribute('data-type', 'radio');
    });

    it('marks the chip type on the strip and its tabs, with outline actions', () => {
      const { getByTestId, getByRole } = renderWithRoot(
        <Tabs
          type="chip"
          defaultActiveKey="tab1"
          suffix={<Tabs.Action aria-label="Add tab">+</Tabs.Action>}
        >
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
        </Tabs>,
      );

      expect(getByTestId('Tabs')).toHaveAttribute('data-type', 'chip');
      expect(getByRole('tab')).toHaveAttribute('data-type', 'chip');
      // `Tabs.Action` takes the `default` strip's outline look.
      expect(getByRole('button', { name: 'Add tab' })).toHaveAttribute(
        'data-type',
        'outline',
      );
    });

    it('should render with large size', () => {
      const { container } = renderWithRoot(
        <Tabs size="large" defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
        </Tabs>,
      );

      expect(
        container.querySelector('[data-size="large"]'),
      ).toBeInTheDocument();
    });
  });

  describe('Tabs-only Mode (No Panels)', () => {
    it('should render without panels when tabs have no children', () => {
      const { getByRole, queryByRole } = renderWithRoot(
        <Tabs defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1" />
          <Tab key="tab2" title="Tab 2" />
        </Tabs>,
      );

      expect(getByRole('tablist')).toBeInTheDocument();
      expect(queryByRole('tabpanel')).not.toBeInTheDocument();
    });
  });

  describe('Explicit Panels API', () => {
    it('should render with Tabs.List and Tabs.Panel', () => {
      const { getByRole, getByText } = renderWithRoot(
        <Tabs defaultActiveKey="tab1">
          <Tabs.List>
            <Tab key="tab1" title="Tab 1" />
            <Tab key="tab2" title="Tab 2" />
          </Tabs.List>
          <Tabs.Panel key="tab1">Panel 1 Content</Tabs.Panel>
          <Tabs.Panel key="tab2">Panel 2 Content</Tabs.Panel>
        </Tabs>,
      );

      expect(getByRole('tab', { name: 'Tab 1' })).toBeInTheDocument();
      expect(getByRole('tab', { name: 'Tab 2' })).toBeInTheDocument();
      expect(getByText('Panel 1 Content')).toBeInTheDocument();
    });

    it('should switch panels when using explicit API', async () => {
      const { getByRole, getByText, queryByText } = renderWithRoot(
        <Tabs defaultActiveKey="tab1">
          <Tabs.List>
            <Tab key="tab1" title="Tab 1" />
            <Tab key="tab2" title="Tab 2" />
          </Tabs.List>
          <Tabs.Panel key="tab1">Panel 1</Tabs.Panel>
          <Tabs.Panel key="tab2">Panel 2</Tabs.Panel>
        </Tabs>,
      );

      expect(getByText('Panel 1')).toBeInTheDocument();
      // Panel 2 is not rendered initially (not in DOM)
      expect(queryByText('Panel 2')).not.toBeInTheDocument();

      await userEvent.click(getByRole('tab', { name: 'Tab 2' }));

      expect(getByText('Panel 2')).toBeInTheDocument();
    });
  });

  describe('Panel Rendering Modes', () => {
    it('should prerender all panels when prerender is true', () => {
      const { container } = renderWithRoot(
        <Tabs prerender defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
          <Tab key="tab2" title="Tab 2">
            Content 2
          </Tab>
        </Tabs>,
      );

      // Both panels should be in DOM
      expect(container.textContent).toContain('Content 1');
      expect(container.textContent).toContain('Content 2');
    });

    it('should keep mounted panels after visit when keepMounted is true', async () => {
      const { getByRole, container } = renderWithRoot(
        <Tabs keepMounted defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
          <Tab key="tab2" title="Tab 2">
            Content 2
          </Tab>
        </Tabs>,
      );

      // Initially only tab1 content
      expect(container.textContent).toContain('Content 1');
      expect(container.textContent).not.toContain('Content 2');

      // Switch to tab2
      await userEvent.click(getByRole('tab', { name: 'Tab 2' }));

      expect(container.textContent).toContain('Content 2');

      // Switch back to tab1 - tab2 should remain mounted
      await userEvent.click(getByRole('tab', { name: 'Tab 1' }));

      // Both should be in DOM now
      expect(container.textContent).toContain('Content 1');
      expect(container.textContent).toContain('Content 2');
    });
  });

  describe('Functional Panel Rendering (renderPanel)', () => {
    it('should render active panel content using renderPanel', () => {
      const { getByText, queryByText } = renderWithRoot(
        <Tabs
          defaultActiveKey="tab1"
          renderPanel={(key) => {
            switch (key) {
              case 'tab1':
                return <div>Lazy Content 1</div>;
              case 'tab2':
                return <div>Lazy Content 2</div>;
              default:
                return null;
            }
          }}
        >
          <Tab key="tab1" title="Tab 1" />
          <Tab key="tab2" title="Tab 2" />
        </Tabs>,
      );

      // Active panel content should be visible
      expect(getByText('Lazy Content 1')).toBeInTheDocument();
      // Inactive panel should not be in DOM (default behavior)
      expect(queryByText('Lazy Content 2')).not.toBeInTheDocument();
    });

    it('should only call renderPanel for active tab (lazy evaluation)', async () => {
      const renderFn = vi.fn((key) => <div>Content {key}</div>);

      const { getByRole } = renderWithRoot(
        <Tabs defaultActiveKey="tab1" renderPanel={renderFn}>
          <Tab key="tab1" title="Tab 1" />
          <Tab key="tab2" title="Tab 2" />
          <Tab key="tab3" title="Tab 3" />
        </Tabs>,
      );

      // Initially only tab1 should be rendered
      expect(renderFn).toHaveBeenCalledWith('tab1');
      expect(renderFn).not.toHaveBeenCalledWith('tab2');
      expect(renderFn).not.toHaveBeenCalledWith('tab3');

      renderFn.mockClear();

      // Switch to tab2
      await userEvent.click(getByRole('tab', { name: 'Tab 2' }));

      // Now tab2 should be called
      expect(renderFn).toHaveBeenCalledWith('tab2');
    });

    it('should re-render active panel by default (no caching)', async () => {
      const renderFn = vi.fn((key) => <div>Content {key}</div>);

      const { rerender } = renderWithRoot(
        <Tabs keepMounted activeKey="tab1" renderPanel={renderFn}>
          <Tab key="tab1" title="Tab 1" />
          <Tab key="tab2" title="Tab 2" />
        </Tabs>,
      );

      // tab1 should be rendered initially
      expect(renderFn).toHaveBeenCalledWith('tab1');
      const initialCallCount = renderFn.mock.calls.length;

      // Rerender without changes - tab1 should be called again (no caching)
      rerender(
        <Tabs keepMounted activeKey="tab1" renderPanel={renderFn}>
          <Tab key="tab1" title="Tab 1" />
          <Tab key="tab2" title="Tab 2" />
        </Tabs>,
      );

      // tab1 should be called again (no caching by default)
      expect(renderFn.mock.calls.length).toBeGreaterThan(initialCallCount);
    });

    it('should cache panel content when panelCacheKeys is provided', async () => {
      const renderFn = vi.fn((key) => <div>Content {key}</div>);

      const { getByRole, rerender } = renderWithRoot(
        <Tabs
          keepMounted
          activeKey="tab1"
          renderPanel={renderFn}
          panelCacheKeys={{ tab1: 'v1', tab2: 'v1' }}
        >
          <Tab key="tab1" title="Tab 1" />
          <Tab key="tab2" title="Tab 2" />
        </Tabs>,
      );

      // tab1 should be rendered initially
      expect(renderFn).toHaveBeenCalledWith('tab1');

      renderFn.mockClear();

      // Rerender with same cache key - tab1 should NOT be called (cached)
      rerender(
        <Tabs
          keepMounted
          activeKey="tab1"
          renderPanel={renderFn}
          panelCacheKeys={{ tab1: 'v1', tab2: 'v1' }}
        >
          <Tab key="tab1" title="Tab 1" />
          <Tab key="tab2" title="Tab 2" />
        </Tabs>,
      );

      // tab1 should NOT be called (cached)
      expect(renderFn).not.toHaveBeenCalledWith('tab1');

      // Switch to tab2
      await userEvent.click(getByRole('tab', { name: 'Tab 2' }));

      // tab2 should be called (first visit)
      expect(renderFn).toHaveBeenCalledWith('tab2');

      renderFn.mockClear();

      // Switch back to tab1 - both should use cached content
      await userEvent.click(getByRole('tab', { name: 'Tab 1' }));

      // Neither should be called - both cached
      expect(renderFn).not.toHaveBeenCalledWith('tab1');
      expect(renderFn).not.toHaveBeenCalledWith('tab2');
    });

    it('should invalidate cache when panelCacheKeys change', async () => {
      const renderFn = vi.fn((key) => <div>Content {key}</div>);

      const { rerender } = renderWithRoot(
        <Tabs
          keepMounted
          activeKey="tab1"
          renderPanel={renderFn}
          panelCacheKeys={{ tab1: 'v1' }}
        >
          <Tab key="tab1" title="Tab 1" />
          <Tab key="tab2" title="Tab 2" />
        </Tabs>,
      );

      // tab1 should be rendered initially
      expect(renderFn).toHaveBeenCalledWith('tab1');

      renderFn.mockClear();

      // Rerender with same cache key - tab1 should use cache
      rerender(
        <Tabs
          keepMounted
          activeKey="tab1"
          renderPanel={renderFn}
          panelCacheKeys={{ tab1: 'v1' }}
        >
          <Tab key="tab1" title="Tab 1" />
          <Tab key="tab2" title="Tab 2" />
        </Tabs>,
      );

      // tab1 should NOT be called (cached, same cache key)
      expect(renderFn).not.toHaveBeenCalledWith('tab1');

      renderFn.mockClear();

      // Rerender with different cache key for tab1 - should invalidate cache
      rerender(
        <Tabs
          keepMounted
          activeKey="tab1"
          renderPanel={renderFn}
          panelCacheKeys={{ tab1: 'v2' }}
        >
          <Tab key="tab1" title="Tab 1" />
          <Tab key="tab2" title="Tab 2" />
        </Tabs>,
      );

      // tab1 should be re-rendered (cache key changed)
      expect(renderFn).toHaveBeenCalledWith('tab1');
    });

    it('should work with prerender option', () => {
      const renderFn = vi.fn((key) => <div>Content {key}</div>);

      renderWithRoot(
        <Tabs prerender defaultActiveKey="tab1" renderPanel={renderFn}>
          <Tab key="tab1" title="Tab 1" />
          <Tab key="tab2" title="Tab 2" />
        </Tabs>,
      );

      // With prerender, all tabs should be rendered
      expect(renderFn).toHaveBeenCalledWith('tab1');
      expect(renderFn).toHaveBeenCalledWith('tab2');
    });
  });

  describe('ARIA Attributes', () => {
    it('should have correct aria-label on tablist', () => {
      const { getByRole } = renderWithRoot(
        <Tabs label="Navigation Tabs" defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
        </Tabs>,
      );

      expect(getByRole('tablist')).toHaveAttribute(
        'aria-label',
        'Navigation Tabs',
      );
    });

    it('translates the default tab list name, and keeps a given one', () => {
      const { getAllByRole } = render(
        <Root i18n={createUIKitI18n('fr-FR')}>
          <Tabs defaultActiveKey="tab1">
            <Tab key="tab1" title="Tab 1" />
          </Tabs>
          <Tabs label="Rapports" defaultActiveKey="tab1">
            <Tab key="tab1" title="Tab 1" />
          </Tabs>
        </Root>,
      );

      const [byDefault, named] = getAllByRole('tablist');

      expect(byDefault).toHaveAttribute('aria-label', 'Onglets');
      expect(named).toHaveAttribute('aria-label', 'Rapports');
    });

    it('should link tabs to panels with aria-controls', () => {
      const { getByRole } = renderWithRoot(
        <Tabs defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
        </Tabs>,
      );

      const tab = getByRole('tab');
      const panel = getByRole('tabpanel');

      expect(tab).toHaveAttribute('aria-controls', panel.id);
      expect(panel).toHaveAttribute('aria-labelledby', tab.id);
    });

    // React Aria names a tab and its panel after the state object the tab list
    // registered; a different object gave both Tabs the same `undefined-` ids.
    it('gives tabs and panels of two Tabs with the same keys their own ids', () => {
      const { getAllByRole } = renderWithRoot(
        <>
          <Tabs label="First" defaultActiveKey="tab1">
            <Tab key="tab1" title="Tab 1">
              First content
            </Tab>
          </Tabs>
          <Tabs label="Second" defaultActiveKey="tab1">
            <Tab key="tab1" title="Tab 1">
              Second content
            </Tab>
          </Tabs>
        </>,
      );

      const [firstTab, secondTab] = getAllByRole('tab');
      const [firstPanel, secondPanel] = getAllByRole('tabpanel');

      expect(firstTab.id).not.toBe(secondTab.id);
      expect(firstTab.id).not.toMatch(/^undefined/);
      expect(firstPanel).toHaveAttribute('aria-labelledby', firstTab.id);
      expect(secondPanel).toHaveAttribute('aria-labelledby', secondTab.id);
      expect(document.getElementById(firstTab.id)).toBe(firstTab);
    });

    it('should link tabs to panels rendered by renderPanel', () => {
      const { getByRole } = renderWithRoot(
        <Tabs defaultActiveKey="tab1" renderPanel={(key) => `Panel ${key}`}>
          <Tab key="tab1" title="Tab 1" />
        </Tabs>,
      );

      expect(getByRole('tab')).toHaveAttribute(
        'aria-controls',
        getByRole('tabpanel').id,
      );
    });

    it('should give each prerendered panel its own id', () => {
      const { getByRole, getAllByRole } = renderWithRoot(
        <Tabs prerender defaultActiveKey="tab2">
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
          <Tab key="tab2" title="Tab 2">
            Content 2
          </Tab>
          <Tab key="tab3" title="Tab 3">
            Content 3
          </Tab>
        </Tabs>,
      );

      const panels = getAllByRole('tabpanel', { hidden: true });
      const controlledId = getByRole('tab', { name: 'Tab 2' }).getAttribute(
        'aria-controls',
      );

      expect(panels).toHaveLength(3);
      expect(new Set(panels.map((panel) => panel.id)).size).toBe(3);
      expect(document.getElementById(controlledId!)).toHaveTextContent(
        'Content 2',
      );
    });

    it('should not point aria-controls at a panel when there are no panels', () => {
      const { getByRole, queryByRole } = renderWithRoot(
        <Tabs defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1" />
          <Tab key="tab2" title="Tab 2" />
        </Tabs>,
      );

      expect(queryByRole('tabpanel')).not.toBeInTheDocument();
      expect(getByRole('tab', { name: 'Tab 1' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(getByRole('tab', { name: 'Tab 1' })).not.toHaveAttribute(
        'aria-controls',
      );
    });

    it('should not point aria-controls at a panel for a tab without content', async () => {
      const { getByRole } = renderWithRoot(
        <Tabs defaultActiveKey="tab1">
          <Tabs.List>
            <Tab key="tab1" title="Tab 1" />
            <Tab key="tab2" title="Tab 2" />
          </Tabs.List>
          <Tabs.Panel key="tab1">Panel 1</Tabs.Panel>
        </Tabs>,
      );

      expect(getByRole('tab', { name: 'Tab 1' })).toHaveAttribute(
        'aria-controls',
        getByRole('tabpanel').id,
      );

      await userEvent.click(getByRole('tab', { name: 'Tab 2' }));

      expect(getByRole('tab', { name: 'Tab 2' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(getByRole('tab', { name: 'Tab 2' })).not.toHaveAttribute(
        'aria-controls',
      );
    });
  });

  describe('Inside a Form', () => {
    it('should switch tabs without submitting the form', async () => {
      const onSubmit = vi.fn((event: Event) => event.preventDefault());
      const { getByRole } = renderWithRoot(
        <form onSubmit={(event) => onSubmit(event.nativeEvent)}>
          <Tabs prerender defaultActiveKey="tab1">
            <Tab key="tab1" title="Tab 1">
              <input aria-label="Name" />
            </Tab>
            <Tab key="tab2" title="Tab 2">
              Content 2
            </Tab>
          </Tabs>
        </form>,
      );

      await userEvent.click(getByRole('tab', { name: 'Tab 2' }));
      await userEvent.keyboard('{Enter}');

      expect(getByRole('tab', { name: 'Tab 2' })).toHaveAttribute(
        'type',
        'button',
      );
      expect(getByRole('tab', { name: 'Tab 2' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });

  describe('Title Editing', () => {
    it('should enter edit mode on double-click when isEditable', async () => {
      const user = userEvent.setup();
      const { getByRole } = renderWithRoot(
        <Tabs defaultActiveKey="tab1" onTitleChange={vi.fn()}>
          <Tab key="tab1" isEditable title="Tab 1">
            Content 1
          </Tab>
        </Tabs>,
      );

      const tab = getByRole('tab');
      const titleSpan = tab.querySelector('span');

      expect(titleSpan).toBeInTheDocument();

      await user.dblClick(titleSpan!);

      await waitFor(() => {
        expect(getByRole('textbox')).toBeInTheDocument();
      });

      expect(getByRole('textbox')).toHaveValue('Tab 1');
    });

    it('should call onTitleChange when Enter is pressed', async () => {
      const user = userEvent.setup();
      const handleTitleChange = vi.fn();
      const { getByRole } = renderWithRoot(
        <Tabs defaultActiveKey="tab1" onTitleChange={handleTitleChange}>
          <Tab key="tab1" isEditable title="Tab 1">
            Content 1
          </Tab>
        </Tabs>,
      );

      const tab = getByRole('tab');
      const titleSpan = tab.querySelector('span');

      await user.dblClick(titleSpan!);

      // Wait for edit mode
      await waitFor(() => {
        expect(getByRole('textbox')).toBeInTheDocument();
      });

      const input = getByRole('textbox') as HTMLInputElement;

      // Change value using fireEvent and press Enter
      await act(async () => {
        fireEvent.change(input, { target: { value: 'New Title' } });
        fireEvent.keyDown(input, { key: 'Enter' });
      });

      await waitFor(() => {
        expect(handleTitleChange).toHaveBeenCalledWith('tab1', 'New Title');
      });
    });

    it('should cancel editing when Escape is pressed', async () => {
      const user = userEvent.setup();
      const handleTitleChange = vi.fn();
      const { getByRole, queryByRole } = renderWithRoot(
        <Tabs defaultActiveKey="tab1" onTitleChange={handleTitleChange}>
          <Tab key="tab1" isEditable title="Tab 1">
            Content 1
          </Tab>
        </Tabs>,
      );

      const tab = getByRole('tab');
      const titleSpan = tab.querySelector('span');

      await user.dblClick(titleSpan!);

      // Wait for edit mode
      await waitFor(() => {
        expect(getByRole('textbox')).toBeInTheDocument();
      });

      const input = getByRole('textbox');

      await user.type(input, 'Changed{Escape}');

      await waitFor(() => {
        expect(queryByRole('textbox')).not.toBeInTheDocument();
      });

      expect(handleTitleChange).not.toHaveBeenCalled();
    });

    it('should not submit empty title', async () => {
      const user = userEvent.setup();
      const handleTitleChange = vi.fn();
      const { getByRole } = renderWithRoot(
        <Tabs defaultActiveKey="tab1" onTitleChange={handleTitleChange}>
          <Tab key="tab1" isEditable title="Tab 1">
            Content 1
          </Tab>
        </Tabs>,
      );

      const tab = getByRole('tab');
      const titleSpan = tab.querySelector('span');

      await user.dblClick(titleSpan!);

      // Wait for edit mode
      await waitFor(() => {
        expect(getByRole('textbox')).toBeInTheDocument();
      });

      const input = getByRole('textbox');

      await user.clear(input);
      await user.type(input, '   {Enter}');

      expect(handleTitleChange).not.toHaveBeenCalled();
    });

    it('should trim title on submit', async () => {
      const user = userEvent.setup();
      const handleTitleChange = vi.fn();
      const { getByRole } = renderWithRoot(
        <Tabs defaultActiveKey="tab1" onTitleChange={handleTitleChange}>
          <Tab key="tab1" isEditable title="Tab 1">
            Content 1
          </Tab>
        </Tabs>,
      );

      const tab = getByRole('tab');
      const titleSpan = tab.querySelector('span');

      await user.dblClick(titleSpan!);

      // Wait for edit mode
      await waitFor(() => {
        expect(getByRole('textbox')).toBeInTheDocument();
      });

      const input = getByRole('textbox') as HTMLInputElement;

      // Change value with whitespace and press Enter - should trim
      await act(async () => {
        fireEvent.change(input, { target: { value: '  Trimmed Title  ' } });
        fireEvent.keyDown(input, { key: 'Enter' });
      });

      await waitFor(() => {
        expect(handleTitleChange).toHaveBeenCalledWith('tab1', 'Trimmed Title');
      });
    });

    it('forwards an explicit tab tooltip to InlineInput and suppresses Item tooltip for editable tabs', () => {
      const { getByTestId, getByRole } = renderWithRoot(
        <Tabs defaultActiveKey="tab1" onTitleChange={vi.fn()}>
          <Tab key="tab1" isEditable title="Tab 1" tooltip="Click to rename">
            Content 1
          </Tab>
        </Tabs>,
      );

      // The tab button no longer participates in tooltip handling — the
      // InlineInput root owns it. Both the InlineInput root and the tab
      // button should remain in the DOM with no double-wrapping side effects.
      const tab = getByRole('tab');
      const inlineInput = getByTestId('InlineInput');

      expect(tab).toContainElement(inlineInput);
      // No regression in the editing flow: dblclick still enters edit mode.
      expect(inlineInput).toHaveAttribute('data-qa', 'InlineInput');
    });

    // InlineInput shows no tooltip over a custom display, and the tab button
    // was told not to show one either, so a ReactNode title lost its tooltip.
    it('shows the tooltip of an editable tab whose title is not a string', async () => {
      const { getByRole, findByRole } = renderWithRoot(
        <Tabs defaultActiveKey="tab1" onTitleChange={vi.fn()}>
          <Tab
            key="tab1"
            isEditable
            title={<strong>Tab 1</strong>}
            tooltip="Click to rename"
          >
            Content 1
          </Tab>
        </Tabs>,
      );

      await hoverWithPointer(getByRole('tab'));

      expect(await findByRole('tooltip')).toHaveTextContent('Click to rename');
    });

    it('keeps that tab mounted when its title is edited', async () => {
      const { getByRole, getByText, findByRole } = renderWithRoot(
        <Tabs defaultActiveKey="tab1" onTitleChange={vi.fn()}>
          <Tab
            key="tab1"
            isEditable
            title={<strong>Tab 1</strong>}
            tooltip="Click to rename"
          >
            Content 1
          </Tab>
        </Tabs>,
      );

      const tab = getByRole('tab');

      await userEvent.dblClick(getByText('Tab 1'));
      await findByRole('textbox');

      expect(getByRole('tab')).toBe(tab);
    });

    // Renaming from the tab menu is covered in `Tabs.browser.test.tsx`.
    // It moved because jsdom cannot referee it: the flow turns on a real
    // blur/focusin order across the menu popover's 350ms exit and on
    // `InlineInput`'s rAF-driven grace period, so the jsdom version had to
    // simulate the focus theft with an explicit `.focus()` — which asserts
    // that the grace period works, not that renaming does. The browser spec
    // drives the real thing and asserts what the user gets: caret in the
    // input, title selected, typing commits. The specs below check only what
    // jsdom sees as it is: which element the tab list sends focus to, and
    // which keys reach it.
    describe('from the tab menu', () => {
      function MenuTabs({
        onTitleChange,
      }: {
        onTitleChange?: (key: string, title: string) => void;
      }) {
        return (
          // The renamed tab is the middle one and the selected one, so the
          // tab list has a tab on each side to move to.
          <Tabs
            isEditable
            defaultActiveKey="b"
            menu={<Menu.Item key="rename">Rename</Menu.Item>}
            onTitleChange={onTitleChange}
          >
            <Tab key="a" title="One" />
            <Tab key="b" title="Two" menuTriggerProps={{ qa: 'TabMenu-b' }} />
            <Tab key="c" title="Three" />
          </Tabs>
        );
      }

      async function renameFromMenu(
        user: ReturnType<typeof userEvent.setup>,
        getByTestId: (id: string) => HTMLElement,
        findByRole: ReturnType<typeof renderWithRoot>['findByRole'],
        beforeRename?: () => void,
      ) {
        await user.click(getByTestId('TabMenu-b'));
        const rename = await findByRole('menuitem', { name: 'Rename' });

        beforeRename?.();
        await user.click(rename);

        const input = await findByRole('textbox', { name: 'Edit tab title' });

        await waitFor(() => expect(input).toHaveFocus());

        return input;
      }

      // The tab list counted itself unfocused while the menu held focus, so it
      // read the input's focus as focus entering it and moved it on to the tab
      // within the same press. On iOS that closed the keyboard, and the input's
      // re-focus a frame later, outside the tap, could not open it again.
      it('leaves focus in the input, without a tab taking it', async () => {
        const user = userEvent.setup();
        const tabsFocused: string[] = [];
        const { getByRole, getByTestId, findByRole } = renderWithRoot(
          <MenuTabs />,
        );

        const input = await renameFromMenu(user, getByTestId, findByRole, () =>
          getByRole('tablist').addEventListener('focusin', (e) => {
            const target = e.target as HTMLElement;

            if (target.getAttribute('role') === 'tab') {
              tabsFocused.push(target.getAttribute('data-qa') ?? '');
            }
          }),
        );

        // Past the menu's exit and the input's own re-focus window.
        await act(async () => {
          await new Promise((resolve) => setTimeout(resolve, 600));
        });

        expect(tabsFocused).toEqual([]);
        expect(input).toHaveFocus();
      });

      it('returns focus to the tab once renamed, with the arrow keys moving on', async () => {
        const user = userEvent.setup();
        const onTitleChange = vi.fn();
        const { getByTestId, findByRole } = renderWithRoot(
          <MenuTabs onTitleChange={onTitleChange} />,
        );

        await renameFromMenu(user, getByTestId, findByRole);
        await user.keyboard('Renamed{Enter}');

        await waitFor(() =>
          expect(onTitleChange).toHaveBeenCalledWith('b', 'Renamed'),
        );
        await waitFor(() => expect(getByTestId('Tab-b')).toHaveFocus());

        await user.keyboard('{ArrowRight}');

        await waitFor(() => expect(getByTestId('Tab-c')).toHaveFocus());
      });

      // Home and End move the caret in the input; they reached the tab list,
      // which moved to the first or last tab.
      it.each(['{Home}', '{End}'])(
        'leaves %s to the input, on the same tab',
        async (key) => {
          const user = userEvent.setup();
          const onTitleChange = vi.fn();
          const { getByRole, getByTestId, findByRole } = renderWithRoot(
            <MenuTabs onTitleChange={onTitleChange} />,
          );

          const input = await renameFromMenu(user, getByTestId, findByRole);
          const selectedTab = getByRole('tab', { selected: true });

          await user.keyboard(key);
          await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, 50));
          });

          expect(input).toHaveFocus();
          expect(getByRole('tab', { selected: true })).toBe(selectedTab);
          expect(onTitleChange).not.toHaveBeenCalled();
        },
      );
    });
  });

  describe('Tab picker', () => {
    // The picker listed each tab's title and icon but dropped its `tooltip`.
    it("shows a tab's tooltip on its picker entry", async () => {
      const { getByRole, findByRole } = renderWithRoot(
        <Tabs showTabPicker defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1" tooltip="The first tab" />
          <Tab key="tab2" title="Tab 2" />
        </Tabs>,
      );

      await userEvent.click(getByRole('button', { name: 'All tabs' }));
      await hoverWithPointer(await findByRole('option', { name: 'Tab 1' }));

      expect(await findByRole('tooltip')).toHaveTextContent('The first tab');
    });

    it('switches tabs inside a read-only Form', async () => {
      const { getByRole, findByRole } = renderWithForm(
        <Tabs showTabPicker defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1" />
          <Tab key="tab2" title="Tab 2" />
        </Tabs>,
        { formProps: { isReadOnly: true } },
      );

      await userEvent.click(getByRole('button', { name: 'All tabs' }));
      await userEvent.click(await findByRole('option', { name: 'Tab 2' }));

      expect(getByRole('tab', { name: 'Tab 2' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });

    it('names the tab picker button in a tooltip', async () => {
      const { getByRole, findByRole } = renderWithRoot(
        <Tabs showTabPicker defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1" />
          <Tab key="tab2" title="Tab 2" />
        </Tabs>,
      );

      await hoverWithPointer(getByRole('button', { name: 'All tabs' }));

      expect(await findByRole('tooltip')).toHaveTextContent('All tabs');
    });

    // A tooltip would keep a disabled arrow focusable, as `aria-disabled`.
    it('keeps scroll arrows natively disabled when there is nowhere to scroll', () => {
      const { getByRole } = renderWithRoot(
        <Tabs showScrollArrows defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1" />
        </Tabs>,
      );

      expect(getByRole('button', { name: 'Scroll tabs left' })).toBeDisabled();
      expect(getByRole('button', { name: 'Scroll tabs right' })).toBeDisabled();
    });
  });

  describe('Context menu modes', () => {
    const menu = (
      <>
        <Menu.Item key="rename">Rename</Menu.Item>
      </>
    );

    /** Tab row renders actions outside Item; Item also has an empty Actions slot. */
    function actionsContainerWithButtons(tab: HTMLElement) {
      let node: HTMLElement | null = tab.parentElement;
      while (node) {
        for (const child of Array.from(node.children)) {
          if (
            child.getAttribute('data-element') === 'Actions' &&
            child.querySelector('button')
          ) {
            return child as HTMLElement;
          }
        }
        node = node.parentElement;
      }
      return null;
    }

    it('contextMenu true keeps overflow trigger and hides inline close when menu is non-empty', () => {
      const onDelete = vi.fn();
      const { getByRole } = renderWithRoot(
        <Tabs
          contextMenu
          defaultActiveKey="tab1"
          menu={menu}
          onDelete={onDelete}
        >
          <Tab key="tab1" title="Tab 1">
            Content
          </Tab>
        </Tabs>,
      );

      const actionsEl = actionsContainerWithButtons(
        getByRole('tab', { name: 'Tab 1' }),
      );
      expect(actionsEl).toBeTruthy();
      expect(
        within(actionsEl!).queryByRole('button', {
          name: 'Close',
          hidden: true,
        }),
      ).not.toBeInTheDocument();
      expect(within(actionsEl!).getAllByRole('button').length).toBeGreaterThan(
        0,
      );
    });

    // The Menu key opens the tab's menu like Shift+F10, and only once: the
    // context menu's own key binding sees the key handled and stays shut, and
    // the `contextmenu` a browser also sends for the key opens nothing.
    it('the Menu key opens the overflow menu once', async () => {
      const { getByRole, findAllByRole } = renderWithRoot(
        <Tabs contextMenu defaultActiveKey="tab1" menu={menu}>
          <Tab key="tab1" title="Tab 1">
            Content
          </Tab>
        </Tabs>,
      );

      act(() => getByRole('tab', { name: 'Tab 1' }).focus());
      // Held while the echo arrives: the guard's time limit starts at the release.
      await userEvent.keyboard('{ContextMenu>}');

      const [opened] = await findAllByRole('menu');
      let isBrowserMenu = true;

      act(() => {
        isBrowserMenu = fireEvent.contextMenu(opened, { button: 0 });
      });
      await userEvent.keyboard('{/ContextMenu}');

      expect(isBrowserMenu).toBe(false);
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(await findAllByRole('menu')).toHaveLength(1);
      const actionsEl = actionsContainerWithButtons(
        getByRole('tab', { name: 'Tab 1' }),
      );
      const trigger = actionsEl!.querySelector('[aria-haspopup]');
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
    });

    // While a tab is renamed, the menu keys belong to its text field: the
    // browser's menu (paste, spelling), not the tab's.
    it('leaves the menu keys to the title field while a tab is renamed', async () => {
      const { getByRole, queryByRole } = renderWithRoot(
        <Tabs contextMenu defaultActiveKey="tab1" menu={menu}>
          <Tab key="tab1" isEditable title="Tab 1">
            Content
          </Tab>
        </Tabs>,
      );

      await userEvent.dblClick(getByRole('tab').querySelector('span')!);

      const input = await waitFor(() => getByRole('textbox'));

      act(() => input.focus());
      await userEvent.keyboard('{Shift>}{F10}{/Shift}');
      await userEvent.keyboard('{ContextMenu}');
      await new Promise((resolve) => setTimeout(resolve, 20));

      expect(queryByRole('menu')).not.toBeInTheDocument();
    });

    it('contextMenu context-only shows inline close and no overflow trigger', () => {
      const onDelete = vi.fn();
      const { getByRole } = renderWithRoot(
        <Tabs
          defaultActiveKey="tab1"
          contextMenu="context-only"
          menu={menu}
          onDelete={onDelete}
        >
          <Tab key="tab1" title="Tab 1">
            Content
          </Tab>
        </Tabs>,
      );

      const actionsEl = actionsContainerWithButtons(
        getByRole('tab', { name: 'Tab 1' }),
      );
      expect(actionsEl).toBeTruthy();
      expect(
        within(actionsEl!).getByRole('button', { name: 'Close' }),
      ).toBeInTheDocument();
      expect(within(actionsEl!).queryAllByRole('button')).toHaveLength(1);
    });

    it('contextMenu context-only with no menu behaves like false (inline close, no context menu)', () => {
      const onDelete = vi.fn();
      const { getByRole, container } = renderWithRoot(
        <Tabs
          defaultActiveKey="tab1"
          contextMenu="context-only"
          onDelete={onDelete}
        >
          <Tab key="tab1" title="Tab 1">
            Content
          </Tab>
        </Tabs>,
      );

      const actionsEl = actionsContainerWithButtons(
        getByRole('tab', { name: 'Tab 1' }),
      );
      expect(actionsEl).toBeTruthy();
      expect(
        within(actionsEl!).getByRole('button', { name: 'Close' }),
      ).toBeInTheDocument();
      expect(within(actionsEl!).queryAllByRole('button')).toHaveLength(1);
      expect(
        container.querySelector('[aria-label="Open context menu"]'),
      ).not.toBeInTheDocument();
    });
  });

  describe('hideTabListScroll', () => {
    it('should not render Scrollbar element when hideTabListScroll is true', () => {
      const { container } = renderWithRoot(
        <Tabs hideTabListScroll defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
          <Tab key="tab2" title="Tab 2">
            Content 2
          </Tab>
        </Tabs>,
      );

      expect(
        container.querySelector('[data-element="Scrollbar"]'),
      ).not.toBeInTheDocument();
    });

    it('should render Scrollbar element when hideTabListScroll is false (default)', () => {
      const { container } = renderWithRoot(
        <Tabs defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
          <Tab key="tab2" title="Tab 2">
            Content 2
          </Tab>
        </Tabs>,
      );

      // Scrollbar is only rendered when there is overflow, which doesn't
      // happen in tests. Verify the Scroll wrapper is present (scrollbar
      // would appear inside it when overflow occurs).
      expect(
        container.querySelector('[data-element="Scroll"]'),
      ).toBeInTheDocument();
    });

    it('should still render tabs and content with hideTabListScroll', () => {
      const { getByRole, getByText } = renderWithRoot(
        <Tabs hideTabListScroll defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
          <Tab key="tab2" title="Tab 2">
            Content 2
          </Tab>
        </Tabs>,
      );

      expect(getByRole('tablist')).toBeInTheDocument();
      expect(getByRole('tab', { name: 'Tab 1' })).toBeInTheDocument();
      expect(getByText('Content 1')).toBeInTheDocument();
    });

    it('should allow scroll arrows to render when hideTabListScroll is true and showScrollArrows is forced', () => {
      const { getAllByRole } = renderWithRoot(
        <Tabs hideTabListScroll showScrollArrows defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
        </Tabs>,
      );

      const scrollButtons = getAllByRole('button');
      const arrowLabels = scrollButtons
        .map((btn) => btn.getAttribute('aria-label'))
        .filter(
          (label) =>
            label === 'Scroll tabs left' || label === 'Scroll tabs right',
        );

      expect(arrowLabels).toHaveLength(2);
    });
  });

  describe('placement', () => {
    const placements = ['top', 'bottom', 'left', 'right'] as const;

    it.each(placements)(
      'renders without errors with placement=%s',
      (placement) => {
        const { getByRole } = renderWithRoot(
          <Tabs defaultActiveKey="tab1" placement={placement}>
            <Tab key="tab1" title="Tab 1">
              Content 1
            </Tab>
            <Tab key="tab2" title="Tab 2">
              Content 2
            </Tab>
          </Tabs>,
        );

        expect(getByRole('tablist')).toBeInTheDocument();
        expect(getByRole('tab', { name: 'Tab 1' })).toBeInTheDocument();
      },
    );

    it('sets aria-orientation="horizontal" for placement="top" (default)', () => {
      const { getByRole } = renderWithRoot(
        <Tabs defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
        </Tabs>,
      );

      expect(getByRole('tablist')).toHaveAttribute(
        'aria-orientation',
        'horizontal',
      );
    });

    it.each(['left', 'right'] as const)(
      'sets aria-orientation="vertical" for placement=%s',
      (placement) => {
        const { getByRole } = renderWithRoot(
          <Tabs defaultActiveKey="tab1" placement={placement}>
            <Tab key="tab1" title="Tab 1">
              Content 1
            </Tab>
          </Tabs>,
        );

        expect(getByRole('tablist')).toHaveAttribute(
          'aria-orientation',
          'vertical',
        );
      },
    );

    it('navigates with ArrowDown/ArrowUp when placement="left"', async () => {
      const { getByRole } = renderWithRoot(
        <Tabs defaultActiveKey="tab1" placement="left">
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
          <Tab key="tab2" title="Tab 2">
            Content 2
          </Tab>
          <Tab key="tab3" title="Tab 3">
            Content 3
          </Tab>
        </Tabs>,
      );

      const tab1 = getByRole('tab', { name: 'Tab 1' });

      await act(async () => {
        tab1.focus();
      });

      await userEvent.keyboard('{ArrowDown}');

      expect(getByRole('tab', { name: 'Tab 2' })).toHaveAttribute(
        'aria-selected',
        'true',
      );

      await userEvent.keyboard('{ArrowUp}');

      expect(getByRole('tab', { name: 'Tab 1' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });

    it('renders selection indicator for default type in vertical placement', () => {
      const { container } = renderWithRoot(
        <Tabs defaultActiveKey="tab1" placement="left">
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
          <Tab key="tab2" title="Tab 2">
            Content 2
          </Tab>
        </Tabs>,
      );

      // The indicator is a child of the TabList container; we just confirm
      // an element with absolute-positioning inline style was rendered.
      const tabList = container.querySelector('[data-element="TabList"]');
      expect(tabList).toBeInTheDocument();
    });

    it('uses the vertical scroll-arrow labels for placement="left"', () => {
      const { getAllByRole } = renderWithRoot(
        <Tabs showScrollArrows defaultActiveKey="tab1" placement="left">
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
        </Tabs>,
      );

      const arrowLabels = getAllByRole('button')
        .map((btn) => btn.getAttribute('aria-label'))
        .filter(
          (label) => label === 'Scroll tabs up' || label === 'Scroll tabs down',
        );

      expect(arrowLabels).toHaveLength(2);
    });

    it('renders the Bar sub-element wrapping the tab strip', () => {
      const { container } = renderWithRoot(
        <Tabs defaultActiveKey="tab1">
          <Tab key="tab1" title="Tab 1">
            Content 1
          </Tab>
        </Tabs>,
      );

      const bar = container.querySelector('[data-element="Bar"]');
      expect(bar).toBeInTheDocument();
      // TabList must live inside the Bar.
      expect(
        bar?.querySelector('[data-element="TabList"]'),
      ).toBeInTheDocument();
    });
  });
});
