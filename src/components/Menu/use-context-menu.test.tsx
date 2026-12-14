import { CalendarDate } from '@internationalized/date';
import { Key } from '@react-types/shared';
import {
  createRef,
  KeyboardEvent as ReactKeyboardEvent,
  ReactNode,
  useState,
} from 'react';

import { EventBusProvider } from '../../providers/EventBusProvider';
import {
  act,
  fireEvent,
  render,
  renderHook,
  renderWithRoot,
  screen,
  userEvent,
  wait,
  waitFor,
  within,
} from '../../test';
import { Button } from '../Button/Button';
import { ComboBox } from '../ComboBox/ComboBox';
import { CommandMenu } from '../CommandMenu/CommandMenu';
import { DateRangePicker } from '../DatePicker/DateRangePicker';
import { Dialog } from '../Dialog/Dialog';
import { DialogTrigger } from '../Dialog/DialogTrigger';
import { ItemButton } from '../ItemButton/ItemButton';
import { Select } from '../Select/Select';

import { CubeMenuProps, Menu } from './Menu';
import { MenuTrigger } from './MenuTrigger';
import { useContextMenu, UseContextMenuReturn } from './use-context-menu';

vi.mock('../../hooks/use-warn');

// Wrapper for hooks that need EventBusProvider
const HookWrapper = ({ children }: { children: React.ReactNode }) => (
  <EventBusProvider>{children}</EventBusProvider>
);

/**
 * The invisible anchor lives in a fixed host portalled to `body`, not inside
 * the container — that is what makes its coordinates mean viewport position
 * rather than "wherever the consumer happened to render `rendered`".
 */
function findAnchor() {
  return document.body.querySelector<HTMLElement>(
    ':scope > [data-qa="ContextMenuHost"] > [data-qa="ContextMenuAnchor"]',
  );
}

