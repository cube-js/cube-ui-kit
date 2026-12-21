import { useEffect, useRef, useState } from 'react';
import { cdp, userEvent as pointer } from 'vitest/browser';

import { renderWithRoot, screen, userEvent, waitFor } from '../../test';
import { Button } from '../Button';
import { Dialog } from '../Dialog/Dialog';
import { DialogTrigger } from '../Dialog/DialogTrigger';

import { Menu } from './Menu';
import { MenuTrigger } from './MenuTrigger';

/**
 * The focus hand-off from a closing menu, in a real browser (CUB-3962).
 *
 * jsdom does detect the original bug, but only sometimes: whether the opened
 * surface's mount effect runs before or after the trigger's restore depends on
 * React's effect order, and in jsdom the outcome flipped between runs — one
 * configuration in four caught it on any given run. The race is decided by
 * real blur/focusin ordering across a real 350ms popover exit, so a browser
 * settles it deterministically. It is also the only place `Enter` on a menu
 * item is a real key press rather than a synthesised event.
 */

/** A surface that claims focus on its own container, as a panel with a ✕ must. */
function Panel() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div ref={ref} tabIndex={-1} data-qa="Panel">
      <button type="button">Close</button>
      Panel content
    </div>
  );
}

/** `panelFirst` puts the panel before the trigger in tree order, so its mount
 * effect runs first and the trigger's restore is what lands last. */
function App({
  panelFirst = false,
  shouldRestoreFocus,
}: {
  panelFirst?: boolean;
  shouldRestoreFocus?: boolean;
}) {
  const [isPanelOpen, setPanelOpen] = useState(false);

  const menu = (
    <MenuTrigger shouldRestoreFocus={shouldRestoreFocus}>
      <Button qa="Trigger">Menu</Button>
      <Menu onAction={() => setPanelOpen(true)}>
        <Menu.Item key="open">Open panel</Menu.Item>
      </Menu>
    </MenuTrigger>
  );

  return (
    <>
      {panelFirst && isPanelOpen ? <Panel /> : null}
      {menu}
      {!panelFirst && isPanelOpen ? <Panel /> : null}
    </>
  );
}

const openMenu = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByTestId('Trigger'));
  await screen.findByRole('menu');
};

describe('MenuTrigger focus hand-off', () => {
  it.each([true, false])(
    'leaves focus on the surface an action opens (panel first: %s)',
    async (panelFirst) => {
      const user = userEvent.setup();

      renderWithRoot(<App panelFirst={panelFirst} />);

      await openMenu(user);
      await user.click(screen.getByRole('menuitem', { name: 'Open panel' }));

      const panel = await screen.findByTestId('Panel');

      // Past the trigger's own restore and the popover FocusScope's unmount
      // restore, both of which used to fire after the panel took focus.
      await new Promise((resolve) => setTimeout(resolve, 600));

      expect(panel).toHaveFocus();
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    },
  );

  it('hands off when the item is activated with Enter', async () => {
    const user = userEvent.setup();

    renderWithRoot(<App />);

    await user.click(screen.getByTestId('Trigger'));
    await screen.findByRole('menu');

    // Keyboard activation goes through a different path than a press, and
    // this is a real key event rather than a synthesised one.
    await user.keyboard('{ArrowDown}');
    await waitFor(() =>
      expect(
        screen.getByRole('menuitem', { name: 'Open panel' }),
      ).toHaveFocus(),
    );
    await user.keyboard('{Enter}');

    const panel = await screen.findByTestId('Panel');
    await new Promise((resolve) => setTimeout(resolve, 600));

    expect(panel).toHaveFocus();
  });

  it('still restores focus to the trigger when an action moves focus nowhere', async () => {
    const user = userEvent.setup();

    renderWithRoot(
      <MenuTrigger>
        <Button qa="Trigger">Menu</Button>
        <Menu onAction={() => {}}>
          <Menu.Item key="copy">Copy</Menu.Item>
        </Menu>
      </MenuTrigger>,
    );

    await openMenu(user);
    await user.click(screen.getByRole('menuitem', { name: 'Copy' }));

    await waitFor(() => expect(screen.getByTestId('Trigger')).toHaveFocus());
  });

  it('never restores focus to the trigger with shouldRestoreFocus={false}', async () => {
    const user = userEvent.setup();

    renderWithRoot(
      <MenuTrigger shouldRestoreFocus={false}>
        <Button qa="Trigger">Menu</Button>
        <Menu onAction={() => {}}>
          <Menu.Item key="copy">Copy</Menu.Item>
        </Menu>
      </MenuTrigger>,
    );

    await openMenu(user);
    await user.click(screen.getByRole('menuitem', { name: 'Copy' }));

    await new Promise((resolve) => setTimeout(resolve, 600));

    expect(screen.getByTestId('Trigger')).not.toHaveFocus();
  });
});

