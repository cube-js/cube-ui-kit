import { ReactNode, useRef, useState } from 'react';
import { page, userEvent } from 'vitest/browser';

import { renderWithRoot, screen, waitFor } from '../../test';
import { Button } from '../Button/Button';
import { CommandMenu } from '../CommandMenu/CommandMenu';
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
 * Then how a tray holds focus, and where focus goes as it closes. Last, a
 * submenu that closes by itself, a press inside what a menu opened, and a press
 * outside a Dialog that a menu opened.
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
function menuItems({
  footer,
  deepFooter,
}: { footer?: ReactNode; deepFooter?: ReactNode } = {}) {
  return [
    <Menu.Item key="copy">Copy</Menu.Item>,
    <Menu.SubMenuTrigger key="share-menu">
      <Menu.Item key="share">Share</Menu.Item>
      <Menu footer={footer}>
        <Menu.Item key="link">Link</Menu.Item>
        <Menu.SubMenuTrigger key="more-menu">
          <Menu.Item key="more">More</Menu.Item>
          <Menu footer={deepFooter}>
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

/**
 * Waits until the open menu's overlay stands in place. "No animations" alone
 * holds before the entrance starts too, while a tray is still below the
 * screen's edge.
 */
const inPlace = () =>
  waitFor(() => {
    expect(menus()[0].closest('[data-overlay-layer]')).toHaveAttribute(
      'data-entered',
    );
    expect(document.getAnimations()).toHaveLength(0);
  });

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
    await inPlace();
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

/** Off every menu, and on the backdrop of a tray. */
const moveMouseAway = () =>
  userEvent.hover(document.documentElement, {
    position: { x: 380, y: 1 },
    force: true,
  });

/** Past the exit of an overlay that closed a task after a press. */
const settle = () =>
  new Promise((resolve) => setTimeout(resolve, EXIT_DURATION + 100));

const SUBMENU_FOOTERS = {
  footer: <Button>Manage</Button>,
  deepFooter: <Button>Manage deep</Button>,
};

const MENUS = [
  {
    name: 'a popover menu',
    ui: (
      <MenuTrigger>
        <Button>Open</Button>
        <Menu>{menuItems(SUBMENU_FOOTERS)}</Menu>
      </MenuTrigger>
    ),
  },
  {
    name: 'an inline menu',
    isInline: true,
    ui: <Menu aria-label="Actions">{menuItems(SUBMENU_FOOTERS)}</Menu>,
  },
  {
    // Share comes first: its submenu opens above it, and would cover an item
    // that a mouse hovers, and focuses, once the submenu closes.
    name: 'a menu in a tray',
    isTray: true,
    ui: (
      <MenuTrigger mobileType="tray">
        <Button>Open</Button>
        <Menu header="Title">{menuItems(SUBMENU_FOOTERS).reverse()}</Menu>
      </MenuTrigger>
    ),
  },
];

describe.each(MENUS)(
  'a submenu of $name gives focus to its item',
  ({ ui, isInline, isTray }) => {
    beforeAll(() => page.viewport(390, 844));
    // Other specs in this project assume the default 414x896.
    afterAll(() => page.viewport(414, 896));

    beforeEach(async () => {
      renderWithRoot(
        <>
          <Button>Before</Button>
          {ui}
          <Button>After</Button>
        </>,
      );

      if (!isInline) {
        button('Open').focus();
        await press('{Enter}', () => screen.getAllByRole('menuitem')[0]);
        // A tray that still slides in puts another item under the mouse that
        // pressed a Button, and the hover takes the focus.
        await inPlace();
      }
    });

    /** The rest of the menu is open, and its keys work from the item. */
    async function expectFocusOn(name: string, menuCount: number) {
      await waitFor(() => expect(menus()).toHaveLength(menuCount));
      await settle();
      expect(item(name)).toHaveFocus();
      expect(menus()).toHaveLength(menuCount);

      if (menuCount > 1) await press('{Escape}', () => item('Share'));
      if (isInline) return;

      await press('{Escape}', () => button('Open'));
      await waitFor(() => expect(menus()).toHaveLength(0));
    }

    it.each([1, 2])('when the mouse leaves it, with %s open', async (depth) => {
      await openSubmenu(depth);
      await userEvent.hover(item(depth === 1 ? 'Link' : 'Deep'));
      await moveMouseAway();
      await expectFocusOn('Share', 1);
    });

    it.each(['mouse', 'keyboard'])(
      'when a Button in its footer is pressed with the %s',
      async (input) => {
        await openSubmenu(1);

        if (input === 'mouse') {
          await userEvent.click(button('Manage'));
        } else {
          await press(TAB, () => button('Manage'));
          await userEvent.keyboard('{Enter}');
        }

        await expectFocusOn('Share', 1);
      },
    );

    it('when a Button in the footer of a nested one is pressed', async ({
      skip,
    }) => {
      if (isTray) skip('it covers "Link", which the mouse then hovers');

      await openSubmenu(2);
      await userEvent.click(button('Manage deep'));
      await expectFocusOn('More', 2);
    });

    it('when Escape closes it from its footer', async () => {
      await openSubmenu(1);
      await press(TAB, () => button('Manage'));
      await userEvent.keyboard('{Escape}');
      await expectFocusOn('Share', 1);
    });

    it('when its Dismiss button is used', async () => {
      await openSubmenu(1);
      item('Link')
        .closest('[data-placement]')!
        .querySelector<HTMLElement>('button[aria-label="Dismiss"]')!
        .click();
      await expectFocusOn('Share', 1);
    });

    it('and still closes when the mouse leaves it after a press in it', async () => {
      await openSubmenu(1);
      await userEvent.click(button('Manage'));
      await waitFor(() => expect(menus()).toHaveLength(1));

      await userEvent.hover(item('Copy'));
      await userEvent.hover(item('Share'));
      await waitFor(() => expect(menus()).toHaveLength(2));
      await moveMouseAway();
      await waitFor(() => expect(menus()).toHaveLength(1));
    });

    if (!isInline) return;

    it.each([1, 2])('when an item is picked, with %s open', async (depth) => {
      await openSubmenu(depth);
      await userEvent.keyboard('{Enter}');
      await expectFocusOn('Share', 1);
    });
  },
);

describe('a submenu that closes by itself', () => {
  it('gives focus back from the search of a CommandMenu', async () => {
    renderWithRoot(
      <MenuTrigger>
        <Button>Open</Button>
        <Menu>
          <Menu.Item key="copy">Copy</Menu.Item>
          <Menu.SubMenuTrigger key="labels-menu">
            <Menu.Item key="labels">Labels</Menu.Item>
            <CommandMenu searchPlaceholder="Find">
              <CommandMenu.Item key="sales">Sales</CommandMenu.Item>
            </CommandMenu>
          </Menu.SubMenuTrigger>
        </Menu>
      </MenuTrigger>,
    );
    button('Open').focus();
    await press('{Enter}', () => item('Copy'));
    await press('{ArrowDown}', () => item('Labels'));
    await press('{ArrowRight}', () => screen.getByPlaceholderText('Find'));

    await userEvent.hover(item('Sales'));
    await moveMouseAway();
    await waitFor(() => expect(menus()).toHaveLength(1));
    expect(item('Labels')).toHaveFocus();
  });

  it('leaves focus in a Dialog that its Button opened', async () => {
    function ManageMenu() {
      const [isOpen, setIsOpen] = useState(false);

      return (
        <>
          <Menu aria-label="Actions">
            {menuItems({
              footer: <Button onPress={() => setIsOpen(true)}>Manage</Button>,
            })}
          </Menu>
          <DialogContainer onDismiss={() => setIsOpen(false)}>
            {isOpen ? (
              <Dialog aria-label="Labels">
                <Button>Save</Button>
              </Dialog>
            ) : null}
          </DialogContainer>
        </>
      );
    }

    renderWithRoot(<ManageMenu />);
    await openSubmenu(1);
    await userEvent.click(button('Manage'));
    await waitFor(() =>
      expect(screen.queryAllByRole('menu', { hidden: true })).toHaveLength(1),
    );
    await settle();
    expect(screen.getByRole('dialog')).toContainElement(
      document.activeElement as HTMLElement,
    );
  });

  it('leaves the page where the user scrolled it', async () => {
    renderWithRoot(
      <div style={{ height: 4000 }}>
        <Menu aria-label="Actions">{menuItems()}</Menu>
        <div style={{ position: 'fixed', right: 0, bottom: 0 }}>Corner</div>
      </div>,
    );
    await openSubmenu(1);
    await userEvent.hover(item('Link'));
    window.scrollTo(0, 1500);
    await userEvent.hover(screen.getByText('Corner'));

    await waitFor(() => expect(menus()).toHaveLength(1));
    expect(item('Share')).toHaveFocus();
    expect(window.scrollY).toBe(1500);
  });

  it('leaves focus where a hover moved it', async () => {
    renderWithRoot(<Menu aria-label="Actions">{menuItems()}</Menu>);
    await openSubmenu(1);
    await userEvent.hover(item('Link'));
    await userEvent.hover(item('Copy'));
    await waitFor(() => expect(menus()).toHaveLength(1));
    expect(item('Copy')).toHaveFocus();
  });
});

describe('a press inside an overlay opened from another', () => {
  beforeAll(() => page.viewport(390, 844));
  // Other specs in this project assume the default 414x896.
  afterAll(() => page.viewport(414, 896));

  const details = (
    <Dialog aria-label="Details">
      <Content>
        <Button>Step</Button>
      </Content>
    </Dialog>
  );

  it.each([
    {
      name: 'a Dialog from a tray menu',
      ui: (
        <MenuTrigger mobileType="tray">
          <Button>Open</Button>
          <Menu
            aria-label="Around"
            footer={
              <DialogTrigger type="modal">
                <Button>Show</Button>
                {details}
              </DialogTrigger>
            }
          >
            {menuItems()}
          </Menu>
        </MenuTrigger>
      ),
    },
    {
      name: 'a Dialog from a popover Dialog',
      ui: (
        <DialogTrigger type="popover">
          <Button>Open</Button>
          <Dialog aria-label="Around">
            <DialogTrigger type="modal">
              <Button data-popover-keep>Show</Button>
              {details}
            </DialogTrigger>
          </Dialog>
        </DialogTrigger>
      ),
    },
  ])('leaves both open: $name', async ({ ui }) => {
    renderWithRoot(ui);
    await userEvent.click(button('Open'));
    await waitFor(() => expect(button('Show')).toBeVisible());
    await userEvent.click(button('Show'));
    await waitFor(() => expect(button('Step')).toBeVisible());
    await waitFor(() => expect(document.getAnimations()).toHaveLength(0));

    await userEvent.click(button('Step'));
    await settle();
    expect(button('Step')).toHaveFocus();

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(button('Show')).toHaveFocus());
  });

  it('leaves the menus open: an option of a Select in a submenu', async () => {
    renderWithRoot(
      <MenuTrigger>
        <Button>Open</Button>
        <Menu>
          {menuItems({
            footer: (
              <Select aria-label="Sort">
                <Select.Item key="name">Name</Select.Item>
              </Select>
            ),
          })}
        </Menu>
      </MenuTrigger>,
    );
    button('Open').focus();
    await press('{Enter}', () => item('Copy'));
    await openSubmenu(1);
    await userEvent.click(screen.getByRole('button', { name: /Sort/ }));
    await userEvent.click(await screen.findByRole('option', { name: 'Name' }));
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    await settle();
    expect(menus()).toHaveLength(2);
  });

  it('leaves the list open: a menu from an option of a Select', async () => {
    renderWithRoot(
      <Select aria-label="Sort">
        <Select.Item
          key="name"
          textValue="Name"
          actions={
            <MenuTrigger>
              <Button data-popover-keep>Edit</Button>
              <Menu footer={<Button>Manage</Button>}>{menuItems()}</Menu>
            </MenuTrigger>
          }
        >
          Name
        </Select.Item>
      </Select>,
    );
    await userEvent.click(screen.getByRole('button', { name: /Sort/ }));
    await waitFor(() => expect(button('Edit')).toBeVisible());
    await waitFor(() => expect(document.getAnimations()).toHaveLength(0));
    await userEvent.click(button('Edit'));
    await waitFor(() => expect(button('Manage')).toBeVisible());
    await waitFor(() => expect(document.getAnimations()).toHaveLength(0));
    await userEvent.click(button('Manage'));
    await waitFor(() => expect(menus()).toHaveLength(0));
    await settle();
    expect(screen.getByRole('listbox')).toBeVisible();
  });
});

/**
 * A click as long as a person's: an overlay can close between its start and its
 * end, and the menus are asked about it at both.
 */
const CLICK = { delay: 80 };

describe('a Dialog opened from a menu', () => {
  beforeAll(() => page.viewport(1000, 900));
  // Other specs in this project assume the default 414x896.
  afterAll(() => page.viewport(414, 896));

  interface DialogCase {
    type: 'modal' | 'popover';
    isDismissable: boolean;
    /** How many submenus are open: 0 for a Dialog in the menu's own footer. */
    depth: number;
  }

  const casesOf = (type: DialogCase['type'], depths: number[]): DialogCase[] =>
    depths.flatMap((depth) =>
      [true, false].map((isDismissable) => ({ type, isDismissable, depth })),
    );

  // A modal Dialog hides the menus behind it from assistive technology.
  const menuCount = () =>
    screen.queryAllByRole('menu', { hidden: true }).length;
  const dialog = () => screen.queryByRole('dialog', { name: 'Details' });

  /** Opens the menu and its submenus, down to the one with the Dialog. */
  async function openMenus(
    { type, isDismissable, depth }: DialogCase,
    onPressOutside?: () => void,
  ) {
    const footer = (
      <DialogTrigger type={type} isDismissable={isDismissable}>
        <Button data-popover-keep>Show</Button>
        {(close) => (
          <Dialog aria-label="Details">
            <Content>
              <Button onPress={close}>Done</Button>
            </Content>
          </Dialog>
        )}
      </DialogTrigger>
    );

    renderWithRoot(
      <>
        <MenuTrigger>
          <Button>Open</Button>
          <Menu footer={depth === 0 ? footer : undefined}>
            {menuItems({
              footer: depth === 1 ? footer : undefined,
              deepFooter: depth === 2 ? footer : undefined,
            })}
          </Menu>
        </MenuTrigger>
        <div style={{ position: 'fixed', right: 0, bottom: 0 }}>
          <Button onPress={onPressOutside}>Outside</Button>
          <p>Corner</p>
        </div>
      </>,
    );
    button('Open').focus();
    await press('{Enter}', () => item('Copy'));
    if (depth > 0) await openSubmenu(depth);
  }

  async function openDialog() {
    await userEvent.hover(button('Show'));
    button('Show').focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(button('Done')).toBeVisible());
    await waitFor(() => expect(document.getAnimations()).toHaveLength(0));
  }

  async function expectOnlyDialogTookPress({
    isDismissable,
    depth,
  }: DialogCase) {
    await settle();
    expect(dialog() === null).toBe(isDismissable);
    expect(menuCount()).toBe(depth + 1);
  }

  const clickCorner = () =>
    userEvent.click(screen.getByText('Corner'), {
      ...CLICK,
      // The backdrop of a modal Dialog covers it, and takes the press.
      force: true,
    });

  it.each(casesOf('popover', [1, 2]))(
    'takes a press outside alone: isDismissable=$isDismissable, $depth open',
    async (dialogCase) => {
      await openMenus(dialogCase);
      await openDialog();
      await clickCorner();
      await expectOnlyDialogTookPress(dialogCase);

      if (!dialogCase.isDismissable) {
        button('Done').focus();
        await userEvent.keyboard('{Enter}');
      }
      await waitFor(() => expect(button('Show')).toHaveFocus());

      // With nothing on top, one press closes them all.
      await clickCorner();
      await waitFor(() => expect(menuCount()).toBe(0));
    },
  );

  // The backdrop counts as the submenu. Once it goes away, the mouse is outside
  // and the submenus close by that, not by the press: the menu stays.
  it.each(casesOf('modal', [1, 2]))(
    'keeps the menu open on a press on its backdrop: isDismissable=$isDismissable, $depth open',
    async (dialogCase) => {
      // The submenu cuts the exit of its Dialog short, which it reports.
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      onTestFinished(() => warn.mockRestore());
      await openMenus(dialogCase);
      await openDialog();
      await clickCorner();

      if (!dialogCase.isDismissable) {
        await expectOnlyDialogTookPress(dialogCase);
        button('Done').focus();
        await userEvent.keyboard('{Enter}');
      }
      await waitFor(() => expect(item('Share')).toHaveFocus());
      await settle();
      expect(dialog()).toBeNull();
      expect(menuCount()).toBe(1);

      await clickCorner();
      await waitFor(() => expect(menuCount()).toBe(0));
    },
  );

  it.each(casesOf('popover', [0, 1, 2]))(
    'leaves the menus open on a press on a Button outside: isDismissable=$isDismissable, $depth open',
    async (dialogCase) => {
      const onPress = vi.fn();
      await openMenus(dialogCase, onPress);
      await openDialog();

      await userEvent.click(button('Outside'), CLICK);
      await expectOnlyDialogTookPress(dialogCase);
      expect(onPress).toHaveBeenCalledTimes(1);
    },
  );

  it.each(casesOf('popover', [1, 2]))(
    'stays when the mouse leaves the submenu: isDismissable=$isDismissable, $depth open',
    async (dialogCase) => {
      const { depth } = dialogCase;
      await openMenus(dialogCase);
      await userEvent.click(button('Show'));
      await waitFor(() => expect(button('Done')).toBeVisible());
      await userEvent.hover(screen.getByText('Corner'));
      await settle();
      expect(dialog()).toBeVisible();
      expect(menuCount()).toBe(depth + 1);

      // Closed, it leaves the submenus to the mouse again.
      button('Done').focus();
      await userEvent.keyboard('{Enter}');
      await waitFor(() => expect(dialog()).toBeNull());
      await userEvent.hover(button('Show'));
      await userEvent.hover(screen.getByText('Corner'));
      await waitFor(() => expect(menuCount()).toBe(1));
      expect(item('Share')).toHaveFocus();
    },
  );
});

describe('a press outside an inline menu', () => {
  function ContextMenuTarget() {
    const { targetRef, rendered } = useContextMenu<HTMLDivElement>(() => (
      <Menu aria-label="Row actions">{menuItems()}</Menu>
    ));

    return (
      <div ref={targetRef} style={{ position: 'fixed', right: 0, bottom: 0 }}>
        {rendered}
        <span>Cell</span>
      </div>
    );
  }

  // Only the first submenu handles this press, so the nested one on top of it
  // must not count as an overlay that takes the press.
  it.each([1, 2])(
    'in a context-menu target closes its submenus, with %s open',
    async (depth) => {
      renderWithRoot(
        <>
          <Menu aria-label="Actions">{menuItems()}</Menu>
          <ContextMenuTarget />
        </>,
      );
      await openSubmenu(depth);
      await userEvent.click(screen.getByText('Cell'), CLICK);
      await waitFor(() => expect(menus()).toHaveLength(1));
    },
  );
});
