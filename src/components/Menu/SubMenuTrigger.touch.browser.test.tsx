import { renderWithRoot, screen, userEvent, waitFor } from '../../test';
import { centerOf, tapAt, useTouchEmulation } from '../../test/touch';
import { Button } from '../Button';

import { Menu } from './Menu';
import { MenuTrigger } from './MenuTrigger';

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

  it('highlights the trigger, not the first item, while its submenu is open', async () => {
    renderMenu();

    await tapAt(centerOf(screen.getByRole('button', { name: 'Open' })));
    await waitFor(() => expect(screen.getByTestId('ParentMenu')).toBeVisible());

    await tapAt(centerOf(parentItem('Data model')));
    await waitFor(() =>
      expect(screen.queryByTestId('SubMenu')).toBeInTheDocument(),
    );

    // Checked at once, not in a `waitFor`: Chromium's touch emulation sends a
    // `mouseleave` after the tap, whose hover timer closes the submenu about
    // 300ms later. Whether the emulated `mousedown` focuses the trigger first
    // is a race, so this spec misses the bug in some runs; the jsdom spec in
    // `SubMenuTrigger.test.tsx` catches it every time.
    expect(parentItem('Data model')).toHaveAttribute('data-focused');
    expect(parentItem('Schedule')).not.toHaveAttribute('data-focused');
    expect(parentItem('Manual')).not.toHaveAttribute('data-focused');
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
});
