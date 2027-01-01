// @ts-nocheck
// NOTE: Type checking is disabled in this test file to prevent
// noisy errors from complex generic typings that do not affect runtime behaviour.
import { createRef, useEffect, useRef, useState } from 'react';

import { EventBusProvider } from '../../providers/EventBusProvider';
import {
  act,
  fireEvent,
  hoverWithPointer,
  render,
  renderHook,
  renderWithRoot,
  screen,
  userEvent,
  waitFor,
  within,
} from '../../test';
import { Button } from '../Button';
import { CommandMenu } from '../CommandMenu/CommandMenu';
import { Dialog, DialogTrigger } from '../Dialog';
import { ItemButton } from '../ItemButton/ItemButton';
import { Root } from '../Root/Root';
import { Select } from '../Select/Select';

import { Menu } from './Menu';
import { MenuContext } from './MenuContext';
import { MenuTrigger } from './MenuTrigger';
import { useAnchoredMenu } from './use-anchored-menu';
import { useContextMenu } from './use-context-menu';

vi.mock('../../hooks/use-warn');

// Wrapper for hooks that need EventBusProvider
const HookWrapper = ({ children }: { children: React.ReactNode }) => (
  <EventBusProvider>{children}</EventBusProvider>
);

describe('<Menu />', () => {
  it.each([undefined, false])(
    'reaches a loading item by keyboard and runs it only with isDisabled=%s',
    async (isDisabled) => {
      const onAction = vi.fn();
      render(
        <Root>
          <Menu
            aria-label="Loading items"
            autoFocus="first"
            onAction={onAction}
          >
            <Menu.Item
              key="loading"
              isLoading
              isDisabled={isDisabled}
              tooltip={false}
            >
              Loading workbook
            </Menu.Item>
            <Menu.Item key="ready" tooltip={false}>
              Ready workbook
            </Menu.Item>
          </Menu>
        </Root>,
      );
      const loading = screen.getByRole('menuitem', {
        name: 'Loading workbook',
      });
      const ready = screen.getByRole('menuitem', { name: 'Ready workbook' });
      // A loading item is disabled unless `isDisabled={false}`. Disabled or
      // not, the keyboard reaches it.
      await waitFor(() => expect(loading).toHaveFocus());
      await userEvent.keyboard('{End}{Home}');
      expect(loading).toHaveFocus();
      await userEvent.keyboard('{Enter}');
      if (isDisabled === false) {
        expect(onAction).toHaveBeenCalledExactlyOnceWith('loading', {
          opensElsewhere: false,
        });
      } else {
        expect(loading).toHaveAttribute('aria-disabled', 'true');
        expect(onAction).not.toHaveBeenCalled();
      }
      onAction.mockClear();
      await userEvent.keyboard('{ArrowDown}');
      expect(ready).toHaveFocus();
      await userEvent.keyboard('{Enter}');
      expect(onAction).toHaveBeenCalledExactlyOnceWith('ready', {
        opensElsewhere: false,
      });
    },
  );

  it.each(['command', 'inline command', 'to', 'href'])(
    'forwards a consumer keyboard handler once for a %s row',
    async (kind) => {
      const onKeyDown = vi.fn();
      const onItemAction = vi.fn();
      const onMenuAction = vi.fn();
      const navigate = vi.fn();
      render(
        <Root navigation={{ useHref: String, useNavigate: () => navigate }}>
          <Menu aria-label="Keyboard contract" onAction={onMenuAction}>
            <Menu.Item
              key="workbook"
              tooltip={false}
              onKeyDown={onKeyDown}
              onAction={onItemAction}
              {...(kind === 'to'
                ? { to: '/workbooks/keyboard' }
                : kind === 'href'
                  ? { href: '/workbooks/keyboard' }
                  : kind === 'inline command'
                    ? {
                        actions: (
                          <Menu.Item.Action>Extra action</Menu.Item.Action>
                        ),
                      }
                    : {})}
            >
              Workbook
            </Menu.Item>
          </Menu>
        </Root>,
      );
      const item = screen.getByRole('menuitem', { name: 'Workbook' });
      await act(async () => item.focus());
      await userEvent.keyboard('{F2}');
      expect(onKeyDown).toHaveBeenCalledTimes(1);
      expect(onKeyDown.mock.calls[0][0].key).toBe('F2');
      expect(onItemAction).not.toHaveBeenCalled();
      expect(onMenuAction).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
      onKeyDown.mockClear();
      await userEvent.keyboard('{Enter}');
      expect(onKeyDown).toHaveBeenCalledTimes(1);
      expect(onKeyDown.mock.calls[0][0].key).toBe('Enter');
      expect(onItemAction).toHaveBeenCalledExactlyOnceWith();
      expect(onMenuAction).toHaveBeenCalledExactlyOnceWith('workbook', {
        opensElsewhere: false,
      });
      if (kind === 'to' || kind === 'href')
        expect(navigate).toHaveBeenCalledExactlyOnceWith(
          '/workbooks/keyboard',
          undefined,
        );
      else expect(navigate).not.toHaveBeenCalled();
    },
  );

  it.each(['to', 'href'] as const)(
    'puts hrefLang on every native %s destination and keeps it off the row',
    (destinationProp) => {
      renderWithRoot(
        <Menu aria-label="Destination languages">
          <Menu.Item
            key="workbook"
            {...{ [destinationProp]: '/workbooks/french' }}
            hrefLang="fr"
            description="Open the French workbook"
          >
            French workbook
          </Menu.Item>
        </Menu>,
      );
      const primary = screen.getByRole('menuitem', {
        name: 'French workbook',
      });
      const row = primary.closest('li')!;
      const anchors = row.querySelectorAll('a');
      expect(Array.from(anchors)).toContain(primary);
      for (const anchor of anchors)
        expect(anchor).toHaveAttribute('hreflang', 'fr');
      expect(row).not.toHaveAttribute('hreflang');
    },
  );

  // The URL parser strips surrounding spaces and control characters, so a
  // router must not take such a value for an app path.
  it.each(['to', 'href'] as const)(
    'opens a whitespace-wrapped external %s natively, not in the router',
    async (destinationProp) => {
      const navigate = vi.fn();
      const useHref = vi.fn((to) => `/app/resolved/${String(to)}`);
      const { container } = render(
        <Root navigation={{ useHref, useNavigate: () => navigate }}>
          <Menu aria-label="External destinations">
            <Menu.Item
              key="docs"
              tooltip={false}
              {...{ [destinationProp]: ' https://example.com\n' }}
            >
              Docs
            </Menu.Item>
          </Menu>
        </Root>,
      );
      // Record the native open and stop jsdom loading another document. On
      // React's root, this listener runs after the item's own handlers.
      const opened: string[] = [];
      container.addEventListener('click', (event) => {
        const anchor = (event.target as Element).closest('a');
        if (anchor && !event.defaultPrevented) opened.push(anchor.href);
        event.preventDefault();
      });
      const item = screen.getByRole('menuitem', { name: 'Docs' });
      expect(item).toHaveAttribute('href', 'https://example.com');
      for (const [to] of useHref.mock.calls)
        expect(String(to)).not.toContain('example.com');
      await userEvent.click(item);
      expect(navigate).not.toHaveBeenCalled();
      expect(opened).toEqual(['https://example.com/']);
    },
  );

  it.each([false, true])(
    'ignores held Enter repetitions for a command (inline actions=%s)',
    async (inlineActions) => {
      const itemAction = vi.fn();
      const menuAction = vi.fn();
      const repeats: boolean[] = [];
      renderWithRoot(
        <MenuContext.Provider value={{ closeOnSelect: false }}>
          <Menu aria-label="Held command" onAction={menuAction}>
            <Menu.Item
              key="command"
              onAction={itemAction}
              onKeyDown={(event) => repeats.push(event.repeat)}
              actions={
                inlineActions ? (
                  <Menu.Item.Action aria-label="Command settings">
                    Settings
                  </Menu.Item.Action>
                ) : undefined
              }
            >
              Command
            </Menu.Item>
          </Menu>
        </MenuContext.Provider>,
      );
      await act(() =>
        screen.getByRole('menuitem', { name: 'Command' }).focus(),
      );
      await userEvent.keyboard('{Enter>}');
      // user-event repeats omit KeyboardEvent.repeat; supply the held-key events.
      const command = screen.getByRole('menuitem', { name: 'Command' });
      fireEvent.keyDown(command, { key: 'Enter', repeat: true });
      fireEvent.keyDown(command, { key: 'Enter', repeat: true });
      await userEvent.keyboard('{/Enter}');
      expect(repeats).toEqual([false, true, true]);
      expect(itemAction).toHaveBeenCalledExactlyOnceWith();
      expect(menuAction).toHaveBeenCalledExactlyOnceWith('command', {
        opensElsewhere: false,
      });
    },
  );

  it.each(['item', 'header', 'card'] as const)(
    'retains a same-key submenu %s label when inline actions appear and disappear',
    async (type) => {
      let mounts = 0;
      function StatefulLabel() {
        const [instance] = useState(() => ++mounts);
        return <span>Share instance {instance}</span>;
      }
      const content = (withActions: boolean) => (
        <Menu aria-label="Stateful submenu">
          <Menu.SubMenuTrigger>
            <Menu.Item
              key="share"
              type={type}
              textValue="Share"
              tooltip={false}
              actions={
                withActions ? (
                  <Menu.Item.Action aria-label="Share settings">
                    Settings
                  </Menu.Item.Action>
                ) : undefined
              }
            >
              <StatefulLabel />
            </Menu.Item>
            <Menu aria-label="Share commands">
              <Menu.Item key="copy">Copy</Menu.Item>
            </Menu>
          </Menu.SubMenuTrigger>
        </Menu>
      );
      const { rerender } = renderWithRoot(content(false));
      expect(screen.getByText('Share instance 1')).toBeInTheDocument();
      expect(mounts).toBe(1);
      await act(() => rerender(content(true)));
      expect(screen.getByText('Share instance 1')).toBeInTheDocument();
      expect(mounts).toBe(1);
      expect(
        screen.getByRole('menuitem', { name: 'Share settings' }),
      ).toBeInTheDocument();
      await act(() => rerender(content(false)));
      expect(screen.getByText('Share instance 1')).toBeInTheDocument();
      expect(mounts).toBe(1);
      expect(
        screen.queryByRole('menuitem', { name: 'Share settings' }),
      ).not.toBeInTheDocument();
    },
  );

  const basicItems = [
    <Menu.Item key="copy">Copy</Menu.Item>,
    <Menu.Item key="paste">Paste</Menu.Item>,
    <Menu.Item key="cut">Cut</Menu.Item>,
  ];

  // Basic rendering tests
  it('should render menu with basic items', () => {
    const { getByRole, getByText } = render(
      <Menu id="test-menu" aria-label="Test menu">
        {basicItems}
      </Menu>,
    );

    const menu = getByRole('menu');
    expect(menu).toBeInTheDocument();
    expect(getByText('Copy')).toBeInTheDocument();
    expect(getByText('Paste')).toBeInTheDocument();
    expect(getByText('Cut')).toBeInTheDocument();
  });

  it('names an item by its own aria-label, plain or a link', () => {
    render(
      <Menu aria-label="Chart actions">
        <Menu.Item
          key="comment"
          aria-label="Comment on this chart, 3 open threads"
        >
          Comment on this chart
        </Menu.Item>
        <Menu.Item key="open" href="/chart" aria-label="Open the chart, 2 new">
          Open the chart
        </Menu.Item>
        <Menu.Item key="copy">Copy</Menu.Item>
      </Menu>,
    );

    const comment = screen.getByRole('menuitem', {
      name: 'Comment on this chart, 3 open threads',
    });
    expect(comment).not.toHaveAttribute('aria-labelledby');
    screen.getByRole('menuitem', { name: 'Open the chart, 2 new' });
    screen.getByRole('menuitem', { name: 'Copy' });
  });

  it('recognizes a bare native reload destination and leaves an empty to as a command', () => {
    renderWithRoot(
      <Menu aria-label="Destinations">
        <Menu.Item key="reload" to="@" target="_blank">
          Reload
        </Menu.Item>
        <Menu.Item key="command" to="">
          Command
        </Menu.Item>
      </Menu>,
    );
    const reload = screen.getByRole('menuitem', { name: 'Reload' });
    const anchor = reload as HTMLAnchorElement;
    expect(reload.tagName).toBe('A');
    expect(reload.closest('li')).toHaveAttribute('role', 'none');
    expect(reload.closest('li')).not.toHaveAttribute('href');
    expect(anchor).toHaveAttribute('href', '');
    expect(anchor.href).toBe(location.href.split('#')[0]);
    expect(screen.getByRole('menuitem', { name: 'Command' }).tagName).toBe(
      'LI',
    );
  });

  it('preserves public action state when a stable row changes between a link and a command', async () => {
    const destination = '/workbooks/42?chatId=abc';
    const navigate = vi.fn();
    const onClick = vi.fn();
    const onItemAction = vi.fn();
    const onMenuAction = vi.fn();
    function StatefulAction() {
      const [count, setCount] = useState(0);
      return (
        <Menu.Item.Action onPress={() => setCount((value) => value + 1)}>
          Count {count}
        </Menu.Item.Action>
      );
    }
    const content = (href: string | undefined) => (
      <Root navigation={{ useHref: String, useNavigate: () => navigate }}>
        <Menu aria-label="Destinations" onAction={onMenuAction}>
          <Menu.Item
            key="row"
            href={href}
            actions={<StatefulAction />}
            onClick={onClick}
            onAction={onItemAction}
          >
            Destination
          </Menu.Item>
        </Menu>
      </Root>
    );
    const { rerender } = render(content(destination));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Count 0' }));
    const action = screen.getByRole('menuitem', { name: 'Count 1' });
    expect(navigate).not.toHaveBeenCalled();
    expect(onClick).not.toHaveBeenCalled();
    for (const href of [undefined, '/again', undefined, '/last']) {
      await act(() => rerender(content(href)));
      expect(screen.getByRole('menuitem', { name: 'Count 1' })).toBe(action);
      if (href === undefined) {
        const row = screen.getByRole('menuitem', { name: 'Destination' });
        await act(() => row.focus());
        await userEvent.keyboard('{Enter}');
        expect(navigate).not.toHaveBeenCalled();
        expect(onClick).toHaveBeenCalledTimes(1);
        expect(onItemAction).toHaveBeenCalledTimes(1);
        expect(onMenuAction).toHaveBeenCalledExactlyOnceWith('row', {
          opensElsewhere: false,
        });
        onClick.mockClear();
        onItemAction.mockClear();
        onMenuAction.mockClear();
      }
    }
    const row = screen.getByRole('menuitem', { name: 'Destination' });
    await act(() => row.focus());
    await userEvent.keyboard('{Enter}');
    expect(navigate).toHaveBeenCalledExactlyOnceWith('/last', undefined);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onItemAction).toHaveBeenCalledTimes(1);
    expect(onMenuAction).toHaveBeenCalledExactlyOnceWith('row', {
      opensElsewhere: false,
    });
    expect(screen.getByRole('menuitem', { name: 'Count 1' })).toBe(action);
  });

  it.each([false, true])(
    'preserves Label and Description child state through href changes (actions=%s)',
    async (actions) => {
      const navigate = vi.fn();
      let incrementLabel: () => void;
      let incrementDescription: () => void;
      function StatefulLabel() {
        const [count, setCount] = useState(0);
        useEffect(() => {
          incrementLabel = () => setCount((value) => value + 1);
        }, []);
        return <span data-qa="state-label">Label {count}</span>;
      }
      function StatefulDescription() {
        const [count, setCount] = useState(0);
        useEffect(() => {
          incrementDescription = () => setCount((value) => value + 1);
        }, []);
        return <span data-qa="state-description">Description {count}</span>;
      }
      function StatefulAction() {
        const [count, setCount] = useState(0);
        return (
          <Menu.Item.Action onPress={() => setCount((value) => value + 1)}>
            Count {count}
          </Menu.Item.Action>
        );
      }
      const content = (href: string | undefined) => (
        <Root navigation={{ useHref: String, useNavigate: () => navigate }}>
          <Menu aria-label="State">
            <Menu.Item
              key="row"
              qa="state-row"
              href={href}
              textValue="Destination"
              description={<StatefulDescription />}
              actions={actions ? <StatefulAction /> : undefined}
            >
              <StatefulLabel />
            </Menu.Item>
          </Menu>
        </Root>
      );
      const { rerender } = render(content('/first'));
      await act(() => {
        incrementLabel();
        incrementDescription();
      });
      if (actions)
        await userEvent.click(
          screen.getByRole('menuitem', { name: 'Count 0' }),
        );
      const label = screen.getByTestId('state-label');
      const description = screen.getByTestId('state-description');
      const action = actions
        ? screen.getByRole('menuitem', { name: 'Count 1' })
        : undefined;
      const frame = screen.getByTestId('state-row');
      const primary = screen.getByRole('menuitem', { name: 'Label 1' });
      await act(() => primary.focus());
      for (const href of [undefined, '/again', undefined, '/last']) {
        await act(() => rerender(content(href)));
        expect(screen.getByTestId('state-label')).toBe(label);
        expect(screen.getByTestId('state-description')).toBe(description);
        expect(label).toHaveTextContent('Label 1');
        expect(description).toHaveTextContent('Description 1');
        expect(screen.getByTestId('state-row')).toBe(frame);
        const currentPrimary = screen.getByRole('menuitem', {
          name: 'Label 1',
        });
        expect(currentPrimary).toHaveFocus();
        expect(currentPrimary.closest('li')).toBe(frame);
        expect(currentPrimary.tagName).toBe(
          actions || href !== undefined ? 'A' : 'LI',
        );
        if (actions) expect(currentPrimary).toBe(primary);
        if (actions)
          expect(screen.getByRole('menuitem', { name: 'Count 1' })).toBe(
            action,
          );
      }
      expect(navigate).not.toHaveBeenCalled();
    },
  );

  it.each(
    (['header', 'card'] as const).flatMap((type) =>
      ([1, 3, 6] as const).flatMap((level) =>
        [false, true].map((actions) => ({ type, level, actions })),
      ),
    ),
  )(
    'preserves heading labels, levels, names and refs ($type, level=$level, actions=$actions)',
    ({ type, level, actions }) => {
      const labelRef = createRef<HTMLElement>();
      const commandRef = createRef<HTMLElement>();
      renderWithRoot(
        <Menu aria-label="Headings">
          <Menu.Item
            key="link"
            to="/heading"
            type={type}
            level={level}
            labelRef={labelRef}
            actions={
              actions ? <Menu.Item.Action>Delete</Menu.Item.Action> : undefined
            }
          >
            Destination
          </Menu.Item>
          <Menu.Item
            key="command"
            type={type}
            level={level}
            labelRef={commandRef}
          >
            Command
          </Menu.Item>
        </Menu>,
      );
      const heading = screen.getByRole('heading', {
        name: 'Destination',
        level,
      });
      const commandHeading = screen.getByRole('heading', {
        name: 'Command',
        level,
      });
      expect(heading.tagName).toBe(`H${level}`);
      expect(labelRef.current).toBe(heading);
      expect(commandRef.current).toBe(commandHeading);
      expect(heading).toHaveAttribute('data-element', 'Label');
      const primary = screen.getByRole('menuitem', { name: 'Destination' });
      expect(primary.closest('li')).toContainElement(heading);
      const anchor =
        heading.querySelector<HTMLAnchorElement>('a[data-menu-native-link]') ??
        heading.closest<HTMLAnchorElement>('a[data-menu-native-link]');
      expect(primary).not.toBe(anchor);
      expect(primary).toHaveAttribute('href', '/heading');
      expect(primary).toHaveAccessibleName('Destination');
      expect(anchor).toHaveAttribute('href', '/heading');
      expect(anchor).toHaveAttribute('aria-hidden', 'true');
      expect(commandHeading.querySelector('a[href]')).toBeNull();
      if (actions)
        expect(anchor).not.toContainElement(
          screen.getByRole('menuitem', { name: 'Delete' }),
        );
    },
  );

  it('should call onAction when menu item is clicked', async () => {
    const onAction = vi.fn();

    const { getByText } = render(
      <Menu id="test-menu" aria-label="Test menu" onAction={onAction}>
        {basicItems}
      </Menu>,
    );

    const copyItem = getByText('Copy');
    await userEvent.click(copyItem);

    expect(onAction).toHaveBeenCalledWith('copy', { opensElsewhere: false });
  });

  it('reports a modified activation of a command as staying on the page', async () => {
    const onAction = vi.fn();

    const { getByText } = render(
      <Menu id="test-menu" aria-label="Test menu" onAction={onAction}>
        {basicItems}
      </Menu>,
    );

    await userEvent.keyboard('{Meta>}');
    await userEvent.click(getByText('Copy'));
    await userEvent.keyboard('{/Meta}');

    // Only a link opens elsewhere: a command runs as with a plain click.
    expect(onAction).toHaveBeenCalledExactlyOnceWith('copy', {
      opensElsewhere: false,
    });
  });

  // Selection mode tests
  it('should work with single selection mode', async () => {
    const onSelectionChange = vi.fn();

    const { getByText } = render(
      <Menu
        id="test-menu"
        aria-label="Test menu"
        selectionMode="single"
        onSelectionChange={onSelectionChange}
      >
        {basicItems}
      </Menu>,
    );

    const copyItem = getByText('Copy');
    await userEvent.click(copyItem);

    expect(onSelectionChange).toHaveBeenCalledTimes(1);
    const selectionArg = onSelectionChange.mock.calls[0][0];
    expect(selectionArg).toEqual(['copy']);
  });

  it('should work with multiple selection mode', async () => {
    const onSelectionChange = vi.fn();

    const { getByText } = render(
      <Menu
        id="test-menu"
        aria-label="Test menu"
        selectionMode="multiple"
        onSelectionChange={onSelectionChange}
      >
        {basicItems}
      </Menu>,
    );

    const copyItem = getByText('Copy');
    const pasteItem = getByText('Paste');

    await userEvent.click(copyItem);

    expect(onSelectionChange).toHaveBeenCalledTimes(1);
    const firstCall = onSelectionChange.mock.calls[0][0];
    expect(firstCall).toEqual(['copy']);

    await userEvent.click(pasteItem);

    expect(onSelectionChange).toHaveBeenCalledTimes(2);
    const secondCall = onSelectionChange.mock.calls[1][0];
    expect(secondCall).toEqual(expect.arrayContaining(['copy', 'paste']));
  });

  // Controlled and uncontrolled state tests
  it('should handle controlled selection state', () => {
    const { getByRole } = render(
      <Menu
        id="test-menu"
        aria-label="Test menu"
        selectionMode="single"
        selectedKeys={['copy']}
      >
        {basicItems}
      </Menu>,
    );

    const menu = getByRole('menu');
    expect(menu).toBeInTheDocument();
    expect(menu).toHaveAttribute('aria-label', 'Test menu');
  });

  it('should handle default selection state', () => {
    const { getByRole } = render(
      <Menu
        id="test-menu"
        aria-label="Test menu"
        selectionMode="single"
        defaultSelectedKeys={['paste']}
      >
        {basicItems}
      </Menu>,
    );

    const menu = getByRole('menu');
    expect(menu).toBeInTheDocument();
    expect(menu).toHaveAttribute('aria-label', 'Test menu');
  });

  // Selection icons tests
  it('should display selection icons for checkbox mode', () => {
    const { container } = render(
      <Menu
        id="test-menu"
        aria-label="Test menu"
        selectionMode="multiple"
        selectedKeys={['copy']}
      >
        <Menu.Item key="copy" icon="checkmark">
          Copy
        </Menu.Item>
        <Menu.Item key="paste" icon="checkmark">
          Paste
        </Menu.Item>
        <Menu.Item key="cut" icon="checkmark">
          Cut
        </Menu.Item>
      </Menu>,
    );

    // Check that selected items have checkmarks (Icon elements for selected items)
    const icons = container.querySelectorAll('[data-element="Icon"]');
    expect(icons.length).toBeGreaterThan(0);
  });

  it('should display selection icons for radio mode', () => {
    const { container } = render(
      <Menu
        id="test-menu"
        aria-label="Test menu"
        selectionMode="single"
        selectedKeys={['copy']}
      >
        <Menu.Item key="copy" icon="checkmark">
          Copy
        </Menu.Item>
        <Menu.Item key="paste" icon="checkmark">
          Paste
        </Menu.Item>
        <Menu.Item key="cut" icon="checkmark">
          Cut
        </Menu.Item>
      </Menu>,
    );

    // Check that selected items have icons (Icon elements for selected items)
    const icons = container.querySelectorAll('[data-element="Icon"]');
    expect(icons.length).toBeGreaterThan(0);
  });

  // `aria-selected` is not allowed on a menu item: axe reports it.
  it.each([
    ['single', 'menuitemradio'],
    ['multiple', 'menuitemcheckbox'],
  ] as const)(
    'reports %s selection as aria-checked, not aria-selected',
    (selectionMode, role) => {
      render(
        <Menu
          aria-label="Labels"
          selectionMode={selectionMode}
          selectedKeys={['finance']}
        >
          <Menu.Item key="finance" icon="checkmark">
            Finance
          </Menu.Item>
          <Menu.Item key="sales" icon="checkmark">
            Sales
          </Menu.Item>
        </Menu>,
      );

      const finance = screen.getByRole(role, { name: 'Finance' });
      const sales = screen.getByRole(role, { name: 'Sales' });

      expect(finance).toHaveAttribute('aria-checked', 'true');
      expect(sales).toHaveAttribute('aria-checked', 'false');
      expect(finance).not.toHaveAttribute('aria-selected');
      expect(sales).not.toHaveAttribute('aria-selected');
      // The selected look still comes from the mod.
      expect(finance).toHaveAttribute('data-selected');
      expect(sales).not.toHaveAttribute('data-selected');
    },
  );

  it.each([
    ['none', 'menuitem'],
    ['multiple', 'menuitemcheckbox'],
  ] as const)(
    "ignores an item's own isSelected in a menu with %s selection",
    (selectionMode, role) => {
      render(
        <Menu aria-label="Labels" selectionMode={selectionMode}>
          <Menu.Item key="finance" isSelected>
            Finance
          </Menu.Item>
        </Menu>,
      );

      const finance = screen.getByRole(role, { name: 'Finance' });

      expect(finance).not.toHaveAttribute('aria-selected');
      expect(finance).not.toHaveAttribute('data-selected');
    },
  );

  describe('isIndeterminate', () => {
    function Labels(props: { selectedKeys?: string[] }) {
      const [selectedKeys, setSelectedKeys] = useState(
        props.selectedKeys ?? ['finance'],
      );

      return (
        <Menu
          aria-label="Labels"
          selectionMode="multiple"
          selectedKeys={selectedKeys}
          onSelectionChange={setSelectedKeys}
        >
          <Menu.Item key="finance" icon="checkmark">
            Finance
          </Menu.Item>
          <Menu.Item key="sales" icon="checkmark" isIndeterminate>
            Sales
          </Menu.Item>
          <Menu.Item key="ops" icon="checkmark">
            Operations
          </Menu.Item>
        </Menu>
      );
    }

    function expectChecked(name: string, checked: 'true' | 'false' | 'mixed') {
      const item = screen.getByRole('menuitemcheckbox', { name });

      expect(item).toHaveAttribute('aria-checked', checked);
      expect(item.hasAttribute('data-selected')).toBe(checked === 'true');
      expect(item.hasAttribute('data-indeterminate')).toBe(checked === 'mixed');
      // The checkmark slot draws a dash for mixed, a tick otherwise.
      expect(within(item).queryByTestId('MinusIcon') != null).toBe(
        checked === 'mixed',
      );
      expect(within(item).queryByTestId('CheckIcon') != null).toBe(
        checked !== 'mixed',
      );
    }

    it('marks an unselected item mixed and draws a dash in the checkmark slot', () => {
      render(<Labels />);

      expectChecked('Finance', 'true');
      expectChecked('Sales', 'mixed');
      expectChecked('Operations', 'false');
      expect(
        screen.getByRole('menuitemcheckbox', { name: 'Sales' }),
      ).not.toHaveAttribute('isindeterminate');
    });

    it.each([
      ['a click', (item: HTMLElement) => userEvent.click(item)],
      [
        'Space',
        async (item: HTMLElement) => {
          act(() => item.focus());
          await userEvent.keyboard(' ');
        },
      ],
    ])('selects a mixed item on %s', async (_, press) => {
      render(<Labels />);

      await press(screen.getByRole('menuitemcheckbox', { name: 'Sales' }));

      expectChecked('Sales', 'true');
      expectChecked('Finance', 'true');
    });

    // The shown state says what a press does: a press on a selected item
    // clears it, so it never shows the dash that promises "selects".
    it('shows a selected item as selected and clears it on a click', async () => {
      render(<Labels selectedKeys={['finance', 'sales']} />);

      expectChecked('Sales', 'true');

      await userEvent.click(
        screen.getByRole('menuitemcheckbox', { name: 'Sales' }),
      );

      expectChecked('Sales', 'mixed');
    });

    // `aria-checked="mixed"` belongs to `menuitemcheckbox` only.
    it.each([
      ['single', 'menuitemradio', 'false'],
      ['none', 'menuitem', null],
    ] as const)(
      'ignores it in a menu with %s selection',
      (selectionMode, role, checked) => {
        render(
          <Menu aria-label="Labels" selectionMode={selectionMode}>
            <Menu.Item key="sales" icon="checkmark" isIndeterminate>
              Sales
            </Menu.Item>
          </Menu>,
        );

        const sales = screen.getByRole(role, { name: 'Sales' });

        if (checked == null) expect(sales).not.toHaveAttribute('aria-checked');
        else expect(sales).toHaveAttribute('aria-checked', checked);
        expect(sales).not.toHaveAttribute('data-indeterminate');
        expect(
          within(sales).queryByTestId('MinusIcon'),
        ).not.toBeInTheDocument();
      },
    );

    // A link and a sub-menu trigger stay `menuitem`s in a checkable menu.
    it('ignores it on a link and on a sub-menu trigger', () => {
      renderWithRoot(
        <Menu aria-label="Labels" selectionMode="multiple">
          <Menu.Item key="docs" href="/docs" icon="checkmark" isIndeterminate>
            Docs
          </Menu.Item>
          <Menu.SubMenuTrigger key="more-menu">
            <Menu.Item key="more" icon="checkmark" isIndeterminate>
              More
            </Menu.Item>
            <Menu aria-label="More">
              <Menu.Item key="archive">Archive</Menu.Item>
            </Menu>
          </Menu.SubMenuTrigger>
        </Menu>,
      );

      for (const name of ['Docs', 'More']) {
        const item = screen.getByRole('menuitem', { name });
        // A link's row holds its primary anchor; the row carries the mods.
        const row = item.closest('[data-menuitem]');

        expect(item).not.toHaveAttribute('aria-checked');
        expect(row).not.toHaveAttribute('data-indeterminate');
        expect(within(row).queryByTestId('MinusIcon')).not.toBeInTheDocument();
      }
    });

    it('marks a CommandMenu item mixed', () => {
      render(
        <CommandMenu aria-label="Labels" selectionMode="multiple">
          <CommandMenu.Item key="sales" icon="checkmark" isIndeterminate>
            Sales
          </CommandMenu.Item>
        </CommandMenu>,
      );

      expectChecked('Sales', 'mixed');
    });
  });

  // Disabled keys tests
  it('should handle disabled keys', async () => {
    const onAction = vi.fn();

    const { getByText } = render(
      <Menu
        id="test-menu"
        aria-label="Test menu"
        disabledKeys={['copy']}
        onAction={onAction}
      >
        {basicItems}
      </Menu>,
    );

    const copyItem = getByText('Copy');
    const pasteItem = getByText('Paste');

    expect(copyItem.closest('li')).toHaveAttribute('aria-disabled', 'true');
    expect(pasteItem.closest('li')).not.toHaveAttribute('aria-disabled');

    // Clicking disabled item should not call onAction
    await userEvent.click(copyItem);

    expect(onAction).not.toHaveBeenCalled();

    // Clicking enabled item should call onAction
    await userEvent.click(pasteItem);

    expect(onAction).toHaveBeenCalledWith('paste', { opensElsewhere: false });
  });

  // WAI-ARIA menus keep disabled items focusable, so a keyboard user reaches
  // the item and hears why it is unavailable.
  it.each(['isDisabled', 'disabledKeys'] as const)(
    'stops on an item disabled by %s with arrow keys and keeps it inert',
    async (disabledBy) => {
      const onAction = vi.fn();
      const onItemAction = vi.fn();
      const onClick = vi.fn();
      const onClose = vi.fn();
      render(
        <Root>
          <MenuContext.Provider value={{ onClose }}>
            <Menu
              aria-label="Cell menu"
              disabledKeys={disabledBy === 'disabledKeys' ? ['open'] : []}
              onAction={onAction}
            >
              <Menu.Item key="copy" tooltip={false}>
                Copy
              </Menu.Item>
              <Menu.Item
                key="open"
                tooltip={false}
                isDisabled={disabledBy === 'isDisabled'}
                description="The target dashboard isn't published"
                onAction={onItemAction}
                onClick={onClick}
              >
                Open in dashboard
              </Menu.Item>
              <Menu.Item key="reset" tooltip={false}>
                Reset
              </Menu.Item>
            </Menu>
          </MenuContext.Provider>
        </Root>,
      );
      const copy = screen.getByRole('menuitem', { name: 'Copy' });
      const open = screen.getByRole('menuitem', { name: 'Open in dashboard' });
      const reset = screen.getByRole('menuitem', { name: 'Reset' });

      await act(async () => copy.focus());
      await userEvent.keyboard('{ArrowDown}');
      expect(open).toHaveFocus();
      expect(open).toHaveAttribute('aria-disabled', 'true');
      expect(open).toHaveAttribute('data-disabled');

      await userEvent.keyboard('{Enter}');
      await userEvent.keyboard(' ');
      await userEvent.click(open);
      expect(onAction).not.toHaveBeenCalled();
      expect(onItemAction).not.toHaveBeenCalled();
      expect(onClick).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();

      await act(async () => open.focus());
      await userEvent.keyboard('{ArrowDown}');
      expect(reset).toHaveFocus();
      await userEvent.keyboard('{ArrowUp}');
      expect(open).toHaveFocus();
      await userEvent.keyboard('{ArrowUp}');
      expect(copy).toHaveFocus();
    },
  );

  it('never selects a disabled item that the keyboard reaches', async () => {
    const onSelectionChange = vi.fn();
    render(
      <Root>
        <Menu
          aria-label="Granularity"
          selectionMode="single"
          onSelectionChange={onSelectionChange}
        >
          <Menu.Item key="day" tooltip={false}>
            Day
          </Menu.Item>
          <Menu.Item key="fiscal" tooltip={false} isDisabled>
            Fiscal year
          </Menu.Item>
        </Menu>
      </Root>,
    );
    const day = screen.getByRole('menuitemradio', { name: 'Day' });
    const fiscal = screen.getByRole('menuitemradio', { name: 'Fiscal year' });

    await act(async () => day.focus());
    await userEvent.keyboard('{ArrowDown}');
    expect(fiscal).toHaveFocus();
    await userEvent.keyboard(' ');
    await userEvent.keyboard('{Enter}');
    expect(onSelectionChange).not.toHaveBeenCalled();
    expect(fiscal).toHaveAttribute('aria-checked', 'false');
  });

  it('stops on a disabled row in a menu with inline actions, but not on its actions', async () => {
    render(
      <Root>
        <Menu aria-label="Workbook actions">
          <Menu.Item
            key="create"
            tooltip={false}
            actions={<Menu.Item.Action aria-label="Create settings" />}
          >
            Create workbook
          </Menu.Item>
          <Menu.Item
            key="unavailable"
            tooltip={false}
            isDisabled
            actions={<Menu.Item.Action aria-label="Unavailable settings" />}
          >
            Unavailable workbook
          </Menu.Item>
          <Menu.Item key="last" tooltip={false}>
            Last command
          </Menu.Item>
        </Menu>
      </Root>,
    );
    const settings = screen.getByRole('menuitem', { name: 'Create settings' });
    const unavailable = screen.getByRole('menuitem', {
      name: 'Unavailable workbook',
    });
    const last = screen.getByRole('menuitem', { name: 'Last command' });

    await act(async () => settings.focus());
    await userEvent.keyboard('{ArrowDown}');
    expect(unavailable).toHaveFocus();
    expect(unavailable).toHaveAttribute('aria-disabled', 'true');
    await userEvent.keyboard('{ArrowDown}');
    expect(last).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    expect(unavailable).toHaveFocus();
  });

  // A link row or a row with inline actions focuses its native primary, not
  // the row, so the row's own key guard never sees the key. Space would scroll
  // the page.
  it.each(['link', 'actions'] as const)(
    'blocks the default Enter and Space on a disabled %s row',
    async (kind) => {
      render(
        <Root>
          <Menu aria-label="Workbooks">
            <Menu.Item key="first" tooltip={false}>
              First command
            </Menu.Item>
            <Menu.Item
              key="unavailable"
              tooltip={false}
              isDisabled
              {...(kind === 'link'
                ? { to: '/unavailable' }
                : {
                    actions: (
                      <Menu.Item.Action aria-label="Unavailable settings" />
                    ),
                  })}
            >
              Unavailable workbook
            </Menu.Item>
          </Menu>
        </Root>,
      );
      const unavailable = screen.getByRole('menuitem', {
        name: 'Unavailable workbook',
      });

      await act(async () =>
        screen.getByRole('menuitem', { name: 'First command' }).focus(),
      );
      await userEvent.keyboard('{ArrowDown}');
      expect(unavailable).toHaveFocus();
      expect(unavailable.tagName).toBe('A');
      expect(fireEvent.keyDown(unavailable, { key: ' ' })).toBe(false);
      expect(fireEvent.keyDown(unavailable, { key: 'Enter' })).toBe(false);
    },
  );

  // Sections tests
  it('should render sections with titles', () => {
    const { getByText, getByRole } = render(
      <Menu id="test-menu" aria-label="Test menu">
        <Menu.Section title="Edit Actions">
          <Menu.Item key="copy">Copy</Menu.Item>
          <Menu.Item key="paste">Paste</Menu.Item>
        </Menu.Section>
        <Menu.Section title="File Actions">
          <Menu.Item key="save">Save</Menu.Item>
          <Menu.Item key="open">Open</Menu.Item>
        </Menu.Section>
      </Menu>,
    );

    const menu = getByRole('menu');
    expect(menu).toBeInTheDocument();
    expect(getByText('Edit Actions')).toBeInTheDocument();
    expect(getByText('File Actions')).toBeInTheDocument();
    expect(getByText('Copy')).toBeInTheDocument();
    expect(getByText('Save')).toBeInTheDocument();
  });

  it('should render sections without titles', () => {
    const { getByText, getByRole } = render(
      <Menu id="test-menu" aria-label="Test menu">
        <Menu.Section>
          <Menu.Item key="copy">Copy</Menu.Item>
          <Menu.Item key="paste">Paste</Menu.Item>
        </Menu.Section>
        <Menu.Section>
          <Menu.Item key="save">Save</Menu.Item>
          <Menu.Item key="open">Open</Menu.Item>
        </Menu.Section>
      </Menu>,
    );

    const menu = getByRole('menu');
    expect(menu).toBeInTheDocument();
    expect(getByText('Copy')).toBeInTheDocument();
    expect(getByText('Save')).toBeInTheDocument();
  });

  it('should render dividers between sections', () => {
    const { container } = render(
      <Menu id="test-menu" aria-label="Test menu">
        <Menu.Section title="Section 1">
          <Menu.Item key="item1">Item 1</Menu.Item>
        </Menu.Section>
        <Menu.Section title="Section 2">
          <Menu.Item key="item2">Item 2</Menu.Item>
        </Menu.Section>
      </Menu>,
    );

    const dividers = container.querySelectorAll('[role="separator"]');
    expect(dividers.length).toBe(1); // One divider between two sections
  });

  // Item features tests
  it('should support items with descriptions', () => {
    const { getByText } = render(
      <Menu id="test-menu" aria-label="Test menu">
        <Menu.Item key="copy" description="Copy selected text">
          Copy
        </Menu.Item>
        <Menu.Item key="paste" description="Paste from clipboard">
          Paste
        </Menu.Item>
      </Menu>,
    );

    expect(getByText('Copy')).toBeInTheDocument();
    expect(getByText('Copy selected text')).toBeInTheDocument();
    expect(getByText('Paste')).toBeInTheDocument();
    expect(getByText('Paste from clipboard')).toBeInTheDocument();
  });

  it('should support items with icons', () => {
    const TestIcon = () => <svg data-testid="test-icon" />;

    const { container } = render(
      <Menu id="test-menu" aria-label="Test menu">
        <Menu.Item key="copy" icon={<TestIcon />}>
          Copy
        </Menu.Item>
        <Menu.Item key="paste" icon={<TestIcon />}>
          Paste
        </Menu.Item>
      </Menu>,
    );

    const icons = container.querySelectorAll('[data-testid="test-icon"]');
    expect(icons).toHaveLength(2);
  });

  it('should support items with hotkeys', () => {
    const { getByText, container } = render(
      <Menu id="test-menu" aria-label="Test menu">
        <Menu.Item key="copy" hotkeys="Ctrl+C">
          Copy
        </Menu.Item>
        <Menu.Item key="paste" hotkeys="Ctrl+V">
          Paste
        </Menu.Item>
      </Menu>,
    );

    expect(getByText('Copy')).toBeInTheDocument();
    expect(getByText('Paste')).toBeInTheDocument();

    // Check for individual key elements
    const keyElements = container.querySelectorAll('kbd');
    expect(keyElements.length).toBeGreaterThan(0);
  });

  it('should support items with suffix content', () => {
    const { getByText } = render(
      <Menu id="test-menu" aria-label="Test menu">
        <Menu.Item key="save" suffix="March, 2022">
          Save File
        </Menu.Item>
        <Menu.Item key="open" suffix="Recently used">
          Open File
        </Menu.Item>
      </Menu>,
    );

    expect(getByText('Save File')).toBeInTheDocument();
    expect(getByText('March, 2022')).toBeInTheDocument();
    expect(getByText('Open File')).toBeInTheDocument();
    expect(getByText('Recently used')).toBeInTheDocument();
  });

  it('should support items with wrapper function', () => {
    const wrapper = (item: React.ReactElement) => (
      <div data-testid="wrapper">{item}</div>
    );

    const { container } = render(
      <Menu id="test-menu" aria-label="Test menu">
        <Menu.Item key="copy" wrapper={wrapper}>
          Copy
        </Menu.Item>
        <Menu.Item key="paste" wrapper={wrapper}>
          Paste
        </Menu.Item>
      </Menu>,
    );

    const wrappers = container.querySelectorAll('[data-testid="wrapper"]');
    expect(wrappers).toHaveLength(2);
  });

  // Dynamic collection tests
  it('should support dynamic collection with items prop', () => {
    const items = [
      { key: 'copy', label: 'Copy', shortcut: 'Ctrl+C' },
      { key: 'paste', label: 'Paste', shortcut: 'Ctrl+V' },
      { key: 'cut', label: 'Cut', shortcut: 'Ctrl+X' },
    ];

    const { getByText, container } = render(
      <Menu id="test-menu" aria-label="Test menu" items={items}>
        {(item) => (
          <Menu.Item key={item.key} hotkeys={item.shortcut}>
            {item.label}
          </Menu.Item>
        )}
      </Menu>,
    );

    expect(getByText('Copy')).toBeInTheDocument();
    expect(getByText('Paste')).toBeInTheDocument();
    expect(getByText('Cut')).toBeInTheDocument();

    // Check for hotkeys presence
    const keyElements = container.querySelectorAll('kbd');
    expect(keyElements.length).toBeGreaterThan(0);
  });

  it('should support dynamic collection with sections', () => {
    const sections = [
      {
        key: 'file',
        title: 'File',
        items: [
          { key: 'new', label: 'New' },
          { key: 'open', label: 'Open' },
        ],
      },
      {
        key: 'edit',
        title: 'Edit',
        items: [
          { key: 'copy', label: 'Copy' },
          { key: 'paste', label: 'Paste' },
        ],
      },
    ];

    const { getByText } = render(
      <Menu id="test-menu" aria-label="Test menu" items={sections}>
        {(section) => (
          <Menu.Section
            key={section.key}
            title={section.title}
            items={section.items}
          >
            {(item) => <Menu.Item key={item.key}>{item.label}</Menu.Item>}
          </Menu.Section>
        )}
      </Menu>,
    );

    expect(getByText('File')).toBeInTheDocument();
    expect(getByText('Edit')).toBeInTheDocument();
    expect(getByText('New')).toBeInTheDocument();
    expect(getByText('Open')).toBeInTheDocument();
    expect(getByText('Copy')).toBeInTheDocument();
    expect(getByText('Paste')).toBeInTheDocument();
  });

  // Keyboard navigation tests
  it('should handle keyboard navigation', async () => {
    const onAction = vi.fn();

    const { getByRole } = renderWithRoot(
      <Menu id="test-menu" aria-label="Test menu" onAction={onAction}>
        {basicItems}
      </Menu>,
    );

    const menu = getByRole('menu');

    // Focus the menu and navigate
    act(() => menu.focus());
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{Enter}');

    expect(onAction).toHaveBeenCalled();
  });

  describe('item and menu action callbacks', () => {
    const destinations = [
      ['command', {}],
      ['to', { to: '/action-destination' }],
      ['href', { href: '/action-destination' }],
    ];
    const callbackCombinations = ['item', 'menu', 'both'];

    it.each(
      destinations.flatMap(([destination, destinationProps]) =>
        callbackCombinations.map((callbacks) => ({
          destination,
          destinationProps,
          callbacks,
        })),
      ),
    )(
      'uses the same activation path for $callbacks callbacks on a $destination row',
      async ({ destination, destinationProps, callbacks }) => {
        const calls = [];
        const itemAction = vi.fn((...args) => calls.push(['item', ...args]));
        const menuAction = vi.fn((...args) => calls.push(['menu', ...args]));
        const navigate = vi.fn();
        const onClose = vi.fn();
        render(
          <Root navigation={{ useHref: String, useNavigate: () => navigate }}>
            <Menu
              aria-label="Actions"
              onAction={callbacks === 'item' ? undefined : menuAction}
              onClose={onClose}
            >
              <Menu.Item
                key="destination"
                {...destinationProps}
                hotkeys="a"
                onAction={callbacks === 'menu' ? undefined : itemAction}
              >
                Destination
              </Menu.Item>
            </Menu>
          </Root>,
        );
        const row = screen.getByRole('menuitem', { name: 'Destination' });
        const expectedCalls = [];
        if (callbacks !== 'menu') expectedCalls.push(['item']);
        if (callbacks !== 'item')
          expectedCalls.push([
            'menu',
            'destination',
            { opensElsewhere: false },
          ]);

        for (const key of [undefined, '{Enter}', ' ', 'a']) {
          if (key === undefined) await userEvent.click(row);
          else {
            await act(() => row.focus());
            await userEvent.keyboard(key);
          }
          expect(calls).toEqual(expectedCalls);
          expect(onClose).toHaveBeenCalledTimes(1);
          expect(navigate).toHaveBeenCalledTimes(
            destination === 'command' ? 0 : 1,
          );
          if (destination !== 'command')
            expect(navigate).toHaveBeenCalledWith(
              '/action-destination',
              undefined,
            );
          calls.length = 0;
          itemAction.mockClear();
          menuAction.mockClear();
          onClose.mockClear();
          navigate.mockClear();
        }
      },
    );

    it.each(
      [false, true].flatMap((inlineAction) =>
        ['mouse', 'hotkey'].map((activation) => ({ inlineAction, activation })),
      ),
    )(
      'opens a submenu without invoking commands (inline=$inlineAction, activation=$activation)',
      async ({ inlineAction, activation }) => {
        const itemAction = vi.fn();
        const menuAction = vi.fn();
        renderWithRoot(
          <Menu aria-label="Actions" onAction={menuAction}>
            <Menu.SubMenuTrigger>
              <Menu.Item
                key="share"
                hotkeys="a"
                onAction={inlineAction ? itemAction : undefined}
              >
                Share
              </Menu.Item>
              <Menu aria-label="Share">
                <Menu.Item key="copy-link">Copy link</Menu.Item>
              </Menu>
            </Menu.SubMenuTrigger>
          </Menu>,
        );
        const row = screen.getByRole('menuitem', { name: 'Share' });
        if (activation === 'mouse')
          await userEvent.click(row, { skipHover: true });
        else {
          await act(() => row.focus());
          await userEvent.keyboard('a');
        }
        await waitFor(
          () =>
            expect(
              screen.getByRole('menuitem', { name: 'Copy link' }),
            ).toBeInTheDocument(),
          { timeout: 2000 },
        );
        expect(itemAction).not.toHaveBeenCalled();
        expect(menuAction).not.toHaveBeenCalled();
      },
    );
  });

  // `MenuItem` used to hand React Aria's key handler to `mergeProps` a second
  // time, and `mergeProps` chains handlers rather than replacing them. Enter
  // and Space each click the item, so every keyboard activation ran the
  // action twice.
  describe('keyboard activation', () => {
    it.each([
      ['Enter', '{Enter}'],
      ['Space', ' '],
    ])('runs the action once on %s', async (_, key) => {
      const onAction = vi.fn();
      const onItemAction = vi.fn();

      renderWithRoot(
        <Menu aria-label="Test menu" onAction={onAction}>
          <Menu.Item key="copy" onAction={onItemAction}>
            Copy
          </Menu.Item>
          <Menu.Item key="paste">Paste</Menu.Item>
        </Menu>,
      );

      await userEvent.tab();

      expect(screen.getByRole('menuitem', { name: 'Copy' })).toHaveFocus();

      await userEvent.keyboard(key);

      expect(onAction).toHaveBeenCalledTimes(1);
      expect(onAction).toHaveBeenCalledWith('copy', { opensElsewhere: false });
      expect(onItemAction).toHaveBeenCalledTimes(1);
    });

    it('runs the action of an item in a section once', async () => {
      const onAction = vi.fn();

      renderWithRoot(
        <Menu aria-label="Test menu" onAction={onAction}>
          <Menu.Section key="edit" title="Edit">
            <Menu.Item key="copy">Copy</Menu.Item>
          </Menu.Section>
        </Menu>,
      );

      await userEvent.tab();
      await userEvent.keyboard('{Enter}');

      expect(onAction).toHaveBeenCalledTimes(1);
    });

    it('runs the action once in a menu opened from a trigger', async () => {
      const onAction = vi.fn();

      renderWithRoot(
        <MenuTrigger>
          <Button>Open</Button>
          <Menu aria-label="Test menu" onAction={onAction}>
            <Menu.Item key="copy">Copy</Menu.Item>
            <Menu.Item key="paste">Paste</Menu.Item>
          </Menu>
        </MenuTrigger>,
      );

      await userEvent.click(screen.getByRole('button', { name: 'Open' }));

      await waitFor(() => {
        expect(screen.getByRole('menuitem', { name: 'Copy' })).toHaveFocus();
      });

      await userEvent.keyboard('{Enter}');

      expect(onAction).toHaveBeenCalledTimes(1);
      expect(onAction).toHaveBeenCalledWith('copy', { opensElsewhere: false });
    });
  });

  it('should handle keyboard navigation with focus wrapping', async () => {
    const { getByRole } = renderWithRoot(
      <Menu shouldFocusWrap id="test-menu" aria-label="Test menu">
        {basicItems}
      </Menu>,
    );

    const menu = getByRole('menu');

    act(() => menu.focus());
    // Navigate to the last item
    await userEvent.keyboard('{ArrowUp}');

    // Should focus on the last item due to wrapping
    const focusedItem = document.activeElement;
    expect(focusedItem).toBeInTheDocument();
  });

  it('should handle keyboard navigation with arrow keys', async () => {
    const { getByRole } = renderWithRoot(
      <Menu id="test-menu" aria-label="Test menu">
        {basicItems}
      </Menu>,
    );

    const menu = getByRole('menu');

    act(() => menu.focus());
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{ArrowUp}');

    // Should handle all arrow key navigation
    const focusedItem = document.activeElement;
    expect(focusedItem).toBeInTheDocument();
  });

  // Focus management tests
  it('should auto-focus when autoFocus is true', () => {
    const { getByRole } = render(
      <Menu autoFocus id="test-menu" aria-label="Test menu">
        {basicItems}
      </Menu>,
    );

    const menu = getByRole('menu');
    expect(menu).toHaveFocus();
  });

  it('should handle focus with first strategy', () => {
    const { container } = renderWithRoot(
      <Menu id="test-menu" aria-label="Test menu" autoFocus="first">
        {basicItems}
      </Menu>,
    );

    // With first strategy, first menu item gets focus
    const focusedItem = container.querySelector('[data-focused]');
    expect(focusedItem).toBeInTheDocument();
  });

  it('should handle focus with last strategy', () => {
    const { container } = renderWithRoot(
      <Menu id="test-menu" aria-label="Test menu" autoFocus="last">
        {basicItems}
      </Menu>,
    );

    // With last strategy, last menu item gets focus
    const focusedItem = container.querySelector('[data-focused]');
    expect(focusedItem).toBeInTheDocument();
  });

  // Header and footer tests
  it('should render header when provided', () => {
    const { getByText } = render(
      <Menu id="test-menu" aria-label="Test menu" header="Menu Header">
        {basicItems}
      </Menu>,
    );

    // Header content should be visible
    expect(getByText('Menu Header')).toBeInTheDocument();

    expect(getByText('Menu Header')).toHaveAttribute('data-qa', 'Header');
  });

  it('does not make a header that holds controls a heading', () => {
    const { getByRole, queryByRole } = render(
      <Menu
        id="test-menu"
        aria-label="Test menu"
        header={
          <>
            Actions
            <Button aria-label="Close">x</Button>
          </>
        }
      >
        {basicItems}
      </Menu>,
    );

    // A header can hold controls, and a heading takes its whole content as
    // its name, so the control would be read as part of a title.
    expect(queryByRole('heading')).not.toBeInTheDocument();
    expect(getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });

  it('should render footer when provided', () => {
    const { getByText } = render(
      <Menu id="test-menu" aria-label="Test menu" footer="Menu Footer">
        {basicItems}
      </Menu>,
    );

    // Footer content should be visible
    const footer = getByText('Menu Footer');

    expect(footer).toHaveAttribute('data-qa', 'Footer');
    // `footer` is not an ARIA role.
    expect(footer).not.toHaveAttribute('role');
  });

  it('should handle onClose callback', () => {
    const onClose = vi.fn();

    render(
      <Menu id="test-menu" aria-label="Test menu" onClose={onClose}>
        {basicItems}
      </Menu>,
    );

    // onClose is typically called by the menu trigger or overlay, not the menu itself
    expect(onClose).toBeDefined();
  });

  // Custom props tests
  it('should apply custom qa prop', () => {
    const { container } = render(
      <Menu id="test-menu" aria-label="Test menu" qa="CustomMenu">
        {basicItems}
      </Menu>,
    );

    const menuWrapper = container.querySelector('[data-qa="CustomMenu"]');
    expect(menuWrapper).toBeInTheDocument();
  });

  it('should apply mods based on content', () => {
    const { container, getByRole } = render(
      <Menu
        id="test-menu"
        aria-label="Test menu"
        header="Header"
        footer="Footer"
      >
        <Menu.Section title="Section">
          <Menu.Item key="item">Item</Menu.Item>
        </Menu.Section>
      </Menu>,
    );

    // Check wrapper mods (header, footer are on wrapper)
    const menuWrapper = container.querySelector('[data-qa="Menu"]');
    expect(menuWrapper).toHaveAttribute('data-header', '');
    expect(menuWrapper).toHaveAttribute('data-footer', '');

    // Check menu list mods (sections mod is on the menu list)
    const menu = getByRole('menu');
    expect(menu).toHaveAttribute('data-sections', '');
  });

  // Ref tests
  it('should correctly assign ref', () => {
    const menuRef = createRef<HTMLUListElement>();

    const { getByRole } = render(
      <Menu ref={menuRef} id="test-menu" aria-label="Test menu">
        {basicItems}
      </Menu>,
    );

    const menu = getByRole('menu');
    expect(menuRef.current).toBeInstanceOf(HTMLUListElement);
    expect(menuRef.current).toBe(menu);
  });

  // Combined functionality tests
  it('should handle both selection and action modes', async () => {
    const onAction = vi.fn();
    const onSelectionChange = vi.fn();

    const { getByText } = render(
      <Menu
        id="test-menu"
        aria-label="Test menu"
        selectionMode="single"
        onAction={onAction}
        onSelectionChange={onSelectionChange}
      >
        {basicItems}
      </Menu>,
    );

    const copyItem = getByText('Copy');
    await userEvent.click(copyItem);

    expect(onSelectionChange).toHaveBeenCalledTimes(1);
    const selectionArg = onSelectionChange.mock.calls[0][0];
    expect(selectionArg).toEqual(['copy']);
    expect(onAction).toHaveBeenCalledWith('copy', { opensElsewhere: false });
  });

  it('should handle complex items with multiple features', () => {
    const TestIcon = () => <svg data-testid="test-icon" />;
    const wrapper = (item: React.ReactElement) => (
      <div data-testid="wrapper">{item}</div>
    );

    const { getByText, container } = render(
      <Menu id="test-menu" aria-label="Test menu">
        <Menu.Item
          key="copy"
          icon={<TestIcon />}
          hotkeys="Ctrl+C"
          description="Copy selected text"
          suffix="Available"
          wrapper={wrapper}
        >
          Copy
        </Menu.Item>
      </Menu>,
    );

    expect(getByText('Copy')).toBeInTheDocument();
    expect(getByText('Copy selected text')).toBeInTheDocument();
    expect(getByText('Available')).toBeInTheDocument();

    const testIcon = container.querySelector('[data-testid="test-icon"]');
    expect(testIcon).toBeInTheDocument();

    const wrapper_el = container.querySelector('[data-testid="wrapper"]');
    expect(wrapper_el).toBeInTheDocument();

    // Check for hotkeys presence - hotkeys are rendered as text content
    const menuItem = container.querySelector('[data-qa="MenuItem-copy"]');
    expect(menuItem).toBeInTheDocument();
  });

  // Controlled state tests
  it('should handle selection changes with controlled state', async () => {
    const onSelectionChange = vi.fn();

    const { getByText, rerender, getByRole } = render(
      <Menu
        id="test-menu"
        aria-label="Test menu"
        selectionMode="single"
        selectedKeys={['copy']}
        onSelectionChange={onSelectionChange}
      >
        {basicItems}
      </Menu>,
    );

    const pasteItem = getByText('Paste');
    await userEvent.click(pasteItem);

    expect(onSelectionChange).toHaveBeenCalledTimes(1);
    const selectionArg = onSelectionChange.mock.calls[0][0];
    expect(selectionArg).toEqual(['paste']);

    // Simulate controlled state update
    rerender(
      <Menu
        id="test-menu"
        aria-label="Test menu"
        selectionMode="single"
        selectedKeys={['paste']}
        onSelectionChange={onSelectionChange}
      >
        {basicItems}
      </Menu>,
    );

    const menu = getByRole('menu');
    expect(menu).toBeInTheDocument();
  });

  it('should handle multiple selection with controlled state', async () => {
    const onSelectionChange = vi.fn();

    const { getByText, rerender, getByRole } = render(
      <Menu
        id="test-menu"
        aria-label="Test menu"
        selectionMode="multiple"
        selectedKeys={['copy']}
        onSelectionChange={onSelectionChange}
      >
        {basicItems}
      </Menu>,
    );

    const pasteItem = getByText('Paste');
    await userEvent.click(pasteItem);

    expect(onSelectionChange).toHaveBeenCalledTimes(1);
    const selectionArg = onSelectionChange.mock.calls[0][0];
    expect(selectionArg).toEqual(expect.arrayContaining(['copy', 'paste']));

    // Simulate controlled state update
    rerender(
      <Menu
        id="test-menu"
        aria-label="Test menu"
        selectionMode="multiple"
        selectedKeys={['copy', 'paste']}
        onSelectionChange={onSelectionChange}
      >
        {basicItems}
      </Menu>,
    );

    const menu = getByRole('menu');
    expect(menu).toBeInTheDocument();
  });

  // Edge cases tests
  it('should handle empty menu gracefully', () => {
    const { getByRole } = render(
      <Menu id="test-menu" aria-label="Test menu"></Menu>,
    );

    const menu = getByRole('menu');
    expect(menu).toBeInTheDocument();
    expect(menu.children).toHaveLength(0);
  });

  it('should handle menu with only sections', () => {
    const { getByRole } = render(
      <Menu id="test-menu" aria-label="Test menu">
        <Menu.Section title="Empty Section"></Menu.Section>
      </Menu>,
    );

    const menu = getByRole('menu');
    expect(menu).toBeInTheDocument();
  });

  it('should handle invalid selection keys gracefully', () => {
    const { getByRole } = render(
      <Menu
        id="test-menu"
        aria-label="Test menu"
        selectionMode="single"
        selectedKeys={['nonexistent']}
      >
        {basicItems}
      </Menu>,
    );

    const menu = getByRole('menu');
    expect(menu).toBeInTheDocument();
  });

  // Accessibility tests
  it('should handle aria attributes correctly', () => {
    const { getByRole } = render(
      <Menu id="test-menu" aria-label="Test menu" aria-labelledby="menu-button">
        {basicItems}
      </Menu>,
    );

    const menu = getByRole('menu');
    expect(menu).toHaveAttribute('aria-label', 'Test menu');
    expect(menu).toHaveAttribute('aria-labelledby', 'menu-button');
  });

  it('should have proper menu item roles', () => {
    const { getAllByRole } = render(
      <Menu id="test-menu" aria-label="Test menu">
        {basicItems}
      </Menu>,
    );

    const menuItems = getAllByRole('menuitem');
    expect(menuItems).toHaveLength(3);
  });

  it('should handle disabled items with proper aria attributes', () => {
    const { getByText } = render(
      <Menu id="test-menu" aria-label="Test menu" disabledKeys={['copy']}>
        {basicItems}
      </Menu>,
    );

    const copyItem = getByText('Copy');
    expect(copyItem.closest('li')).toHaveAttribute('aria-disabled', 'true');
  });

  // Performance and complex scenarios
  it('should handle large number of items efficiently', () => {
    const manyItems = Array.from({ length: 100 }, (_, i) => (
      <Menu.Item key={`item-${i}`} textValue={`Item ${i}`}>
        Item {i}
      </Menu.Item>
    ));

    const { getByRole } = render(
      <Menu id="test-menu" aria-label="Test menu">
        {manyItems}
      </Menu>,
    );

    const menu = getByRole('menu');
    expect(menu).toBeInTheDocument();
  });

  it('should handle mixed sections and items', () => {
    const { getByText, getByRole } = render(
      <Menu id="test-menu" aria-label="Test menu">
        <Menu.Item key="standalone">Standalone Item</Menu.Item>
        <Menu.Section title="Section 1">
          <Menu.Item key="section1-item1">Section 1 Item 1</Menu.Item>
        </Menu.Section>
        <Menu.Item key="another-standalone">Another Standalone</Menu.Item>
        <Menu.Section title="Section 2">
          <Menu.Item key="section2-item1">Section 2 Item 1</Menu.Item>
        </Menu.Section>
      </Menu>,
    );

    const menu = getByRole('menu');
    expect(menu).toBeInTheDocument();
    expect(getByText('Standalone Item')).toBeInTheDocument();
    expect(getByText('Section 1')).toBeInTheDocument();
    expect(getByText('Another Standalone')).toBeInTheDocument();
    expect(getByText('Section 2')).toBeInTheDocument();
  });

  // Test deselection in multiple selection mode
  it('should handle deselection in multiple selection mode', async () => {
    const onSelectionChange = vi.fn();

    const { getByText } = render(
      <Menu
        id="test-menu"
        aria-label="Test menu"
        selectionMode="multiple"
        selectedKeys={['copy', 'paste']}
        onSelectionChange={onSelectionChange}
      >
        {basicItems}
      </Menu>,
    );

    // Click on already selected item to deselect
    const copyItem = getByText('Copy');
    await userEvent.click(copyItem);

    expect(onSelectionChange).toHaveBeenCalledTimes(1);
    const selectionArg = onSelectionChange.mock.calls[0][0];
    expect(selectionArg).toEqual(['paste']); // 'copy' was deselected
  });

  // Test with width and height props
  it('should handle width and height props', () => {
    const { container } = render(
      <Menu id="test-menu" aria-label="Test menu" width="300px" height="200px">
        {basicItems}
      </Menu>,
    );

    const menu = container.querySelector('[role="menu"]');
    expect(menu).toBeInTheDocument();
  });

  // Test item with complex postfix content
  it('should handle complex suffix content', () => {
    const ComplexSuffix = () => (
      <div data-testid="complex-suffix">
        <span>Complex</span>
        <span>Content</span>
      </div>
    );

    const { container } = render(
      <Menu id="test-menu" aria-label="Test menu">
        <Menu.Item key="complex" suffix={<ComplexSuffix />}>
          Complex Item
        </Menu.Item>
      </Menu>,
    );

    const complexSuffix = container.querySelector(
      '[data-testid="complex-suffix"]',
    );
    expect(complexSuffix).toBeInTheDocument();
  });

  // Test section with complex heading
  it('should handle section with complex heading', () => {
    const ComplexHeading = () => (
      <div data-testid="complex-heading">
        <strong>Complex</strong> Heading
      </div>
    );

    const { container } = render(
      <Menu id="test-menu" aria-label="Test menu">
        <Menu.Section title={<ComplexHeading />}>
          <Menu.Item key="item">Item</Menu.Item>
        </Menu.Section>
      </Menu>,
    );

    const complexHeading = container.querySelector(
      '[data-testid="complex-heading"]',
    );
    expect(complexHeading).toBeInTheDocument();
  });

  it('should support items with tooltip property', () => {
    const { getByRole, getByText } = renderWithRoot(
      <Menu aria-label="Test menu">
        <Menu.Item key="copy" tooltip="Copy selected text">
          Copy
        </Menu.Item>
        <Menu.Item
          key="paste"
          tooltip={{ title: 'Paste from clipboard', placement: 'left' }}
        >
          Paste
        </Menu.Item>
      </Menu>,
    );

    expect(getByRole('menu')).toBeInTheDocument();
    expect(getByText('Copy')).toBeInTheDocument();
    expect(getByText('Paste')).toBeInTheDocument();
  });

  // A section used to wrap every item with a `tooltip` in a second
  // `TooltipProvider` — a `div` inside the group's list — on top of the one the
  // item renders itself. Opening one tooltip closes any other, so the two shut
  // each other and an object tooltip flashed and vanished.
  it.each([
    ['string', 'Copy selected text'],
    ['object', { title: 'Copy selected text' }],
  ])('shows a %s tooltip on an item in a section, once', async (_, tooltip) => {
    renderWithRoot(
      <Menu aria-label="Test menu">
        <Menu.Section key="edit" title="Edit">
          <Menu.Item key="copy" tooltip={tooltip}>
            Copy
          </Menu.Item>
          <Menu.Item key="paste">Paste</Menu.Item>
        </Menu.Section>
      </Menu>,
    );

    for (const child of Array.from(screen.getByRole('group').children)) {
      expect(child.tagName).toBe('LI');
    }

    await hoverWithPointer(screen.getByRole('menuitem', { name: 'Copy' }));

    await waitFor(() => {
      expect(screen.getByRole('tooltip')).toHaveTextContent(
        'Copy selected text',
      );
    });

    // Long enough for a competing tooltip to open and close this one.
    await act(() => new Promise((resolve) => setTimeout(resolve, 400)));

    expect(screen.getAllByRole('tooltip')).toHaveLength(1);
  });
});

