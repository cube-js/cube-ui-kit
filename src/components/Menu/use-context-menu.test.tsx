import { Key } from '@react-types/shared';
import { createRef, useState } from 'react';

import { EventBusProvider } from '../../providers/EventBusProvider';
import {
  act,
  fireEvent,
  render,
  renderHook,
  renderWithRoot,
  screen,
  userEvent,
  waitFor,
} from '../../test';
import { Button } from '../Button/Button';
import { CommandMenu } from '../CommandMenu/CommandMenu';
import { ItemButton } from '../ItemButton/ItemButton';

import { Menu } from './Menu';
import { MenuTrigger } from './MenuTrigger';
import { useContextMenu } from './use-context-menu';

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
    await act(async () => {
      await userEvent.click(trigger);
    });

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
    await act(async () => {
      await userEvent.click(trigger);
    });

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
    await act(async () => {
      await userEvent.click(trigger);
    });

    await waitFor(() => {
      expect(getByRole('menu')).toBeInTheDocument();
    });

    // Close menu
    await act(async () => {
      await userEvent.click(closeButton);
    });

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
    await act(async () => {
      await userEvent.click(trigger);
    });

    // Click on Edit item
    const editItem = getByText('Edit');
    await act(async () => {
      await userEvent.click(editItem);
    });

    expect(onAction).toHaveBeenCalledWith('edit');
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
    await act(async () => {
      fireEvent.contextMenu(container, {
        clientX: 100,
        clientY: 50,
      });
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
    await act(async () => {
      fireEvent.contextMenu(container, {
        clientX: 110, // 100px from container left (10 + 100)
        clientY: 70, // 50px from container top (20 + 50)
      });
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
    await act(async () => {
      fireEvent.contextMenu(container, {
        clientX: 300, // Way outside container
        clientY: 200, // Way outside container
      });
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
    await act(async () => {
      await userEvent.click(trigger);
    });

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
    await act(async () => {
      await userEvent.click(trigger);
    });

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
    await act(async () => {
      await userEvent.click(trigger1);
    });

    const editItem1 = getByText('Edit');
    await act(async () => {
      await userEvent.click(editItem1);
    });

    expect(onAction1).toHaveBeenCalledWith('edit');
    expect(onAction2).not.toHaveBeenCalled();

    // Open with second action handler
    await act(async () => {
      await userEvent.click(trigger2);
    });

    const editItem2 = getByText('Edit');
    await act(async () => {
      await userEvent.click(editItem2);
    });

    expect(onAction2).toHaveBeenCalledWith('edit');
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
    await act(async () => {
      await userEvent.click(trigger);
    });

    const searchInput = getByPlaceholderText('Search commands...');

    // Initially all items should be visible
    expect(getByText('Copy')).toBeInTheDocument();
    expect(getByText('Paste')).toBeInTheDocument();
    expect(getByText('Cut')).toBeInTheDocument();

    // Search for "copy"
    await act(async () => {
      await userEvent.type(searchInput, 'copy');
    });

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
    await act(async () => {
      await userEvent.click(trigger);
    });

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
    await act(async () => {
      fireEvent.contextMenu(container, {});
    });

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
    await act(async () => {
      await userEvent.click(trigger);
    });

    // Should show as open
    expect(getByText('Close Menu')).toBeInTheDocument();

    // Close menu
    await act(async () => {
      await userEvent.click(closeButton);
    });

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
    await act(async () => {
      await userEvent.click(trigger);
    });

    // Menu should be visible with the specified placement
    await waitFor(() => {
      expect(getByRole('menu')).toBeInTheDocument();
    });

    // Verify the menu trigger received the placement prop
    const menu = getByRole('menu');
    expect(menu).toBeInTheDocument();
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
    await act(async () => {
      fireEvent.contextMenu(container, {
        clientX: 100,
        clientY: 50,
      });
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
    await act(async () => {
      await userEvent.click(editItem);
    });

    expect(onAction).toHaveBeenCalledWith('edit');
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
    await act(async () => {
      await userEvent.click(manualTrigger);
    });

    const editItem = getByText('Edit');
    await act(async () => {
      await userEvent.click(editItem);
    });

    // Should use runtime action, not default action
    expect(runtimeAction).toHaveBeenCalledWith('edit');
    expect(defaultAction).not.toHaveBeenCalled();

    // Right-click should use default props
    const container = getByTestId('Container');
    await act(async () => {
      fireEvent.contextMenu(container, {
        clientX: 100,
        clientY: 50,
      });
    });

    const editItem2 = getByText('Edit');
    await act(async () => {
      await userEvent.click(editItem2);
    });

    // Should use default action
    expect(defaultAction).toHaveBeenCalledWith('edit');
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
    await act(async () => {
      await userEvent.click(centerTrigger);
    });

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
    await act(async () => {
      await userEvent.click(editItem);
    });

    expect(onAction).toHaveBeenCalledWith('edit');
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
    await act(async () => {
      await userEvent.click(trigger);
    });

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

    await act(async () => {
      fireEvent.contextMenu(getByTestId('Container'), {
        clientX: 100,
        clientY: 50,
      });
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

    await act(async () => {
      await userEvent.click(getByTestId('ManualTrigger'));
    });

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

    await act(async () => {
      await userEvent.click(getByText('Edit'));
    });

    expect(runtimeAction).toHaveBeenCalledWith('edit');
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
    await act(async () => {
      fireEvent.contextMenu(element, { clientX: 10, clientY: 10 });
    });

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

    await act(async () => {
      await userEvent.click(screen.getByTestId('Title2'));
    });

    await expectNoMenu();
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onPress).toHaveBeenCalledWith('2');
  });

  it('closes the open menu on a press on plain content of another target', async () => {
    renderWithRoot(<Inbox onPress={() => {}} />);
    await openByRightClick(screen.getByTestId('Text1'));

    await act(async () => {
      await userEvent.click(screen.getByTestId('Text2'));
    });

    await expectNoMenu();
  });

  it('keeps the menu open on a press inside its own target', async () => {
    renderWithRoot(<Inbox onPress={() => {}} />);
    await openByRightClick(screen.getByTestId('Text1'));

    await act(async () => {
      await userEvent.click(screen.getByTestId('Text1'));
    });

    expect(screen.getByRole('menu')).toBeInTheDocument();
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

    await act(async () => {
      await userEvent.click(screen.getByTestId('Inner'));
    });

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

    await act(async () => {
      await userEvent.click(screen.getByTestId('More1'));
    });
    await waitFor(() => {
      expect(screen.getByRole('menu')).toBeInTheDocument();
    });

    await act(async () => {
      await userEvent.click(screen.getByTestId('Title2'));
    });

    await expectNoMenu();
    expect(onPress).toHaveBeenCalledWith('2');
  });
});
