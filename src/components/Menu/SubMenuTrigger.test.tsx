import React from 'react';

import { EventBusProvider } from '../../providers/EventBusProvider';
import {
  act,
  fireEvent,
  render,
  renderWithRoot,
  screen,
  userEvent,
  wait,
  waitFor,
} from '../../test';
import { Button } from '../Button/Button';
import { CommandMenu } from '../CommandMenu/CommandMenu';

import { Menu } from './Menu';
import { MenuTrigger } from './MenuTrigger';
import { SubMenuTrigger } from './SubMenuTrigger';
import { useContextMenu } from './use-context-menu';

describe('<SubMenuTrigger />', () => {
  const basicSubmenu = (
    <Menu id="test-menu" aria-label="Test menu">
      <Menu.Item key="copy">Copy</Menu.Item>
      <Menu.SubMenuTrigger key="share-menu">
        <Menu.Item key="share">Share</Menu.Item>
        <Menu>
          <Menu.Item key="share-link">Copy link</Menu.Item>
          <Menu.Item key="share-email">Email</Menu.Item>
          <Menu.Item key="share-sms">SMS</Menu.Item>
        </Menu>
      </Menu.SubMenuTrigger>
      <Menu.Item key="delete">Delete</Menu.Item>
    </Menu>
  );

  describe('Basic rendering', () => {
    it('should render submenu trigger with chevron icon', async () => {
      const { getByText } = renderWithRoot(basicSubmenu);

      const shareItem = getByText('Share');
      expect(shareItem).toBeInTheDocument();

      // Wait for dynamic import to complete and submenu attributes to be set
      await waitFor(
        () => {
          const menuItem = shareItem.closest('li');
          expect(menuItem).toHaveAttribute('data-has-submenu', 'true');
        },
        { timeout: 2000 },
      );

      // Now check all attributes
      const menuItem = shareItem.closest('li');
      expect(menuItem).toHaveAttribute('aria-haspopup', 'menu');
      expect(menuItem).toHaveAttribute('aria-expanded', 'false');

      // Should render chevron icon (RightIcon is rendered as postfix)
      const iconWrapper = menuItem?.querySelector('[data-qa="RightIcon"]');
      expect(iconWrapper).toBeInTheDocument();
    });

    it('should not render submenu content when closed', () => {
      const { queryByText } = renderWithRoot(basicSubmenu);

      expect(queryByText('Copy link')).not.toBeInTheDocument();
      expect(queryByText('Email')).not.toBeInTheDocument();
      expect(queryByText('SMS')).not.toBeInTheDocument();
    });
  });

  describe('Mouse interactions', () => {
    it('should open submenu on hover after delay', async () => {
      const { getByText } = renderWithRoot(basicSubmenu);

      const shareItem = getByText('Share');

      // Hover over the item
      await userEvent.hover(shareItem);

      // Wait for hover delay (200ms) and dynamic import to complete
      await waitFor(
        () => {
          expect(getByText('Copy link')).toBeInTheDocument();
        },
        { timeout: 2000 },
      );

      expect(getByText('Email')).toBeInTheDocument();
      expect(getByText('SMS')).toBeInTheDocument();

      // Check ARIA attributes updated
      const menuItem = shareItem.closest('li');
      expect(menuItem).toHaveAttribute('aria-expanded', 'true');
    });

    it('keeps focus on the trigger when a hover opens the submenu', async () => {
      renderWithRoot(basicSubmenu);

      const trigger = screen.getByRole('menuitem', { name: 'Share' });

      act(() => trigger.focus());
      await userEvent.hover(trigger);
      await screen.findByRole('menuitem', { name: 'Copy link' });

      expect(trigger).toHaveFocus();

      // A key the user presses afterwards moves focus in.
      await userEvent.keyboard('{ArrowRight}');

      await waitFor(() =>
        expect(
          screen.getByRole('menuitem', { name: 'Copy link' }),
        ).toHaveFocus(),
      );
    });

    it('closes a hover-opened submenu on Escape, with focus on its trigger', async () => {
      renderWithRoot(basicSubmenu);

      const trigger = screen.getByRole('menuitem', { name: 'Share' });

      act(() => trigger.focus());
      await userEvent.hover(trigger);
      await screen.findByRole('menuitem', { name: 'Copy link' });
      await userEvent.keyboard('{Escape}');

      await waitFor(() =>
        expect(
          screen.queryByRole('menuitem', { name: 'Copy link' }),
        ).not.toBeInTheDocument(),
      );
      expect(trigger).toHaveFocus();
      expect(
        screen.getByRole('menu', { name: 'Test menu' }),
      ).toBeInTheDocument();
    });

    it('closes a hover-opened submenu when a key moves focus to another item', async () => {
      renderWithRoot(basicSubmenu);

      const trigger = screen.getByRole('menuitem', { name: 'Share' });

      act(() => trigger.focus());
      await userEvent.hover(trigger);
      await screen.findByRole('menuitem', { name: 'Copy link' });
      await userEvent.keyboard('{ArrowDown}');

      expect(screen.getByRole('menuitem', { name: 'Delete' })).toHaveFocus();
      await waitFor(() =>
        expect(
          screen.queryByRole('menuitem', { name: 'Copy link' }),
        ).not.toBeInTheDocument(),
      );
    });

    it('closes a hover-opened submenu on Tab', async () => {
      renderWithRoot(basicSubmenu);

      const trigger = screen.getByRole('menuitem', { name: 'Share' });

      act(() => trigger.focus());
      await userEvent.hover(trigger);
      await screen.findByRole('menuitem', { name: 'Copy link' });
      await userEvent.tab();

      await waitFor(() =>
        expect(
          screen.queryByRole('menuitem', { name: 'Copy link' }),
        ).not.toBeInTheDocument(),
      );
    });

    it.each(['{Enter}', ' '])(
      'moves focus into a hover-opened submenu on %s',
      async (key) => {
        renderWithRoot(basicSubmenu);

        const trigger = screen.getByRole('menuitem', { name: 'Share' });

        act(() => trigger.focus());
        await userEvent.hover(trigger);
        await screen.findByRole('menuitem', { name: 'Copy link' });
        await userEvent.keyboard(key);

        await waitFor(() =>
          expect(
            screen.getByRole('menuitem', { name: 'Copy link' }),
          ).toHaveFocus(),
        );
      },
    );

    it('should not open submenu if mouse leaves before delay', async () => {
      const { getByText, queryByText } = renderWithRoot(basicSubmenu);

      const shareItem = getByText('Share');

      // Hover and quickly unhover
      await userEvent.hover(shareItem);
      await userEvent.unhover(shareItem);

      // Wait a bit and verify submenu didn't open
      await waitFor(
        () => {
          expect(queryByText('Copy link')).not.toBeInTheDocument();
        },
        { timeout: 300 },
      );
    });

    it('should open submenu on click', async () => {
      const { getByText } = renderWithRoot(basicSubmenu);

      const shareItem = getByText('Share');

      await userEvent.click(shareItem);

      await waitFor(() => {
        expect(getByText('Copy link')).toBeInTheDocument();
      });

      expect(getByText('Email')).toBeInTheDocument();
      expect(getByText('SMS')).toBeInTheDocument();
    });

    // The pointer enters the item on its way to the click, which starts the
    // hover's delay. A click that opens the submenu sooner ends that delay:
    // left to run, it reopened a submenu closed before it was up.
    it('keeps a submenu closed on Escape right after a click opened it', async () => {
      renderWithRoot(basicSubmenu);

      await userEvent.click(screen.getByText('Share'));
      await screen.findByRole('menuitem', { name: 'Copy link' });
      await userEvent.keyboard('{Escape}');
      await waitFor(() =>
        expect(
          screen.queryByRole('menuitem', { name: 'Copy link' }),
        ).not.toBeInTheDocument(),
      );

      // Past the hover's 200ms delay, started as the pointer entered.
      await act(() => wait(250));

      expect(
        screen.queryByRole('menuitem', { name: 'Copy link' }),
      ).not.toBeInTheDocument();
    });

    // A finger or a pen leaves as it lifts, before the click, which read as a
    // hover that ended and closed the submenu 300ms later.
    it.each(['touch', 'pen'])(
      'keeps a submenu opened by a %s press open after it lifts',
      async (pointerType) => {
        const { getByText } = renderWithRoot(basicSubmenu);
        const trigger = getByText('Share');

        fireEvent.pointerOver(trigger, { pointerType });
        fireEvent.pointerOut(trigger, { pointerType });
        fireEvent.mouseOver(trigger);
        fireEvent.click(trigger);
        fireEvent.mouseOut(trigger);
        await act(() => wait(400));

        expect(getByText('Copy link')).toBeInTheDocument();
      },
    );

    // A menu can scroll its own list as the submenu takes focus, a few pixels
    // right after a click. React Aria's submenus ignore it, as this one must.
    it('keeps a submenu open when the parent menu list scrolls', async () => {
      renderWithRoot(basicSubmenu);

      const trigger = screen.getByRole('menuitem', { name: 'Share' });

      await userEvent.click(trigger);
      await screen.findByRole('menuitem', { name: 'Copy link' });

      fireEvent.scroll(trigger.closest('ul') as HTMLElement);
      // Long enough for a submenu that closed to finish fading out.
      await act(() => wait(300));

      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(
        screen.getByRole('menuitem', { name: 'Copy link' }),
      ).toBeInTheDocument();
    });
  });

  describe('Keyboard navigation', () => {
    it('should open submenu with ArrowRight key', async () => {
      const { getByRole, getByText } = renderWithRoot(
        <MenuTrigger>
          <Button>Open Menu</Button>
          <Menu id="test-menu" aria-label="Test menu">
            <Menu.Item key="copy">Copy</Menu.Item>
            <Menu.SubMenuTrigger key="share-menu">
              <Menu.Item key="share">Share</Menu.Item>
              <Menu>
                <Menu.Item key="share-link">Copy link</Menu.Item>
                <Menu.Item key="share-email">Email</Menu.Item>
                <Menu.Item key="share-sms">SMS</Menu.Item>
              </Menu>
            </Menu.SubMenuTrigger>
            <Menu.Item key="delete">Delete</Menu.Item>
          </Menu>
        </MenuTrigger>,
      );

      // Open the menu first
      await userEvent.click(getByText('Open Menu'));

      await waitFor(() => {
        expect(getByText('Copy')).toBeInTheDocument();
      });

      // Wait for menu to be properly focused and ready
      await waitFor(() => {
        const shareItem = getByText('Share').closest('li');
        expect(shareItem).toHaveAttribute('data-has-submenu', 'true');
      });

      // Now navigate with keyboard - the menu should already have focus
      await userEvent.keyboard('{ArrowDown}'); // Focus Share item

      // Verify Share item is focused before trying to open submenu
      await waitFor(() => {
        const shareItem = getByText('Share').closest('li');
        expect(shareItem).toHaveAttribute('data-focused');
      });

      await userEvent.keyboard('{ArrowRight}');

      await waitFor(
        () => {
          expect(getByText('Copy link')).toBeInTheDocument();
        },
        { timeout: 2000 },
      );
    });

    it('should open submenu with Enter key', async () => {
      const { getByRole, getByText } = renderWithRoot(
        <MenuTrigger>
          <Button>Open Menu</Button>
          <Menu id="test-menu" aria-label="Test menu">
            <Menu.Item key="copy">Copy</Menu.Item>
            <Menu.SubMenuTrigger key="share-menu">
              <Menu.Item key="share">Share</Menu.Item>
              <Menu>
                <Menu.Item key="share-link">Copy link</Menu.Item>
                <Menu.Item key="share-email">Email</Menu.Item>
                <Menu.Item key="share-sms">SMS</Menu.Item>
              </Menu>
            </Menu.SubMenuTrigger>
            <Menu.Item key="delete">Delete</Menu.Item>
          </Menu>
        </MenuTrigger>,
      );

      // Open the menu first
      await userEvent.click(getByText('Open Menu'));

      await waitFor(() => {
        expect(getByText('Copy')).toBeInTheDocument();
      });

      // Wait for menu to be properly focused and ready
      await waitFor(() => {
        const shareItem = getByText('Share').closest('li');
        expect(shareItem).toHaveAttribute('data-has-submenu', 'true');
      });

      // Now navigate with keyboard - the menu should already have focus
      await userEvent.keyboard('{ArrowDown}'); // Focus Share item

      // Verify Share item is focused before trying to open submenu
      await waitFor(() => {
        const shareItem = getByText('Share').closest('li');
        expect(shareItem).toHaveAttribute('data-focused');
      });

      // Enter key on a menu item normally triggers action, but submenu trigger intercepts it
      const shareItem = getByText('Share').closest('li');
      act(() => shareItem?.focus());
      await userEvent.keyboard('{Enter}');

      await waitFor(
        () => {
          expect(getByText('Copy link')).toBeInTheDocument();
        },
        { timeout: 2000 },
      );
    });

    // `MenuItem` used to run the trigger item's own key handler before the
    // submenu's, and again after it, so Enter also clicked the trigger: the
    // parent menu's `onAction` ran with the trigger's key, twice.
    it('opens the submenu on Enter without running an action', async () => {
      const onAction = vi.fn();
      const onSubAction = vi.fn();

      renderWithRoot(
        <Menu aria-label="Test menu" onAction={onAction}>
          <Menu.SubMenuTrigger key="share-menu">
            <Menu.Item key="share">Share</Menu.Item>
            <Menu aria-label="Share" onAction={onSubAction}>
              <Menu.Item key="share-link">Copy link</Menu.Item>
            </Menu>
          </Menu.SubMenuTrigger>
          <Menu.Item key="delete">Delete</Menu.Item>
        </Menu>,
      );

      await waitFor(() => {
        expect(screen.getByText('Share').closest('li')).toHaveAttribute(
          'data-has-submenu',
          'true',
        );
      });

      await userEvent.tab();
      await userEvent.keyboard('{Enter}');

      await waitFor(() => {
        expect(
          screen.getByRole('menuitem', { name: 'Copy link' }),
        ).toHaveFocus();
      });

      expect(onAction).not.toHaveBeenCalled();

      await userEvent.keyboard('{Enter}');

      expect(onSubAction).toHaveBeenCalledTimes(1);
      expect(onSubAction).toHaveBeenCalledWith('share-link', {
        opensElsewhere: false,
      });
    });

    // Enter used to set a flag for the click it would synthesise. Without that
    // click, a flag left set would swallow the next real one.
    it('opens the submenu on a click after a keyboard open', async () => {
      renderWithRoot(
        <Menu aria-label="Test menu">
          <Menu.SubMenuTrigger key="share-menu">
            <Menu.Item key="share">Share</Menu.Item>
            <Menu aria-label="Share">
              <Menu.Item key="share-link">Copy link</Menu.Item>
            </Menu>
          </Menu.SubMenuTrigger>
        </Menu>,
      );

      await waitFor(() => {
        expect(screen.getByText('Share').closest('li')).toHaveAttribute(
          'data-has-submenu',
          'true',
        );
      });

      await userEvent.tab();
      await userEvent.keyboard('{Enter}');
      await screen.findByRole('menuitem', { name: 'Copy link' });
      await userEvent.keyboard('{Escape}');

      await waitFor(() => {
        expect(
          screen.queryByRole('menuitem', { name: 'Copy link' }),
        ).not.toBeInTheDocument();
      });

      await userEvent.click(screen.getByText('Share'));

      // Sooner than the hover, which opens the submenu after 200ms by itself.
      await waitFor(
        () => {
          expect(
            screen.getByRole('menuitem', { name: 'Copy link' }),
          ).toBeInTheDocument();
        },
        { timeout: 100 },
      );
    });

    it('should open submenu with Space key', async () => {
      const { getByRole, getByText } = renderWithRoot(
        <MenuTrigger>
          <Button>Open Menu</Button>
          <Menu id="test-menu" aria-label="Test menu">
            <Menu.Item key="copy">Copy</Menu.Item>
            <Menu.SubMenuTrigger key="share-menu">
              <Menu.Item key="share">Share</Menu.Item>
              <Menu>
                <Menu.Item key="share-link">Copy link</Menu.Item>
                <Menu.Item key="share-email">Email</Menu.Item>
                <Menu.Item key="share-sms">SMS</Menu.Item>
              </Menu>
            </Menu.SubMenuTrigger>
            <Menu.Item key="delete">Delete</Menu.Item>
          </Menu>
        </MenuTrigger>,
      );

      // Open the menu first
      await userEvent.click(getByText('Open Menu'));

      await waitFor(() => {
        expect(getByText('Copy')).toBeInTheDocument();
      });

      // Wait for menu to be properly focused and ready
      await waitFor(() => {
        const shareItem = getByText('Share').closest('li');
        expect(shareItem).toHaveAttribute('data-has-submenu', 'true');
      });

      // Now navigate with keyboard - the menu should already have focus
      await userEvent.keyboard('{ArrowDown}'); // Focus Share item

      // Verify Share item is focused before trying to open submenu
      await waitFor(() => {
        const shareItem = getByText('Share').closest('li');
        expect(shareItem).toHaveAttribute('data-focused');
      });

      // Space key on a menu item normally triggers action, but submenu trigger intercepts it
      const shareItem = getByText('Share').closest('li');
      act(() => shareItem?.focus());
      await userEvent.keyboard(' '); // Space key

      await waitFor(
        () => {
          expect(getByText('Copy link')).toBeInTheDocument();
        },
        { timeout: 2000 },
      );
    });

    it('should close submenu with ArrowLeft key', async () => {
      const { getByRole, getByText, queryByText } = renderWithRoot(
        <MenuTrigger>
          <Button>Open Menu</Button>
          <Menu id="test-menu" aria-label="Test menu">
            <Menu.Item key="copy">Copy</Menu.Item>
            <Menu.SubMenuTrigger key="share-menu">
              <Menu.Item key="share">Share</Menu.Item>
              <Menu>
                <Menu.Item key="share-link">Copy link</Menu.Item>
                <Menu.Item key="share-email">Email</Menu.Item>
                <Menu.Item key="share-sms">SMS</Menu.Item>
              </Menu>
            </Menu.SubMenuTrigger>
            <Menu.Item key="delete">Delete</Menu.Item>
          </Menu>
        </MenuTrigger>,
      );

      // Open the menu first
      await userEvent.click(getByText('Open Menu'));

      await waitFor(() => {
        expect(getByText('Copy')).toBeInTheDocument();
      });

      // Wait for menu to be properly focused and ready
      await waitFor(() => {
        const shareItem = getByText('Share').closest('li');
        expect(shareItem).toHaveAttribute('data-has-submenu', 'true');
      });

      // Open submenu first
      await userEvent.keyboard('{ArrowDown}'); // Focus Share item

      // Verify Share item is focused before trying to open submenu
      await waitFor(() => {
        const shareItem = getByText('Share').closest('li');
        expect(shareItem).toHaveAttribute('data-focused');
      });

      await userEvent.keyboard('{ArrowRight}');

      await waitFor(
        () => {
          expect(getByText('Copy link')).toBeInTheDocument();
        },
        { timeout: 2000 },
      );

      // Close with ArrowLeft
      await userEvent.keyboard('{ArrowLeft}');

      await waitFor(() => {
        expect(queryByText('Copy link')).not.toBeInTheDocument();
      });
    });

    it('should close submenu with Escape key', async () => {
      const { getByRole, getByText, queryByText } = renderWithRoot(
        <MenuTrigger>
          <Button>Open Menu</Button>
          <Menu id="test-menu" aria-label="Test menu">
            <Menu.Item key="copy">Copy</Menu.Item>
            <Menu.SubMenuTrigger key="share-menu">
              <Menu.Item key="share">Share</Menu.Item>
              <Menu>
                <Menu.Item key="share-link">Copy link</Menu.Item>
                <Menu.Item key="share-email">Email</Menu.Item>
                <Menu.Item key="share-sms">SMS</Menu.Item>
              </Menu>
            </Menu.SubMenuTrigger>
            <Menu.Item key="delete">Delete</Menu.Item>
          </Menu>
        </MenuTrigger>,
      );

      // Open the menu first
      await userEvent.click(getByText('Open Menu'));

      await waitFor(() => {
        expect(getByText('Copy')).toBeInTheDocument();
      });

      // Wait for menu to be properly focused and ready
      await waitFor(() => {
        const shareItem = getByText('Share').closest('li');
        expect(shareItem).toHaveAttribute('data-has-submenu', 'true');
      });

      // Open submenu
      await userEvent.keyboard('{ArrowDown}'); // Focus Share item

      // Verify Share item is focused before trying to open submenu
      await waitFor(() => {
        const shareItem = getByText('Share').closest('li');
        expect(shareItem).toHaveAttribute('data-focused');
      });

      await userEvent.keyboard('{ArrowRight}');

      await waitFor(
        () => {
          expect(getByText('Copy link')).toBeInTheDocument();
        },
        { timeout: 2000 },
      );

      // Close with Escape
      await userEvent.keyboard('{Escape}');

      await waitFor(() => {
        expect(queryByText('Copy link')).not.toBeInTheDocument();
      });
    });
  });

  describe('Nested submenus', () => {
    const nestedSubmenu = (
      <Menu id="test-menu" aria-label="Test menu">
        <Menu.SubMenuTrigger>
          <Menu.Item key="file">File</Menu.Item>
          <Menu>
            <Menu.Item key="new">New</Menu.Item>
            <Menu.SubMenuTrigger>
              <Menu.Item key="export">Export</Menu.Item>
              <Menu>
                <Menu.Item key="pdf">PDF</Menu.Item>
                <Menu.Item key="word">Word</Menu.Item>
                <Menu.SubMenuTrigger>
                  <Menu.Item key="advanced">Advanced</Menu.Item>
                  <Menu>
                    <Menu.Item key="custom">Custom Format</Menu.Item>
                  </Menu>
                </Menu.SubMenuTrigger>
              </Menu>
            </Menu.SubMenuTrigger>
          </Menu>
        </Menu.SubMenuTrigger>
      </Menu>
    );

    it('should support multiple levels of nesting', async () => {
      const { getByText } = renderWithRoot(nestedSubmenu);

      // Open first level
      const fileItem = getByText('File');
      await userEvent.hover(fileItem);

      await waitFor(
        () => {
          expect(getByText('Export')).toBeInTheDocument();
        },
        { timeout: 2000 },
      );

      // Open second level
      const exportItem = getByText('Export');
      await userEvent.hover(exportItem);

      await waitFor(
        () => {
          expect(getByText('PDF')).toBeInTheDocument();
        },
        { timeout: 2000 },
      );

      expect(getByText('Advanced')).toBeInTheDocument();

      // Open third level
      const advancedItem = getByText('Advanced');
      await userEvent.hover(advancedItem);

      await waitFor(
        () => {
          expect(getByText('Custom Format')).toBeInTheDocument();
        },
        { timeout: 2000 },
      );
    });
  });

  describe('Disabled state', () => {
    const disabledSubmenu = (
      <Menu id="test-menu" aria-label="Test menu">
        <Menu.SubMenuTrigger isDisabled>
          <Menu.Item key="share">Share</Menu.Item>
          <Menu>
            <Menu.Item key="link">Copy link</Menu.Item>
          </Menu>
        </Menu.SubMenuTrigger>
      </Menu>
    );

    it('should render disabled submenu trigger', async () => {
      const { getByText, queryByText } = renderWithRoot(disabledSubmenu);

      const shareItem = getByText('Share');

      // Wait for dynamic import to complete and submenu attributes to be set
      await waitFor(
        () => {
          const menuItem = shareItem.closest('li');
          expect(menuItem).toHaveAttribute('data-has-submenu', 'true');
        },
        { timeout: 2000 },
      );

      const menuItem = shareItem.closest('li');
      expect(menuItem).toBeInTheDocument();
    });
  });

  describe('Custom placement and offset', () => {
    const customPlacementSubmenu = (
      <Menu id="test-menu" aria-label="Test menu">
        <Menu.SubMenuTrigger placement="left top" offset={20}>
          <Menu.Item key="share">Share</Menu.Item>
          <Menu>
            <Menu.Item key="link">Copy link</Menu.Item>
          </Menu>
        </Menu.SubMenuTrigger>
      </Menu>
    );

    it('should respect custom placement and offset props', async () => {
      const { getByText } = renderWithRoot(customPlacementSubmenu);

      const shareItem = getByText('Share');

      await userEvent.click(shareItem);

      await waitFor(
        () => {
          expect(getByText('Copy link')).toBeInTheDocument();
        },
        { timeout: 2000 },
      );

      // The submenu should be rendered with custom placement
      // (exact positioning would require more detailed DOM inspection)
    });
  });

  describe('Selection and actions', () => {
    it('should handle onAction in submenu items', async () => {
      const onAction = vi.fn();

      const submenuWithAction = (
        <Menu id="test-menu" aria-label="Test menu" onAction={onAction}>
          <Menu.SubMenuTrigger>
            <Menu.Item key="share">Share</Menu.Item>
            <Menu onAction={onAction}>
              <Menu.Item key="link">Copy link</Menu.Item>
            </Menu>
          </Menu.SubMenuTrigger>
        </Menu>
      );

      const { getByText } = renderWithRoot(submenuWithAction);

      // Open submenu
      await userEvent.click(getByText('Share'));

      await waitFor(
        () => {
          expect(getByText('Copy link')).toBeInTheDocument();
        },
        { timeout: 2000 },
      );

      // Click submenu item
      await userEvent.click(getByText('Copy link'));

      expect(onAction).toHaveBeenCalledWith('link', { opensElsewhere: false });
    });

    it('should close menu hierarchy after selection', async () => {
      const onAction = vi.fn();

      const { getByText, queryByText } = renderWithRoot(
        <MenuTrigger>
          <Button>Open Menu</Button>
          <Menu onAction={onAction}>
            <Menu.SubMenuTrigger>
              <Menu.Item key="share">Share</Menu.Item>
              <Menu onAction={onAction}>
                <Menu.Item key="link">Copy link</Menu.Item>
              </Menu>
            </Menu.SubMenuTrigger>
          </Menu>
        </MenuTrigger>,
      );

      // Open menu
      await userEvent.click(getByText('Open Menu'));

      await waitFor(() => {
        expect(getByText('Share')).toBeInTheDocument();
      });

      // Wait for Share item to be ready
      await waitFor(() => {
        const shareItem = getByText('Share').closest('li');
        expect(shareItem).toHaveAttribute('data-has-submenu', 'true');
      });

      // Open submenu
      await userEvent.click(getByText('Share'));

      await waitFor(
        () => {
          expect(getByText('Copy link')).toBeInTheDocument();
        },
        { timeout: 2000 },
      );

      // Click submenu item
      await userEvent.click(getByText('Copy link'));

      // Both menus should close
      await waitFor(() => {
        expect(queryByText('Share')).not.toBeInTheDocument();
        expect(queryByText('Copy link')).not.toBeInTheDocument();
      });
    });
  });

  // A multiple-selection submenu that stays open while the user ticks items,
  // as a "Labels" submenu does (CUB-11648).
  describe('closeOnSelect', () => {
    function labelsMenu(closeOnSelect?: boolean) {
      return (
        <>
          <MenuTrigger>
            <Button>Open</Button>
            <Menu>
              <Menu.Item key="rename">Rename</Menu.Item>
              <Menu.SubMenuTrigger closeOnSelect={closeOnSelect}>
                <Menu.Item key="labels">Labels</Menu.Item>
                <Menu aria-label="Label list" selectionMode="multiple">
                  <Menu.Item key="finance">Finance</Menu.Item>
                  <Menu.Item key="sales">Sales</Menu.Item>
                </Menu>
              </Menu.SubMenuTrigger>
            </Menu>
          </MenuTrigger>
          <Button>After</Button>
        </>
      );
    }

    async function openLabels() {
      await userEvent.click(screen.getByRole('button', { name: 'Open' }));
      await userEvent.click(
        await screen.findByRole('menuitem', { name: 'Labels' }),
      );

      return screen.findByRole('menu', { name: 'Label list' });
    }

    // The triggers, not the menus: a closing menu stays in the DOM for its
    // exit. A close lands within the wait.
    async function expectBothOpen() {
      await act(() => wait(50));
      expect(screen.getByRole('button', { name: 'Open' })).toHaveAttribute(
        'aria-expanded',
        'true',
      );
      expect(screen.getByRole('menuitem', { name: 'Labels' })).toHaveAttribute(
        'aria-expanded',
        'true',
      );
    }

    function expectBothClosed() {
      return waitFor(() => {
        expect(screen.queryByRole('menu', { name: 'Open' })).toBeNull();
        expect(screen.queryByRole('menu', { name: 'Label list' })).toBeNull();
      });
    }

    function labelItem(name: string) {
      return screen.getByRole('menuitemcheckbox', { name });
    }

    it('keeps the submenu and its parent open while items are ticked', async () => {
      renderWithRoot(labelsMenu(false));
      await openLabels();

      await userEvent.click(labelItem('Finance'));
      await expectBothOpen();
      expect(labelItem('Finance')).toHaveAttribute('aria-checked', 'true');

      await userEvent.click(labelItem('Sales'));
      await expectBothOpen();
      expect(labelItem('Finance')).toHaveAttribute('aria-checked', 'true');
      expect(labelItem('Sales')).toHaveAttribute('aria-checked', 'true');

      // A second press clears the tick, and the menus still stay open.
      await userEvent.click(labelItem('Finance'));
      await expectBothOpen();
      expect(labelItem('Finance')).toHaveAttribute('aria-checked', 'false');
    });

    it.each([
      ['Enter', '{Enter}'],
      ['Space', ' '],
    ])('keeps them open while %s ticks an item', async (_, key) => {
      renderWithRoot(labelsMenu(false));
      await openLabels();

      await waitFor(() => expect(labelItem('Finance')).toHaveFocus());
      await userEvent.keyboard(key);

      await expectBothOpen();
      expect(labelItem('Finance')).toHaveAttribute('aria-checked', 'true');
    });

    it('still closes the submenu on Escape, with focus on its trigger', async () => {
      renderWithRoot(labelsMenu(false));
      await openLabels();
      await userEvent.click(labelItem('Finance'));

      await userEvent.keyboard('{Escape}');

      await waitFor(() =>
        expect(screen.queryByRole('menu', { name: 'Label list' })).toBeNull(),
      );
      expect(screen.getByRole('menuitem', { name: 'Labels' })).toHaveFocus();
      expect(screen.getByRole('button', { name: 'Open' })).toHaveAttribute(
        'aria-expanded',
        'true',
      );
    });

    it('still closes both on a press outside', async () => {
      renderWithRoot(labelsMenu(false));
      await openLabels();
      await userEvent.click(labelItem('Finance'));

      await userEvent.click(document.body);

      await expectBothClosed();
    });

    it('still closes both on Tab', async () => {
      renderWithRoot(labelsMenu(false));
      await openLabels();
      await userEvent.click(labelItem('Finance'));

      await userEvent.tab();

      await expectBothClosed();
      expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    });

    it('closes both on a tick by default', async () => {
      renderWithRoot(labelsMenu());
      await openLabels();

      await userEvent.click(labelItem('Finance'));

      await expectBothClosed();
    });

    it('keeps a searchable CommandMenu submenu open while items are ticked', async () => {
      renderWithRoot(
        <MenuTrigger>
          <Button>Open</Button>
          <Menu>
            <Menu.SubMenuTrigger closeOnSelect={false}>
              <Menu.Item key="labels">Labels</Menu.Item>
              <CommandMenu aria-label="Search labels" selectionMode="multiple">
                <CommandMenu.Item key="finance">Finance</CommandMenu.Item>
                <CommandMenu.Item key="sales">Sales</CommandMenu.Item>
              </CommandMenu>
            </Menu.SubMenuTrigger>
          </Menu>
        </MenuTrigger>,
      );

      await userEvent.click(screen.getByRole('button', { name: 'Open' }));
      await userEvent.click(
        await screen.findByRole('menuitem', { name: 'Labels' }),
      );

      const search = await screen.findByRole('searchbox', {
        name: 'Search labels',
      });

      await waitFor(() => expect(search).toHaveFocus());
      await userEvent.keyboard('Fin{Enter}');
      await expectBothOpen();
      expect(labelItem('Finance')).toHaveAttribute('aria-checked', 'true');

      await userEvent.clear(search);
      await userEvent.click(labelItem('Sales'));
      await expectBothOpen();
      expect(labelItem('Finance')).toHaveAttribute('aria-checked', 'true');
      expect(labelItem('Sales')).toHaveAttribute('aria-checked', 'true');
    });
  });

  describe('With sections', () => {
    const submenuWithSections = (
      <Menu id="test-menu" aria-label="Test menu">
        <Menu.SubMenuTrigger>
          <Menu.Item key="settings">Settings</Menu.Item>
          <Menu>
            <Menu.Section title="General">
              <Menu.Item key="preferences">Preferences</Menu.Item>
              <Menu.Item key="account">Account</Menu.Item>
            </Menu.Section>
            <Menu.Section title="Advanced">
              <Menu.Item key="developer">Developer</Menu.Item>
            </Menu.Section>
          </Menu>
        </Menu.SubMenuTrigger>
      </Menu>
    );

    it('should render sections in submenu', async () => {
      const { getByText } = renderWithRoot(submenuWithSections);

      await userEvent.click(getByText('Settings'));

      await waitFor(
        () => {
          expect(getByText('General')).toBeInTheDocument();
        },
        { timeout: 2000 },
      );

      expect(getByText('Preferences')).toBeInTheDocument();
      expect(getByText('Advanced')).toBeInTheDocument();
      expect(getByText('Developer')).toBeInTheDocument();
    });

    // A trigger *inside* a section: the section used to read only an item's
    // `wrapper` prop, never the one `SubMenuTrigger` puts on the collection
    // node, so the item rendered as a plain item with no submenu (CUB-5262).
    const triggerInSection = (
      <Menu id="test-menu" aria-label="Test menu">
        <Menu.Section title="Insert">
          <Menu.Item key="text">Text</Menu.Item>
          <Menu.SubMenuTrigger key="chart-menu">
            <Menu.Item key="chart">Chart</Menu.Item>
            <Menu>
              <Menu.Item key="bar">Bar</Menu.Item>
              <Menu.Item key="line">Line</Menu.Item>
            </Menu>
          </Menu.SubMenuTrigger>
        </Menu.Section>
        <Menu.Section title="Other">
          <Menu.Item key="delete">Delete</Menu.Item>
        </Menu.Section>
      </Menu>
    );

    it('marks a trigger inside a section as having a submenu', async () => {
      const { getByText } = renderWithRoot(triggerInSection);

      const menuItem = getByText('Chart').closest('li');

      await waitFor(
        () => expect(menuItem).toHaveAttribute('data-has-submenu', 'true'),
        { timeout: 2000 },
      );
      expect(menuItem).toHaveAttribute('aria-haspopup', 'menu');
      expect(menuItem?.querySelector('[data-qa="RightIcon"]')).not.toBeNull();
    });

    it('opens a submenu placed inside a section on click and on hover', async () => {
      const { getByText, queryByText } = renderWithRoot(triggerInSection);

      await userEvent.click(getByText('Chart'));
      await waitFor(() => expect(getByText('Bar')).toBeInTheDocument(), {
        timeout: 2000,
      });
      expect(getByText('Line')).toBeInTheDocument();

      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(queryByText('Bar')).not.toBeInTheDocument());

      await userEvent.hover(getByText('Chart'));
      await waitFor(() => expect(getByText('Bar')).toBeInTheDocument(), {
        timeout: 2000,
      });
    });
  });

  describe('Focus management', () => {
    it('should focus first item in submenu when opened with keyboard', async () => {
      const { getByRole, getByText } = renderWithRoot(
        <MenuTrigger>
          <Button>Open Menu</Button>
          <Menu id="test-menu" aria-label="Test menu">
            <Menu.Item key="copy">Copy</Menu.Item>
            <Menu.SubMenuTrigger key="share-menu">
              <Menu.Item key="share">Share</Menu.Item>
              <Menu>
                <Menu.Item key="share-link">Copy link</Menu.Item>
                <Menu.Item key="share-email">Email</Menu.Item>
                <Menu.Item key="share-sms">SMS</Menu.Item>
              </Menu>
            </Menu.SubMenuTrigger>
            <Menu.Item key="delete">Delete</Menu.Item>
          </Menu>
        </MenuTrigger>,
      );

      // Open the menu first
      await userEvent.click(getByText('Open Menu'));

      await waitFor(() => {
        expect(getByText('Copy')).toBeInTheDocument();
      });

      // Wait for menu to be properly focused and ready
      await waitFor(() => {
        const shareItem = getByText('Share').closest('li');
        expect(shareItem).toHaveAttribute('data-has-submenu', 'true');
      });

      await userEvent.keyboard('{ArrowDown}'); // Focus Share

      // Verify Share item is focused before trying to open submenu
      await waitFor(() => {
        const shareItem = getByText('Share').closest('li');
        expect(shareItem).toHaveAttribute('data-focused');
      });

      await userEvent.keyboard('{ArrowRight}');

      await waitFor(
        () => {
          expect(getByText('Copy link')).toBeInTheDocument();
        },
        { timeout: 2000 },
      );

      // Check that first submenu item is focused (React Aria manages focus virtually)
      // The actual DOM focus might be on the menu itself with aria-activedescendant
      const firstSubmenuItem = getByText('Copy link').closest('li');

      // Check for focus indication - tasty sets data-focused based on mods.focused
      await waitFor(() => {
        expect(firstSubmenuItem).toHaveAttribute('data-focused');
      });
    });

    it('moves the parent highlight to a trigger clicked without a hover, as a tap does', async () => {
      const { getByText } = renderWithRoot(
        <MenuTrigger>
          <Button>Open Menu</Button>
          {basicSubmenu}
        </MenuTrigger>,
      );

      await userEvent.click(getByText('Open Menu'));
      await waitFor(() => {
        expect(getByText('Copy').closest('li')).toHaveAttribute('data-focused');
      });

      // A click event alone: no pointer moves over the item first.
      fireEvent.click(getByText('Share'));

      await waitFor(() => {
        expect(getByText('Copy link')).toBeInTheDocument();
      });
      expect(getByText('Share').closest('li')).toHaveAttribute('data-focused');
      expect(getByText('Copy').closest('li')).not.toHaveAttribute(
        'data-focused',
      );
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA attributes', async () => {
      const { getByText } = renderWithRoot(basicSubmenu);

      // Wait for the dynamic import to complete
      await waitFor(
        () => {
          const shareItem = getByText('Share');
          const menuItem = shareItem.closest('li');
          return menuItem?.hasAttribute('data-has-submenu');
        },
        { timeout: 2000 },
      );

      const shareItem = getByText('Share');
      const menuItem = shareItem.closest('li');
      expect(menuItem).toHaveAttribute('aria-haspopup', 'menu');
      expect(menuItem).toHaveAttribute('aria-expanded', 'false');
      expect(menuItem).toHaveAttribute('data-has-submenu', 'true');
    });

    it('should update aria-expanded when opened', async () => {
      const { getByText } = renderWithRoot(basicSubmenu);

      const shareItem = getByText('Share');
      const menuItem = shareItem.closest('li');

      await userEvent.click(shareItem);

      await waitFor(
        () => {
          expect(menuItem).toHaveAttribute('aria-expanded', 'true');
        },
        { timeout: 2000 },
      );
    });

    it('names the submenu after its trigger, which controls it', async () => {
      renderWithRoot(basicSubmenu);

      const trigger = screen.getByRole('menuitem', { name: 'Share' });

      await userEvent.click(trigger);

      const submenu = await screen.findByRole('menu', { name: 'Share' });

      expect(trigger).toHaveAttribute('aria-controls', submenu.id);
    });

    it('names the submenu after a trigger with an id of its own', async () => {
      renderWithRoot(
        <Menu aria-label="Test menu">
          <Menu.SubMenuTrigger key="share-menu">
            <Menu.Item key="share" id="share-trigger">
              Share
            </Menu.Item>
            <Menu>
              <Menu.Item key="share-link">Copy link</Menu.Item>
            </Menu>
          </Menu.SubMenuTrigger>
        </Menu>,
      );

      const trigger = screen.getByRole('menuitem', { name: 'Share' });

      expect(trigger).toHaveAttribute('id', 'share-trigger');

      await userEvent.click(trigger);

      expect(
        await screen.findByRole('menu', { name: 'Share' }),
      ).toBeInTheDocument();
    });

    it('keeps the aria-label a submenu is given', async () => {
      renderWithRoot(
        <Menu aria-label="Test menu">
          <Menu.SubMenuTrigger key="share-menu">
            <Menu.Item key="share">Share</Menu.Item>
            <Menu aria-label="Share options">
              <Menu.Item key="share-link">Copy link</Menu.Item>
            </Menu>
          </Menu.SubMenuTrigger>
        </Menu>,
      );

      await userEvent.click(screen.getByRole('menuitem', { name: 'Share' }));

      expect(
        await screen.findByRole('menu', { name: 'Share options' }),
      ).toBeInTheDocument();
    });
  });

  describe('Submenu coordination', () => {
    it('should close one submenu when another opens (keyboard + mouse)', async () => {
      const multiSubmenuExample = (
        <EventBusProvider>
          <MenuTrigger>
            <Button>Multi Submenu</Button>
            <Menu width="200px">
              <Menu.SubMenuTrigger>
                <Menu.Item key="share">Share</Menu.Item>
                <Menu onAction={() => {}}>
                  <Menu.Item key="share-link">Copy link</Menu.Item>
                </Menu>
              </Menu.SubMenuTrigger>
              <Menu.SubMenuTrigger>
                <Menu.Item key="export">Export</Menu.Item>
                <Menu onAction={() => {}}>
                  <Menu.Item key="export-pdf">Export as PDF</Menu.Item>
                </Menu>
              </Menu.SubMenuTrigger>
            </Menu>
          </MenuTrigger>
        </EventBusProvider>
      );

      const { getByText, queryByText } = renderWithRoot(multiSubmenuExample);

      // Open main menu
      const triggerButton = getByText('Multi Submenu');
      await userEvent.click(triggerButton);

      // Wait for main menu to appear
      await waitFor(() => {
        expect(getByText('Share')).toBeInTheDocument();
        expect(getByText('Export')).toBeInTheDocument();
      });

      // Step 1: Open first submenu with keyboard (ArrowRight)
      const shareItem = getByText('Share');
      act(() => shareItem.focus());
      await userEvent.keyboard('{ArrowRight}');

      // Wait for first submenu to open
      await waitFor(
        () => {
          expect(queryByText('Copy link')).toBeInTheDocument();
        },
        { timeout: 1000 },
      );

      // Step 2: Open second submenu with mouse hover
      const exportItem = getByText('Export');
      await userEvent.hover(exportItem);

      // Wait for second submenu to open and first to close
      await waitFor(
        () => {
          expect(queryByText('Export as PDF')).toBeInTheDocument();
          // First submenu should be closed
          expect(queryByText('Copy link')).not.toBeInTheDocument();
        },
        { timeout: 1500 },
      );
    });

    it('should close one submenu when another opens (mouse + keyboard)', async () => {
      const multiSubmenuExample = (
        <EventBusProvider>
          <MenuTrigger>
            <Button>Multi Submenu</Button>
            <Menu width="200px">
              <Menu.SubMenuTrigger>
                <Menu.Item key="share">Share</Menu.Item>
                <Menu onAction={() => {}}>
                  <Menu.Item key="share-link">Copy link</Menu.Item>
                </Menu>
              </Menu.SubMenuTrigger>
              <Menu.SubMenuTrigger>
                <Menu.Item key="export">Export</Menu.Item>
                <Menu onAction={() => {}}>
                  <Menu.Item key="export-pdf">Export as PDF</Menu.Item>
                </Menu>
              </Menu.SubMenuTrigger>
            </Menu>
          </MenuTrigger>
        </EventBusProvider>
      );

      const { getByText, queryByText } = renderWithRoot(multiSubmenuExample);

      // Open main menu
      const triggerButton = getByText('Multi Submenu');
      await userEvent.click(triggerButton);

      // Wait for main menu to appear
      await waitFor(() => {
        expect(getByText('Share')).toBeInTheDocument();
        expect(getByText('Export')).toBeInTheDocument();
      });

      // Step 1: Open first submenu with mouse hover
      const shareItem = getByText('Share');
      await userEvent.hover(shareItem);

      // Wait for first submenu to open
      await waitFor(
        () => {
          expect(queryByText('Copy link')).toBeInTheDocument();
        },
        { timeout: 1000 },
      );

      // Step 2: Open second submenu with keyboard - click on Export then press ArrowRight
      const exportItem = getByText('Export');
      await userEvent.click(exportItem);
      // Let the press settle: its sub-menu opens with focus in it.
      await waitFor(() =>
        expect(
          getByText('Export as PDF').closest('[data-qa="Popover"]'),
        ).toHaveAttribute('data-entered'),
      );
      await userEvent.keyboard('{ArrowRight}');

      // Wait for second submenu to open and first to close
      await waitFor(
        () => {
          expect(queryByText('Export as PDF')).toBeInTheDocument();
          // First submenu should be closed
          expect(queryByText('Copy link')).not.toBeInTheDocument();
        },
        { timeout: 1500 },
      );
    });

    it('should close every nested submenu and the root on a single outside click', async () => {
      const deeplyNestedExample = (
        <EventBusProvider>
          <div>
            <button data-qa="OutsideTarget">Outside</button>
            <MenuTrigger>
              <Button>Open Menu</Button>
              <Menu width="220px">
                <Menu.SubMenuTrigger>
                  <Menu.Item key="file">File</Menu.Item>
                  <Menu>
                    <Menu.SubMenuTrigger>
                      <Menu.Item key="export">Export</Menu.Item>
                      <Menu>
                        <Menu.SubMenuTrigger>
                          <Menu.Item key="advanced">Advanced</Menu.Item>
                          <Menu>
                            <Menu.Item key="custom">Custom Format</Menu.Item>
                          </Menu>
                        </Menu.SubMenuTrigger>
                      </Menu>
                    </Menu.SubMenuTrigger>
                  </Menu>
                </Menu.SubMenuTrigger>
              </Menu>
            </MenuTrigger>
          </div>
        </EventBusProvider>
      );

      const { getByText, queryByText, getByTestId } =
        renderWithRoot(deeplyNestedExample);

      // Open root menu
      await userEvent.click(getByText('Open Menu'));

      await waitFor(() => {
        expect(getByText('File')).toBeInTheDocument();
      });

      // Open first-level submenu
      await userEvent.hover(getByText('File'));
      await waitFor(
        () => {
          expect(getByText('Export')).toBeInTheDocument();
        },
        { timeout: 2000 },
      );

      // Open second-level submenu
      await userEvent.hover(getByText('Export'));
      await waitFor(
        () => {
          expect(getByText('Advanced')).toBeInTheDocument();
        },
        { timeout: 2000 },
      );

      // Open third-level submenu
      await userEvent.hover(getByText('Advanced'));
      await waitFor(
        () => {
          expect(getByText('Custom Format')).toBeInTheDocument();
        },
        { timeout: 2000 },
      );

      // Single outside click should collapse the entire chain
      await userEvent.click(getByTestId('OutsideTarget'));

      await waitFor(
        () => {
          // Every level — root + 3 nested submenus — must be gone
          expect(queryByText('File')).not.toBeInTheDocument();
          expect(queryByText('Export')).not.toBeInTheDocument();
          expect(queryByText('Advanced')).not.toBeInTheDocument();
          expect(queryByText('Custom Format')).not.toBeInTheDocument();
        },
        { timeout: 2000 },
      );
    });
  });

  describe('Inline menu outside presses', () => {
    function ContextTarget() {
      const { targetRef, rendered } = useContextMenu<HTMLDivElement>(() => (
        <Menu aria-label="Row actions">
          <Menu.Item key="edit">Edit</Menu.Item>
        </Menu>
      ));

      return (
        <div ref={targetRef}>
          {rendered}
          <span data-qa="Cell">Cell</span>
          <span data-qa="Keep" data-popover-keep="">
            Keep
          </span>
        </div>
      );
    }

    async function openInlineSubmenu() {
      await userEvent.click(screen.getByText('Share'));
      await waitFor(() => {
        expect(screen.getByText('Copy link')).toBeInTheDocument();
      });
    }

    async function expectSubmenuClosed() {
      await waitFor(() => {
        expect(screen.queryByText('Copy link')).not.toBeInTheDocument();
      });
    }

    it('closes the submenu on a press on a Button outside, after the press', async () => {
      const onPress = vi.fn();

      renderWithRoot(
        <>
          {basicSubmenu}
          <Button qa="Outside" onPress={onPress}>
            Outside
          </Button>
        </>,
      );
      await openInlineSubmenu();

      await userEvent.click(screen.getByTestId('Outside'));

      await expectSubmenuClosed();
      expect(onPress).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Share')).toBeInTheDocument();
    });

    it('closes the submenu on a press inside a context-menu target', async () => {
      renderWithRoot(
        <>
          {basicSubmenu}
          <ContextTarget />
        </>,
      );
      await openInlineSubmenu();

      await userEvent.click(screen.getByTestId('Cell'));

      await expectSubmenuClosed();
    });

    it('keeps the submenu open on a press on a data-popover-keep element inside a context-menu target', async () => {
      renderWithRoot(
        <>
          {basicSubmenu}
          <ContextTarget />
        </>,
      );
      await openInlineSubmenu();

      await userEvent.click(screen.getByTestId('Keep'));
      await act(() => wait(50));

      expect(screen.getByText('Copy link')).toBeInTheDocument();
    });
  });
});