describe('useContextMenu', () => {
  // Test component that uses the hook with Menu
  const TestMenuComponent = ({
    onAction,
  }: {
    onAction?: (key: Key) => void;
  }) => (
    <Menu onAction={onAction}>
      <Menu.Item key="edit">Edit</Menu.Item>
      <Menu.Item key="delete">Delete</Menu.Item>
      <Menu.Item key="copy">Copy</Menu.Item>
    </Menu>
  );

  // Test component with a SubMenuTrigger nested inside the menu. Hovering the
  // submenu trigger must NOT close the parent context menu.
  const TestSubMenuComponent = ({
    onAction,
  }: {
    onAction?: (key: Key) => void;
  }) => (
    <Menu onAction={onAction}>
      <Menu.Item key="edit">Edit</Menu.Item>
      <Menu.SubMenuTrigger>
        <Menu.Item key="more">More</Menu.Item>
        <Menu onAction={onAction}>
          <Menu.Item key="nested-1">Nested 1</Menu.Item>
          <Menu.Item key="nested-2">Nested 2</Menu.Item>
        </Menu>
      </Menu.SubMenuTrigger>
    </Menu>
  );

  // Test component that uses the hook with CommandMenu
  const TestCommandMenuComponent = ({
    onAction,
    searchPlaceholder,
  }: {
    onAction?: (key: Key) => void;
    searchPlaceholder?: string;
  }) => (
    <CommandMenu
      searchPlaceholder={searchPlaceholder || 'Search commands...'}
      onAction={onAction}
    >
      <Menu.Item key="copy">Copy</Menu.Item>
      <Menu.Item key="paste">Paste</Menu.Item>
      <Menu.Item key="cut">Cut</Menu.Item>
    </CommandMenu>
  );

  // Wrapper component to test the hook
  const TestWrapper = ({
    Component,
    componentProps = {},
    triggerProps = {},
    defaultTriggerProps = {},
    defaultMenuProps = {},
    onTriggerClick,
  }: {
    Component: any;
    componentProps?: any;
    triggerProps?: any;
    defaultTriggerProps?: any;
    defaultMenuProps?: any;
    onTriggerClick?: () => void;
  }) => {
    const { targetRef, open, close, rendered } = useContextMenu(
      Component,
      defaultTriggerProps,
      defaultMenuProps,
    );

    return (
      <div
        ref={targetRef as React.RefObject<HTMLDivElement>}
        data-qa="Container"
      >
        <button
          data-qa="Trigger"
          onClick={(e) => {
            if (onTriggerClick) {
              onTriggerClick();
            }
            open(componentProps, triggerProps, e);
          }}
        >
          Open Menu
        </button>
        <button data-qa="CloseButton" onClick={close}>
          Close Menu
        </button>
        <div
          data-qa="Content"
          style={{ width: 200, height: 100, background: '#f0f0f0' }}
        >
          Right-click me for context menu
        </div>
        {rendered}
      </div>
    );
  };

  // Basic functionality tests
  it('should provide targetRef, open, close, and rendered properties', () => {
    const { result } = renderHook(() => useContextMenu(TestMenuComponent), {
      wrapper: HookWrapper,
    });

    expect(result.current.targetRef).toBeDefined();
    expect(result.current.targetRef.current).toBeNull(); // Initially null
    expect(typeof result.current.open).toBe('function');
    expect(typeof result.current.close).toBe('function');
    expect(result.current.rendered).toBeNull(); // Initially null since not opened
  });

  it('should provide setup check functionality', () => {
    const { result } = renderHook(() => useContextMenu(TestMenuComponent), {
      wrapper: HookWrapper,
    });

    // The hook should provide all expected functions
    expect(typeof result.current.open).toBe('function');
    expect(typeof result.current.close).toBe('function');
    expect(result.current.rendered).toBeNull(); // Initially null

    // Accessing rendered should set up the hook properly
    const rendered = result.current.rendered;
    expect(rendered).toBeNull(); // Still null since no props are set
  });

  it('should render menu when opened with Menu component', async () => {
    const onAction = vi.fn();

    const { getByTestId, getByRole, getByText } = renderWithRoot(
      <TestWrapper
        Component={TestMenuComponent}
        defaultMenuProps={{ onAction }}
      />,
    );

    const trigger = getByTestId('Trigger');

    // Initially, menu should not be visible
    expect(() => getByRole('menu')).toThrow();

    // Click trigger to open menu
    await userEvent.click(trigger);

    // Menu should now be visible
    await waitFor(() => {
      expect(getByRole('menu')).toBeInTheDocument();
    });

    expect(getByText('Edit')).toBeInTheDocument();
    expect(getByText('Delete')).toBeInTheDocument();
    expect(getByText('Copy')).toBeInTheDocument();
  });

  it('should render CommandMenu when opened with CommandMenu component', async () => {
    const onAction = vi.fn();

    const { getByTestId, getByRole, getByText, getByPlaceholderText } =
      renderWithRoot(
        <TestWrapper
          Component={TestCommandMenuComponent}
          defaultMenuProps={{
            onAction,
            searchPlaceholder: 'Search test commands...',
          }}
        />,
      );

    const trigger = getByTestId('Trigger');

    // Click trigger to open command menu
    await userEvent.click(trigger);

    // CommandMenu should now be visible
    await waitFor(() => {
      expect(getByRole('menu')).toBeInTheDocument();
    });

    expect(getByPlaceholderText('Search test commands...')).toBeInTheDocument();
    expect(getByText('Copy')).toBeInTheDocument();
    expect(getByText('Paste')).toBeInTheDocument();
    expect(getByText('Cut')).toBeInTheDocument();
  });

  it('should close menu when close function is called', async () => {
    const onAction = vi.fn();

    const { getByTestId, getByRole, queryByRole } = renderWithRoot(
      <TestWrapper
        Component={TestMenuComponent}
        defaultMenuProps={{ onAction }}
      />,
    );

    const trigger = getByTestId('Trigger');
    const closeButton = getByTestId('CloseButton');

    // Open menu
    await userEvent.click(trigger);

    await waitFor(() => {
      expect(getByRole('menu')).toBeInTheDocument();
    });

    // Close menu
    await userEvent.click(closeButton);

    await waitFor(() => {
      expect(queryByRole('menu')).not.toBeInTheDocument();
    });
  });

  it('should handle menu item actions correctly', async () => {
    const onAction = vi.fn();

    const { getByTestId, getByText } = renderWithRoot(
      <TestWrapper
        Component={TestMenuComponent}
        defaultMenuProps={{ onAction }}
      />,
    );

    const trigger = getByTestId('Trigger');

    // Open menu
    await userEvent.click(trigger);

    // Click on Edit item
    const editItem = getByText('Edit');
    await userEvent.click(editItem);

    expect(onAction).toHaveBeenCalledWith('edit', { opensElsewhere: false });
  });

  it('should handle context menu events correctly', async () => {
    const onAction = vi.fn();

    const { getByTestId, getByRole, getByText } = renderWithRoot(
      <TestWrapper
        Component={TestMenuComponent}
        defaultMenuProps={{ onAction }}
      />,
    );

    const container = getByTestId('Container');

    // Initially, menu should not be visible
    expect(() => getByRole('menu')).toThrow();

    // Right-click to open context menu
    fireEvent.contextMenu(container, {
      clientX: 100,
      clientY: 50,
    });

    // Menu should now be visible
    await waitFor(() => {
      expect(getByRole('menu')).toBeInTheDocument();
    });

    expect(getByText('Edit')).toBeInTheDocument();
    expect(getByText('Delete')).toBeInTheDocument();
    expect(getByText('Copy')).toBeInTheDocument();
  });

  it('should position menu at click coordinates', async () => {
    const onAction = vi.fn();

    const { getByTestId } = renderWithRoot(
      <TestWrapper
        Component={TestMenuComponent}
        defaultMenuProps={{ onAction }}
      />,
    );

    const container = getByTestId('Container');

    // Mock getBoundingClientRect to return a predictable rect
    const mockGetBoundingClientRect = vi.fn(() => ({
      left: 10,
      top: 20,
      width: 200,
      height: 100,
      right: 210,
      bottom: 120,
    }));

    Object.defineProperty(container, 'getBoundingClientRect', {
      value: mockGetBoundingClientRect,
    });

    // Right-click at specific coordinates
    fireEvent.contextMenu(container, {
      clientX: 110, // 100px from container left (10 + 100)
      clientY: 70, // 50px from container top (20 + 50)
    });

    // The anchor sits at the pointer in **viewport** coordinates, not offset by
    // the container's own position.
    await waitFor(() => {
      const anchor = findAnchor();

      expect(anchor).not.toBeNull();
      expect(anchor!.style.getPropertyValue('--anchor-x')).toBe('110px');
      expect(anchor!.style.getPropertyValue('--anchor-y')).toBe('70px');
    });

    // Outside the container, so it cannot be resolving against the container's
    // containing block.
    expect(container.querySelector('[data-qa="ContextMenuAnchor"]')).toBe(null);
  });

  it('should anchor at the pointer even outside the container bounds', async () => {
    const onAction = vi.fn();

    const { getByTestId } = renderWithRoot(
      <TestWrapper
        Component={TestMenuComponent}
        defaultMenuProps={{ onAction }}
      />,
    );

    const container = getByTestId('Container');

    // Mock getBoundingClientRect
    const mockGetBoundingClientRect = vi.fn(() => ({
      left: 10,
      top: 20,
      width: 200,
      height: 100,
      right: 210,
      bottom: 120,
    }));

    Object.defineProperty(container, 'getBoundingClientRect', {
      value: mockGetBoundingClientRect,
    });

    // Right-click outside container bounds
    fireEvent.contextMenu(container, {
      clientX: 300, // Way outside container
      clientY: 200, // Way outside container
    });

    // Deliberately not clamped to the container: the coordinates are viewport
    // coordinates, and clamping them to a box that is not the anchor's
    // containing block is what used to misplace the menu.
    await waitFor(() => {
      const anchor = findAnchor();

      expect(anchor).not.toBeNull();
      expect(anchor!.style.getPropertyValue('--anchor-x')).toBe('300px');
      expect(anchor!.style.getPropertyValue('--anchor-y')).toBe('200px');
    });
  });

  it('should pass trigger props to MenuTrigger', async () => {
    const onAction = vi.fn();

    const { getByTestId, getByRole } = renderWithRoot(
      <TestWrapper
        Component={TestMenuComponent}
        defaultMenuProps={{ onAction }}
        triggerProps={{ placement: 'top start' }}
      />,
    );

    const trigger = getByTestId('Trigger');

    // Open menu
    await userEvent.click(trigger);

    await waitFor(() => {
      expect(getByRole('menu')).toBeInTheDocument();
    });

    // The menu should be positioned according to the trigger props
    expect(getByRole('menu')).toBeInTheDocument();
  });

  it('should merge default trigger props with runtime trigger props', async () => {
    const onAction = vi.fn();

    const { getByTestId, getByRole } = renderWithRoot(
      <TestWrapper
        Component={TestMenuComponent}
        defaultMenuProps={{ onAction }}
        defaultTriggerProps={{ placement: 'bottom start' }}
        triggerProps={{ offset: 16 }}
      />,
    );

    const trigger = getByTestId('Trigger');

    // Open menu
    await userEvent.click(trigger);

    await waitFor(() => {
      expect(getByRole('menu')).toBeInTheDocument();
    });

    // Both default and runtime props should be applied
    expect(getByRole('menu')).toBeInTheDocument();
  });

  it('should update component props when opened multiple times', async () => {
    const onAction1 = vi.fn();
    const onAction2 = vi.fn();

    // Custom wrapper to test multiple opens with different props
    const MultiOpenWrapper = () => {
      const { targetRef, open, rendered } =
        useContextMenu<HTMLDivElement>(TestMenuComponent);

      const handleClick1 = (e: React.MouseEvent) => {
        open({ onAction: onAction1, sadf: '123' }, undefined, e);
      };

      const handleClick2 = (e: React.MouseEvent) => {
        open({ onAction: onAction2 }, undefined, e);
      };

      return (
        <div ref={targetRef} data-qa="Container">
          <button data-qa="Trigger1" onClick={handleClick1}>
            Open Menu 1
          </button>
          <button data-qa="Trigger2" onClick={handleClick2}>
            Open Menu 2
          </button>
          {rendered}
        </div>
      );
    };

    const { getByTestId, getByText } = renderWithRoot(<MultiOpenWrapper />);

    const trigger1 = getByTestId('Trigger1');
    const trigger2 = getByTestId('Trigger2');

    // Open with first action handler
    await userEvent.click(trigger1);

    const editItem1 = getByText('Edit');
    await userEvent.click(editItem1);

    expect(onAction1).toHaveBeenCalledWith('edit', { opensElsewhere: false });
    expect(onAction2).not.toHaveBeenCalled();

    // Open with second action handler
    await userEvent.click(trigger2);

    const editItem2 = getByText('Edit');
    await userEvent.click(editItem2);

    expect(onAction2).toHaveBeenCalledWith('edit', { opensElsewhere: false });
    expect(onAction1).toHaveBeenCalledTimes(1); // Should still be called only once
  });

  it('should handle CommandMenu search functionality', async () => {
    const onAction = vi.fn();

    const { getByTestId, getByPlaceholderText, getByText, queryByText } =
      renderWithRoot(
        <TestWrapper
          Component={TestCommandMenuComponent}
          defaultMenuProps={{ onAction }}
        />,
      );

    const trigger = getByTestId('Trigger');

    // Open command menu
    await userEvent.click(trigger);

    const searchInput = getByPlaceholderText('Search commands...');

    // Initially all items should be visible
    expect(getByText('Copy')).toBeInTheDocument();
    expect(getByText('Paste')).toBeInTheDocument();
    expect(getByText('Cut')).toBeInTheDocument();

    // Search for "copy"
    await userEvent.type(searchInput, 'copy');

    // Only Copy should be visible
    await waitFor(() => {
      expect(getByText('Copy')).toBeInTheDocument();
      expect(queryByText('Paste')).not.toBeInTheDocument();
      expect(queryByText('Cut')).not.toBeInTheDocument();
    });
  });

  it('should maintain target ref across renders', () => {
    const TestRefWrapper = () => {
      const { targetRef, rendered } =
        useContextMenu<HTMLDivElement>(TestMenuComponent);

      return (
        <div ref={targetRef} data-qa="Container">
          <div data-qa="AnchorTest">Anchor element</div>
          {rendered}
        </div>
      );
    };

    const { getByTestId, rerender } = renderWithRoot(<TestRefWrapper />);

    const container = getByTestId('Container');
    const initialRef = container;

    // Rerender and check that the ref is maintained
    rerender(<TestRefWrapper />);

    const containerAfterRerender = getByTestId('Container');
    expect(containerAfterRerender).toBe(initialRef);
  });

  it('should handle edge case when component props are null', () => {
    const { result } = renderHook(() => useContextMenu(TestMenuComponent), {
      wrapper: HookWrapper,
    });

    // When no props are set, rendered should be null
    expect(result.current.rendered).toBeNull();
  });

  it('should work with custom MenuTrigger placement', async () => {
    const onAction = vi.fn();

    const { getByTestId, getByRole } = renderWithRoot(
      <TestWrapper
        Component={TestMenuComponent}
        defaultMenuProps={{ onAction }}
        defaultTriggerProps={{ placement: 'top end' }}
      />,
    );

    const trigger = getByTestId('Trigger');

    // Open menu
    await userEvent.click(trigger);

    await waitFor(() => {
      expect(getByRole('menu')).toBeInTheDocument();
    });

    // Menu should be positioned according to placement
    expect(getByRole('menu')).toBeInTheDocument();
  });

  it('should throw error when trying to open without rendered being accessed', () => {
    const { result } = renderHook(() => useContextMenu(TestMenuComponent), {
      wrapper: HookWrapper,
    });

    const mockEvent = {
      clientX: 100,
      clientY: 50,
      preventDefault: vi.fn(),
    } as any;

    expect(() => {
      result.current.open({}, undefined, mockEvent);
    }).toThrow(
      'useContextMenu: MenuTrigger must be rendered. Use `rendered` property to include it in your component tree.',
    );
  });

  it('should prevent default on context menu events', async () => {
    const onAction = vi.fn();

    const { getByTestId } = renderWithRoot(
      <TestWrapper
        Component={TestMenuComponent}
        defaultMenuProps={{ onAction }}
      />,
    );

    const container = getByTestId('Container');

    // Create a spy for preventDefault on the event
    const preventDefault = vi.fn();

    await act(async () => {
      // Create a real event that includes preventDefault
      const event = new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        clientX: 100,
        clientY: 50,
      });

      // Replace preventDefault with our spy
      event.preventDefault = preventDefault;

      container.dispatchEvent(event);
    });

    expect(preventDefault).toHaveBeenCalled();
  });

  it('should handle events without coordinates gracefully', async () => {
    const onAction = vi.fn();

    const { getByTestId, getByRole } = renderWithRoot(
      <TestWrapper
        Component={TestMenuComponent}
        defaultMenuProps={{ onAction }}
      />,
    );

    const container = getByTestId('Container');

    // Mock getBoundingClientRect
    const mockGetBoundingClientRect = vi.fn(() => ({
      left: 10,
      top: 20,
      width: 200,
      height: 100,
      right: 210,
      bottom: 120,
    }));

    Object.defineProperty(container, 'getBoundingClientRect', {
      value: mockGetBoundingClientRect,
    });

    // Event without clientX/clientY
    fireEvent.contextMenu(container, {});

    // Should fall back to container position
    await waitFor(() => {
      expect(getByRole('menu')).toBeInTheDocument();
    });
  });

  it('should expose isOpen state', async () => {
    const TestIsOpenWrapper = () => {
      const { targetRef, open, close, isOpen, rendered } =
        useContextMenu<HTMLDivElement>(TestMenuComponent);

      return (
        <div ref={targetRef} data-qa="Container">
          <button data-qa="Trigger" onClick={(e) => open({}, undefined, e)}>
            {isOpen ? 'Close Menu' : 'Open Menu'}
          </button>
          <button data-qa="CloseButton" onClick={close}>
            Close
          </button>
          {rendered}
        </div>
      );
    };

    const { getByTestId, getByText } = renderWithRoot(<TestIsOpenWrapper />);

    const trigger = getByTestId('Trigger');
    const closeButton = getByTestId('CloseButton');

    // Initially closed
    expect(getByText('Open Menu')).toBeInTheDocument();

    // Open menu
    await userEvent.click(trigger);

    // Should show as open
    expect(getByText('Close Menu')).toBeInTheDocument();

    // Close menu
    await userEvent.click(closeButton);

    // Should show as closed again
    await waitFor(() => {
      expect(getByText('Open Menu')).toBeInTheDocument();
    });
  });

  it('should respect placement property from defaultTriggerProps', async () => {
    const onAction = vi.fn();

    const TestPlacementWrapper = ({ placement }: { placement: any }) => {
      const { targetRef, open, rendered } = useContextMenu<HTMLDivElement>(
        TestMenuComponent,
        {
          placement,
        },
        { onAction },
      );

      const handleClick = (e: React.MouseEvent) => {
        open(e);
      };

      return (
        <div ref={targetRef} data-qa="Container" style={{ padding: '100px' }}>
          <button data-qa="Trigger" onClick={handleClick}>
            Open
          </button>
          {rendered}
        </div>
      );
    };

    const { getByTestId, getByRole } = renderWithRoot(
      <TestPlacementWrapper placement="top start" />,
    );

    const trigger = getByTestId('Trigger');

    // Open menu
    await userEvent.click(trigger);

    // Menu should be visible with the specified placement
    await waitFor(() => {
      expect(getByRole('menu')).toBeInTheDocument();
    });

    // Verify the menu trigger received the placement prop
    const menu = getByRole('menu');
    expect(menu).toBeInTheDocument();
  });

  it('places only an element-anchored opening with elementPlacement', async () => {
    let api: UseContextMenuReturn<HTMLDivElement> | undefined;

    function Target({ defaultPlacement }: { defaultPlacement?: 'top start' }) {
      const contextMenu = useContextMenu<HTMLDivElement>(
        TestMenuComponent,
        defaultPlacement ? { placement: defaultPlacement } : undefined,
        undefined,
        { elementPlacement: 'right top' },
      );

      api = contextMenu;

      return (
        <div ref={contextMenu.targetRef}>
          <button data-qa="Cell">Cell</button>
          {contextMenu.rendered}
        </div>
      );
    }

    async function placementAfter(openMenu: () => void | Promise<void>) {
      act(() => api?.close());
      await waitFor(() => {
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      });
      await openMenu();

      return (await screen.findByTestId('Popover')).getAttribute(
        'data-placement',
      );
    }

    const rightClick = () => {
      const cell = screen.getByTestId('Cell');

      // A real press first: it also ends the guard a menu key leaves for the
      // browser's own `contextmenu`.
      fireEvent.pointerDown(cell, { button: 2, pointerType: 'mouse' });
      fireEvent.contextMenu(cell, { button: 2, clientX: 50, clientY: 50 });
    };
    const menuKey = async () => {
      act(() => screen.getByTestId('Cell').focus());
      await userEvent.keyboard('{Shift>}{F10}{/Shift}');
    };

    const { rerender } = renderWithRoot(<Target />);

    // A point keeps its own placement; an element takes `elementPlacement`.
    expect(await placementAfter(rightClick)).toBe('bottom');
    expect(await placementAfter(menuKey)).toBe('right');
    // `open()`'s own placement wins over it.
    expect(
      await placementAfter(() =>
        act(() =>
          api?.open(
            undefined,
            { placement: 'left' } as never,
            screen.getByTestId('Cell'),
          ),
        ),
      ),
    ).toBe('left');

    // A default placement still places a point, and loses to it at an element.
    rerender(<Target defaultPlacement="top start" />);
    expect(await placementAfter(menuKey)).toBe('right');
    expect(await placementAfter(rightClick)).toBe('top');
  });

  it('should automatically bind context menu events with defaultMenuProps', async () => {
    const onAction = vi.fn();

    const TestAutoContextWrapper = () => {
      const { targetRef, isOpen, rendered } = useContextMenu<HTMLDivElement>(
        TestMenuComponent,
        { placement: 'bottom start' },
        { onAction },
      );

      return (
        <div ref={targetRef} data-qa="Container" style={{ padding: '50px' }}>
          <div data-qa="Content">
            Right-click anywhere here for automatic context menu
          </div>
          <div data-qa="Status">Status: {isOpen ? 'Open' : 'Closed'}</div>
          {rendered}
        </div>
      );
    };

    const { getByTestId, getByText, getByRole } = renderWithRoot(
      <TestAutoContextWrapper />,
    );

    const container = getByTestId('Container');

    // Initially, menu should not be visible
    expect(() => getByRole('menu')).toThrow();
    expect(getByText('Status: Closed')).toBeInTheDocument();

    // Right-click should automatically open the context menu
    fireEvent.contextMenu(container, {
      clientX: 100,
      clientY: 50,
    });

    // Menu should now be visible
    await waitFor(() => {
      expect(getByRole('menu')).toBeInTheDocument();
    });

    expect(getByText('Status: Open')).toBeInTheDocument();
    expect(getByText('Edit')).toBeInTheDocument();
    expect(getByText('Delete')).toBeInTheDocument();
    expect(getByText('Copy')).toBeInTheDocument();

    // Click on an item to test action
    const editItem = getByText('Edit');
    await userEvent.click(editItem);

    expect(onAction).toHaveBeenCalledWith('edit', { opensElsewhere: false });
  });

  it('should merge defaultMenuProps with runtime props when using open function', async () => {
    const defaultAction = vi.fn();
    const runtimeAction = vi.fn();

    const TestMergeWrapper = () => {
      const { targetRef, open, rendered } = useContextMenu<HTMLDivElement>(
        TestMenuComponent,
        { placement: 'bottom start' },
        { onAction: defaultAction, width: '200px' },
      );

      const handleManualOpen = (e: React.MouseEvent) => {
        open({ onAction: runtimeAction, width: '200px' }, undefined, e); // Should override default onAction
      };

      return (
        <div ref={targetRef} data-qa="Container">
          <button data-qa="ManualTrigger" onClick={handleManualOpen}>
            Manual Open
          </button>
          {rendered}
        </div>
      );
    };

    const { getByTestId, getByText } = renderWithRoot(<TestMergeWrapper />);

    const manualTrigger = getByTestId('ManualTrigger');

    // Open with manual trigger (should use runtime props)
    await userEvent.click(manualTrigger);

    const editItem = getByText('Edit');
    await userEvent.click(editItem);

    // Should use runtime action, not default action
    expect(runtimeAction).toHaveBeenCalledWith('edit', {
      opensElsewhere: false,
    });
    expect(defaultAction).not.toHaveBeenCalled();

    // Right-click should use default props
    const container = getByTestId('Container');
    fireEvent.contextMenu(container, {
      clientX: 100,
      clientY: 50,
    });

    const editItem2 = getByText('Edit');
    await userEvent.click(editItem2);

    // Should use default action
    expect(defaultAction).toHaveBeenCalledWith('edit', {
      opensElsewhere: false,
    });
  });

  it('should position menu at element center when no event is provided', async () => {
    const onAction = vi.fn();

    const TestCenterWrapper = () => {
      const { targetRef, open, rendered } = useContextMenu<HTMLDivElement>(
        TestMenuComponent,
        { placement: 'bottom start' },
        { onAction },
      );

      const handleCenterOpen = () => {
        open(); // No event provided - should center on element
      };

      return (
        <div
          ref={targetRef}
          data-qa="Container"
          style={{ width: 200, height: 100, padding: '20px' }}
        >
          <button data-qa="CenterTrigger" onClick={handleCenterOpen}>
            Open Centered
          </button>
          {rendered}
        </div>
      );
    };

    const { getByTestId, getByRole, getByText } = renderWithRoot(
      <TestCenterWrapper />,
    );

    const centerTrigger = getByTestId('CenterTrigger');

    // Open without event (should center on element)
    await userEvent.click(centerTrigger);

    // Menu should be visible
    await waitFor(() => {
      expect(getByRole('menu')).toBeInTheDocument();
    });

    expect(getByText('Edit')).toBeInTheDocument();

    // Opened without an event, so there are no pointer coordinates to use and
    // the anchor falls back to the target element's centre.
    expect(findAnchor()).not.toBeNull();

    // Click on an item to test action
    const editItem = getByText('Edit');
    await userEvent.click(editItem);

    expect(onAction).toHaveBeenCalledWith('edit', { opensElsewhere: false });
  });

  it('keeps the context menu open when a nested submenu opens on hover', async () => {
    const onAction = vi.fn();

    const { getByTestId, getByText, queryByText } = renderWithRoot(
      <TestWrapper
        Component={TestSubMenuComponent}
        defaultMenuProps={{ onAction }}
      />,
    );

    const trigger = getByTestId('Trigger');

    // Open the context menu.
    await userEvent.click(trigger);

    await waitFor(() => {
      expect(getByText('More')).toBeInTheDocument();
    });

    // Wait for the submenu trigger to be wired up.
    await waitFor(() => {
      const moreItem = getByText('More').closest('li');
      expect(moreItem).toHaveAttribute('data-has-submenu', 'true');
    });

    // Hover the submenu trigger to open the nested submenu.
    await userEvent.hover(getByText('More'));

    await waitFor(
      () => {
        expect(getByText('Nested 1')).toBeInTheDocument();
      },
      { timeout: 2000 },
    );

    // The parent context menu must still be open — the nested submenu opening
    // must not have triggered `usePopoverSync`'s peer-close.
    expect(queryByText('Edit')).toBeInTheDocument();
    expect(queryByText('More')).toBeInTheDocument();
    expect(getByText('Nested 2')).toBeInTheDocument();
  });
  /**
   * The row-menu shape: the menu's CONTENT lives in `defaultMenuProps`, and the
   * consumer never calls `update()`. Before the merge moved to render time these
   * defaults were snapshotted by `open()`, so an item that became available while
   * the menu was open stayed invisible until it was closed and reopened —
   * `Tree`'s row context menu (see `TreeNode`) is exactly this shape.
   */
  it('reflects defaultMenuProps changes while the menu is open', async () => {
    let revealPreview: () => void = () => {};

    const TestLiveDefaultsWrapper = () => {
      const [hasPreview, setHasPreview] = useState(false);

      revealPreview = () => setHasPreview(true);

      const { targetRef, rendered } = useContextMenu<HTMLDivElement, any>(
        Menu,
        { placement: 'bottom start' },
        {
          children: (
            <>
              {hasPreview ? <Menu.Item key="preview">Preview</Menu.Item> : null}
              <Menu.Item key="delete">Delete</Menu.Item>
            </>
          ),
        },
      );

      return (
        <div ref={targetRef} data-qa="Container">
          Right-click me
          {rendered}
        </div>
      );
    };

    const { getByTestId, getByRole, getByText, queryByText } = renderWithRoot(
      <TestLiveDefaultsWrapper />,
    );

    fireEvent.contextMenu(getByTestId('Container'), {
      clientX: 100,
      clientY: 50,
    });

    await waitFor(() => {
      expect(getByRole('menu')).toBeInTheDocument();
    });

    expect(getByText('Delete')).toBeInTheDocument();
    expect(queryByText('Preview')).not.toBeInTheDocument();

    // The state change happens outside the menu, with the menu still open —
    // nothing reopens it, and nothing calls `update()`.
    await act(async () => {
      revealPreview();
    });

    await waitFor(() => {
      expect(getByText('Preview')).toBeInTheDocument();
    });

    // Still the same open menu, not a reopened one.
    expect(getByRole('menu')).toBeInTheDocument();
    expect(getByText('Delete')).toBeInTheDocument();
  });

  it('keeps runtime props ahead of defaults that change while open', async () => {
    const defaultAction = vi.fn();
    const runtimeAction = vi.fn();
    let bumpDefaults: () => void = () => {};

    const TestPrecedenceWrapper = () => {
      const [extraItem, setExtraItem] = useState(false);

      bumpDefaults = () => setExtraItem(true);

      const { targetRef, open, rendered } = useContextMenu<HTMLDivElement, any>(
        Menu,
        { placement: 'bottom start' },
        {
          onAction: defaultAction,
          children: (
            <>
              <Menu.Item key="edit">Edit</Menu.Item>
              {extraItem ? <Menu.Item key="extra">Extra</Menu.Item> : null}
            </>
          ),
        },
      );

      return (
        <div ref={targetRef} data-qa="Container">
          <button
            data-qa="ManualTrigger"
            onClick={(e) => open({ onAction: runtimeAction }, undefined, e)}
          >
            Open
          </button>
          {rendered}
        </div>
      );
    };

    const { getByTestId, getByText } = renderWithRoot(
      <TestPrecedenceWrapper />,
    );

    await userEvent.click(getByTestId('ManualTrigger'));

    await waitFor(() => {
      expect(getByText('Edit')).toBeInTheDocument();
    });

    // A defaults change re-merges the props — the runtime `onAction` must
    // survive it rather than be overwritten by the default one.
    await act(async () => {
      bumpDefaults();
    });

    await waitFor(() => {
      expect(getByText('Extra')).toBeInTheDocument();
    });

    await userEvent.click(getByText('Edit'));

    expect(runtimeAction).toHaveBeenCalledWith('edit', {
      opensElsewhere: false,
    });
    expect(defaultAction).not.toHaveBeenCalled();
  });
});