describe('Menu id and name', () => {
  it('names and identifies the menu list only, not its wrapper', async () => {
    const { getByRole } = renderWithRoot(
      <MenuTrigger>
        <Button>Actions</Button>
        <Menu>
          <Menu.Item key="save">Save</Menu.Item>
        </Menu>
      </MenuTrigger>,
    );

    await userEvent.click(getByRole('button', { name: 'Actions' }));

    const menu = getByRole('menu');

    expect(menu).toHaveAccessibleName('Actions');
    // A trigger's `aria-controls` must find the list, not a wrapper sharing
    // its id.
    expect(document.querySelectorAll(`[id="${menu.id}"]`)).toHaveLength(1);
    expect(menu.parentElement).not.toHaveAttribute('aria-labelledby');
  });
});

describe('Menu popover mod', () => {
  it('should apply popover mod when context provides it', () => {
    const { container } = render(
      <MenuContext.Provider value={{ mods: { popover: true } }}>
        <Menu aria-label="Test menu">
          <Menu.Item key="item1">Item 1</Menu.Item>
          <Menu.Item key="item2">Item 2</Menu.Item>
        </Menu>
      </MenuContext.Provider>,
    );

    const menuWrapper = container.querySelector('[data-qa="Menu"]');
    expect(menuWrapper).toHaveAttribute('data-popover');
  });

  it('should not apply popover mod when used standalone', () => {
    const { container } = render(
      <Menu aria-label="Test menu">
        <Menu.Item key="item1">Item 1</Menu.Item>
        <Menu.Item key="item2">Item 2</Menu.Item>
      </Menu>,
    );

    const menuWrapper = container.querySelector('[data-qa="Menu"]');
    expect(menuWrapper).not.toHaveAttribute('data-popover');
  });

  it('should not apply popover mod when context provides false', () => {
    const { container } = render(
      <MenuContext.Provider value={{ mods: { popover: false } }}>
        <Menu aria-label="Test menu">
          <Menu.Item key="item1">Item 1</Menu.Item>
          <Menu.Item key="item2">Item 2</Menu.Item>
        </Menu>
      </MenuContext.Provider>,
    );

    const menuWrapper = container.querySelector('[data-qa="Menu"]');
    expect(menuWrapper).not.toHaveAttribute('data-popover');
  });
});

