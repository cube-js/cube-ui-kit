import { page, userEvent } from 'vitest/browser';

import { renderWithRoot, screen, waitFor, within } from '../../test';
import { Button } from '../Button/Button';

import { Menu } from './Menu';
import { MenuTrigger } from './MenuTrigger';

import type { Placement } from 'react-aria';

/**
 * Where a submenu opens when there is no room beside its parent menu, as on
 * a phone: over the parent, flush below its item.
 */
describe('Menu.SubMenuTrigger placement', () => {
  afterEach(async () => {
    // Other specs in this project assume the default 414x896.
    await page.viewport(414, 896);
  });

  function renderMenu({
    placement,
    label = 'Data model events',
  }: { placement?: Placement; label?: string } = {}) {
    renderWithRoot(
      <MenuTrigger>
        <Button>Open</Button>
        <Menu qa="ParentMenu" aria-label="Trigger" onAction={() => {}}>
          <Menu.Item key="manual" description="Run it by hand">
            Manual only
          </Menu.Item>
          <Menu.SubMenuTrigger key="data-model" placement={placement}>
            <Menu.Item
              key="group:data-model"
              description="When the model changes"
            >
              Data model
            </Menu.Item>
            <Menu qa="SubMenu" aria-label={label}>
              <Menu.Item key="deployed">{`${label}: deployed`}</Menu.Item>
              <Menu.Item key="changed">{`${label}: changed`}</Menu.Item>
            </Menu>
          </Menu.SubMenuTrigger>
          <Menu.Item key="workspace">Workspace</Menu.Item>
        </Menu>
      </MenuTrigger>,
    );
  }

  function item(name: string) {
    const element = Array.from(
      screen.getByTestId('ParentMenu').querySelectorAll('li'),
    ).find(
      (candidate) =>
        candidate.textContent?.startsWith(name) &&
        !candidate.querySelector('li'),
    );

    if (!element) throw new Error(`No parent menu item "${name}"`);

    return element;
  }

  /** The item element the submenu is placed against, inside its `li`. */
  function triggerItem() {
    return within(screen.getByTestId('ParentMenu')).getByRole('menuitem', {
      name: /^Data model/,
    });
  }

  /**
   * The submenu's popover, looked up afresh: a click and a hover on the item
   * both open the submenu, and it can mount again in between.
   */
  function submenuPopover() {
    return screen
      .getByTestId('SubMenu')
      .closest<HTMLElement>('[data-placement]')!;
  }

  // Real pointer input: a pointer an earlier spec left over the page would
  // otherwise send its own enter and leave events to the menus.
  async function openSubmenu() {
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    await waitFor(() => expect(screen.getByTestId('ParentMenu')).toBeVisible());
    await userEvent.click(item('Data model'));
    await waitFor(() => expect(screen.getByTestId('SubMenu')).toBeVisible());
    // Placed once its size is known, after the enter transition starts.
    await waitFor(() =>
      expect(submenuPopover().getBoundingClientRect().width).toBeGreaterThan(0),
    );
  }

  it('opens over the parent, flush below its item, with no room beside it', async () => {
    await page.viewport(390, 844);
    renderMenu();

    await openSubmenu();

    await waitFor(() =>
      expect(submenuPopover()).toHaveAttribute('data-placement', 'bottom'),
    );
    // Read inside: both menus scale in as they open.
    await waitFor(() => {
      const trigger = triggerItem().getBoundingClientRect();
      const rect = submenuPopover().getBoundingClientRect();

      expect(Math.abs(rect.top - trigger.bottom)).toBeLessThan(1);
      expect(rect.left).toBeGreaterThanOrEqual(0);
      expect(rect.right).toBeLessThanOrEqual(390);
    });
    // The parent stays open under it.
    expect(screen.getByTestId('ParentMenu')).toBeVisible();
  });

  it('is never wider than the viewport', async () => {
    await page.viewport(390, 844);
    renderMenu({
      label:
        'A submenu whose items are far longer than a phone screen is wide, so its width has to stop at the edge',
    });

    await openSubmenu();

    await waitFor(() => {
      const rect = submenuPopover().getBoundingClientRect();

      expect(rect.left).toBeGreaterThanOrEqual(0);
      expect(rect.right).toBeLessThanOrEqual(390);
    });
  });

  it('opens beside the parent when there is room', async () => {
    await page.viewport(1200, 900);
    renderMenu();

    await openSubmenu();

    await waitFor(() =>
      expect(submenuPopover()).toHaveAttribute('data-placement', 'right'),
    );
  });

  // The submenu scales in from 0.9 as it opens, and the room check runs then:
  // read from its rect, a submenu up to a tenth too wide for the room fit.
  it('opens over the parent when it is a little wider than the room beside it', async () => {
    await page.viewport(1200, 900);
    renderMenu();

    await openSubmenu();
    await waitFor(() =>
      expect(submenuPopover()).toHaveAttribute('data-placement', 'right'),
    );

    const width = submenuPopover().offsetWidth;
    const { left, right } = item('Data model').getBoundingClientRect();

    await userEvent.keyboard('{Escape}');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByTestId('ParentMenu')).toBeNull());

    // Room for 95% of it to the right, the side with more room: the default
    // offset (4) and container padding (12) come off the viewport.
    const viewport = Math.ceil(right + 4 + 12 + width * 0.95);

    expect(viewport - right).toBeGreaterThan(left);
    await page.viewport(viewport, 900);

    await openSubmenu();

    await waitFor(() =>
      expect(submenuPopover()).toHaveAttribute('data-placement', 'bottom'),
    );
  });

  it('keeps a placement the consumer set', async () => {
    await page.viewport(390, 844);
    renderMenu({ placement: 'bottom end' });

    await openSubmenu();

    // The consumer's placement keeps its 4 px gap below the item; the
    // fallback would have opened flush against it.
    await waitFor(() => {
      const trigger = triggerItem().getBoundingClientRect();
      const rect = submenuPopover().getBoundingClientRect();

      expect(Math.abs(rect.top - trigger.bottom - 4)).toBeLessThan(1);
    });
  });
});