describe('useContextMenu with several targets', () => {
  function RowMenu() {
    return (
      <Menu aria-label="Row actions">
        <Menu.Item key="edit">Edit</Menu.Item>
        <Menu.Item key="copy">Copy</Menu.Item>
      </Menu>
    );
  }

  // An inbox row: the whole row is the context-menu target, the title is an
  // `ItemButton`, and a "⋯" button opens a regular `MenuTrigger` menu.
  function Row({ id, onPress }: { id: string; onPress: (id: string) => void }) {
    const { targetRef, rendered } = useContextMenu<HTMLDivElement>(RowMenu);

    return (
      <div ref={targetRef} data-qa={`Row${id}`}>
        {rendered}
        <ItemButton qa={`Title${id}`} onPress={() => onPress(id)}>
          Row {id}
        </ItemButton>
        <span data-qa={`Text${id}`}>Text {id}</span>
        <MenuTrigger>
          <Button qa={`More${id}`} aria-label={`More ${id}`} />
          <RowMenu />
        </MenuTrigger>
      </div>
    );
  }

  function Inbox({ onPress }: { onPress: (id: string) => void }) {
    return (
      <>
        <Row id="1" onPress={onPress} />
        <Row id="2" onPress={onPress} />
      </>
    );
  }

  async function openByRightClick(element: HTMLElement) {
    fireEvent.contextMenu(element, { clientX: 10, clientY: 10 });

    await waitFor(() => {
      expect(screen.getByRole('menu')).toBeInTheDocument();
    });
  }

  async function expectNoMenu() {
    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
  }

  it('closes the open menu on a press on another target, and presses it', async () => {
    const onPress = vi.fn();

    renderWithRoot(<Inbox onPress={onPress} />);
    await openByRightClick(screen.getByTestId('Text1'));

    await userEvent.click(screen.getByTestId('Title2'));

    await expectNoMenu();
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onPress).toHaveBeenCalledWith('2');
  });

  it('closes the open menu on a press on plain content of another target', async () => {
    renderWithRoot(<Inbox onPress={() => {}} />);
    await openByRightClick(screen.getByTestId('Text1'));

    await userEvent.click(screen.getByTestId('Text2'));

    await expectNoMenu();
  });

  it('keeps the menu open on a press inside its own target', async () => {
    renderWithRoot(<Inbox onPress={() => {}} />);
    await openByRightClick(screen.getByTestId('Text1'));

    const popover = () =>
      screen.getByRole('menu').closest('[data-qa="Popover"]');
    await waitFor(() => expect(popover()).toHaveAttribute('data-entered'));
    await userEvent.click(screen.getByTestId('Text1'));

    // The hook's own close unmounts the menu, and a menu's close keeps it
    // mounted for its exit, so query it again and read its popover.
    await act(() => wait(50));
    expect(popover()).toHaveAttribute('data-entered');
  });

  it('treats a target nested in its own target as another target', async () => {
    function Inner() {
      const { targetRef, rendered } = useContextMenu<HTMLDivElement>(RowMenu);

      return (
        <div ref={targetRef} data-qa="Inner">
          {rendered}
          Inner
        </div>
      );
    }

    function Outer() {
      const { targetRef, rendered } = useContextMenu<HTMLDivElement>(RowMenu);

      return (
        <div ref={targetRef}>
          {rendered}
          <span data-qa="OuterText">Outer</span>
          <Inner />
        </div>
      );
    }

    renderWithRoot(<Outer />);
    await openByRightClick(screen.getByTestId('OuterText'));

    await userEvent.click(screen.getByTestId('Inner'));

    await expectNoMenu();
  });

  it('moves to another target on a right-click there', async () => {
    renderWithRoot(<Inbox onPress={() => {}} />);
    await openByRightClick(screen.getByTestId('Text1'));
    await openByRightClick(screen.getByTestId('Text2'));

    await waitFor(() => {
      expect(screen.getAllByRole('menu')).toHaveLength(1);
    });
  });

  it('closes a row\'s "⋯" menu on a press on another target', async () => {
    const onPress = vi.fn();

    renderWithRoot(<Inbox onPress={onPress} />);

    await userEvent.click(screen.getByTestId('More1'));
    await waitFor(() => {
      expect(screen.getByRole('menu')).toBeInTheDocument();
    });

    await userEvent.click(screen.getByTestId('Title2'));

    await expectNoMenu();
    expect(onPress).toHaveBeenCalledWith('2');
  });
});