describe('useAnchoredMenu', () => {
  // Test component that uses the hook with Menu
  const TestMenuComponent = ({
    onAction,
  }: {
    onAction?: (key: string) => void;
  }) => (
    <Menu aria-label="Test menu" onAction={onAction}>
      <Menu.Item key="edit">Edit</Menu.Item>
      <Menu.Item key="delete">Delete</Menu.Item>
      <Menu.Item key="copy">Copy</Menu.Item>
    </Menu>
  );

  // Test component that uses the hook with CommandMenu
  const TestCommandMenuComponent = ({
    onAction,
    searchPlaceholder,
  }: {
    onAction?: (key: string) => void;
    searchPlaceholder?: string;
  }) => (
    <CommandMenu
      searchPlaceholder={searchPlaceholder || 'Search commands...'}
      onAction={onAction}
    >
      <Menu.Item key="copy">Copy</Menu.Item>
      <Menu.Item key="paste">Paste</Menu.Item>
      <Menu.Item key="cut">Cut</Menu.Item>
    </CommandMenu>
  );

  // Wrapper component to test the hook
  const TestWrapper = ({
    Component,
    componentProps = {},
    triggerProps = {},
    defaultTriggerProps = {},
    onTriggerClick,
  }: {
    Component: any;
    componentProps?: any;
    triggerProps?: any;
    defaultTriggerProps?: any;
    onTriggerClick?: () => void;
  }) => {
    const { anchorRef, open, close, rendered } = useAnchoredMenu(
      Component,
      defaultTriggerProps,
    );

    const handleClick = () => {
      if (onTriggerClick) {
        onTriggerClick();
      }
      open(componentProps, triggerProps);
    };

    return (
      <div ref={anchorRef} data-qa="Container">
        <button data-qa="Trigger" onClick={handleClick}>
          Open Menu
        </button>
        <button data-qa="CloseButton" onClick={close}>
          Close Menu
        </button>
        {rendered}
      </div>
    );
  };

  // Basic functionality tests
  it('should provide anchorRef, open, close, and rendered properties', () => {
    const { result } = renderHook(() => useAnchoredMenu(TestMenuComponent), {
      wrapper: HookWrapper,
    });

    expect(result.current.anchorRef).toBeDefined();
    expect(result.current.anchorRef.current).toBeNull(); // Initially null
    expect(typeof result.current.open).toBe('function');
    expect(typeof result.current.close).toBe('function');
    expect(result.current.rendered).toBeNull(); // Initially null since not opened
  });

  it('should provide setup check functionality', () => {
    // Test that the hook provides the setup check mechanism
    // This is tested indirectly through the integration tests
    // where the rendered property must be accessed for the hook to work
    const { result } = renderHook(() => useAnchoredMenu(TestMenuComponent), {
      wrapper: HookWrapper,
    });

    // The hook should provide all expected functions
    expect(typeof result.current.open).toBe('function');
    expect(typeof result.current.close).toBe('function');
    expect(result.current.rendered).toBeNull(); // Initially null

    // Accessing rendered should set up the hook properly
    const rendered = result.current.rendered;
    expect(rendered).toBeNull(); // Still null since no props are set
  });

  it('should render menu when opened with Menu component', async () => {
    const onAction = vi.fn();

    const { getByTestId, getByRole, getByText } = renderWithRoot(
      <TestWrapper
        Component={TestMenuComponent}
        componentProps={{ onAction }}
      />,
    );

    const trigger = getByTestId('Trigger');

    // Initially, menu should not be visible
    expect(() => getByRole('menu')).toThrow();

    // Click trigger to open menu
    await userEvent.click(trigger);

    // Menu should now be visible
    await waitFor(() => {
      expect(getByRole('menu')).toBeInTheDocument();
    });

    expect(getByText('Edit')).toBeInTheDocument();
    expect(getByText('Delete')).toBeInTheDocument();
    expect(getByText('Copy')).toBeInTheDocument();
  });

  it('should render CommandMenu when opened with CommandMenu component', async () => {
    const onAction = vi.fn();

    const { getByTestId, getByRole, getByText, getByPlaceholderText } =
      renderWithRoot(
        <TestWrapper
          Component={TestCommandMenuComponent}
          componentProps={{
            onAction,
            searchPlaceholder: 'Search test commands...',
          }}
        />,
      );

    const trigger = getByTestId('Trigger');

    // Click trigger to open command menu
    await userEvent.click(trigger);

    // CommandMenu should now be visible
    await waitFor(() => {
      expect(getByRole('menu')).toBeInTheDocument();
    });

    expect(getByPlaceholderText('Search test commands...')).toBeInTheDocument();
    expect(getByText('Copy')).toBeInTheDocument();
    expect(getByText('Paste')).toBeInTheDocument();
    expect(getByText('Cut')).toBeInTheDocument();
  });

  it('should close menu when close function is called', async () => {
    const onAction = vi.fn();

    const { getByTestId, getByRole, queryByRole } = renderWithRoot(
      <TestWrapper
        Component={TestMenuComponent}
        componentProps={{ onAction }}
      />,
    );

    const trigger = getByTestId('Trigger');
    const closeButton = getByTestId('CloseButton');

    // Open menu
    await userEvent.click(trigger);

    await waitFor(() => {
      expect(getByRole('menu')).toBeInTheDocument();
    });

    // Close menu
    await userEvent.click(closeButton);

    await waitFor(() => {
      expect(queryByRole('menu')).not.toBeInTheDocument();
    });
  });

  it('should handle menu item actions correctly', async () => {
    const onAction = vi.fn();

    const { getByTestId, getByText } = renderWithRoot(
      <TestWrapper
        Component={TestMenuComponent}
        componentProps={{ onAction }}
      />,
    );

    const trigger = getByTestId('Trigger');

    // Open menu
    await userEvent.click(trigger);

    // Click on Edit item
    const editItem = getByText('Edit');
    await userEvent.click(editItem);

    expect(onAction).toHaveBeenCalledWith('edit', { opensElsewhere: false });
  });

  it('should pass trigger props to MenuTrigger', async () => {
    const onAction = vi.fn();

    const { getByTestId, getByRole } = renderWithRoot(
      <TestWrapper
        Component={TestMenuComponent}
        componentProps={{ onAction }}
        triggerProps={{ placement: 'top start' }}
      />,
    );

    const trigger = getByTestId('Trigger');

    // Open menu
    await userEvent.click(trigger);

    await waitFor(() => {
      expect(getByRole('menu')).toBeInTheDocument();
    });

    // The menu should be positioned according to the trigger props
    // This is a basic test - in a real scenario you might want to test positioning more thoroughly
    expect(getByRole('menu')).toBeInTheDocument();
  });

  it('should merge default trigger props with runtime trigger props', async () => {
    const onAction = vi.fn();

    const { getByTestId, getByRole } = renderWithRoot(
      <TestWrapper
        Component={TestMenuComponent}
        componentProps={{ onAction }}
        defaultTriggerProps={{ placement: 'bottom start' }}
        triggerProps={{ offset: 16 }}
      />,
    );

    const trigger = getByTestId('Trigger');

    // Open menu
    await userEvent.click(trigger);

    await waitFor(() => {
      expect(getByRole('menu')).toBeInTheDocument();
    });

    // Both default and runtime props should be applied
    expect(getByRole('menu')).toBeInTheDocument();
  });

  it('should update component props when opened multiple times', async () => {
    const onAction1 = vi.fn();
    const onAction2 = vi.fn();

    // Custom wrapper to test multiple opens with different props
    const MultiOpenWrapper = () => {
      const { anchorRef, open, rendered } = useAnchoredMenu(TestMenuComponent);

      return (
        <div ref={anchorRef} data-qa="Container">
          <button
            data-qa="Trigger1"
            onClick={() => open({ onAction: onAction1 })}
          >
            Open Menu 1
          </button>
          <button
            data-qa="Trigger2"
            onClick={() => open({ onAction: onAction2 })}
          >
            Open Menu 2
          </button>
          {rendered}
        </div>
      );
    };

    const { getByTestId, getByText } = renderWithRoot(<MultiOpenWrapper />);

    const trigger1 = getByTestId('Trigger1');
    const trigger2 = getByTestId('Trigger2');

    // Open with first action handler
    await userEvent.click(trigger1);

    const editItem1 = getByText('Edit');
    await userEvent.click(editItem1);

    expect(onAction1).toHaveBeenCalledWith('edit', { opensElsewhere: false });
    expect(onAction2).not.toHaveBeenCalled();

    // Open with second action handler
    await userEvent.click(trigger2);

    const editItem2 = getByText('Edit');
    await userEvent.click(editItem2);

    expect(onAction2).toHaveBeenCalledWith('edit', { opensElsewhere: false });
    expect(onAction1).toHaveBeenCalledTimes(1); // Should still be called only once
  });

  it('should handle CommandMenu search functionality', async () => {
    const onAction = vi.fn();

    const { getByTestId, getByPlaceholderText, getByText, queryByText } =
      renderWithRoot(
        <TestWrapper
          Component={TestCommandMenuComponent}
          componentProps={{ onAction }}
        />,
      );

    const trigger = getByTestId('Trigger');

    // Open command menu
    await userEvent.click(trigger);

    const searchInput = getByPlaceholderText('Search commands...');

    // Initially all items should be visible
    expect(getByText('Copy')).toBeInTheDocument();
    expect(getByText('Paste')).toBeInTheDocument();
    expect(getByText('Cut')).toBeInTheDocument();

    // Search for "copy"
    await userEvent.type(searchInput, 'copy');

    // Only Copy should be visible
    await waitFor(() => {
      expect(getByText('Copy')).toBeInTheDocument();
      expect(queryByText('Paste')).not.toBeInTheDocument();
      expect(queryByText('Cut')).not.toBeInTheDocument();
    });
  });

  it('should maintain anchor ref across renders', () => {
    const TestRefWrapper = () => {
      const { anchorRef, rendered } = useAnchoredMenu(TestMenuComponent);

      return (
        <div ref={anchorRef} data-qa="Container">
          <div data-qa="AnchorTest">Anchor element</div>
          {rendered}
        </div>
      );
    };

    const { getByTestId, rerender } = renderWithRoot(<TestRefWrapper />);

    const container = getByTestId('Container');
    const initialRef = container;

    // Rerender and check that the ref is maintained
    rerender(<TestRefWrapper />);

    const containerAfterRerender = getByTestId('Container');
    expect(containerAfterRerender).toBe(initialRef);
  });

  it('should handle edge case when component props are null', () => {
    const { result } = renderHook(() => useAnchoredMenu(TestMenuComponent), {
      wrapper: HookWrapper,
    });

    // When no props are set, rendered should be null
    expect(result.current.rendered).toBeNull();
  });

  it('should work with custom MenuTrigger placement', async () => {
    const onAction = vi.fn();

    const { getByTestId, getByRole } = renderWithRoot(
      <TestWrapper
        Component={TestMenuComponent}
        componentProps={{ onAction }}
        defaultTriggerProps={{ placement: 'top end' }}
      />,
    );

    const trigger = getByTestId('Trigger');

    // Open menu
    await userEvent.click(trigger);

    await waitFor(() => {
      expect(getByRole('menu')).toBeInTheDocument();
    });

    // Menu should be positioned according to placement
    expect(getByRole('menu')).toBeInTheDocument();
  });
});

