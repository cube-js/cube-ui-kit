import { cdp } from 'vitest/browser';

import {
  act,
  renderWithRoot,
  screen,
  userEvent,
  wait,
  waitFor,
} from '../../test';
import {
  centerOf,
  nativePosition,
  tapAt,
  useTouchEmulation,
} from '../../test/touch';
import { Button } from '../Button';

import { Menu } from './Menu';
import { MenuTrigger } from './MenuTrigger';

import type { Point } from '../../test/touch';

/**
 * A tap on a submenu trigger, with Chromium's touch emulation: a touch has no
 * hover, so nothing but the tap itself can move the parent menu's highlight.
 */
describe('Menu.SubMenuTrigger on a touch screen', () => {
  useTouchEmulation();

  function renderMenu() {
    renderWithRoot(
      // As in Cloud's automation trigger menu on a phone: the first item opens
      // a submenu of its own, and each submenu opens below its trigger.
      <MenuTrigger>
        <Button>Open</Button>
        <Menu qa="ParentMenu" aria-label="Trigger" onAction={() => {}}>
          <Menu.Section key="time" title="Time">
            <Menu.SubMenuTrigger
              key="schedule"
              placement="bottom start"
              offset={0}
            >
              <Menu.Item key="group:schedule" description="On a timer">
                Schedule
              </Menu.Item>
              <Menu aria-label="Schedule kinds">
                <Menu.Item key="interval">Interval</Menu.Item>
                <Menu.Item key="cron">Cron</Menu.Item>
              </Menu>
            </Menu.SubMenuTrigger>
            <Menu.Item key="manual" description="By hand">
              Manual
            </Menu.Item>
          </Menu.Section>
          <Menu.Section key="events" title="Events">
            <Menu.SubMenuTrigger
              key="data-model"
              placement="bottom start"
              offset={0}
            >
              <Menu.Item key="group:data-model">Data model</Menu.Item>
              <Menu qa="SubMenu" aria-label="Data model events">
                <Menu.Item key="deployed">Deployed</Menu.Item>
                <Menu.Item key="changed">Changed</Menu.Item>
              </Menu>
            </Menu.SubMenuTrigger>
          </Menu.Section>
        </Menu>
      </MenuTrigger>,
    );
  }

  function parentItem(name: string) {
    const item = Array.from(
      screen.getByTestId('ParentMenu').querySelectorAll('li'),
    ).find(
      (element) =>
        element.textContent?.startsWith(name) && !element.querySelector('li'),
    );

    if (!item) throw new Error(`No parent menu item "${name}"`);

    return item;
  }

  async function moveMouse(from: Point, to: Point) {
    // Few enough to cross into the submenu well within its 300ms close delay.
    const steps = 2;

    for (let step = 0; step <= steps; step++) {
      const { x, y } = nativePosition(
        from.x + ((to.x - from.x) * step) / steps,
        from.y + ((to.y - from.y) * step) / steps,
      );

      await act(() =>
        cdp().send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }),
      );
    }
  }

  it('highlights the trigger, not the first item, while its submenu is open', async () => {
    renderMenu();

    await tapAt(centerOf(screen.getByRole('button', { name: 'Open' })));
    await waitFor(() => expect(screen.getByTestId('ParentMenu')).toBeVisible());

    await tapAt(centerOf(parentItem('Data model')));
    await waitFor(() =>
      expect(screen.queryByTestId('SubMenu')).toBeInTheDocument(),
    );

    // Whether the emulated `mousedown` focuses the trigger first is a race, so
    // this spec misses the bug in some runs; the jsdom spec in
    // `SubMenuTrigger.test.tsx` catches it every time.
    expect(parentItem('Data model')).toHaveAttribute('data-focused');
    expect(parentItem('Schedule')).not.toHaveAttribute('data-focused');
    expect(parentItem('Manual')).not.toHaveAttribute('data-focused');
  });

  it('stays open after the tap, until a pick', async () => {
    renderMenu();

    await tapAt(centerOf(screen.getByRole('button', { name: 'Open' })));
    await waitFor(() => expect(screen.getByTestId('ParentMenu')).toBeVisible());

    await tapAt(centerOf(parentItem('Data model')));
    await waitFor(() => expect(screen.getByTestId('SubMenu')).toBeVisible());
    // Past the 300ms after which a hover that ended closes it.
    await wait(500);
    expect(screen.getByTestId('SubMenu')).toBeVisible();

    await tapAt(centerOf(screen.getByRole('menuitem', { name: 'Deployed' })));
    await waitFor(() => expect(screen.queryByTestId('ParentMenu')).toBeNull());
  });

  it('keeps Enter on the trigger opening the submenu with its first item focused', async () => {
    renderMenu();

    await tapAt(centerOf(screen.getByRole('button', { name: 'Open' })));
    await waitFor(() => expect(screen.getByTestId('ParentMenu')).toBeVisible());

    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');

    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: 'Deployed' })).toHaveFocus(),
    );
    expect(parentItem('Data model')).toHaveAttribute('data-focused');
    expect(parentItem('Schedule')).not.toHaveAttribute('data-focused');
  });

  it('still opens and closes on a mouse hover right after a touch', async () => {
    renderWithRoot(
      <MenuTrigger>
        <Button>Open</Button>
        <Menu aria-label="File">
          <Menu.SubMenuTrigger key="share">
            <Menu.Item key="share-item">Share</Menu.Item>
            <Menu aria-label="Share kinds">
              <Menu.Item key="link">Link</Menu.Item>
              <Menu.SubMenuTrigger key="export">
                <Menu.Item key="export-item">Export</Menu.Item>
                <Menu aria-label="Export kinds">
                  <Menu.Item key="pdf">PDF</Menu.Item>
                </Menu>
              </Menu.SubMenuTrigger>
            </Menu>
          </Menu.SubMenuTrigger>
          <Menu.Item key="print">Print</Menu.Item>
        </Menu>
      </MenuTrigger>,
    );

    const item = (name: string) => screen.queryByRole('menuitem', { name });

    await tapAt(centerOf(screen.getByRole('button', { name: 'Open' })));
    await waitFor(() => expect(item('Share')).toBeVisible());

    await moveMouse({ x: 5, y: 590 }, centerOf(item('Share')!));
    await waitFor(() => expect(item('Export')).toBeVisible());

    // By way of the parent's next item, as a diagonal move goes, then on into
    // the nested submenu.
    await moveMouse(centerOf(item('Print')!), centerOf(item('Export')!));
    await waitFor(() => expect(item('PDF')).toBeVisible());
    await moveMouse(centerOf(item('Export')!), centerOf(item('PDF')!));
    await act(() => wait(500));
    expect(item('PDF')).toBeVisible();
    expect(item('Export')).toBeVisible();

    await moveMouse(centerOf(item('PDF')!), { x: 5, y: 590 });
    await waitFor(() => expect(item('Link')).toBeNull());
    expect(item('Share')).toBeVisible();
  });
});