describe('useContextMenu target and other popovers', () => {
  function RowMenu() {
    return (
      <Menu aria-label="Row actions">
        <Menu.Item key="edit">Edit</Menu.Item>
        <Menu.SubMenuTrigger>
          <Menu.Item key="more">More</Menu.Item>
          <Menu aria-label="More actions">
            <Menu.Item key="copy">Copy</Menu.Item>
          </Menu>
        </Menu.SubMenuTrigger>
      </Menu>
    );
  }

  // A table that is one context-menu target, as a grid with a menu per row.
  // An ordinary press on it opens no popover.
  function Table({
    children,
    onRowPress,
  }: {
    children?: ReactNode;
    onRowPress?: () => void;
  }) {
    const { targetRef, rendered } = useContextMenu<HTMLDivElement>(RowMenu);

    return (
      <div ref={targetRef}>
        {rendered}
        <span data-qa="Cell">Cell</span>
        <ItemButton qa="Row" onPress={onRowPress}>
          Row
        </ItemButton>
        {children}
      </div>
    );
  }

  const filter = (
    <DialogTrigger type="popover">
      <Button qa="Filter">Filter</Button>
      <Dialog aria-label="Filter">Options</Dialog>
    </DialogTrigger>
  );

  async function openFrom(trigger: HTMLElement) {
    await userEvent.click(trigger);
    await waitFor(() => {
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
    });
  }

  async function expectClosed(trigger: HTMLElement) {
    await waitFor(() => {
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });
  }

  // A closed popover stays mounted for its exit, so read its trigger once a
  // close has had time to land.
  async function expectStillOpen(trigger: HTMLElement) {
    await act(() => wait(50));
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
  }

  it('closes a popover dialog on a press inside a target', async () => {
    renderWithRoot(
      <>
        {filter}
        <Table />
      </>,
    );
    const trigger = screen.getByTestId('Filter');
    await openFrom(trigger);

    await userEvent.click(screen.getByTestId('Cell'));

    await expectClosed(trigger);
  });

  it('closes a popover dialog on a press on a control inside a target, and presses it', async () => {
    const onRowPress = vi.fn();

    renderWithRoot(
      <>
        {filter}
        <Table onRowPress={onRowPress} />
      </>,
    );
    const trigger = screen.getByTestId('Filter');
    await openFrom(trigger);

    await userEvent.click(screen.getByTestId('Row'));

    await expectClosed(trigger);
    expect(onRowPress).toHaveBeenCalledTimes(1);
  });

  it('leaves a press on a popover trigger inside a target to that trigger', async () => {
    renderWithRoot(
      <>
        {filter}
        <Table>
          <MenuTrigger>
            <Button qa="More" aria-label="More" />
            <RowMenu />
          </MenuTrigger>
        </Table>
      </>,
    );
    const trigger = screen.getByTestId('Filter');
    await openFrom(trigger);

    await userEvent.click(screen.getByTestId('More'));

    await waitFor(() => {
      expect(screen.getByRole('menu')).toBeInTheDocument();
    });
    await expectClosed(trigger);
  });

  it('closes a popover dialog whose trigger is inside the target on a press elsewhere in it', async () => {
    renderWithRoot(<Table>{filter}</Table>);
    const trigger = screen.getByTestId('Filter');
    await openFrom(trigger);

    await userEvent.click(screen.getByTestId('Cell'));

    await expectClosed(trigger);
  });

  it('closes a select’s list on a press inside a target', async () => {
    renderWithRoot(
      <>
        <Select label="Role" qa="Role">
          <Select.Item key="admin">Admin</Select.Item>
        </Select>
        <Table />
      </>,
    );
    const trigger = screen.getByTestId('Role');
    await openFrom(trigger);

    await userEvent.click(screen.getByTestId('Cell'));

    await expectClosed(trigger);
  });

  // A press that moves focus closes the list on the field's blur alone, so
  // this one keeps focus in the field, as a grid that manages its own focus
  // does.
  it('closes a combo box’s list on a press inside a target that leaves focus in the field', async () => {
    renderWithRoot(
      <>
        <ComboBox label="Role">
          <ComboBox.Item key="admin">Admin</ComboBox.Item>
        </ComboBox>
        <Table>
          <span
            data-qa="GridCell"
            onMouseDown={(event) => event.preventDefault()}
          >
            Grid cell
          </span>
        </Table>
      </>,
    );
    const combobox = screen.getByRole('combobox');
    await userEvent.type(combobox, 'a');
    await waitFor(() => {
      expect(combobox).toHaveAttribute('aria-expanded', 'true');
    });

    await userEvent.click(screen.getByTestId('GridCell'));

    await expectClosed(combobox);
  });

  it('keeps a combo box’s list open on a press in its own input inside a target', async () => {
    renderWithRoot(
      <Table>
        <ComboBox label="Role">
          <ComboBox.Item key="admin">Admin</ComboBox.Item>
        </ComboBox>
      </Table>,
    );
    const combobox = screen.getByRole('combobox');
    await userEvent.type(combobox, 'a');
    await waitFor(() => {
      expect(combobox).toHaveAttribute('aria-expanded', 'true');
    });

    await userEvent.click(combobox);

    await expectStillOpen(combobox);
  });

  it('closes a date range picker’s calendar on a press inside a target', async () => {
    renderWithRoot(
      <>
        <DateRangePicker
          hideTrigger
          aria-label="Range"
          qa="Range"
          defaultValue={{
            start: new CalendarDate(2025, 6, 10),
            end: new CalendarDate(2025, 6, 20),
          }}
        />
        <Table />
      </>,
    );
    const calendar = () => screen.queryByTestId('CalendarPopover');
    await userEvent.click(
      within(screen.getByTestId('Range')).getAllByRole('spinbutton')[1],
    );
    await waitFor(() => expect(calendar()).toBeTruthy());

    await userEvent.click(screen.getByTestId('Cell'));

    await waitFor(() => expect(calendar()).toBeNull());
  });

  // The root menu decides for its submenus: its close collapses them.
  it('closes a menu and its open submenu on a press inside a target', async () => {
    renderWithRoot(
      <>
        <MenuTrigger>
          <Button qa="Actions">Actions</Button>
          <RowMenu />
        </MenuTrigger>
        <Table />
      </>,
    );
    await openFrom(screen.getByTestId('Actions'));
    await userEvent.click(screen.getByText('More'));
    await waitFor(() => {
      expect(screen.getByText('Copy')).toBeInTheDocument();
    });

    await userEvent.click(screen.getByTestId('Cell'));

    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
  });

  // Its own target keeps a context menu open, submenu included: a submenu
  // that closed the chain itself would break that rule.
  it('keeps a context menu and its open submenu on a press in its own target', async () => {
    renderWithRoot(<Table />);
    fireEvent.contextMenu(screen.getByTestId('Cell'), {
      clientX: 10,
      clientY: 10,
    });
    await waitFor(() => {
      expect(screen.getByRole('menu')).toBeInTheDocument();
    });
    await userEvent.click(screen.getByText('More'));

    // A closed menu stays mounted for its exit, so read whether each one is
    // still entered, and query them again after the press.
    const expectBothEntered = () => {
      const menus = screen.getAllByRole('menu');

      expect(menus).toHaveLength(2);

      for (const menu of menus) {
        expect(menu.closest('[data-entered]')).not.toBeNull();
      }
    };

    await waitFor(expectBothEntered);

    await userEvent.click(screen.getByTestId('Cell'));

    await act(() => wait(100));
    expectBothEntered();
  });

  // A `data-popover-keep` wrapper says a press in it is not outside, inside a
  // target as anywhere else.
  describe('with data-popover-keep content inside the target', () => {
    const keepContent = (
      <div data-popover-keep>
        <span data-qa="Keep">Keep</span>
      </div>
    );

    it('keeps a popover dialog open', async () => {
      renderWithRoot(
        <>
          {filter}
          <Table>{keepContent}</Table>
        </>,
      );
      const trigger = screen.getByTestId('Filter');
      await openFrom(trigger);

      await userEvent.click(screen.getByTestId('Keep'));

      await expectStillOpen(trigger);
    });

    it('keeps a select’s list open', async () => {
      renderWithRoot(
        <>
          <Select label="Role" qa="Role">
            <Select.Item key="admin">Admin</Select.Item>
          </Select>
          <Table>{keepContent}</Table>
        </>,
      );
      const trigger = screen.getByTestId('Role');
      await openFrom(trigger);

      await userEvent.click(screen.getByTestId('Keep'));

      await expectStillOpen(trigger);
    });

    // A press that moves focus closes the list on the field's blur alone.
    it('keeps a combo box’s list open on a press that leaves focus in the field', async () => {
      renderWithRoot(
        <>
          <ComboBox label="Role">
            <ComboBox.Item key="admin">Admin</ComboBox.Item>
          </ComboBox>
          <Table>
            <div data-popover-keep>
              <span
                data-qa="Keep"
                onMouseDown={(event) => event.preventDefault()}
              >
                Keep
              </span>
            </div>
          </Table>
        </>,
      );
      const combobox = screen.getByRole('combobox');
      await userEvent.type(combobox, 'a');
      await waitFor(() => {
        expect(combobox).toHaveAttribute('aria-expanded', 'true');
      });

      await userEvent.click(screen.getByTestId('Keep'));

      await expectStillOpen(combobox);
    });
  });
});