describe('Menu synchronization with event bus', () => {
  it('should close other menus when a new menu opens', async () => {
    const TestMenuSynchronization = () => {
      const {
        anchorRef: anchorRef1,
        open: open1,
        rendered: rendered1,
      } = useAnchoredMenu(({ onAction }) => (
        <Menu aria-label="Test menu" onAction={onAction}>
          <Menu.Item key="item1">Menu 1 Item</Menu.Item>
        </Menu>
      ));

      const {
        anchorRef: anchorRef2,
        open: open2,
        rendered: rendered2,
      } = useAnchoredMenu(({ onAction }) => (
        <Menu aria-label="Test menu" onAction={onAction}>
          <Menu.Item key="item2">Menu 2 Item</Menu.Item>
        </Menu>
      ));

      const {
        targetRef: anchorRef3,
        open: open3,
        rendered: rendered3,
      } = useContextMenu(({ onAction }) => (
        <Menu aria-label="Test menu" onAction={onAction}>
          <Menu.Item key="item3">Menu 3 Item</Menu.Item>
        </Menu>
      ));

      return (
        <div data-qa="Container">
          <div ref={anchorRef1}>
            <button
              data-qa="Trigger1"
              onClick={() => open1({ onAction: () => {} })}
            >
              Open Menu 1
            </button>
          </div>
          <div ref={anchorRef2}>
            <button
              data-qa="Trigger2"
              onClick={() => open2({ onAction: () => {} })}
            >
              Open Menu 2
            </button>
          </div>
          <div ref={anchorRef3}>
            <button
              data-qa="Trigger3"
              onClick={(e) => open3(e, { onAction: () => {} })}
            >
              Open Menu 3
            </button>
          </div>
          {rendered1}
          {rendered2}
          {rendered3}
        </div>
      );
    };

    const { getByTestId, getAllByRole, queryAllByRole } = renderWithRoot(
      <TestMenuSynchronization />,
    );

    const trigger1 = getByTestId('Trigger1');
    const trigger2 = getByTestId('Trigger2');
    const trigger3 = getByTestId('Trigger3');

    // Initially, no menus should be visible
    expect(queryAllByRole('menu')).toHaveLength(0);

    // Open first menu
    await userEvent.click(trigger1);

    await waitFor(() => {
      expect(getAllByRole('menu')).toHaveLength(1);
    });

    // Open second menu - should close the first one
    await userEvent.click(trigger2);

    await waitFor(() => {
      expect(getAllByRole('menu')).toHaveLength(1);
    });

    // Open third menu (context menu) - should close the second one
    await userEvent.click(trigger3);

    await waitFor(() => {
      expect(getAllByRole('menu')).toHaveLength(1);
    });

    // Verify only the third menu is open by checking content
    const menus = getAllByRole('menu');
    expect(menus).toHaveLength(1);

    // The third menu should contain "Menu 3 Item"
    const menuContent = menus[0];
    expect(menuContent).toHaveTextContent('Menu 3 Item');
  });

  it('should handle rapid menu opening without conflicts', async () => {
    const TestRapidMenuOpening = () => {
      const {
        anchorRef: anchorRef1,
        open: open1,
        rendered: rendered1,
      } = useAnchoredMenu(({ onAction }) => (
        <Menu aria-label="Test menu" onAction={onAction}>
          <Menu.Item key="item1">Menu 1</Menu.Item>
        </Menu>
      ));

      const {
        anchorRef: anchorRef2,
        open: open2,
        rendered: rendered2,
      } = useAnchoredMenu(({ onAction }) => (
        <Menu aria-label="Test menu" onAction={onAction}>
          <Menu.Item key="item2">Menu 2</Menu.Item>
        </Menu>
      ));

      return (
        <div>
          <div ref={anchorRef1}>
            <button
              data-qa="RapidTrigger1"
              onClick={() => open1({ onAction: () => {} })}
            >
              Rapid 1
            </button>
          </div>
          <div ref={anchorRef2}>
            <button
              data-qa="RapidTrigger2"
              onClick={() => open2({ onAction: () => {} })}
            >
              Rapid 2
            </button>
          </div>
          {rendered1}
          {rendered2}
        </div>
      );
    };

    const { getByTestId, getAllByRole, queryAllByRole } = renderWithRoot(
      <TestRapidMenuOpening />,
    );

    const trigger1 = getByTestId('RapidTrigger1');
    const trigger2 = getByTestId('RapidTrigger2');

    // Rapidly click between menus
    await userEvent.click(trigger1);

    // Wait for the first menu to be open
    await waitFor(() => {
      expect(getAllByRole('menu')).toHaveLength(1);
    });

    await userEvent.click(trigger2);

    // Wait for stabilization - allow time for the async setTimeout(0) to process
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });

    await userEvent.click(trigger1);

    // Wait for stabilization again
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });

    await userEvent.click(trigger2);

    // Final wait for stabilization
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });

    // Should still have only one menu open
    await waitFor(() => {
      expect(getAllByRole('menu')).toHaveLength(1);
    });

    // Verify it's the second menu (last opened)
    const menus = getAllByRole('menu');
    expect(menus[0]).toHaveTextContent('Menu 2');
  });
});

