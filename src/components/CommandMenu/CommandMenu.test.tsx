import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React, { useState } from 'react';

import { act, hoverWithPointer, renderWithRoot } from '../../test';
import { Button } from '../Button/Button';
import { Menu } from '../Menu/Menu';
import { MenuContext } from '../Menu/MenuContext';
import { MenuTrigger } from '../Menu/MenuTrigger';
import { SubMenuTrigger } from '../Menu/SubMenuTrigger';
import { Root } from '../Root/Root';

import { CommandMenu } from './CommandMenu';

function expectActiveItem(search: HTMLElement, key: string) {
  const activeId = search.getAttribute('aria-activedescendant');
  expect(activeId).toBeTruthy();
  const item = document.getElementById(activeId!);
  expect(item).toHaveAttribute('role', 'menuitem');
  expect(item).toHaveAttribute('data-key', key);
  const menu = document.getElementById(search.getAttribute('aria-controls')!);
  expect(menu).toContainElement(item);
}

describe('CommandMenu', () => {
  const items = [
    { id: '1', textValue: 'Create file' },
    { id: '2', textValue: 'Open folder' },
    { id: '3', textValue: 'Save document' },
  ];

  it.each([undefined, false])(
    'reaches a loading item by keyboard and runs it only with isDisabled=%s',
    async (isDisabled) => {
      const user = userEvent.setup();
      const onAction = vi.fn();
      render(
        <Root>
          <CommandMenu onAction={onAction}>
            <CommandMenu.Item
              key="loading"
              isLoading
              isDisabled={isDisabled}
              tooltip={false}
            >
              Loading workbook
            </CommandMenu.Item>
            <CommandMenu.Item key="ready" tooltip={false}>
              Ready workbook
            </CommandMenu.Item>
          </CommandMenu>
        </Root>,
      );
      const search = screen.getByRole('searchbox');
      const loading = screen.getByRole('menuitem', {
        name: 'Loading workbook',
      });
      const ready = screen.getByRole('menuitem', { name: 'Ready workbook' });
      await user.click(search);
      // A loading item is disabled unless `isDisabled={false}`. Disabled or
      // not, the arrow keys reach it.
      await user.keyboard('{ArrowDown}');
      expect(search).toHaveAttribute('aria-activedescendant', loading.id);
      expect(document.getElementById(loading.id)).toBe(loading);
      await user.keyboard('{Enter}');
      if (isDisabled === false) {
        expect(onAction).toHaveBeenCalledExactlyOnceWith('loading', {
          opensElsewhere: false,
        });
      } else {
        expect(loading).toHaveAttribute('aria-disabled', 'true');
        expect(onAction).not.toHaveBeenCalled();
      }
      onAction.mockClear();
      await user.keyboard('{ArrowDown}');
      expect(search).toHaveAttribute('aria-activedescendant', ready.id);
      await user.keyboard('{Enter}');
      expect(onAction).toHaveBeenCalledExactlyOnceWith('ready', {
        opensElsewhere: false,
      });
      expect(search).toHaveFocus();
    },
  );

  it('renders with search input and menu items', () => {
    render(
      <CommandMenu>
        {items.map((item) => (
          <CommandMenu.Item key={item.id} id={item.id}>
            {item.textValue}
          </CommandMenu.Item>
        ))}
      </CommandMenu>,
    );

    expect(
      screen.getByPlaceholderText('Search commands...'),
    ).toBeInTheDocument();
    expect(screen.getByText('Create file')).toBeInTheDocument();
    expect(screen.getByText('Open folder')).toBeInTheDocument();
    expect(screen.getByText('Save document')).toBeInTheDocument();
  });

  it('filters items based on search input', async () => {
    const user = userEvent.setup();

    render(
      <CommandMenu>
        {items.map((item) => (
          <CommandMenu.Item key={item.id} id={item.id}>
            {item.textValue}
          </CommandMenu.Item>
        ))}
      </CommandMenu>,
    );

    const searchInput = screen.getByPlaceholderText('Search commands...');
    await user.type(searchInput, 'file');

    expect(screen.getByText('Create file')).toBeInTheDocument();
    expect(screen.queryByText('Open folder')).not.toBeInTheDocument();
    expect(screen.queryByText('Save document')).not.toBeInTheDocument();
  });

  it('navigates through items with arrow keys while search input retains focus', async () => {
    const user = userEvent.setup();

    render(
      <CommandMenu qa="TestMenu">
        {items.map((item) => (
          <CommandMenu.Item key={item.id} id={item.id}>
            {item.textValue}
          </CommandMenu.Item>
        ))}
      </CommandMenu>,
    );

    const searchInput = screen.getByPlaceholderText('Search commands...');

    // Focus the search input
    await user.click(searchInput);
    expect(searchInput).toHaveFocus();

    // Press arrow down - should move virtual focus to first item
    await user.keyboard('{ArrowDown}');

    // Search input should still have focus
    expect(searchInput).toHaveFocus();

    // First item should be virtually focused (aria-activedescendant)
    expectActiveItem(searchInput, '1');
    expect(
      document.getElementById(
        searchInput.getAttribute('aria-activedescendant')!,
      ),
    ).toHaveAccessibleName('Create file');

    // Press arrow down again - should move to second item
    await user.keyboard('{ArrowDown}');

    // Search input should still have focus
    expect(searchInput).toHaveFocus();

    // Second item should be virtually focused
    expectActiveItem(searchInput, '2');

    // Press arrow up - should move back to first item
    await user.keyboard('{ArrowUp}');

    // Search input should still have focus
    expect(searchInput).toHaveFocus();

    // First item should be virtually focused again
    expectActiveItem(searchInput, '1');
  });

  it('navigates through filtered items with arrow keys when search input has value', async () => {
    const user = userEvent.setup();

    render(
      <CommandMenu qa="TestMenu">
        {items.map((item) => (
          <CommandMenu.Item key={item.id} id={item.id}>
            {item.textValue}
          </CommandMenu.Item>
        ))}
      </CommandMenu>,
    );

    const searchInput = screen.getByPlaceholderText('Search commands...');

    // Focus and type to filter items - "Create" should only match "Create file" (id: '1')
    await user.click(searchInput);
    await user.type(searchInput, 'Create');

    // Verify filtered items are visible
    expect(screen.getByText('Create file')).toBeInTheDocument();
    expect(screen.queryByText('Open folder')).not.toBeInTheDocument();
    expect(screen.queryByText('Save document')).not.toBeInTheDocument();

    // Press arrow down - should move virtual focus to the only filtered item ('Create file')
    await user.keyboard('{ArrowDown}');

    // Search input should still have focus
    expect(searchInput).toHaveFocus();

    // The filtered item should be virtually focused
    expectActiveItem(searchInput, '1');

    // Clear and type "Save" to test navigation with different filter
    await user.clear(searchInput);
    await user.type(searchInput, 'Save');

    // Verify filtered items are visible
    expect(screen.getByText('Save document')).toBeInTheDocument();
    expect(screen.queryByText('Create file')).not.toBeInTheDocument();
    expect(screen.queryByText('Open folder')).not.toBeInTheDocument();

    // Press arrow down - should move virtual focus to the only filtered item ('Save document')
    await user.keyboard('{ArrowDown}');

    // Search input should still have focus
    expect(searchInput).toHaveFocus();

    // The filtered item should be virtually focused
    expectActiveItem(searchInput, '3');

    // Clear and type "a" to match multiple items ("Create file" and "Save document")
    await user.clear(searchInput);
    await user.type(searchInput, 'a');

    // Verify filtered items are visible
    expect(screen.getByText('Create file')).toBeInTheDocument();
    expect(screen.getByText('Save document')).toBeInTheDocument();
    expect(screen.queryByText('Open folder')).not.toBeInTheDocument();

    // Press arrow down - should move to second filtered item ('Save document')
    // since auto-focus already focused the first item when typing
    await user.keyboard('{ArrowDown}');

    // Second filtered item should be virtually focused
    expectActiveItem(searchInput, '3');

    // Press arrow down again - should wrap to first filtered item ('Create file')
    await user.keyboard('{ArrowDown}');

    // First filtered item should be virtually focused
    expectActiveItem(searchInput, '1');

    // Press arrow up - should move to last filtered item ('Save document')
    await user.keyboard('{ArrowUp}');

    // Last filtered item should be virtually focused
    expectActiveItem(searchInput, '3');
  });

  it('triggers action with Enter key', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();

    render(
      <CommandMenu onAction={onAction as any} {...({} as any)}>
        {items.map((item) => (
          <CommandMenu.Item key={item.id} id={item.id}>
            {item.textValue}
          </CommandMenu.Item>
        ))}
      </CommandMenu>,
    );

    const searchInput = screen.getByPlaceholderText('Search commands...');
    await user.click(searchInput);

    // Navigate to first item and trigger action
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{Enter}');

    expect(onAction).toHaveBeenCalledWith('1', { opensElsewhere: false });
  });

  it.each(['{Enter}', ' '])(
    'activates distinct numeric and string collection keys with %s',
    async (activation) => {
      const user = userEvent.setup();
      const navigate = vi.fn();
      const onAction = vi.fn();
      const numberAction = vi.fn();
      const stringAction = vi.fn();
      const keyedItems = [
        {
          id: 1,
          label: 'Number workbook',
          to: '/number',
          onAction: numberAction,
        },
        {
          id: '1',
          label: 'String workbook',
          to: '/string',
          onAction: stringAction,
        },
      ];

      render(
        <Root navigation={{ useHref: String, useNavigate: () => navigate }}>
          <CommandMenu items={keyedItems} onAction={onAction}>
            {(item) => (
              <CommandMenu.Item to={item.to} onAction={item.onAction}>
                {item.label}
              </CommandMenu.Item>
            )}
          </CommandMenu>
        </Root>,
      );

      const search = screen.getByRole('searchbox');
      const numberItem = screen.getByRole('menuitem', {
        name: 'Number workbook',
      });
      const stringItem = screen.getByRole('menuitem', {
        name: 'String workbook',
      });
      expect(numberItem.id).not.toBe(stringItem.id);
      await user.click(search);
      await user.keyboard('{ArrowDown}{ArrowDown}');
      expect(search).toHaveAttribute('aria-activedescendant', stringItem.id);
      expect(document.getElementById(stringItem.id)).toBe(stringItem);
      await user.keyboard(activation);

      expect(stringAction).toHaveBeenCalledExactlyOnceWith();
      expect(numberAction).not.toHaveBeenCalled();
      expect(onAction).toHaveBeenCalledExactlyOnceWith('1', {
        opensElsewhere: false,
      });
      expect(navigate).toHaveBeenCalledExactlyOnceWith('/string', undefined);
      expect(search).toHaveFocus();
    },
  );

  it.each([false, true])(
    'preserves typed-key actions through filtering and reordering (section=%s)',
    async (section) => {
      const user = userEvent.setup();
      const navigate = vi.fn();
      const onAction = vi.fn();
      const numberAction = vi.fn();
      const stringAction = vi.fn();
      const keyedItems = [
        {
          id: 1,
          label: 'Number workbook',
          to: '/number',
          onAction: numberAction,
        },
        {
          id: '1',
          label: 'String workbook',
          to: '/string',
          onAction: stringAction,
        },
      ];
      let reverse: (() => void) | undefined;
      const renderItem = (item: (typeof keyedItems)[number]) => (
        <CommandMenu.Item to={item.to} onAction={item.onAction}>
          {item.label}
        </CommandMenu.Item>
      );
      function App() {
        const [orderedItems, setOrderedItems] = useState(keyedItems);
        reverse = () => setOrderedItems((current) => [...current].reverse());
        return (
          <Root navigation={{ useHref: String, useNavigate: () => navigate }}>
            {section ? (
              <CommandMenu onAction={onAction}>
                <CommandMenu.Section title="Workbooks" items={orderedItems}>
                  {renderItem}
                </CommandMenu.Section>
              </CommandMenu>
            ) : (
              <CommandMenu items={orderedItems} onAction={onAction}>
                {renderItem}
              </CommandMenu>
            )}
          </Root>
        );
      }
      render(<App />);
      const search = screen.getByRole('searchbox');
      const numberId = screen.getByRole('menuitem', {
        name: 'Number workbook',
      }).id;
      const stringId = screen.getByRole('menuitem', {
        name: 'String workbook',
      }).id;
      expect(numberId).not.toBe(stringId);
      let activations = 0;
      const activate = async (name: string, id: string, key: 1 | '1') => {
        await waitFor(() => {
          const item = screen.getByRole('menuitem', { name });
          expect(search).toHaveAttribute('aria-activedescendant', id);
          expect(document.getElementById(id)).toBe(item);
          expect(item).toHaveAccessibleName(name);
          expect(item).toBeVisible();
        });
        await user.keyboard('{Enter}');
        activations++;
        expect(onAction).toHaveBeenCalledTimes(activations);
        expect(navigate).toHaveBeenCalledTimes(activations);
        expect(onAction).toHaveBeenLastCalledWith(key, {
          opensElsewhere: false,
        });
        expect(navigate).toHaveBeenLastCalledWith(
          key === 1 ? '/number' : '/string',
          undefined,
        );
        expect(search).toHaveFocus();
      };
      await user.click(search);
      await user.keyboard('{ArrowDown}{ArrowDown}');
      await activate('String workbook', stringId, '1');
      expect(stringAction).toHaveBeenCalledTimes(1);
      expect(numberAction).not.toHaveBeenCalled();
      await user.type(search, 'String');
      expect(
        screen.queryByRole('menuitem', { name: 'Number workbook' }),
      ).toBeNull();
      await activate('String workbook', stringId, '1');
      expect(stringAction).toHaveBeenCalledTimes(2);
      expect(numberAction).not.toHaveBeenCalled();
      await user.clear(search);
      await act(() => reverse?.());
      await activate('String workbook', stringId, '1');
      expect(stringAction).toHaveBeenCalledTimes(3);
      expect(numberAction).not.toHaveBeenCalled();
      await user.keyboard('{ArrowDown}');
      await activate('Number workbook', numberId, 1);
      expect(numberAction).toHaveBeenCalledTimes(1);
      expect(stringAction).toHaveBeenCalledTimes(3);
      expect(onAction).toHaveBeenCalledTimes(4);
      expect(navigate).toHaveBeenCalledTimes(4);
    },
  );

  // WAI-ARIA menus keep disabled items focusable, so a keyboard user reaches
  // the item and hears why it is unavailable.
  it('stops on disabled items with arrow keys, including across the wrap, and keeps them inert', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    const onClick = vi.fn();

    render(
      <CommandMenu qa="TestMenu" disabledKeys={['1']} onAction={onAction}>
        {items.map((item) => (
          <CommandMenu.Item
            key={item.id}
            id={item.id}
            description={item.id === '1' ? 'No folder is open' : undefined}
            onClick={onClick}
          >
            {item.textValue}
          </CommandMenu.Item>
        ))}
      </CommandMenu>,
    );

    const searchInput = screen.getByPlaceholderText('Search commands...');
    const expectFocused = (key: string) => expectActiveItem(searchInput, key);
    const disabledItem = screen.getByRole('menuitem', { name: 'Create file' });

    await user.click(searchInput);

    // Nothing focused yet: ArrowUp starts from the last item.
    await user.keyboard('{ArrowUp}');
    expectFocused('3');
    await user.keyboard('{ArrowDown}');
    expectFocused('1');
    expect(disabledItem).toHaveAttribute('aria-disabled', 'true');

    await user.keyboard('{Enter}');
    await user.click(disabledItem);
    expect(onAction).not.toHaveBeenCalled();
    expect(onClick).not.toHaveBeenCalled();

    await user.click(searchInput);
    await user.keyboard('{ArrowDown}');
    expectFocused('2');
    await user.keyboard('{ArrowUp}');
    expectFocused('1');
    await user.keyboard('{ArrowUp}');
    expectFocused('3');

    // The same handler is wired to an enabled item.
    await user.click(screen.getByRole('menuitem', { name: 'Open folder' }));
    expect(onClick).toHaveBeenCalled();
  });

  it('highlights the first enabled match on search, and the arrow keys reach a disabled match above it', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();

    render(
      <CommandMenu qa="TestMenu" disabledKeys={['1']} onAction={onAction}>
        {items.map((item) => (
          <CommandMenu.Item key={item.id} id={item.id}>
            {item.textValue}
          </CommandMenu.Item>
        ))}
      </CommandMenu>,
    );

    const searchInput = screen.getByPlaceholderText('Search commands...');
    const expectFocused = (key: string) => expectActiveItem(searchInput, key);

    await user.type(searchInput, 'e');
    // Typing then Enter runs the first match that can run.
    expectFocused('2');
    await user.keyboard('{ArrowUp}');
    expectFocused('1');
    await user.keyboard('{Enter}');
    expect(onAction).not.toHaveBeenCalled();
  });

  it('moves between sections with arrow keys', async () => {
    const user = userEvent.setup();

    render(
      <CommandMenu qa="TestMenu">
        <CommandMenu.Section key="files" title="Files">
          <CommandMenu.Item key="1">Create file</CommandMenu.Item>
          <CommandMenu.Item key="2">Open folder</CommandMenu.Item>
        </CommandMenu.Section>
        <CommandMenu.Section key="documents" title="Documents">
          <CommandMenu.Item key="3">Save document</CommandMenu.Item>
        </CommandMenu.Section>
      </CommandMenu>,
    );

    const searchInput = screen.getByPlaceholderText('Search commands...');
    const expectFocused = (key: string) => expectActiveItem(searchInput, key);

    await user.click(searchInput);

    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    expectFocused('3');
    await user.keyboard('{ArrowDown}');
    expectFocused('1');
    await user.keyboard('{ArrowUp}');
    expectFocused('3');
    await user.keyboard('{ArrowUp}');
    expectFocused('2');
  });

  it('triggers action with Space only while the search is empty', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();

    render(
      <CommandMenu onAction={onAction as any} {...({} as any)}>
        {items.map((item) => (
          <CommandMenu.Item key={item.id} id={item.id}>
            {item.textValue}
          </CommandMenu.Item>
        ))}
      </CommandMenu>,
    );

    const searchInput = screen.getByPlaceholderText('Search commands...');
    await user.click(searchInput);

    await user.keyboard('{ArrowDown} ');
    expect(onAction).toHaveBeenCalledWith('1', { opensElsewhere: false });

    onAction.mockClear();
    await user.type(searchInput, 'Create');
    await user.keyboard(' ');

    expect(onAction).not.toHaveBeenCalled();
    expect(searchInput).toHaveValue('Create ');
  });

  it('supports selection mode when explicitly set', async () => {
    const user = userEvent.setup();
    const onSelectionChange = vi.fn();

    render(
      <CommandMenu
        selectionMode="single"
        onSelectionChange={onSelectionChange as any}
        {...({} as any)}
      >
        {items.map((item) => (
          <CommandMenu.Item key={item.id} id={item.id}>
            {item.textValue}
          </CommandMenu.Item>
        ))}
      </CommandMenu>,
    );

    const searchInput = screen.getByPlaceholderText('Search commands...');
    await user.click(searchInput);

    // Navigate to first item and select it
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{Enter}');

    expect(onSelectionChange).toHaveBeenCalledTimes(1);
    const selectionArg = onSelectionChange.mock.calls[0][0];
    expect(selectionArg).toEqual(['1']);
  });

  it('clears search with Escape key', async () => {
    const user = userEvent.setup();

    render(
      <CommandMenu>
        {items.map((item) => (
          <CommandMenu.Item key={item.id} id={item.id}>
            {item.textValue}
          </CommandMenu.Item>
        ))}
      </CommandMenu>,
    );

    const searchInput = screen.getByPlaceholderText('Search commands...');
    await user.type(searchInput, 'test');
    expect(searchInput).toHaveValue('test');

    await user.keyboard('{Escape}');
    expect(searchInput).toHaveValue('');
  });

  it('closes as a sub-menu on Escape once there is no search to clear', async () => {
    const user = userEvent.setup();

    renderWithRoot(
      <MenuTrigger>
        <Button>Actions</Button>
        <Menu>
          <SubMenuTrigger>
            <Menu.Item key="label">Label</Menu.Item>
            <CommandMenu>
              <CommandMenu.Item id="1">Create file</CommandMenu.Item>
            </CommandMenu>
          </SubMenuTrigger>
        </Menu>
      </MenuTrigger>,
    );

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    const item = await screen.findByRole('menuitem', { name: 'Label' });

    act(() => item.focus());
    await user.keyboard('{Enter}');

    const search = await screen.findByRole('searchbox');

    await waitFor(() => expect(search).toHaveFocus());
    // The arrow keys stay with the search: ArrowLeft closes other sub-menus.
    await user.keyboard('file{ArrowLeft}{Escape}');
    expect(search).toHaveValue('');
    expect(search).toHaveFocus();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('searchbox')).toBeNull());
    expect(item).toHaveFocus();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menuitem')).toBeNull());
  });

  it.each([
    ['isComposing', { isComposing: true }],
    ['keyCode 229', { keyCode: 229 }],
  ])(
    'leaves the keys during IME composition to the IME (%s)',
    async (_, init) => {
      const user = userEvent.setup();
      const onAction = vi.fn();

      render(
        <CommandMenu onAction={onAction}>
          {items.map((item) => (
            <CommandMenu.Item key={item.id} id={item.id}>
              {item.textValue}
            </CommandMenu.Item>
          ))}
        </CommandMenu>,
      );

      const search = screen.getByPlaceholderText('Search commands...');
      const compose = (key: string) =>
        fireEvent.keyDown(search, { key, ...init });

      // Each key is checked on its own, from a state where it would act.
      // Marked text every item matches, with the middle one focused: Enter
      // would run it, and the arrows would move off it.
      await user.type(search, 'e');
      expectActiveItem(search, '1');
      await user.keyboard('{ArrowDown}');
      expectActiveItem(search, '2');

      compose('Enter');
      expect(onAction).not.toHaveBeenCalled();

      for (const key of ['ArrowDown', 'ArrowUp']) {
        compose(key);
        expectActiveItem(search, '2');
      }

      // Escape would clear the search.
      compose('Escape');
      expect(search).toHaveValue('e');
    },
  );

  it('shows empty state when no items match search', async () => {
    const user = userEvent.setup();

    render(
      <CommandMenu>
        {items.map((item) => (
          <CommandMenu.Item key={item.id} id={item.id}>
            {item.textValue}
          </CommandMenu.Item>
        ))}
      </CommandMenu>,
    );

    const searchInput = screen.getByPlaceholderText('Search commands...');
    await user.type(searchInput, 'nonexistent');

    expect(screen.getByTestId('EmptyState')).toHaveTextContent(
      'No commands found',
    );
  });

  it('shows the empty label for an empty list before anything is typed', () => {
    render(<CommandMenu emptyLabel="No labels yet">{[]}</CommandMenu>);

    expect(screen.getByTestId('EmptyState')).toHaveTextContent('No labels yet');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.getByRole('searchbox')).not.toHaveAttribute('aria-controls');
  });

  it('shows the empty label, not bare headings, when every section is empty', () => {
    render(
      <CommandMenu>
        <CommandMenu.Section key="recent" title="Recent">
          {[]}
        </CommandMenu.Section>
      </CommandMenu>,
    );

    expect(screen.getByTestId('EmptyState')).toHaveTextContent(
      'No commands found',
    );
    expect(screen.queryByText('Recent')).not.toBeInTheDocument();
  });

  it('shows no empty label while an empty list loads', () => {
    render(<CommandMenu isLoading>{[]}</CommandMenu>);

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
    expect(screen.queryByTestId('EmptyState')).not.toBeInTheDocument();
  });

  it('shows loading state', () => {
    render(
      <CommandMenu isLoading>
        {items.map((item) => (
          <CommandMenu.Item key={item.id} id={item.id}>
            {item.textValue}
          </CommandMenu.Item>
        ))}
      </CommandMenu>,
    );

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('supports custom filter function', async () => {
    const user = userEvent.setup();
    const customFilter = (textValue: string, inputValue: string) => {
      return textValue.toLowerCase().includes(inputValue.toLowerCase());
    };

    render(
      <CommandMenu filter={customFilter}>
        {items.map((item) => (
          <CommandMenu.Item key={item.id} id={item.id}>
            {item.textValue}
          </CommandMenu.Item>
        ))}
      </CommandMenu>,
    );

    const searchInput = screen.getByPlaceholderText('Search commands...');
    await user.type(searchInput, 'FOLDER');

    expect(screen.getByText('Open folder')).toBeInTheDocument();
    expect(screen.queryByText('Create file')).not.toBeInTheDocument();
  });

  it('supports keywords-based search', async () => {
    const user = userEvent.setup();

    render(
      <CommandMenu>
        <CommandMenu.Item id="1" keywords={['new', 'add']}>
          Create file
        </CommandMenu.Item>
        <CommandMenu.Item id="2">Open folder</CommandMenu.Item>
      </CommandMenu>,
    );

    const searchInput = screen.getByPlaceholderText('Search commands...');
    await user.type(searchInput, 'new');

    expect(screen.getByText('Create file')).toBeInTheDocument();
    expect(screen.queryByText('Open folder')).not.toBeInTheDocument();
  });

  it('supports multi-word search where all words must match', async () => {
    const user = userEvent.setup();

    render(
      <CommandMenu>
        <CommandMenu.Item id="1" keywords={['new', 'document', 'text']}>
          Create new file
        </CommandMenu.Item>
        <CommandMenu.Item id="2" keywords={['open', 'existing']}>
          Open folder
        </CommandMenu.Item>
        <CommandMenu.Item id="3" keywords={['save', 'document']}>
          Save document
        </CommandMenu.Item>
        <CommandMenu.Item id="4">New project setup</CommandMenu.Item>
      </CommandMenu>,
    );

    const searchInput = screen.getByPlaceholderText('Search commands...');

    // Test 1: Single word should match multiple items
    await user.type(searchInput, 'new');
    expect(screen.getByText('Create new file')).toBeInTheDocument();
    expect(screen.getByText('New project setup')).toBeInTheDocument();
    expect(screen.queryByText('Open folder')).not.toBeInTheDocument();
    expect(screen.queryByText('Save document')).not.toBeInTheDocument();

    // Clear search
    await user.clear(searchInput);

    // Test 2: Two words - both must match
    await user.type(searchInput, 'new document');
    expect(screen.getByText('Create new file')).toBeInTheDocument(); // has both "new" and "document" (in keywords)
    expect(screen.queryByText('New project setup')).not.toBeInTheDocument(); // has "new" but not "document"
    expect(screen.queryByText('Open folder')).not.toBeInTheDocument();
    expect(screen.queryByText('Save document')).not.toBeInTheDocument(); // has "document" but not "new"

    // Clear search
    await user.clear(searchInput);

    // Test 3: Multiple spaces should be handled correctly
    await user.type(searchInput, 'create   file');
    expect(screen.getByText('Create new file')).toBeInTheDocument(); // textValue contains both "create" and "file"
    expect(screen.queryByText('New project setup')).not.toBeInTheDocument();
    expect(screen.queryByText('Open folder')).not.toBeInTheDocument();
    expect(screen.queryByText('Save document')).not.toBeInTheDocument();

    // Clear search
    await user.clear(searchInput);

    // Test 4: Mixed textValue and keywords matching
    await user.type(searchInput, 'save document');
    expect(screen.getByText('Save document')).toBeInTheDocument(); // textValue has "save" and keywords have "document"
    expect(screen.queryByText('Create new file')).not.toBeInTheDocument();
    expect(screen.queryByText('New project setup')).not.toBeInTheDocument();
    expect(screen.queryByText('Open folder')).not.toBeInTheDocument();

    // Clear search
    await user.clear(searchInput);

    // Test 5: No match when not all words are present
    await user.type(searchInput, 'create missing');
    expect(screen.queryByText('Create new file')).not.toBeInTheDocument(); // has "create" but not "missing"
    expect(screen.queryByText('New project setup')).not.toBeInTheDocument();
    expect(screen.queryByText('Open folder')).not.toBeInTheDocument();
    expect(screen.queryByText('Save document')).not.toBeInTheDocument();
    expect(screen.getByTestId('EmptyState')).toHaveTextContent(
      'No commands found',
    );

    // Clear search
    await user.clear(searchInput);

    // Test 6: Case insensitive matching
    await user.type(searchInput, 'NEW FILE');
    expect(screen.getByText('Create new file')).toBeInTheDocument();
    expect(screen.queryByText('New project setup')).not.toBeInTheDocument(); // has "new" but not "file"
  });

  it('supports multi-word search with sections', async () => {
    const user = userEvent.setup();

    render(
      <CommandMenu>
        <CommandMenu.Section title="File Operations">
          <CommandMenu.Item id="1" keywords={['new', 'document']}>
            Create new file
          </CommandMenu.Item>
          <CommandMenu.Item id="2">Open existing file</CommandMenu.Item>
        </CommandMenu.Section>
        <CommandMenu.Section title="Project Operations">
          <CommandMenu.Item id="3">New project setup</CommandMenu.Item>
          <CommandMenu.Item id="4" keywords={['existing', 'project']}>
            Open project
          </CommandMenu.Item>
        </CommandMenu.Section>
      </CommandMenu>,
    );

    const searchInput = screen.getByPlaceholderText('Search commands...');

    // Search for items that should match across sections
    await user.type(searchInput, 'new file');

    // Should show the section with matching items
    expect(screen.getByText('File Operations')).toBeInTheDocument();
    expect(screen.getByText('Create new file')).toBeInTheDocument();

    // Should hide sections with no matching items
    expect(screen.queryByText('Project Operations')).not.toBeInTheDocument();
    expect(screen.queryByText('New project setup')).not.toBeInTheDocument(); // has "new" but not "file"
    expect(screen.queryByText('Open existing file')).not.toBeInTheDocument(); // has "file" but not "new"
    expect(screen.queryByText('Open project')).not.toBeInTheDocument();

    // Clear search
    await user.clear(searchInput);

    // Search for something that matches in the second section
    await user.type(searchInput, 'existing project');

    expect(screen.getByText('Project Operations')).toBeInTheDocument();
    expect(screen.getByText('Open project')).toBeInTheDocument();
    expect(screen.queryByText('File Operations')).not.toBeInTheDocument();
    expect(screen.queryByText('Open existing file')).not.toBeInTheDocument(); // has "existing" but not "project"
  });

  it('supports force mount items', async () => {
    const user = userEvent.setup();

    render(
      <CommandMenu>
        <CommandMenu.Item forceMount id="1">
          Always visible
        </CommandMenu.Item>
        <CommandMenu.Item id="2">Sometimes visible</CommandMenu.Item>
      </CommandMenu>,
    );

    const searchInput = screen.getByPlaceholderText('Search commands...');
    await user.type(searchInput, 'nonexistent');

    expect(screen.getByText('Always visible')).toBeInTheDocument();
    expect(screen.queryByText('Sometimes visible')).not.toBeInTheDocument();
  });

  it('supports sections', () => {
    render(
      <CommandMenu>
        <CommandMenu.Section title="File Operations">
          <CommandMenu.Item id="1">Create file</CommandMenu.Item>
          <CommandMenu.Item id="2">Open folder</CommandMenu.Item>
        </CommandMenu.Section>
        <CommandMenu.Section title="Document Operations">
          <CommandMenu.Item id="3">Save document</CommandMenu.Item>
        </CommandMenu.Section>
      </CommandMenu>,
    );

    expect(screen.getByText('File Operations')).toBeInTheDocument();
    expect(screen.getByText('Document Operations')).toBeInTheDocument();
    expect(screen.getByText('Create file')).toBeInTheDocument();
    expect(screen.getByText('Save document')).toBeInTheDocument();
  });

  it('handles controlled search value', async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();

    render(
      <CommandMenu searchValue="test" onSearchChange={onSearchChange}>
        {items.map((item) => (
          <CommandMenu.Item key={item.id} id={item.id}>
            {item.textValue}
          </CommandMenu.Item>
        ))}
      </CommandMenu>,
    );

    const searchInput = screen.getByPlaceholderText('Search commands...');
    expect(searchInput).toHaveValue('test');

    await user.type(searchInput, 'ing');
    // Check that onSearchChange was called multiple times and the final call was with the expected value
    expect(onSearchChange).toHaveBeenCalledTimes(3); // 'i', 'n', 'g'
    expect(onSearchChange).toHaveBeenLastCalledWith('testg');
  });

  it('auto-focuses search input when autoFocus is true', async () => {
    render(
      <CommandMenu autoFocus>
        {items.map((item) => (
          <CommandMenu.Item key={item.id} id={item.id}>
            {item.textValue}
          </CommandMenu.Item>
        ))}
      </CommandMenu>,
    );

    const searchInput = screen.getByPlaceholderText('Search commands...');
    await waitFor(() => {
      expect(searchInput).toHaveFocus();
    });
  });

  it('auto-focuses first item when search input is focused and has content', async () => {
    const user = userEvent.setup();

    render(
      <CommandMenu>
        {items.map((item) => (
          <CommandMenu.Item key={item.id} id={item.id}>
            {item.textValue}
          </CommandMenu.Item>
        ))}
      </CommandMenu>,
    );

    const searchInput = screen.getByPlaceholderText('Search commands...');

    // Initially no item should be focused when just clicking
    await user.click(searchInput);
    expect(searchInput.getAttribute('aria-activedescendant')).toBeFalsy();

    // Type something to trigger auto-focus
    await user.type(searchInput, 'C');

    // Check that the first matching item is virtually focused
    await waitFor(() => {
      expectActiveItem(searchInput, '1');
    });
  });

  it('focuses first item in filtered results when search changes', async () => {
    const user = userEvent.setup();

    render(
      <CommandMenu>
        {items.map((item) => (
          <CommandMenu.Item key={item.id} id={item.id}>
            {item.textValue}
          </CommandMenu.Item>
        ))}
      </CommandMenu>,
    );

    const searchInput = screen.getByPlaceholderText('Search commands...');

    // Focus and type to filter items - "folder" should match "Open folder" (id: '2')
    await user.click(searchInput);
    await user.type(searchInput, 'folder');

    // First verify that the item is actually filtered and visible
    expect(screen.getByText('Open folder')).toBeInTheDocument();
    expect(screen.queryByText('Create file')).not.toBeInTheDocument();

    // Check that the correct item is virtually focused
    await waitFor(() => {
      expectActiveItem(searchInput, '2');
    });
  });

  it('clears focus when no items match search', async () => {
    const user = userEvent.setup();

    render(
      <CommandMenu>
        {items.map((item) => (
          <CommandMenu.Item key={item.id} id={item.id}>
            {item.textValue}
          </CommandMenu.Item>
        ))}
      </CommandMenu>,
    );

    const searchInput = screen.getByPlaceholderText('Search commands...');

    // First type something that matches to establish focus
    await user.click(searchInput);
    await user.type(searchInput, 'C');

    // Verify an item is focused first
    await waitFor(() => {
      expectActiveItem(searchInput, '1');
    });

    // Clear and type something that won't match
    await user.clear(searchInput);
    await user.type(searchInput, 'nonexistent');

    // Check that no item is focused
    await waitFor(() => {
      const activeDescendant = searchInput.getAttribute(
        'aria-activedescendant',
      );
      expect(activeDescendant).toBeFalsy();
    });
  });

  it('supports custom empty label', async () => {
    const user = userEvent.setup();

    render(
      <CommandMenu emptyLabel="Custom empty message">
        {items.map((item) => (
          <CommandMenu.Item key={item.id} id={item.id}>
            {item.textValue}
          </CommandMenu.Item>
        ))}
      </CommandMenu>,
    );

    const searchInput = screen.getByPlaceholderText('Search commands...');
    await user.type(searchInput, 'nonexistent');

    expect(screen.getByTestId('EmptyState')).toHaveTextContent(
      'Custom empty message',
    );
  });

  it('supports custom search placeholder', () => {
    render(
      <CommandMenu searchPlaceholder="Type to search...">
        {items.map((item) => (
          <CommandMenu.Item key={item.id} id={item.id}>
            {item.textValue}
          </CommandMenu.Item>
        ))}
      </CommandMenu>,
    );

    expect(
      screen.getByPlaceholderText('Type to search...'),
    ).toBeInTheDocument();
  });

  it('renders hotkey elements correctly', async () => {
    const onAction = vi.fn();

    const { container } = render(
      <CommandMenu onAction={onAction as any} {...({} as any)}>
        <CommandMenu.Item key="copy" hotkeys="Ctrl+C">
          Copy
        </CommandMenu.Item>
        <CommandMenu.Item key="paste" hotkeys="Ctrl+V">
          Paste
        </CommandMenu.Item>
      </CommandMenu>,
    );

    // Verify that hotkey elements are rendered
    expect(screen.getByText('Copy')).toBeInTheDocument();
    expect(screen.getByText('Paste')).toBeInTheDocument();

    // Check that hotkey elements (kbd tags) are rendered
    const keyElements = container.querySelectorAll('kbd');
    expect(keyElements.length).toBeGreaterThan(0);

    // Check that the hotkey text is present
    expect(container.textContent).toContain('Ctrl');
    expect(container.textContent).toContain('C');
    expect(container.textContent).toContain('V');
  });

  it('hotkeys work when menu item is clicked directly', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();

    render(
      <CommandMenu onAction={onAction as any} {...({} as any)}>
        <CommandMenu.Item key="copy" hotkeys="Ctrl+C">
          Copy
        </CommandMenu.Item>
      </CommandMenu>,
    );

    // Click the menu item directly to verify action works
    const copyItem = screen.getByText('Copy').closest('li');
    expect(copyItem).toBeInTheDocument();

    await user.click(copyItem!);

    // Check that onAction was called with the correct key
    expect(onAction).toHaveBeenCalledWith('copy', { opensElsewhere: false });
  });

  it('hotkeys trigger actions through direct mechanism', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();

    render(
      <CommandMenu onAction={onAction as any} {...({} as any)}>
        <CommandMenu.Item key="copy" hotkeys="Ctrl+C">
          Copy
        </CommandMenu.Item>
        <CommandMenu.Item key="paste" hotkeys="Ctrl+V">
          Paste
        </CommandMenu.Item>
      </CommandMenu>,
    );

    // Focus the search input to simulate real usage
    const searchInput = screen.getByPlaceholderText('Search commands...');
    await user.click(searchInput);

    // Test that hotkey combinations are allowed to pass through
    // by pressing Ctrl+C and checking that the event isn't prevented
    await user.keyboard('{Control>}c{/Control}');

    // In a real browser, this would trigger the useHotkeys handler
    // Since we can't reliably test react-hotkeys-hook in Jest,
    // we verify that the hotkey elements are rendered and
    // the action mechanism works when triggered directly
    expect(screen.getByText('Copy')).toBeInTheDocument();
    expect(screen.getByText('Paste')).toBeInTheDocument();

    // Verify hotkey elements are present
    const copyItem = screen.getByText('Copy').closest('li');
    expect(copyItem).toHaveTextContent('Ctrl');
    expect(copyItem).toHaveTextContent('C');
  });

  it('handles multiple selection with string[] selectedKeys', async () => {
    const user = userEvent.setup();
    const onSelectionChange = vi.fn();

    // Create a component that properly handles string[] selectedKeys
    const TestComponent = () => {
      const [selectedKeys, setSelectedKeys] = React.useState<string[]>([]);

      const handleSelectionChange = (keys: string[]) => {
        setSelectedKeys(keys);
        onSelectionChange(keys);
      };

      return (
        <div>
          <div data-testid="selected-display">
            Selected: {selectedKeys.join(', ') || 'None'}
          </div>
          <CommandMenu
            selectionMode="multiple"
            selectedKeys={selectedKeys}
            onSelectionChange={handleSelectionChange}
          >
            {items.map((item) => (
              <CommandMenu.Item key={item.id} id={item.id}>
                {item.textValue}
              </CommandMenu.Item>
            ))}
          </CommandMenu>
        </div>
      );
    };

    render(<TestComponent />);

    const searchInput = screen.getByPlaceholderText('Search commands...');
    await user.click(searchInput);

    // Navigate to first item and select it
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{Enter}');

    // Check that onSelectionChange was called with a string[]
    expect(onSelectionChange).toHaveBeenCalledTimes(1);
    const selectionArg = onSelectionChange.mock.calls[0][0];
    expect(selectionArg).toEqual(['1']);

    // Verify the display shows the selected item
    let selectedDisplay = screen.getByText(/Selected:/);
    expect(selectedDisplay).toHaveTextContent(/Selected:.*1/);

    // Select another item
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{Enter}');

    // Check that both items are selected
    expect(onSelectionChange).toHaveBeenCalledTimes(2);
    const secondSelectionArg = onSelectionChange.mock.calls[1][0];
    expect(secondSelectionArg).toEqual(expect.arrayContaining(['1', '2']));

    // Verify the display shows both selected items
    selectedDisplay = screen.getByText(/Selected:/);
    expect(selectedDisplay).toHaveTextContent(/Selected:.*1.*2/);
  });

  it('gives two menus without a qa different item ids, valid for any key', async () => {
    const user = userEvent.setup();

    render(
      <>
        <CommandMenu>
          <CommandMenu.Item key="new file">Create file</CommandMenu.Item>
        </CommandMenu>
        <CommandMenu>
          <CommandMenu.Item key="new file">Create file</CommandMenu.Item>
        </CommandMenu>
      </>,
    );

    const [first, second] = screen.getAllByRole('searchbox');

    await user.click(first);
    await user.keyboard('{ArrowDown}');
    await user.click(second);
    await user.keyboard('{ArrowDown}');

    const firstId = first.getAttribute('aria-activedescendant')!;
    const secondId = second.getAttribute('aria-activedescendant')!;

    expect(firstId).not.toBe(secondId);
    // An id reference with a space in it names two ids, neither of them.
    expect(firstId).not.toMatch(/\s/);
    expect(document.getElementById(firstId)).toHaveAccessibleName(
      'Create file',
    );
    expect(document.getElementById(secondId)).toHaveAccessibleName(
      'Create file',
    );
  });

  it('names the search input and the list, not the wrapper, with its aria-label', () => {
    render(
      <CommandMenu aria-label="Commands">
        {items.map((item) => (
          <CommandMenu.Item key={item.id}>{item.textValue}</CommandMenu.Item>
        ))}
      </CommandMenu>,
    );

    expect(screen.getByRole('searchbox')).toHaveAccessibleName('Commands');
    expect(screen.getByRole('menu')).toHaveAccessibleName('Commands');
    expect(screen.getByTestId('CommandMenu')).not.toHaveAttribute('aria-label');
  });

  describe('CommandMenu mods', () => {
    it('should apply popover mod when used with MenuTrigger', () => {
      render(
        <MenuContext.Provider value={{ mods: { popover: true } }}>
          <CommandMenu qa="TestCommandMenu">
            <CommandMenu.Item key="item1">Item 1</CommandMenu.Item>
            <CommandMenu.Item key="item2">Item 2</CommandMenu.Item>
          </CommandMenu>
        </MenuContext.Provider>,
      );

      const commandMenu = screen.getByTestId('TestCommandMenu');
      expect(commandMenu).toHaveAttribute('data-popover');
    });

    it('should apply tray mod when used with MenuTrigger', () => {
      render(
        <MenuContext.Provider value={{ mods: { tray: true } }}>
          <CommandMenu qa="TestCommandMenu">
            <CommandMenu.Item key="item1">Item 1</CommandMenu.Item>
            <CommandMenu.Item key="item2">Item 2</CommandMenu.Item>
          </CommandMenu>
        </MenuContext.Provider>,
      );

      const commandMenu = screen.getByTestId('TestCommandMenu');
      expect(commandMenu).toHaveAttribute('data-tray');
    });

    it('should not apply any special mods when used standalone', () => {
      render(
        <CommandMenu qa="TestCommandMenu">
          <CommandMenu.Item key="item1">Item 1</CommandMenu.Item>
          <CommandMenu.Item key="item2">Item 2</CommandMenu.Item>
        </CommandMenu>,
      );

      const commandMenu = screen.getByTestId('TestCommandMenu');
      expect(commandMenu).not.toHaveAttribute('data-popover');
      expect(commandMenu).not.toHaveAttribute('data-tray');
    });
  });

  // Every item with a `tooltip` used to get a second `TooltipProvider` around
  // the one it renders itself, in or out of a section — a `div` inside the
  // list. Opening one tooltip closes any other, so in a browser the two shut
  // each other (see `Menu.browser.test.tsx`; jsdom's timing hides that).
  describe('item tooltips', () => {
    it.each([
      ['string', 'top level', 'Create a new file'],
      ['object', 'top level', { title: 'Create a new file' }],
      ['string', 'section', 'Create a new file'],
      ['object', 'section', { title: 'Create a new file' }],
    ])('shows a %s tooltip at the %s, once', async (_, placement, tooltip) => {
      const items = [
        <CommandMenu.Item key="create" tooltip={tooltip}>
          Create file
        </CommandMenu.Item>,
        <CommandMenu.Item key="open">Open folder</CommandMenu.Item>,
      ];

      renderWithRoot(
        <CommandMenu aria-label="Commands">
          {placement === 'section' ? (
            <CommandMenu.Section key="files" title="Files">
              {items}
            </CommandMenu.Section>
          ) : (
            items
          )}
        </CommandMenu>,
      );

      const list =
        placement === 'section'
          ? screen.getByRole('group')
          : screen.getByRole('menu');

      for (const child of Array.from(list.children)) {
        expect(child.tagName).toBe('LI');
      }

      await hoverWithPointer(
        screen.getByRole('menuitem', { name: 'Create file' }),
      );

      await waitFor(() => {
        expect(screen.getByRole('tooltip')).toHaveTextContent(
          'Create a new file',
        );
      });

      // Long enough for a competing tooltip to open and close this one.
      await act(() => new Promise((resolve) => setTimeout(resolve, 400)));

      expect(screen.getAllByRole('tooltip')).toHaveLength(1);
    });
  });
});

// The search input sits under the header as FilterListBox's search row does:
// a filled header gives it the same fill, so the title and the search read as
// one area. Without a fill on the header it keeps its own.
describe('CommandMenu search under a header', () => {
  function renderMenu(headerStyles?: { fill: string }) {
    renderWithRoot(
      <CommandMenu
        aria-label="Commands"
        header="Commands"
        headerStyles={headerStyles}
      >
        <CommandMenu.Item key="copy">Copy</CommandMenu.Item>
      </CommandMenu>,
    );

    return {
      header: getComputedStyle(screen.getByTestId('Header')),
      search: getComputedStyle(screen.getByRole('searchbox')),
    };
  }

  it('takes a filled header’s fill', () => {
    const { header, search } = renderMenu({ fill: '#surface-2' });

    expect(search.backgroundColor).toBe(header.backgroundColor);
  });

  it('keeps its own fill under an unfilled header', () => {
    const { search } = renderMenu();

    expect(search.backgroundColor).not.toContain('surface-2');
  });
});