/**
 * In right-to-left text the inline end of an item is its left: the submenu
 * opens there, ArrowLeft opens it and ArrowRight closes it, as the inline
 * actions of the same menu already reverse.
 */
describe('Menu.SubMenuTrigger in right-to-left text', () => {
  afterEach(async () => {
    document.documentElement.removeAttribute('dir');
    await page.viewport(414, 896);
  });

  // On the root, as an RTL app sets it: the menus are portalled to the body.
  function renderMenu(dir: 'ltr' | 'rtl') {
    document.documentElement.dir = dir;
    renderWithRoot(
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <MenuTrigger>
          <Button>Open</Button>
          <Menu aria-label="Actions">
            <Menu.Item key="copy">Copy</Menu.Item>
            <Menu.SubMenuTrigger key="share-menu">
              <Menu.Item key="share">Share</Menu.Item>
              <Menu aria-label="Share options">
                <Menu.Item key="link">Copy link</Menu.Item>
              </Menu>
            </Menu.SubMenuTrigger>
          </Menu>
        </MenuTrigger>
      </div>,
    );
  }

  it.each([
    ['rtl', '{ArrowLeft}', '{ArrowRight}'],
    ['ltr', '{ArrowRight}', '{ArrowLeft}'],
  ] as const)(
    'opens at the inline end in %s, with the keys toward it and back',
    async (dir, openKey, closeKey) => {
      await page.viewport(1200, 800);
      renderMenu(dir);

      await userEvent.click(screen.getByRole('button', { name: 'Open' }));

      const trigger = await screen.findByRole('menuitem', { name: 'Share' });

      trigger.focus();
      // The key toward the start does nothing.
      await userEvent.keyboard(closeKey);

      expect(screen.queryByRole('menu', { name: 'Share options' })).toBeNull();

      await userEvent.keyboard(openKey);

      const submenu = await screen.findByRole('menu', {
        name: 'Share options',
      });

      await waitFor(() =>
        expect(
          within(submenu).getByRole('menuitem', { name: 'Copy link' }),
        ).toHaveFocus(),
      );

      const item = trigger.getBoundingClientRect();
      const rect = submenu.getBoundingClientRect();

      if (dir === 'rtl') expect(rect.right).toBeLessThanOrEqual(item.left);
      else expect(rect.left).toBeGreaterThanOrEqual(item.right);

      await userEvent.keyboard(closeKey);

      await waitFor(() =>
        expect(
          screen.queryByRole('menu', { name: 'Share options' }),
        ).toBeNull(),
      );
      expect(trigger).toHaveFocus();
    },
  );
});

/**
 * `containerPadding` is the gap a submenu keeps from the viewport's edges, as
 * on `MenuTrigger`, and the room the check for opening over the parent leaves.
 */
describe('Menu.SubMenuTrigger containerPadding', () => {
  afterEach(async () => {
    await page.viewport(414, 896);
  });

  function renderMenu(containerPadding?: number) {
    renderWithRoot(
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <MenuTrigger>
          <Button>Open</Button>
          <Menu>
            <Menu.Item key="copy">Copy</Menu.Item>
            <Menu.SubMenuTrigger
              key="share-menu"
              containerPadding={containerPadding}
            >
              <Menu.Item key="share">Share</Menu.Item>
              <Menu qa="SubMenu" aria-label="Share options">
                <Menu.Item key="link">Copy link</Menu.Item>
                <Menu.Item key="email">Email</Menu.Item>
              </Menu>
            </Menu.SubMenuTrigger>
          </Menu>
        </MenuTrigger>
      </div>,
    );
  }

  async function openSubmenu() {
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Share' }),
    );
    await waitFor(() => expect(screen.getByTestId('SubMenu')).toBeVisible());

    return screen
      .getByTestId('SubMenu')
      .closest<HTMLElement>('[data-placement]')!;
  }

  it('keeps its gap from the viewport edges', async () => {
    await page.viewport(1200, 800);
    renderMenu(100);

    const popover = await openSubmenu();

    // Beside its item, it would open near the top of the page; the gap moves
    // it down. Read inside: the submenu scales in as it opens.
    await waitFor(() => {
      expect(popover).toHaveAttribute('data-placement', 'right');
      expect(popover.getBoundingClientRect().top).toBeGreaterThanOrEqual(99.5);
    });
  });

  it('opens over the parent when the gap leaves no room beside it', async () => {
    await page.viewport(600, 800);
    renderMenu(200);

    const popover = await openSubmenu();

    await waitFor(() =>
      expect(popover).toHaveAttribute('data-placement', 'bottom'),
    );
  });
});
