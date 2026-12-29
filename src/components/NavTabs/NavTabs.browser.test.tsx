import { userEvent } from 'vitest/browser';

import { act, render, screen, waitFor, within } from '../../test';
import { Root } from '../Root/Root';
import { Tab, Tabs } from '../Tabs/Tabs';

import { NavTabs } from './NavTabs';

/**
 * NavTabs in a real browser: what is native and what is routed can only be
 * told apart by trusted events and real navigations, and only real layout shows
 * whether it matches `Tabs`.
 */

// A native navigation to this prefix answers 204, which keeps the test frame;
// the server records it (see `vitest.browser.config.ts`).
const BASE = '/__menu-link-test/nav-tabs';

async function nativeRequests(): Promise<{ url: string }[]> {
  return (await fetch('/__menu-link-test/requests')).json();
}

function recordEvents(type: string) {
  const events: Event[] = [];
  const record = (event: Event) => events.push(event);

  document.addEventListener(type, record, true);

  return {
    events,
    stop: () => document.removeEventListener(type, record, true),
  };
}

function renderNavTabs(path: string, { withRouter = true } = {}) {
  const navigate = vi.fn();
  const navTabs = (
    <NavTabs label="Tenant" activeKey="profile">
      <NavTabs.Item key="profile" to={`${path}/profile`}>
        Profile
      </NavTabs.Item>
      <NavTabs.Item key="users" to={`${path}/users`}>
        Users
      </NavTabs.Item>
    </NavTabs>
  );

  render(
    withRouter ? (
      <Root navigation={{ useHref: String, useNavigate: () => navigate }}>
        {navTabs}
      </Root>
    ) : (
      <Root>{navTabs}</Root>
    ),
  );

  return { navigate, users: screen.getByRole('link', { name: 'Users' }) };
}

