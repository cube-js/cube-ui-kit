import { ReactNode, useRef, useState } from 'react';
import { page, userEvent } from 'vitest/browser';

import { renderWithRoot, screen, waitFor } from '../../test';
import { Button } from '../Button/Button';
import { Content } from '../Content/Content';
import { Dialog } from '../Dialog/Dialog';
import { DialogContainer } from '../Dialog/DialogContainer';
import { DialogTrigger } from '../Dialog/DialogTrigger';
import { EXIT_DURATION } from '../Modal/Overlay';
import { Select } from '../Select/Select';

import { Menu } from './Menu';
import { MenuTrigger } from './MenuTrigger';
import { useContextMenu } from './use-context-menu';

/**
 * Tab out of a submenu whose menu stays on the page: an inline menu, and one in
 * a tray. The plain cases run in `overlays.browser.test.tsx`; these are the
 * nested submenus, Shift+Tab, a menu inside a Dialog and a submenu in a tray.
 * Then how a tray holds focus, and where focus goes as it closes.
 *
 * In WebKit too: a key moves focus from the element focused while it was
 * handled, and each engine does that on its own.
 */

const TAB = '{Tab}';
const MENU_KEY = '{Shift>}{F10}{/Shift}';
const SHIFT_TAB = '{Shift>}{Tab}{/Shift}';

const button = (name: string) => screen.getByRole('button', { name });
const item = (name: string) => screen.getByRole('menuitem', { name });
const menus = () => screen.queryAllByRole('menu');

/** Copy, and Share → Link, More → Deep. */
function menuItems({ footer }: { footer?: ReactNode } = {}) {
  return [
    <Menu.Item key="copy">Copy</Menu.Item>,
    <Menu.SubMenuTrigger key="share-menu">
      <Menu.Item key="share">Share</Menu.Item>
      <Menu footer={footer}>
        <Menu.Item key="link">Link</Menu.Item>
        <Menu.SubMenuTrigger key="more-menu">
          <Menu.Item key="more">More</Menu.Item>
          <Menu>
            <Menu.Item key="deep">Deep</Menu.Item>
          </Menu>
        </Menu.SubMenuTrigger>
      </Menu>
    </Menu.SubMenuTrigger>,
  ];
}

async function press(keys: string, focused: () => HTMLElement) {
  await userEvent.keyboard(keys);
  await waitFor(() => expect(focused()).toHaveFocus());
}

/** From an item of the menu into its submenu, or the one nested in it. */
async function openSubmenu(depth: number) {
  item('Share').focus();
  await press('{ArrowRight}', () => item('Link'));

  if (depth === 2) {
    await press('{ArrowDown}', () => item('More'));
    await press('{ArrowRight}', () => item('Deep'));
  }

  expect(menus()).toHaveLength(depth + 1);
}

// Away from the menus, below an inline one and beside a tray: an item that
// renders under the pointer is hovered, and a hover opens its submenu.
beforeEach(() =>
  userEvent.hover(document.documentElement, {
    position: { x: 1, y: 800 },
    force: true,
  }),
);

const CASES = [
  { depth: 1, key: 'Tab' },
  { depth: 1, key: 'Shift+Tab' },
  { depth: 2, key: 'Tab' },
  { depth: 2, key: 'Shift+Tab' },
];