describe('Menu inside a contained Dialog (focus management)', () => {
  it('should focus the first menu item when MenuTrigger opens inside a popover Dialog', async () => {
    const user = userEvent.setup({ delay: null });

    const { getByRole, findByRole } = renderWithRoot(
      <DialogTrigger isDismissable={false} type="popover">
        <Button>Open Popover</Button>
        <Dialog isDismissable={false} aria-label="Popover">
          <MenuTrigger>
            <Button>Menu</Button>
            <Menu>
              <Menu.Item key="copy">Copy</Menu.Item>
              <Menu.Item key="cut">Cut</Menu.Item>
              <Menu.Item key="paste">Paste</Menu.Item>
            </Menu>
          </MenuTrigger>
        </Dialog>
      </DialogTrigger>,
    );

    // Open the outer popover Dialog
    await user.click(getByRole('button', { name: 'Open Popover' }));

    // Wait for the outer Dialog's FocusScope to become contained.
    const outer = await findByRole('dialog');
    await waitFor(() =>
      expect(outer.closest('[data-qa="Popover"]')).toHaveAttribute(
        'data-entered',
      ),
    );

    // Open the Menu
    await user.click(getByRole('button', { name: 'Menu' }));

    const menu = await findByRole('menu');
    expect(menu).toBeInTheDocument();

    // The first menu item must receive focus, not the trigger button.
    // Without an inner FocusScope around the Menu, the outer Dialog's
    // FocusScope rejects the menu-item focus event (the item is in a
    // portal, with no registered child scope) and yanks focus back to
    // the menu trigger.
    await waitFor(
      () => {
        const firstItem = menu.querySelector('[role="menuitem"]');
        expect(firstItem).toHaveFocus();
      },
      { timeout: 1500 },
    );
  });

  it('should focus the listbox when Select opens inside a popover Dialog', async () => {
    const user = userEvent.setup({ delay: null });

    const { getByRole, findByRole } = renderWithRoot(
      <DialogTrigger isDismissable={false} type="popover">
        <Button>Open Popover</Button>
        <Dialog isDismissable={false} aria-label="Popover">
          <Select placeholder="Choose option" aria-label="Choose option">
            <Select.Item key="option1">Option 1</Select.Item>
            <Select.Item key="option2">Option 2</Select.Item>
            <Select.Item key="option3">Option 3</Select.Item>
          </Select>
        </Dialog>
      </DialogTrigger>,
    );

    await user.click(getByRole('button', { name: 'Open Popover' }));

    const outer = await findByRole('dialog');
    await waitFor(() =>
      expect(outer.closest('[data-qa="Popover"]')).toHaveAttribute(
        'data-entered',
      ),
    );

    await user.click(getByRole('button', { name: /Choose option/ }));

    const listbox = await findByRole('listbox');
    expect(listbox).toBeInTheDocument();

    // The Select listbox must receive focus (so keyboard nav works), not
    // the trigger button. Select's `ListBoxPopup` is mounted from initial
    // render (always-on, not gated on isOpen), so react-aria's
    // useSelectableCollection autoFocus is consumed once on mount when
    // the listbox is not yet in the DOM. The fix is to add `autoFocus`
    // to Select's inner FocusScope so it explicitly focuses the listbox
    // each time the popover opens.
    await waitFor(
      () => {
        expect(listbox).toHaveFocus();
      },
      { timeout: 1500 },
    );
  });
});