describe('NavTabs', () => {
  it.each(['top', 'bottom', 'left', 'right'] as const)(
    'looks like chip Tabs with placement="%s"',
    async (placement) => {
      render(
        <Root>
          <Tabs
            label="Tabs"
            type="chip"
            activeKey="users"
            placement={placement}
          >
            <Tab key="profile" title="Profile" />
            <Tab key="users" title="Users" />
          </Tabs>
          <NavTabs label="Nav" activeKey="users" placement={placement}>
            <NavTabs.Item key="profile" to="/profile">
              Profile
            </NavTabs.Item>
            <NavTabs.Item key="users" to="/users">
              Users
            </NavTabs.Item>
          </NavTabs>
        </Root>,
      );

      const tabs = screen.getByRole('tablist');
      const nav = screen.getByRole('navigation', { name: 'Nav' });
      // Size, and the offset from the first item, which holds the gap.
      const box = (element: Element, first: Element) => {
        const { width, height, left, top } = element.getBoundingClientRect();
        const start = first.getBoundingClientRect();

        return { width, height, left: left - start.left, top: top - start.top };
      };
      const firstTab = within(tabs).getByRole('tab', { name: 'Profile' });
      const firstLink = within(nav).getByRole('link', { name: 'Profile' });

      for (const name of ['Profile', 'Users']) {
        const tab = within(tabs).getByRole('tab', { name });
        const link = within(nav).getByRole('link', { name });
        const tabStyle = getComputedStyle(tab);
        const linkStyle = getComputedStyle(link);

        expect(link.tagName).toBe('A');
        expect(box(link, firstLink)).toEqual(box(tab, firstTab));
        // The current item is a chip, as the selected tab is: no accent.
        expect(linkStyle.color).toBe(tabStyle.color);
        expect(linkStyle.backgroundColor).toBe(tabStyle.backgroundColor);
        expect(linkStyle.textDecorationLine).toBe('none');
      }

      // No indicator: the list holds the items alone. An indicator would
      // arrive after its first measurement, so wait two frames for it.
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );

      const list = nav.querySelector('ul')!;

      expect(list.children).toHaveLength(2);
      expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    },
  );

  it.each([
    // `4x` is 32px: the prop reached the list, not just the default.
    { placement: 'top', tabListPadding: '4x', expected: '0px 32px' },
    { placement: 'left', tabListPadding: '4x', expected: '32px' },
    { placement: 'top', tabListPadding: undefined, expected: '0px 8px' },
    { placement: 'left', tabListPadding: undefined, expected: '4px' },
  ] as const)(
    'pads the item list as Tabs does (placement="$placement", tabListPadding="$tabListPadding")',
    ({ placement, tabListPadding, expected }) => {
      render(
        <Root>
          <Tabs
            label="Tabs"
            placement={placement}
            tabListPadding={tabListPadding}
          >
            <Tab key="profile" title="Profile" />
          </Tabs>
          <NavTabs
            label="Nav"
            placement={placement}
            tabListPadding={tabListPadding}
          >
            <NavTabs.Item key="profile" to="/profile">
              Profile
            </NavTabs.Item>
          </NavTabs>
        </Root>,
      );

      const navList = screen
        .getByRole('navigation', { name: 'Nav' })
        .querySelector('ul')!;

      expect(getComputedStyle(navList).padding).toBe(expected);
      expect(getComputedStyle(screen.getByRole('tablist')).padding).toBe(
        expected,
      );
    },
  );

  it.each(['top', 'left'] as const)(
    'scrolls the current item into a strip that overflows (placement="%s")',
    async (placement) => {
      const keys = ['one', 'two', 'three', 'four', 'five', 'six', 'seven'];

      render(
        <Root>
          <NavTabs
            label="Nav"
            activeKey="seven"
            placement={placement}
            styles={{ width: '22x', height: '18x' }}
          >
            {keys.map((key) => (
              <NavTabs.Item key={key} to={`/${key}`}>
                Section {key}
              </NavTabs.Item>
            ))}
          </NavTabs>
        </Root>,
      );

      const nav = screen.getByRole('navigation', { name: 'Nav' });
      const strip = nav.querySelector('[data-element="Scroll"]')!;
      const current = within(nav).getByRole('link', { name: 'Section seven' });

      await waitFor(() => {
        const stripRect = strip.getBoundingClientRect();
        const itemRect = current.getBoundingClientRect();

        expect(itemRect.left).toBeGreaterThanOrEqual(stripRect.left - 1);
        expect(itemRect.right).toBeLessThanOrEqual(stripRect.right + 1);
        expect(itemRect.top).toBeGreaterThanOrEqual(stripRect.top - 1);
        expect(itemRect.bottom).toBeLessThanOrEqual(stripRect.bottom + 1);
      });
    },
  );

  it.each(['items that arrive after mount', 'a strip shown after mount'])(
    'keeps the current item in view for %s',
    async (scenario) => {
      const keys = ['one', 'two', 'three', 'four', 'five', 'six', 'seven'];
      const nav = (itemKeys: string[], hidden: boolean) => (
        <Root>
          <div hidden={hidden}>
            <NavTabs label="Nav" activeKey="seven" styles={{ width: '22x' }}>
              {itemKeys.map((key) => (
                <NavTabs.Item key={key} to={`/${key}`}>
                  Section {key}
                </NavTabs.Item>
              ))}
            </NavTabs>
          </div>
        </Root>
      );
      const isLate = scenario.startsWith('items');
      const { rerender } = render(
        isLate ? nav(keys.slice(0, 2), false) : nav(keys, true),
      );

      rerender(nav(keys, false));

      const strip = screen
        .getByRole('navigation', { name: 'Nav' })
        .querySelector('[data-element="Scroll"]')!;
      const current = screen.getByRole('link', { name: 'Section seven' });

      await waitFor(() => {
        const stripRect = strip.getBoundingClientRect();
        const itemRect = current.getBoundingClientRect();

        expect(itemRect.width).toBeGreaterThan(0);
        expect(itemRect.left).toBeGreaterThanOrEqual(stripRect.left - 1);
        expect(itemRect.right).toBeLessThanOrEqual(stripRect.right + 1);
      });
    },
  );

  it("lets a consumer's `tabListStyles` restyle the list", () => {
    render(
      <Root>
        <NavTabs
          label="Nav"
          tabListStyles={{ margin: '1x 0', listStyle: 'disc' }}
        >
          <NavTabs.Item key="profile" to="/profile">
            Profile
          </NavTabs.Item>
        </NavTabs>
      </Root>,
    );

    const list = screen
      .getByRole('navigation', { name: 'Nav' })
      .querySelector('ul')!;

    // Over the list's own reset (no margin, no markers).
    expect(getComputedStyle(list).marginTop).toBe('8px');
    expect(getComputedStyle(list).listStyleType).toBe('disc');
  });

  it('routes a plain click once, with no native navigation on top', async () => {
    const path = `${BASE}/plain`;
    const { users, navigate } = renderNavTabs(path);
    const clicks = recordEvents('click');

    try {
      await userEvent.click(users);

      expect(navigate).toHaveBeenCalledExactlyOnceWith(
        `${path}/users`,
        undefined,
      );

      const trusted = clicks.events.filter((event) => event.isTrusted);

      expect(trusted).toHaveLength(1);
      expect(trusted[0].defaultPrevented).toBe(true);
      await new Promise((resolve) => setTimeout(resolve, 150));
      expect(await nativeRequests()).not.toContainEqual(
        expect.objectContaining({ url: `${path}/users` }),
      );
    } finally {
      clicks.stop();
    }
  });

  it.each(['Control', 'Shift', 'Meta'] as const)(
    'leaves a %s-click to the browser',
    async (modifier) => {
      const path = `${BASE}/modified-${modifier}`;
      const { users, navigate } = renderNavTabs(path);

      await userEvent.click(users, { modifiers: [modifier] });

      await waitFor(
        async () => {
          expect(await nativeRequests()).toContainEqual(
            expect.objectContaining({ url: `${path}/users` }),
          );
        },
        { timeout: 1500 },
      );
      expect(navigate).not.toHaveBeenCalled();
    },
  );

  it.each(['middle', 'right'] as const)(
    'keeps a %s-click native',
    async (button) => {
      const { users, navigate } = renderNavTabs(`${BASE}/${button}`);
      const native = recordEvents(
        button === 'middle' ? 'auxclick' : 'contextmenu',
      );

      try {
        await userEvent.click(users, { button });

        expect(native.events).toHaveLength(1);
        expect(native.events[0].isTrusted).toBe(true);
        expect(native.events[0].defaultPrevented).toBe(false);
        expect(navigate).not.toHaveBeenCalled();
      } finally {
        native.stop();
      }
    },
  );

  it('navigates natively when the app has no router', async () => {
    const path = `${BASE}/no-router`;
    const { users } = renderNavTabs(path, { withRouter: false });

    await userEvent.click(users);

    await waitFor(
      async () => {
        expect(await nativeRequests()).toContainEqual(
          expect.objectContaining({ url: `${path}/users` }),
        );
      },
      { timeout: 1500 },
    );
  });

  it('moves between items with Tab, not arrow keys, and routes Enter once', async () => {
    const path = `${BASE}/keyboard`;
    const { users, navigate } = renderNavTabs(path);
    const profile = screen.getByRole('link', { name: 'Profile' });

    act(() => profile.focus());

    await userEvent.keyboard('{ArrowRight}');
    expect(profile).toHaveFocus();

    await userEvent.keyboard('{Tab}');
    expect(users).toHaveFocus();
    expect(navigate).not.toHaveBeenCalled();

    await userEvent.keyboard('{Enter}');
    expect(navigate).toHaveBeenCalledExactlyOnceWith(
      `${path}/users`,
      undefined,
    );
  });
});