describe('Tab from a submenu of an inline menu', () => {
  it.each(CASES)(
    'closes $depth open and moves past the menu on $key',
    async ({ depth, key }) => {
      renderWithRoot(
        <>
          <Button>Before</Button>
          <Menu aria-label="Actions">{menuItems()}</Menu>
          <Button>After</Button>
        </>,
      );
      await openSubmenu(depth);

      if (key === 'Tab') await press(TAB, () => button('After'));
      else await press(SHIFT_TAB, () => button('Before'));

      await waitFor(() => expect(menus()).toHaveLength(1));
    },
  );

  it.each(CASES)(
    'stays in the Dialog around the menu, with $depth open, on $key',
    async ({ depth, key }) => {
      renderWithRoot(
        <DialogTrigger type="modal">
          <Button>Open</Button>
          <Dialog aria-label="Details">
            <Content>
              <Button>Before</Button>
              <Menu aria-label="Actions">{menuItems()}</Menu>
              <Button>After</Button>
            </Content>
          </Dialog>
        </DialogTrigger>,
      );
      await userEvent.click(button('Open'));
      await waitFor(() =>
        expect(screen.getByRole('dialog')).toContainElement(
          document.activeElement as HTMLElement,
        ),
      );
      await openSubmenu(depth);

      if (key === 'Tab') await press(TAB, () => button('After'));
      else await press(SHIFT_TAB, () => button('Before'));

      await waitFor(() => expect(menus()).toHaveLength(1));
    },
  );

  it('stops at a control in the footer of the submenu first', async () => {
    renderWithRoot(
      <>
        <Menu aria-label="Actions">
          {menuItems({ footer: <Button>Manage</Button> })}
        </Menu>
        <Button>After</Button>
      </>,
    );
    await openSubmenu(1);

    await press(TAB, () => button('Manage'));
    expect(menus()).toHaveLength(2);

    await press(TAB, () => button('After'));
    await waitFor(() => expect(menus()).toHaveLength(1));
  });

  it('leaves Tab to a control in the submenu that uses it', async () => {
    renderWithRoot(
      <Menu aria-label="Actions">
        {menuItems({
          footer: (
            <textarea
              aria-label="Code"
              onKeyDown={(e) => {
                if (e.key === 'Tab') e.preventDefault();
              }}
            />
          ),
        })}
      </Menu>,
    );
    await openSubmenu(1);
    await press(TAB, () => screen.getByRole('textbox', { name: 'Code' }));

    await userEvent.keyboard(TAB);
    expect(screen.getByRole('textbox', { name: 'Code' })).toHaveFocus();
    expect(menus()).toHaveLength(2);
  });

  it('closes a submenu that opened without taking focus', async () => {
    renderWithRoot(
      <>
        <Menu aria-label="Actions">
          <Menu.SubMenuTrigger autoFocus={false}>
            <Menu.Item key="share">Share</Menu.Item>
            <Menu>
              <Menu.Item key="link">Link</Menu.Item>
            </Menu>
          </Menu.SubMenuTrigger>
        </Menu>
        <Button>After</Button>
      </>,
    );
    item('Share').focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(menus()).toHaveLength(2));
    expect(item('Share')).toHaveFocus();

    await press(TAB, () => button('After'));
    await waitFor(() => expect(menus()).toHaveLength(1));
  });
});

