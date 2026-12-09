import { ReactNode, useRef } from 'react';

import {
  act,
  renderWithRoot,
  screen,
  userEvent,
  waitFor,
  within,
} from '../../test';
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

function RenameMenu() {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <MenuTrigger closeOnSelect={false}>
        <Button>Open</Button>
        <Menu onAction={() => inputRef.current?.focus()}>
          <Menu.Item key="rename">Rename</Menu.Item>
        </Menu>
      </MenuTrigger>
      <input ref={inputRef} aria-label="Name" />
    </>
  );
}

const pastDeferredClose = () =>
  act(() => new Promise((resolve) => setTimeout(resolve, 50)));

// The trigger, not the menu: a closing menu stays in the DOM for its exit.
const expectOpen = () =>
  expect(screen.getByRole('button', { name: 'Open' })).toHaveAttribute(
    'aria-expanded',
    'true',
  );

/**
 * Tab and Shift+Tab out of an open popover menu close it, as they close React
 * Aria's popover and UI Kit's other popovers (CUB-10516).
 */
describe('MenuTrigger: Tab out of the menu', () => {
  interface MenuOptions {
    hasAfter?: boolean;
    shouldRestoreFocus?: boolean;
    footer?: ReactNode;
    submenuAutoFocus?: boolean;
    hasInlineRef?: boolean;
  }

  function menuTree({
    hasAfter = true,
    shouldRestoreFocus,
    footer,
    submenuAutoFocus,
    hasInlineRef,
  }: MenuOptions = {}) {
    return (
      <>
        <Button>Before</Button>
        <MenuTrigger
          // A new function on each render, as an inline callback ref is.
          ref={hasInlineRef ? () => {} : undefined}
          shouldRestoreFocus={shouldRestoreFocus}
        >
          <Button>Open</Button>
          <Menu footer={footer} onAction={() => {}}>
            <Menu.Item key="copy">Copy</Menu.Item>
            <Menu.SubMenuTrigger key="share-menu" autoFocus={submenuAutoFocus}>
              <Menu.Item key="share">Share</Menu.Item>
              <Menu aria-label="Share options">
                <Menu.Item key="link">Copy link</Menu.Item>
                <Menu.Item key="email">Email</Menu.Item>
              </Menu>
            </Menu.SubMenuTrigger>
          </Menu>
        </MenuTrigger>
        {hasAfter ? <Button>After</Button> : null}
      </>
    );
  }

  function renderMenu(options?: MenuOptions) {
    return renderWithRoot(menuTree(options));
  }

  async function openWithKeyboard() {
    act(() => screen.getByRole('button', { name: 'Open' }).focus());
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

    await userEvent.tab();

    await expectClosed();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('closes on Shift+Tab, and focus moves before the trigger', async () => {
    renderMenu();
    await openWithKeyboard();

    await userEvent.tab({ shift: true });

    await expectClosed();
    expect(screen.getByRole('button', { name: 'Before' })).toHaveFocus();
  });

  it('closes with its submenu on Tab from the submenu', async () => {
    renderMenu();
    await openSubmenuWithKeyboard();

    await userEvent.tab();

    await expectClosed();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('closes on Tab from the trigger of a submenu a hover opened', async () => {
    renderMenu();
    await openWithKeyboard();

    const share = screen.getByRole('menuitem', { name: 'Share' });

    act(() => share.focus());
    await userEvent.hover(share);
    await screen.findByRole('menu', { name: 'Share options' });
    expect(share).toHaveFocus();

    await userEvent.tab();

    await expectClosed();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('closes on Tab from the trigger of a submenu opened without focus', async () => {
    renderMenu({ submenuAutoFocus: false });
    await openWithKeyboard();
    await userEvent.keyboard('{ArrowDown}');

    const share = screen.getByRole('menuitem', { name: 'Share' });

    await waitFor(() => expect(share).toHaveFocus());
    await userEvent.keyboard('{ArrowRight}');
    await screen.findByRole('menu', { name: 'Share options' });
    expect(share).toHaveFocus();

    await userEvent.tab();

    await expectClosed();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('closes on Tab while a submenu the pointer left waits to close', async () => {
    renderMenu();
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    await userEvent.hover(
      await screen.findByRole('menuitem', { name: 'Share' }),
    );

    const submenu = await screen.findByRole('menu', { name: 'Share options' });
    const email = within(submenu).getByRole('menuitem', { name: 'Email' });

    await userEvent.hover(email);
    await waitFor(() => expect(email).toHaveFocus());

    const copy = screen.getByRole('menuitem', { name: 'Copy' });

    await userEvent.hover(copy);
    await waitFor(() => expect(copy).toHaveFocus());
    // Within the submenu's hover-close delay.
    await userEvent.tab();

    await expectClosed();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('closes on Tab after a re-render that passes a new ref', async () => {
    const { rerender } = renderMenu({ hasInlineRef: true });

    await openWithKeyboard();
    rerender(menuTree({ hasInlineRef: true }));

    await userEvent.tab();

    await expectClosed();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('closes on Tab when its trigger is the last tabbable element', async () => {
    renderMenu({ hasAfter: false });
    await openWithKeyboard();

    await userEvent.tab();

    await expectClosed();
    // Nothing follows the trigger: focus returns to it rather than to `<body>`.
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus(),
    );
  });

  it('closes on Tab without focus restore', async () => {
    renderMenu({ shouldRestoreFocus: false });
    await openWithKeyboard();

    await userEvent.tab();

    await expectClosed();
  });

  it('stays open while Tab moves to a control in its footer', async () => {
    renderMenu({ footer: <Button>Manage</Button> });
    await openWithKeyboard();

    await userEvent.tab();

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Manage' })).toHaveFocus(),
    );
    await pastDeferredClose();
    expectOpen();

    await userEvent.tab();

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
    await pastDeferredClose();

    expectOpen();
  });

  it('stays open when a keyboard action moves focus out of it', async () => {
    renderWithRoot(<RenameMenu />);

    act(() => screen.getByRole('button', { name: 'Open' }).focus());
    await userEvent.keyboard('{Enter}');
    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: 'Rename' })).toHaveFocus(),
    );

    await userEvent.keyboard('{Enter}');

    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus(),
    );
    await pastDeferredClose();
    expectOpen();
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

    act(() => screen.getByRole('button', { name: 'Row' }).focus());
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');

    const menu = await screen.findByRole('menu', { name: 'Row actions' });

    await waitFor(() =>
      expect(
        within(menu).getByRole('menuitem', { name: 'Edit' }),
      ).toHaveFocus(),
    );

    await userEvent.tab();

    await waitFor(() =>
      expect(screen.queryByRole('menu', { name: 'Row actions' })).toBeNull(),
    );
    expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
  });
});