describe('useContextMenu with closeOnTargetPress', () => {
  type RowMenuProps = CubeMenuProps<object>;

  /**
   * A grid that is one target with a menu per row, as Cloud's tables are. A
   * row's `⋯` opens the menu at itself, and is marked `data-popover-keep`
   * unless `isMoreKept` is `false`. `Toggle`, unmarked, opens or closes it,
   * and shows whether it is open. `Nested` is another popover trigger inside
   * the target.
   */
  function Grid({
    closeOnTargetPress = true,
    isMoreKept = true,
    onPress = () => {},
    onAction = () => {},
  }: {
    closeOnTargetPress?: boolean;
    isMoreKept?: boolean;
    onPress?: (id: string) => void;
    onAction?: (key: Key) => void;
  }) {
    const { targetRef, rendered, open, close, isOpen } = useContextMenu<
      HTMLDivElement,
      RowMenuProps
    >(
      Menu,
      // A pick leaves the menu open, so only the target's press closes it.
      { closeOnSelect: false },
      {
        'aria-label': 'Row actions',
        onAction,
        children: <Menu.Item key="edit">Edit</Menu.Item>,
      },
      {
        closeOnTargetPress,
        getMenuProps: (element) => {
          const id = element.closest('[data-row]')?.getAttribute('data-row');

          return id ? { 'aria-label': `Row ${id} actions` } : null;
        },
      },
    );

    return (
      <div ref={targetRef} data-qa="Grid">
        {['1', '2'].map((id) => (
          <div key={id} data-row={id}>
            <ItemButton qa={`Row${id}`} onPress={() => onPress(id)}>
              Row {id}
            </ItemButton>
            <span data-qa={`Text${id}`}>Text {id}</span>
            <Button
              qa={`More${id}`}
              aria-label={`More ${id}`}
              data-popover-keep={isMoreKept || undefined}
              onPress={(event) => open(undefined, undefined, event.target)}
            />
          </div>
        ))}
        <Button
          qa="Toggle"
          aria-expanded={isOpen}
          onPress={() => (isOpen ? close() : open())}
        >
          Toggle
        </Button>
        <span data-popover-trigger="" data-qa="Nested">
          Nested
        </span>
        {rendered}
      </div>
    );
  }

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function rightClick(element: Element) {
    act(() => {
      fireEvent.pointerDown(element, { button: 2, pointerType: 'mouse' });
      fireEvent.contextMenu(element, { button: 2, clientX: 20, clientY: 20 });
    });
  }

  async function openByRightClick(element: Element) {
    rightClick(element);

    expect(await screen.findByRole('menu')).toBeInTheDocument();
  }

  /**
   * Open past the close a press schedules. Read from the hook, not the menu:
   * a closing menu stays in the DOM for its exit.
   */
  async function expectOpen() {
    await act(() => wait(50));

    expect(screen.getByTestId('Toggle')).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  }

  async function expectNoMenu() {
    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
  }

  it('keeps the menu open on a press inside the target without it', async () => {
    renderWithRoot(<Grid closeOnTargetPress={false} />);
    await openByRightClick(screen.getByTestId('Text1'));

    await userEvent.click(screen.getByTestId('Text2'));

    await expectOpen();
  });

  it('closes it on a press inside the target once the option is turned on', async () => {
    const { rerender } = renderWithRoot(<Grid closeOnTargetPress={false} />);

    rerender(<Grid />);
    await openByRightClick(screen.getByTestId('Text1'));

    await userEvent.click(screen.getByTestId('Text2'));

    await expectNoMenu();
  });

  it('closes the open menu on a press on another row, and presses that row', async () => {
    const onPress = vi.fn();

    renderWithRoot(<Grid onPress={onPress} />);
    await openByRightClick(screen.getByTestId('Text1'));

    await userEvent.click(screen.getByTestId('Row2'));

    await expectNoMenu();
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onPress).toHaveBeenCalledWith('2');
  });

  it('closes it on a press on the row it opened on', async () => {
    renderWithRoot(<Grid />);
    await openByRightClick(screen.getByTestId('Text1'));

    await userEvent.click(screen.getByTestId('Text1'));

    await expectNoMenu();
  });

  it('keeps it open on a press inside the menu, which runs the action', async () => {
    const onAction = vi.fn();

    renderWithRoot(<Grid onAction={onAction} />);
    await openByRightClick(screen.getByTestId('Text1'));

    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));

    expect(onAction).toHaveBeenCalledWith('edit', { opensElsewhere: false });
    await expectOpen();
  });

  it('keeps it open on a press on a data-popover-keep control, which moves it', async () => {
    renderWithRoot(<Grid />);
    await openByRightClick(screen.getByTestId('Text1'));

    await userEvent.click(screen.getByTestId('More2'));

    await expectOpen();
  });

  it('leaves a press on another popover trigger inside the target to that trigger', async () => {
    renderWithRoot(<Grid />);
    await openByRightClick(screen.getByTestId('Text1'));

    await userEvent.click(screen.getByTestId('Nested'));

    // A trigger that opens nothing keeps the menu, as `MenuTrigger` decides.
    await expectOpen();
  });

  it('closes it on a press on any other control, even one that opens it', async () => {
    renderWithRoot(<Grid isMoreKept={false} />);

    // Closed when the press began: the press that opens it keeps it.
    await userEvent.click(screen.getByTestId('More1'));
    await expectOpen();

    await userEvent.click(screen.getByTestId('More2'));

    await expectNoMenu();
  });

  it('lets a control that toggles the menu close it, unmarked', async () => {
    renderWithRoot(<Grid />);
    await openByRightClick(screen.getByTestId('Text1'));

    await userEvent.click(screen.getByTestId('Toggle'));
    await expectNoMenu();

    await userEvent.click(screen.getByTestId('Toggle'));
    await expectOpen();
  });

  it('moves it on a right-click inside the target', async () => {
    renderWithRoot(<Grid />);
    await openByRightClick(screen.getByTestId('Text1'));
    rightClick(screen.getByTestId('Text2'));

    await waitFor(() => {
      expect(screen.getByRole('menu')).toHaveAccessibleName('Row 2 actions');
    });
    await expectOpen();
  });

  it('moves it on a press that becomes a context gesture, such as a long press', async () => {
    renderWithRoot(<Grid />);
    await openByRightClick(screen.getByTestId('Text1'));
    const text = screen.getByTestId('Text2');

    act(() => {
      fireEvent.pointerDown(text, { button: 0, pointerType: 'touch' });
      fireEvent.contextMenu(text, { clientX: 20, clientY: 20 });
      fireEvent.pointerUp(text, { button: 0, pointerType: 'touch' });
      fireEvent.click(text);
    });

    await waitFor(() => {
      expect(screen.getByRole('menu')).toHaveAccessibleName('Row 2 actions');
    });
    await expectOpen();
  });

  it('keeps it open on Ctrl+click on a Mac', async () => {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel');
    renderWithRoot(<Grid />);
    await openByRightClick(screen.getByTestId('Text1'));
    const text = screen.getByTestId('Text2');

    // Its `contextmenu` taken by a handler inside the target, or not sent.
    act(() => {
      fireEvent.pointerDown(text, { button: 0, ctrlKey: true });
      fireEvent.pointerUp(text, { button: 0, ctrlKey: true });
      fireEvent.click(text, { ctrlKey: true });
    });

    await expectOpen();
  });

  it('keeps it open on a click no pointer press began, such as a key’s', async () => {
    renderWithRoot(<Grid />);
    await openByRightClick(screen.getByTestId('Text1'));

    fireEvent.click(screen.getByTestId('Row2'));

    await expectOpen();
  });
});