/**
 * A closing menu still sits under the pointer while it shrinks and fades. A
 * hover on one of its items then used to move focus to that item, behind the
 * surface the action had just opened, and the menu handed focus back to its
 * trigger as it unmounted. `Escape` no longer reached the surface.
 *
 * In a browser because the hover has to hit what is really under the pointer
 * during the exit transition.
 */
describe('A hover on a closing menu', () => {
  beforeAll(async () => {
    // React Aria ignores a hover until a pointer move sets the modality.
    await pointer.hover(document.body);
  });

  /** "Rename…" opens a popover dialog, which closes when another popover
   * opens. Then a plain item or a submenu's trigger. */
  function ClosingMenuApp({ withSubmenu = false }: { withSubmenu?: boolean }) {
    const [isOpen, setOpen] = useState(false);

    return (
      <>
        <MenuTrigger>
          <Button qa="Trigger">Menu</Button>
          <Menu onAction={(key) => key === 'rename' && setOpen(true)}>
            <Menu.Item key="rename">Rename…</Menu.Item>
            {withSubmenu ? (
              <Menu.SubMenuTrigger key="more">
                <Menu.Item key="more">More</Menu.Item>
                <Menu aria-label="More">
                  <Menu.Item key="nested">Nested item</Menu.Item>
                </Menu>
              </Menu.SubMenuTrigger>
            ) : (
              <Menu.Item key="next">Next item</Menu.Item>
            )}
          </Menu>
        </MenuTrigger>
        <DialogTrigger type="popover" isOpen={isOpen} onOpenChange={setOpen}>
          <Button qa="Anchor">Anchor</Button>
          <Dialog aria-label="Rename" qa="RenameDialog">
            <input aria-label="Name" />
          </Dialog>
        </DialogTrigger>
      </>
    );
  }

  /** Opens the dialog from the menu, then hovers `name` while the menu exits. */
  async function hoverDuringExit(name: string) {
    await pointer.click(screen.getByTestId('Trigger'));
    await screen.findByRole('menu');

    const next = screen.getByRole('menuitem', { name });

    await pointer.click(screen.getByRole('menuitem', { name: 'Rename…' }));

    const dialog = await screen.findByTestId('RenameDialog');

    await waitFor(() => expect(dialog).toHaveFocus());

    // After the dialog took focus, as when its content shifts the page under
    // a still pointer. The item stays on screen through the exit; `force`
    // skips Playwright's wait for it to stop moving.
    await pointer.hover(next, { force: true });

    return dialog;
  }

  /** The menu's exit and unmount, then one frame more for the focus React
   * Aria restores. Read in the DOM: the open dialog can hide the closing menu
   * from the accessibility tree before it leaves. */
  async function waitForMenuToLeave() {
    await waitFor(() =>
      expect(document.querySelector('[role="menu"]')).toBe(null),
    );
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }

  /** The popover the menu's action opened is still open and holds focus. */
  function expectDialogKept(dialog: HTMLElement) {
    expect(screen.getByTestId('Anchor')).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(dialog).toHaveFocus();
  }

  it('leaves focus on the surface an action opened', async () => {
    renderWithRoot(<ClosingMenuApp />);

    const dialog = await hoverDuringExit('Next item');

    await waitForMenuToLeave();

    expectDialogKept(dialog);
  });

  it('keeps that surface open when it passes over a submenu trigger', async () => {
    renderWithRoot(<ClosingMenuApp withSubmenu />);

    const dialog = await hoverDuringExit('More');

    // The submenu's hover delay (200ms) ends inside the menu's exit (350ms),
    // so a submenu opened then would close the dialog before the menu leaves.
    await waitForMenuToLeave();

    expectDialogKept(dialog);
  });

  it('keeps that surface open when a submenu hover began before it closed', async () => {
    renderWithRoot(<ClosingMenuApp withSubmenu />);

    await pointer.click(screen.getByTestId('Trigger'));
    await screen.findByRole('menu');

    // The pointer rests on "More", and keys activate "Rename…" before the
    // submenu's hover delay is up: the delay ends inside the menu's exit.
    await pointer.hover(screen.getByRole('menuitem', { name: 'More' }));
    await pointer.keyboard('{Home}{Enter}');

    const dialog = await screen.findByTestId('RenameDialog');

    await waitForMenuToLeave();

    expectDialogKept(dialog);
  });

  /** Real mouse input at an element's centre, sent to the page hosting the
   * test frame: a press that leaves its item and comes back. */
  async function mouseAt(
    type: 'mouseMoved' | 'mousePressed' | 'mouseReleased',
    element: Element,
    buttons: number,
  ) {
    const rect = element.getBoundingClientRect();
    const frame = window.frameElement as HTMLElement | null;
    const bounds = frame?.getBoundingClientRect();
    const scaleX = bounds && frame ? bounds.width / frame.offsetWidth : 1;
    const scaleY = bounds && frame ? bounds.height / frame.offsetHeight : 1;

    await cdp().send('Input.dispatchMouseEvent', {
      type,
      x:
        (bounds?.left ?? 0) +
        (rect.left + rect.width / 2 + (frame?.clientLeft ?? 0)) * scaleX,
      y:
        (bounds?.top ?? 0) +
        (rect.top + rect.height / 2 + (frame?.clientTop ?? 0)) * scaleY,
      button: 'left',
      buttons,
      clickCount: type === 'mouseMoved' ? 0 : 1,
    });
  }

  // A closing menu stays pressable. The enter that resumes a press coming
  // back onto its item is the one a hover starts with; dropped, the press
  // counted twice on release.
  it('runs a press that leaves its item and comes back once', async () => {
    const actions: string[] = [];

    renderWithRoot(
      <MenuTrigger>
        <Button qa="Trigger">Menu</Button>
        <Menu onAction={(key) => actions.push(String(key))}>
          <Menu.Item key="close">Close</Menu.Item>
          <Menu.Item key="bravo">Bravo</Menu.Item>
          <Menu.Item key="charlie">Charlie</Menu.Item>
        </Menu>
      </MenuTrigger>,
    );

    await pointer.click(screen.getByTestId('Trigger'));
    await screen.findByRole('menu');

    const bravo = screen.getByRole('menuitem', { name: 'Bravo' });
    const charlie = screen.getByRole('menuitem', { name: 'Charlie' });

    // Keys start the exit, so no button is down when the press begins.
    await pointer.keyboard('{Home}{Enter}');
    await mouseAt('mouseMoved', bravo, 0);
    await mouseAt('mousePressed', bravo, 1);
    await mouseAt('mouseMoved', charlie, 1);
    await mouseAt('mouseMoved', bravo, 1);
    await mouseAt('mouseReleased', bravo, 0);

    await waitForMenuToLeave();

    expect(actions).toEqual(['close', 'bravo']);
  });
});