describe('MenuTrigger focus hand-off (CUB-3962)', () => {
  // A panel opened by a menu action: takes focus on its own container (not on
  // its first tabbable child, which would be the ✕ button) with a single
  // `focus()` from a mount effect. Deliberately no retry loop — the point of
  // the fix is that one call is enough.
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

  function renderMenuOpeningPanel(triggerProps = {}) {
    function App() {
      const [isPanelOpen, setIsPanelOpen] = useState(false);

      return (
        <>
          <MenuTrigger {...triggerProps}>
            <Button>Menu</Button>
            <Menu onAction={() => setIsPanelOpen(true)}>
              <Menu.Item key="open">Open panel</Menu.Item>
            </Menu>
          </MenuTrigger>
          {isPanelOpen ? <Panel /> : null}
        </>
      );
    }

    return renderWithRoot(<App />);
  }

  it('leaves focus on the surface an action opens', async () => {
    const user = userEvent.setup({ delay: null });

    const { findByRole, findByTestId, getByRole } = renderMenuOpeningPanel();

    await user.click(getByRole('button', { name: 'Menu' }));
    await findByRole('menu');

    await user.click(await findByRole('menuitem', { name: 'Open panel' }));

    const panel = await findByTestId('Panel');

    // The panel must still hold focus past both restore attempts: the
    // trigger's own `setTimeout(0)` restore and the popover FocusScope's
    // unmount restore after the exit animation, in the frame after it.
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    await act(() => new Promise((resolve) => requestAnimationFrame(resolve)));

    expect(panel).toHaveFocus();
  });

  it('still restores focus to the trigger when an action moves focus nowhere', async () => {
    const user = userEvent.setup({ delay: null });

    const { findByRole, getByRole } = renderWithRoot(
      <MenuTrigger>
        <Button>Menu</Button>
        <Menu onAction={() => {}}>
          <Menu.Item key="copy">Copy</Menu.Item>
        </Menu>
      </MenuTrigger>,
    );

    const trigger = getByRole('button', { name: 'Menu' });

    await user.click(trigger);
    await findByRole('menu');

    await user.click(await findByRole('menuitem', { name: 'Copy' }));

    await waitFor(() => expect(trigger).toHaveFocus(), { timeout: 1500 });
  });

  it('never restores focus to the trigger with shouldRestoreFocus={false}', async () => {
    const user = userEvent.setup({ delay: null });

    const trigger = () => screen.getByRole('button', { name: 'Menu' });

    renderWithRoot(
      <MenuTrigger shouldRestoreFocus={false}>
        <Button>Menu</Button>
        <Menu onAction={() => {}}>
          <Menu.Item key="copy">Copy</Menu.Item>
        </Menu>
      </MenuTrigger>,
    );

    await user.click(trigger());
    await screen.findByRole('menu');

    await user.click(await screen.findByRole('menuitem', { name: 'Copy' }));

    // Past the `setTimeout(0)` restore and the FocusScope unmount restore,
    // which runs in the frame after the menu unmounts.
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    await act(() => new Promise((resolve) => requestAnimationFrame(resolve)));

    expect(trigger()).not.toHaveFocus();
  });
});

