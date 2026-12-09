import { ReactNode } from 'react';
import { userEvent } from 'vitest/browser';

import { renderWithRoot, screen, waitFor, within } from '../../test';
import { Button } from '../Button/Button';

import { Menu } from './Menu';
import { MenuTrigger } from './MenuTrigger';
import { useContextMenu } from './use-context-menu';

function RowMenu() {
  return (
    <Menu aria-label="Row actions">
      <Menu.Item key="edit">Edit</Menu.Item>
    </Menu>
  );
}

function ContextMenuRow() {
  const { targetRef, rendered } = useContextMenu<HTMLButtonElement>(RowMenu);

  return (
    <>
      <button ref={targetRef} type="button">
        Row
      </button>
      <button type="button">Next</button>
      {rendered}
    </>
  );
}

/**
 * Tab and Shift+Tab out of an open popover menu close it, as they close React
 * Aria's popover and UI Kit's other popovers (CUB-10516). Real key input:
 * React Aria's `FocusScope` moves focus on Tab from a document listener, and
 * the browser does the rest.
 */
describe('MenuTrigger: Tab out of the menu', () => {
  function renderMenu({
    hasAfter = true,
    shouldRestoreFocus,
    footer,
  }: {
    hasAfter?: boolean;
    shouldRestoreFocus?: boolean;
    footer?: ReactNode;
  } = {}) {
    renderWithRoot(
      <>
        <Button>Before</Button>
        <MenuTrigger shouldRestoreFocus={shouldRestoreFocus}>
          <Button>Open</Button>
          <Menu footer={footer} onAction={() => {}}>
            <Menu.Item key="copy">Copy</Menu.Item>
            <Menu.SubMenuTrigger key="share-menu">
              <Menu.Item key="share">Share</Menu.Item>
              <Menu aria-label="Share options">
                <Menu.Item key="link">Copy link</Menu.Item>
                <Menu.Item key="email">Email</Menu.Item>
              </Menu>
            </Menu.SubMenuTrigger>
          </Menu>
        </MenuTrigger>
        {hasAfter ? <Button>After</Button> : null}
      </>,
    );
  }

  async function openWithKeyboard() {
    screen.getByRole('button', { name: 'Open' }).focus();
    await userEvent.keyboard('{Enter}');

    const menu = await screen.findByRole('menu', { name: 'Open' });

    await waitFor(() =>
      expect(
        within(menu).getByRole('menuitem', { name: 'Copy' }),
      ).toHaveFocus(),
    );

    return menu;
  }

  async function openSubmenuWithKeyboard() {
    await openWithKeyboard();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: 'Share' })).toHaveFocus(),
    );
    await userEvent.keyboard('{ArrowRight}');

    const submenu = await screen.findByRole('menu', { name: 'Share options' });

    await waitFor(() =>
      expect(
        within(submenu).getByRole('menuitem', { name: 'Copy link' }),
      ).toHaveFocus(),
    );

    return submenu;
  }

  function expectClosed() {
    return waitFor(() => {
      expect(screen.queryByRole('menu', { name: 'Open' })).toBeNull();
      expect(screen.queryByRole('menu', { name: 'Share options' })).toBeNull();
    });
  }

  it('closes on Tab, and focus moves past the trigger', async () => {
    renderMenu();
    await openWithKeyboard();

    await userEvent.keyboard('{Tab}');

    await expectClosed();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('closes on Shift+Tab, and focus moves before the trigger', async () => {
    renderMenu();
    await openWithKeyboard();

    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');

    await expectClosed();
    expect(screen.getByRole('button', { name: 'Before' })).toHaveFocus();
  });

  it('closes with its submenu on Tab from the submenu', async () => {
    renderMenu();
    await openSubmenuWithKeyboard();

    await userEvent.keyboard('{Tab}');

    await expectClosed();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('closes on Tab when its trigger is the last tabbable element', async () => {
    renderMenu({ hasAfter: false });
    await openWithKeyboard();

    await userEvent.keyboard('{Tab}');

    await expectClosed();
    // Nothing follows the trigger: focus returns to it rather than to `<body>`.
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus(),
    );
  });

  it('closes on Tab without focus restore', async () => {
    renderMenu({ shouldRestoreFocus: false });
    await openWithKeyboard();

    await userEvent.keyboard('{Tab}');

    await expectClosed();
  });

  it('stays open while Tab moves to a control in its footer', async () => {
    renderMenu({ footer: <Button>Manage</Button> });
    await openWithKeyboard();

    await userEvent.keyboard('{Tab}');

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Manage' })).toHaveFocus(),
    );
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.getByRole('menu', { name: 'Open' })).toBeVisible();

    await userEvent.keyboard('{Tab}');

    await expectClosed();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('stays open while focus moves into its submenu and back', async () => {
    renderMenu();

    const submenu = await openSubmenuWithKeyboard();

    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() =>
      expect(
        within(submenu).getByRole('menuitem', { name: 'Email' }),
      ).toHaveFocus(),
    );
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: 'Share' })).toHaveFocus(),
    );
    // Past a deferred close.
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(screen.getByRole('menu', { name: 'Open' })).toBeVisible();
  });

  it('stays open while the pointer moves into its submenu and back', async () => {
    renderMenu();
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));

    const share = await screen.findByRole('menuitem', { name: 'Share' });

    await userEvent.hover(share);

    const submenu = await screen.findByRole('menu', { name: 'Share options' });
    const link = within(submenu).getByRole('menuitem', { name: 'Copy link' });

    await userEvent.hover(link);
    await waitFor(() => expect(link).toHaveFocus());

    // Hovering another item of the parent moves focus back out of the
    // submenu.
    const copy = screen.getByRole('menuitem', { name: 'Copy' });

    await userEvent.hover(copy);
    await waitFor(() => expect(copy).toHaveFocus());
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(screen.getByRole('menu', { name: 'Open' })).toBeVisible();
  });

  it('still closes on Escape and returns focus to the trigger', async () => {
    renderMenu();
    await openWithKeyboard();

    await userEvent.keyboard('{Escape}');

    await expectClosed();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus(),
    );
  });

  it('closes a context menu on Tab, and focus moves past its target', async () => {
    renderWithRoot(<ContextMenuRow />);

    screen.getByRole('button', { name: 'Row' }).focus();
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');

    const menu = await screen.findByRole('menu', { name: 'Row actions' });

    await waitFor(() =>
      expect(
        within(menu).getByRole('menuitem', { name: 'Edit' }),
      ).toHaveFocus(),
    );

    await userEvent.keyboard('{Tab}');

    await waitFor(() =>
      expect(screen.queryByRole('menu', { name: 'Row actions' })).toBeNull(),
    );
    expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
  });
});