/**
 * A menu that takes its height cap from the overlay it opens in, with
 * `max-height: inherit`: a tray menu does by default, and a consumer's menu
 * may in a popover. Nothing between the overlay and the menu may break that
 * inheritance.
 */
describe('MenuTrigger keeps an inheriting menu within its overlay', () => {
  const ITEMS = Array.from({ length: 60 }, (_, index) => `Item ${index + 1}`);

  function renderLongMenu({
    mobileType,
    height,
  }: {
    mobileType?: 'popover' | 'tray';
    height?: string;
  }) {
    renderWithRoot(
      <MenuTrigger mobileType={mobileType}>
        <Button qa="Trigger">Open</Button>
        <Menu qa="LongMenu" aria-label="Long menu" height={height}>
          {ITEMS.map((label) => (
            <Menu.Item key={label}>{label}</Menu.Item>
          ))}
        </Menu>
      </MenuTrigger>,
    );
  }

  async function openedMenu() {
    await userEvent.click(screen.getByTestId('Trigger'));

    const menu = await screen.findByTestId('LongMenu');

    await waitFor(() => expect(document.getAnimations()).toHaveLength(0));

    return menu;
  }

  it('caps a popover menu that inherits the popover’s max-height', async () => {
    renderLongMenu({ height: 'initial max-content inherit' });

    const menu = await openedMenu();

    expect(getComputedStyle(menu).maxHeight).not.toBe('none');
    expect(menu.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      window.innerHeight,
    );
  });

  it('caps a tray menu, which inherits the tray’s max-height', async () => {
    renderLongMenu({ mobileType: 'tray' });

    const menu = await openedMenu();

    // A tray only on a narrow screen: as a popover, the menu caps itself.
    expect(screen.getByTestId('Tray')).toContainElement(menu);
    expect(getComputedStyle(menu).maxHeight).not.toBe('none');
    expect(menu.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      window.innerHeight,
    );
  });
});