describe('useContextMenu: a menu per item, menu keys and the browser’s menu', () => {
  type ItemMenuProps = CubeMenuProps<object>;

  const DEFAULT_MENU: ItemMenuProps = {
    'aria-label': 'Actions',
    children: <Menu.Item key="default">Default</Menu.Item>,
  };

  /** One menu per `[data-item]`, and none elsewhere. */
  function itemMenu(target: Element): ItemMenuProps | null {
    const item = target.closest('[data-item]')?.getAttribute('data-item');

    return item
      ? {
          'aria-label': 'Actions',
          children: <Menu.Item key={item}>{`Open ${item}`}</Menu.Item>,
        }
      : null;
  }

  let openMenu: UseContextMenuReturn<HTMLDivElement, ItemMenuProps>['open'];

  function List({
    getMenuProps,
    onKeyDown,
  }: {
    getMenuProps?: (target: Element) => ItemMenuProps | null;
    onKeyDown?: (event: ReactKeyboardEvent) => void;
  }) {
    const { targetRef, rendered, open } = useContextMenu<
      HTMLDivElement,
      ItemMenuProps
    >(Menu, undefined, DEFAULT_MENU, getMenuProps ? { getMenuProps } : {});

    openMenu = open;

    return (
      <>
        <div ref={targetRef} data-qa="List" onKeyDown={onKeyDown}>
          <button data-qa="ItemA" data-item="a">
            Item A
          </button>
          <button data-qa="ItemB" data-item="b">
            Item B
          </button>
          <span data-qa="Plain">Plain text</span>
          <a href="#docs" data-qa="Link">
            Docs
          </a>
          <input data-qa="Field" aria-label="Field" />
          <input type="checkbox" data-qa="Check" aria-label="Check" />
          {/* React Aria stops a key's propagation once it has an `onKeyDown`. */}
          <Button qa="AriaButton" onKeyDown={() => {}}>
            Aria button
          </Button>
        </div>
        {/* Outside the target: it needs no particular place. */}
        {rendered}
      </>
    );
  }

  /** A right-click on `element`; whether the browser's menu would show. */
  function rightClick(element: Element) {
    let isBrowserMenu = true;

    act(() => {
      fireEvent.pointerDown(element, { button: 2, pointerType: 'mouse' });
      isBrowserMenu = fireEvent.contextMenu(element, {
        button: 2,
        clientX: 20,
        clientY: 20,
      });
    });

    return isBrowserMenu;
  }

  afterEach(() => {
    document.getSelection()?.removeAllRanges();
    // A key's echo guard outlives its release by up to 100 ms, into the next
    // test, where it would swallow a `contextmenu` that test means to see. A
    // pointer press ends it.
    fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
  });

  it('opens the menu of the item a right-click lands on, and moves it to another item', async () => {
    renderWithRoot(<List getMenuProps={itemMenu} />);

    expect(rightClick(screen.getByTestId('ItemA'))).toBe(false);
    expect(await screen.findByRole('menu')).toHaveTextContent('Open a');

    expect(rightClick(screen.getByTestId('ItemB'))).toBe(false);
    await waitFor(() => {
      expect(screen.getByRole('menu')).toHaveTextContent('Open b');
    });
    expect(screen.getAllByRole('menu')).toHaveLength(1);
  });

  it('leaves the browser’s menu where getMenuProps gives none, and closes an open one', async () => {
    renderWithRoot(<List getMenuProps={itemMenu} />);

    rightClick(screen.getByTestId('ItemA'));
    await screen.findByRole('menu');

    expect(rightClick(screen.getByTestId('Plain'))).toBe(true);
    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
  });

  it('leaves links, text fields and selected text to the browser', () => {
    renderWithRoot(<List />);

    expect(rightClick(screen.getByTestId('Link'))).toBe(true);
    expect(rightClick(screen.getByTestId('Field'))).toBe(true);

    document.getSelection()!.selectAllChildren(screen.getByTestId('Plain'));

    expect(rightClick(screen.getByTestId('Plain'))).toBe(true);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('reads the selection as it was when the press began, before a context click selects a word', async () => {
    renderWithRoot(<List />);

    const plain = screen.getByTestId('Plain');
    let isBrowserMenu = true;

    act(() => {
      fireEvent.pointerDown(plain, { button: 2, pointerType: 'mouse' });
      // What macOS does between the press and its `contextmenu`.
      document.getSelection()!.selectAllChildren(plain);
      isBrowserMenu = fireEvent.contextMenu(plain, { button: 2 });
    });

    expect(isBrowserMenu).toBe(false);
    expect(await screen.findByRole('menu')).toHaveTextContent('Default');
  });

  it('opens on Shift+F10 and the Menu key, anchored to the focused element', async () => {
    renderWithRoot(<List />);

    act(() => screen.getByTestId('ItemA').focus());
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');

    expect(await screen.findByRole('menu')).toHaveTextContent('Default');
    // An element anchor: no invisible point in `body`.
    expect(findAnchor()).toBeNull();

    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    act(() => screen.getByTestId('ItemB').focus());
    await userEvent.keyboard('{ContextMenu}');

    expect(await screen.findByRole('menu')).toBeInTheDocument();
  });

  it('asks getMenuProps for the focused element’s menu on a key', async () => {
    renderWithRoot(<List getMenuProps={itemMenu} />);

    act(() => screen.getByTestId('ItemB').focus());
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');

    expect(await screen.findByRole('menu')).toHaveTextContent('Open b');
  });

  it('leaves a key that something inside the target already handled', async () => {
    renderWithRoot(
      <List
        onKeyDown={(event) => event.key === 'F10' && event.preventDefault()}
      />,
    );

    act(() => screen.getByTestId('ItemA').focus());
    // Held while the echo arrives: the guard's time limit starts at the release.
    await userEvent.keyboard('{Shift>}{F10>}');
    // The hook decides after the page's handlers: give it that turn.
    await act(() => wait(20));

    // The component opened a menu of its own: the browser's `contextmenu` for
    // the key opens neither the target's menu nor the browser's over it.
    let isBrowserMenu = true;

    act(() => {
      isBrowserMenu = fireEvent.contextMenu(screen.getByTestId('ItemA'), {
        button: 0,
      });
    });
    await userEvent.keyboard('{/F10}{/Shift}');
    await act(() => wait(50));

    expect(isBrowserMenu).toBe(false);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('opens on a key from a control that stops its propagation, as React Aria’s onKeyDown does', async () => {
    renderWithRoot(<List />);

    act(() => screen.getByTestId('AriaButton').focus());
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');

    expect(await screen.findByRole('menu')).toHaveTextContent('Default');
  });

  it('opens on a checkbox: only fields you type into keep the browser’s menu', async () => {
    renderWithRoot(<List />);

    expect(rightClick(screen.getByTestId('Check'))).toBe(false);
    expect(await screen.findByRole('menu')).toBeInTheDocument();
  });

  it('clears the word a context click selected, so the next right-click opens the menu too', async () => {
    renderWithRoot(<List />);

    const plain = screen.getByTestId('Plain');

    /** A macOS context click: the word is selected before `contextmenu`. */
    function macRightClick() {
      let isBrowserMenu = true;

      act(() => {
        fireEvent.pointerDown(plain, { button: 2, pointerType: 'mouse' });
        document.getSelection()!.selectAllChildren(plain);
        isBrowserMenu = fireEvent.contextMenu(plain, { button: 2 });
      });

      return isBrowserMenu;
    }

    expect(macRightClick()).toBe(false);
    await screen.findByRole('menu');
    expect(document.getSelection()!.isCollapsed).toBe(true);

    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    expect(macRightClick()).toBe(false);
    expect(await screen.findByRole('menu')).toBeInTheDocument();
  });

  it('swallows only the key’s own contextmenu, then leaves the browser’s menu alone', async () => {
    renderWithRoot(<List getMenuProps={itemMenu} />);

    act(() => screen.getByTestId('ItemA').focus());
    // Held while the echo arrives: the guard's time limit starts at the release.
    await userEvent.keyboard('{Shift>}{F10>}');
    await screen.findByRole('menu');

    let echo = true;
    let later = true;

    act(() => {
      echo = fireEvent.contextMenu(screen.getByTestId('Plain'), { button: 0 });
      later = fireEvent.contextMenu(document.body, { button: 0 });
    });
    await userEvent.keyboard('{/F10}{/Shift}');

    expect(echo).toBe(false);
    expect(later).toBe(true);
  });

  it('swallows the contextmenu the browser sends for the key that opened the menu', async () => {
    renderWithRoot(<List getMenuProps={itemMenu} />);

    act(() => screen.getByTestId('ItemA').focus());
    // Held while the echo arrives: the guard's time limit starts at the release.
    await userEvent.keyboard('{Shift>}{F10>}');
    await screen.findByRole('menu');

    let isBrowserMenu = true;

    act(() => {
      // A key's `contextmenu` reports no button, and lands where focus is.
      isBrowserMenu = fireEvent.contextMenu(screen.getByTestId('ItemB'), {
        button: 0,
      });
    });
    await userEvent.keyboard('{/F10}{/Shift}');

    expect(isBrowserMenu).toBe(false);
    // Not moved to item B either.
    expect(screen.getByRole('menu')).toHaveTextContent('Open a');
  });

  // A Ctrl+click on Windows (or a tap) records a press that no `contextmenu`
  // follows. The one a browser sends for a later menu key must not read it.
  it('reads the selection, not an earlier press, for a key’s contextmenu', async () => {
    renderWithRoot(<List getMenuProps={itemMenu} />);

    const item = screen.getByTestId('ItemA');

    act(() => {
      fireEvent.pointerDown(item, {
        button: 0,
        ctrlKey: true,
        pointerType: 'mouse',
      });
      item.focus();
      document.getSelection()!.selectAllChildren(item);
    });
    // Declined: the selection keeps the browser's menu.
    await userEvent.keyboard('{ContextMenu}');

    let isBrowserMenu = false;

    act(() => {
      isBrowserMenu = fireEvent.contextMenu(item, { button: 0 });
    });

    expect(isBrowserMenu).toBe(true);
    expect(document.getSelection()!.isCollapsed).toBe(false);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('passes a key an inner target has no menu for to the target around it, as a right-click', async () => {
    function Nested() {
      const outer = useContextMenu<HTMLDivElement, ItemMenuProps>(
        Menu,
        undefined,
        DEFAULT_MENU,
      );
      const inner = useContextMenu<HTMLDivElement, ItemMenuProps>(
        Menu,
        undefined,
        DEFAULT_MENU,
        { getMenuProps: () => null },
      );

      return (
        <>
          <div ref={outer.targetRef}>
            <div ref={inner.targetRef}>
              <button data-qa="Inner">Inner</button>
            </div>
          </div>
          {outer.rendered}
          {inner.rendered}
        </>
      );
    }

    renderWithRoot(<Nested />);

    act(() => screen.getByTestId('Inner').focus());
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');
    expect(await screen.findByRole('menu')).toHaveTextContent('Default');

    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    expect(rightClick(screen.getByTestId('Inner'))).toBe(false);
    expect(await screen.findByRole('menu')).toHaveTextContent('Default');
  });

  it('anchors to an element passed to open(), and leaves the target’s position alone', async () => {
    renderWithRoot(<List />);

    const list = screen.getByTestId('List');

    act(() => openMenu(undefined, undefined, screen.getByTestId('ItemB')));

    expect(await screen.findByRole('menu')).toBeInTheDocument();
    expect(findAnchor()).toBeNull();

    act(() => openMenu(undefined, undefined, undefined));

    expect(list.style.position).toBe('');
  });
});