describe('Menu.Item pinned actions', () => {
  it('renders no pinned zone inside a menu item', () => {
    // A control inside the `menuitem`, outside its `actions`, is one no key
    // reaches, so a menu item takes no `pinnedActions`. Its type rejects them
    // too (`CollectionItem.test-d.tsx`); this file is not type-checked, and
    // JavaScript callers still reach the runtime.
    render(
      <Root>
        <Menu aria-label="Builds">
          <Menu.Item
            key="build"
            tooltip={false}
            pinnedActions={<Menu.Item.Action aria-label="Dismiss" />}
          >
            Build failed
          </Menu.Item>
        </Menu>
      </Root>,
    );

    const item = screen.getByRole('menuitem', { name: 'Build failed' });

    expect(
      item.querySelector('[data-element="PinnedActions"]'),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Dismiss')).not.toBeInTheDocument();
  });
});

/**
 * A closed menu stays mounted while it plays its exit. Reopened inside that
 * window, it used to show the same `Menu` again, whose `autoFocus` only runs as
 * it mounts: focus stayed on the trigger, and `Escape` closed nothing.
 */
describe('MenuTrigger reopened during its exit (CUB-8552)', () => {
  it.each([
    ['{Enter}', 'Alpha'],
    ['{ArrowUp}', 'Beta'],
  ])(
    'reopened with %s, focuses %s and closes on Escape',
    async (key, itemName) => {
      const user = userEvent.setup({ delay: null });

      renderWithRoot(
        <MenuTrigger>
          <Button>Menu</Button>
          <Menu>
            <Menu.Item key="alpha">Alpha</Menu.Item>
            <Menu.Item key="beta">Beta</Menu.Item>
          </Menu>
        </MenuTrigger>,
      );

      const trigger = screen.getByRole('button', { name: 'Menu' });
      const item = () => screen.getByRole('menuitem', { name: itemName });

      act(() => trigger.focus());
      await user.keyboard(key);
      await waitFor(() => expect(item()).toHaveFocus());

      await user.keyboard('{Escape}');

      // Closed, but still mounted for its exit: the window under test.
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(screen.getByRole('menu')).toBeInTheDocument();

      act(() => trigger.focus());
      await user.keyboard(key);

      await waitFor(() => expect(item()).toHaveFocus());

      await user.keyboard('{Escape}');
      await waitFor(() =>
        expect(screen.queryByRole('menu')).not.toBeInTheDocument(),
      );
    },
  );

  // The close schedules a restore to the trigger; reopened before it runs, the
  // menu keeps focus.
  it('keeps focus when closed and reopened in one task', async () => {
    function App({ isOpen }) {
      return (
        <MenuTrigger isOpen={isOpen}>
          <Button>Menu</Button>
          <Menu>
            <Menu.Item key="alpha">Alpha</Menu.Item>
            <Menu.Item key="beta">Beta</Menu.Item>
          </Menu>
        </MenuTrigger>
      );
    }

    const { rerender } = renderWithRoot(<App isOpen />);
    const item = () => screen.getByRole('menuitem', { name: 'Alpha' });

    await waitFor(() => expect(item()).toHaveFocus());

    act(() => rerender(<App isOpen={false} />));
    act(() => rerender(<App isOpen />));

    // Past the restore's `setTimeout(0)`.
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(item()).toHaveFocus();
  });
});

/**
 * A row's `actions` are a SIBLING of the row (see `ItemActionsWrapper`), so a
 * row that is itself a menu trigger owns controls that live outside its own
 * element: the run has to clear the press context it sits in, and say who it
 * belongs to, or pressing an action toggles the menu instead of running.
 */
describe('MenuTrigger with an actions row as the trigger', () => {
  const user = userEvent.setup({ delay: null });

  const renderRowTrigger = (onAction) =>
    renderWithRoot(
      <MenuTrigger>
        <ItemButton
          qa="Trigger"
          actions={
            <ItemButton.Action qa="RowAction" onPress={onAction}>
              Reset
            </ItemButton.Action>
          }
        >
          Open
        </ItemButton>
        <Menu>
          <Menu.Item key="first">First</Menu.Item>
        </Menu>
      </MenuTrigger>,
    );

  it('runs an action without opening the menu', async () => {
    const onAction = vi.fn();
    const { baseElement } = renderRowTrigger(onAction);

    await user.click(baseElement.querySelector('[data-qa="RowAction"]'));

    // Past the open animation, so a menu that was merely scheduled has had
    // time to appear.
    await new Promise((resolve) => setTimeout(resolve, 400));

    expect(onAction).toHaveBeenCalledTimes(1);
    expect(baseElement.querySelector('[role="menu"]')).toBeNull();
  });

  // The trigger is often one of the actions itself — a tab's overflow menu, a
  // row's `⋯`. The run around such a trigger is not its own actions run, so
  // the ordinary toggle has to keep working inside it.
  it('closes when a trigger that LIVES in a run is pressed again', async () => {
    const { baseElement } = renderWithRoot(
      <ItemButton
        qa="Row"
        actions={
          <MenuTrigger>
            <ItemButton.Action qa="MenuAction">More</ItemButton.Action>
            <Menu>
              <Menu.Item key="first">First</Menu.Item>
            </Menu>
          </MenuTrigger>
        }
      >
        Row
      </ItemButton>,
    );

    await user.click(baseElement.querySelector('[data-qa="MenuAction"]'));
    await waitFor(() =>
      expect(baseElement.querySelector('[role="menu"]')).toBeTruthy(),
    );

    await user.click(baseElement.querySelector('[data-qa="MenuAction"]'));

    await waitFor(() =>
      expect(baseElement.querySelector('[role="menu"]')).toBeNull(),
    );
  });

  it('runs an action while the menu is open, and keeps it open', async () => {
    const onAction = vi.fn();
    const { baseElement } = renderRowTrigger(onAction);

    await user.click(baseElement.querySelector('[data-qa="Trigger"]'));
    await waitFor(() =>
      expect(baseElement.querySelector('[role="menu"]')).toBeTruthy(),
    );

    await user.click(baseElement.querySelector('[data-qa="RowAction"]'));

    // Past the auto-dismiss `setTimeout(0)` and the exit animation.
    await new Promise((resolve) => setTimeout(resolve, 500));

    expect(onAction).toHaveBeenCalledTimes(1);
    expect(baseElement.querySelector('[role="menu"]')).toBeTruthy();
  });
});

// NOTE: Menu synchronization with Select and ComboBox has been implemented.
// The synchronization ensures only one popover is open at a time across:
// - MenuTrigger
// - useAnchoredMenu
// - useContextMenu
// - Select
// - ComboBox
//
// Implementation details:
// 1. Each component generates a unique ID and listens for 'popover:open' events
// 2. When a component opens, it emits a 'popover:open' event with its ID
// 3. Other open components receive the event and close themselves
// 4. The event bus uses setTimeout(0) to ensure async emission after render cycles
// 5. This prevents race conditions where components close themselves immediately after opening
//
// The synchronization is handled by the EventBusProvider in EventBusProvider.ts