describe('a menu in a tray', () => {
  beforeAll(() => page.viewport(390, 844));
  // Other specs in this project assume the default 414x896.
  afterAll(() => page.viewport(414, 896));

  function ContextMenuTarget() {
    const { targetRef, rendered } = useContextMenu<HTMLButtonElement>(
      () => (
        <Menu aria-label="Row actions" footer={<Button>Manage</Button>}>
          {menuItems()}
        </Menu>
      ),
      { mobileType: 'tray' },
    );

    return (
      <>
        <button ref={targetRef} type="button">
          Open
        </button>
        {rendered}
      </>
    );
  }

  const TRAYS = [
    {
      name: 'MenuTrigger',
      openKeys: '{Enter}',
      ui: (
        <MenuTrigger mobileType="tray">
          <Button>Open</Button>
          <Menu footer={<Button>Manage</Button>}>{menuItems()}</Menu>
        </MenuTrigger>
      ),
    },
    {
      name: 'useContextMenu',
      openKeys: MENU_KEY,
      ui: <ContextMenuTarget />,
    },
  ];

  async function renderTray({ openKeys, ui }: (typeof TRAYS)[number]) {
    renderWithRoot(
      <>
        <Button>Before</Button>
        {ui}
        <Button>After</Button>
      </>,
    );
    button('Open').focus();
    await press(openKeys, () => item('Copy'));
    // In place: a context menu closes on a scroll of the page, and focus on a
    // control that is still below the screen's edge scrolls it.
    await waitFor(() => expect(document.getAnimations()).toHaveLength(0));
  }

  /** Open past the time a closing tray stays on the page for its exit. */
  async function expectStaysOpen(menuCount: number) {
    await new Promise((resolve) => setTimeout(resolve, EXIT_DURATION + 100));
    expect(menus()).toHaveLength(menuCount);
  }

  describe.each(TRAYS)('of $name', (tray) => {
    it.each(CASES)(
      'takes Tab from a submenu, with $depth open, on $key',
      async ({ depth, key }) => {
        await renderTray(tray);
        await openSubmenu(depth);

        // The next Tab stop of the tray either way: it goes around.
        await press(key === 'Tab' ? TAB : SHIFT_TAB, () => button('Manage'));
        await waitFor(() => expect(menus()).toHaveLength(1));

        await press(TAB, () => item('Share'));
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(menus()).toHaveLength(0));
        await waitFor(() => expect(button('Open')).toHaveFocus());
      },
    );

    it('closes one level on each Escape', async () => {
      await renderTray(tray);
      await openSubmenu(2);
      await expectStaysOpen(3);

      await press('{Escape}', () => item('More'));
      await press('{Escape}', () => item('Share'));
      expect(menus()).toHaveLength(1);

      await press('{Escape}', () => button('Open'));
      await waitFor(() => expect(menus()).toHaveLength(0));
    });

    it('opens a submenu on a press', async () => {
      await renderTray(tray);
      await userEvent.click(item('Share'));
      await waitFor(() => expect(item('Link')).toHaveFocus());
      await expectStaysOpen(2);
    });
  });

  it('stays open on a press on a Button in its footer', async () => {
    await renderTray(TRAYS[0]);
    await userEvent.click(button('Manage'));
    // Past the event bus, which would close it a task later.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(button('Manage')).toHaveFocus();
    expect(item('Copy')).toBeVisible();
  });

  it('takes back a Tab that leaves from a popover in its header, or from the page', async () => {
    renderWithRoot(
      <>
        <Button>Before</Button>
        <MenuTrigger mobileType="tray">
          <Button>Open</Button>
          <Menu
            header={
              <>
                <b>Title</b>
                <Select aria-label="Sort">
                  <Select.Item key="name">Name</Select.Item>
                </Select>
              </>
            }
          >
            {menuItems()}
          </Menu>
        </MenuTrigger>
        <Button>After</Button>
      </>,
    );
    button('Open').focus();
    await press('{Enter}', () => item('Copy'));

    const tray = item('Copy').closest('[data-overlay-layer]');
    const expectInTray = () =>
      waitFor(() => expect(tray).toContainElement(focused()));
    const focused = () => document.activeElement as HTMLElement;

    await press(SHIFT_TAB, () => screen.getByRole('button', { name: /Sort/ }));
    await userEvent.keyboard('{Enter}');
    await waitFor(() =>
      expect(screen.getByRole('listbox')).toContainElement(focused()),
    );
    await userEvent.keyboard(SHIFT_TAB);
    await expectInTray();

    await userEvent.click(screen.getByText('Title'));
    await userEvent.keyboard(SHIFT_TAB);
    await expectInTray();

    await press('{Escape}', () => button('Open'));
  });

  it('gives focus back when it unmounts while open', async () => {
    function ConditionalMenu() {
      const [isOpen, setIsOpen] = useState(false);
      const targetRef = useRef<HTMLButtonElement>(null);

      return (
        <>
          <button ref={targetRef} type="button" onClick={() => setIsOpen(true)}>
            Open
          </button>
          {isOpen ? (
            <MenuTrigger
              isDummy
              isOpen
              targetRef={targetRef}
              mobileType="tray"
              onOpenChange={setIsOpen}
            >
              <span />
              <Menu aria-label="Actions">{menuItems()}</Menu>
            </MenuTrigger>
          ) : null}
        </>
      );
    }

    renderWithRoot(<ConditionalMenu />);
    button('Open').focus();
    await press('{Enter}', () => item('Copy'));
    await press('{Escape}', () => button('Open'));
  });

  // The editor closes on blur, so focus that only comes back to it is lost.
  it('leaves focus in the editor its action opened', async () => {
    function RenameMenu() {
      const [isEditing, setIsEditing] = useState(false);

      return (
        <>
          <MenuTrigger mobileType="tray">
            <Button>Open</Button>
            <Menu onAction={() => setIsEditing(true)}>
              <Menu.Item key="rename">Rename</Menu.Item>
            </Menu>
          </MenuTrigger>
          {isEditing ? (
            <input
              autoFocus
              aria-label="Name"
              onBlur={() => setIsEditing(false)}
            />
          ) : null}
        </>
      );
    }

    renderWithRoot(<RenameMenu />);
    button('Open').focus();
    await press('{Enter}', () => item('Rename'));
    await userEvent.keyboard('{Enter}');

    // Past the exit, and every focus restore of the menu.
    await waitFor(() =>
      expect(screen.queryByRole('menu', { hidden: true })).toBeNull(),
    );
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
  });

  it.each(['MenuTrigger', 'useContextMenu'])(
    'of %s gives focus back after the Dialog its action opened',
    async (name) => {
      function DeleteMenu() {
        const [isOpen, setIsOpen] = useState(false);
        const menu = (
          <Menu aria-label="Actions" onAction={() => setIsOpen(true)}>
            <Menu.Item key="delete">Delete</Menu.Item>
          </Menu>
        );
        const { targetRef, rendered } = useContextMenu<HTMLButtonElement>(
          () => menu,
          { mobileType: 'tray' },
        );

        return (
          <>
            {name === 'useContextMenu' ? (
              <>
                <button ref={targetRef} type="button">
                  Open
                </button>
                {rendered}
              </>
            ) : (
              <MenuTrigger mobileType="tray">
                <Button>Open</Button>
                {menu}
              </MenuTrigger>
            )}
            <DialogContainer onDismiss={() => setIsOpen(false)}>
              {isOpen ? <Dialog aria-label="Delete it?">Sure?</Dialog> : null}
            </DialogContainer>
          </>
        );
      }

      renderWithRoot(<DeleteMenu />);
      button('Open').focus();
      await press(name === 'useContextMenu' ? MENU_KEY : '{Enter}', () =>
        item('Delete'),
      );
      await userEvent.keyboard('{Enter}');
      await waitFor(() =>
        expect(screen.getByRole('dialog')).toContainElement(
          document.activeElement as HTMLElement,
        ),
      );
      // The tray hands its trigger on to the Dialog as it unmounts.
      await waitFor(() =>
        expect(screen.queryByRole('menu', { hidden: true })).toBeNull(),
      );

      await press('{Escape}', () => button('Open'));
    },
  );

  it('of useContextMenu gives focus back when a field in it took focus', async () => {
    function FilterMenu() {
      const { targetRef, rendered } = useContextMenu<HTMLButtonElement>(
        () => (
          <Menu
            aria-label="Actions"
            header={<input autoFocus aria-label="Filter" />}
          >
            <Menu.Item key="copy">Copy</Menu.Item>
          </Menu>
        ),
        { mobileType: 'tray' },
      );

      return (
        <>
          <button ref={targetRef} type="button">
            Open
          </button>
          {rendered}
        </>
      );
    }

    renderWithRoot(<FilterMenu />);
    button('Open').focus();
    await userEvent.keyboard(MENU_KEY);
    await waitFor(() => expect(item('Copy')).toBeVisible());

    await press('{Escape}', () => button('Open'));
  });
});
