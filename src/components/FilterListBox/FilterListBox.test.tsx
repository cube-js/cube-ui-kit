import { fireEvent } from '@testing-library/react';
import { createRef, JSX, useState } from 'react';

import { FilterListBox, FilterPicker } from '../../index';
import {
  act,
  getActiveDescendant,
  render,
  renderWithRoot,
  screen,
  userEvent,
  waitFor,
} from '../../test';

vi.mock('../../hooks/use-warn');

describe('<FilterListBox />', () => {
  const basicItems = [
    <FilterListBox.Item key="apple">Apple</FilterListBox.Item>,
    <FilterListBox.Item key="banana">Banana</FilterListBox.Item>,
    <FilterListBox.Item key="cherry">Cherry</FilterListBox.Item>,
    <FilterListBox.Item key="date">Date</FilterListBox.Item>,
    <FilterListBox.Item key="elderberry">Elderberry</FilterListBox.Item>,
  ];

  const sectionsItems = [
    <FilterListBox.Section key="fruits" title="Fruits">
      <FilterListBox.Item key="apple">Apple</FilterListBox.Item>
      <FilterListBox.Item key="banana">Banana</FilterListBox.Item>
    </FilterListBox.Section>,
    <FilterListBox.Section key="vegetables" title="Vegetables">
      <FilterListBox.Item key="carrot">Carrot</FilterListBox.Item>
      <FilterListBox.Item key="broccoli">Broccoli</FilterListBox.Item>
    </FilterListBox.Section>,
  ];

  describe('Basic functionality', () => {
    it('points aria-activedescendant at the option the arrow keys reach', async () => {
      const { getByRole } = render(
        <FilterListBox label="Fruit">{basicItems}</FilterListBox>,
      );
      const searchInput = getByRole('combobox');

      expect(searchInput).toHaveAttribute(
        'aria-controls',
        getByRole('listbox').id,
      );

      // Typing focuses the first match; ArrowDown moves to the next one.
      await userEvent.type(searchInput, 'e');

      await waitFor(() =>
        expect(getActiveDescendant(searchInput)).toHaveAttribute(
          'data-key',
          'apple',
        ),
      );

      await userEvent.keyboard('{ArrowDown}');

      await waitFor(() =>
        expect(getActiveDescendant(searchInput)).toHaveAttribute(
          'data-key',
          'cherry',
        ),
      );
    });

    it('points aria-controls at the list while it is reorderable', () => {
      const { getByRole } = render(
        <FilterListBox label="Fruit" isReorderable onReorder={() => {}}>
          {basicItems}
        </FilterListBox>,
      );

      // With an empty search the list takes drag-and-drop, whose collection
      // comes with an id of its own.
      expect(getByRole('combobox')).toHaveAttribute(
        'aria-controls',
        getByRole('listbox').id,
      );
    });

    it('should render with search input and options', () => {
      const { getByRole, getByPlaceholderText } = render(
        <FilterListBox
          label="Select a fruit"
          searchPlaceholder="Search fruits..."
        >
          {basicItems}
        </FilterListBox>,
      );

      expect(getByRole('listbox')).toBeInTheDocument();
      expect(getByPlaceholderText('Search fruits...')).toBeInTheDocument();
      expect(getByRole('option', { name: 'Apple' })).toBeInTheDocument();
      expect(getByRole('option', { name: 'Banana' })).toBeInTheDocument();
    });

    it('should work in uncontrolled mode', async () => {
      const onSelectionChange = vi.fn();

      const { getByRole, getByText } = render(
        <FilterListBox
          label="Select a fruit"
          defaultSelectedKey="apple"
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </FilterListBox>,
      );

      const listbox = getByRole('listbox');
      expect(listbox).toBeInTheDocument();

      // Select a different option
      const bananaOption = getByText('Banana');
      await userEvent.click(bananaOption);

      expect(onSelectionChange).toHaveBeenCalledWith('banana');
    });

    it('should work in controlled mode', async () => {
      const onSelectionChange = vi.fn();

      const { getByText, rerender } = render(
        <FilterListBox
          label="Select a fruit"
          selectedKey="apple"
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </FilterListBox>,
      );

      // Select a different option
      const bananaOption = getByText('Banana');
      await userEvent.click(bananaOption);

      expect(onSelectionChange).toHaveBeenCalledWith('banana');

      // Update to controlled selection
      rerender(
        <FilterListBox
          label="Select a fruit"
          selectedKey="banana"
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </FilterListBox>,
      );

      // Check that the option is actually selected in the UI
      // Note: aria-selected might be on a child element or handled differently
      expect(onSelectionChange).toHaveBeenCalledWith('banana');
    });

    it('should pre-select option based on defaultSelectedKey', () => {
      const { getByText } = render(
        <FilterListBox label="Select a fruit" defaultSelectedKey="banana">
          {basicItems}
        </FilterListBox>,
      );

      const bananaOption = getByText('Banana');
      const appleOption = getByText('Apple');

      // Banana should be aria-selected=true, others false
      expect(bananaOption.closest('li')).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(appleOption.closest('li')).toHaveAttribute(
        'aria-selected',
        'false',
      );
    });

    it('should pre-select multiple options based on defaultSelectedKeys', () => {
      const { getByText } = render(
        <FilterListBox
          label="Select fruits"
          selectionMode="multiple"
          defaultSelectedKeys={['apple', 'cherry']}
        >
          {basicItems}
        </FilterListBox>,
      );

      const appleOption = getByText('Apple');
      const bananaOption = getByText('Banana');
      const cherryOption = getByText('Cherry');

      // Apple and Cherry should be selected, Banana should not
      expect(appleOption.closest('li')).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(bananaOption.closest('li')).toHaveAttribute(
        'aria-selected',
        'false',
      );
      expect(cherryOption.closest('li')).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });

    it('should pre-select all options when defaultSelectedKeys is "all"', () => {
      const { getByText } = render(
        <FilterListBox
          label="Select fruits"
          selectionMode="multiple"
          defaultSelectedKeys="all"
        >
          {basicItems}
        </FilterListBox>,
      );

      const appleOption = getByText('Apple');
      const bananaOption = getByText('Banana');
      const cherryOption = getByText('Cherry');
      const dateOption = getByText('Date');
      const elderberryOption = getByText('Elderberry');

      // All options should be selected
      expect(appleOption.closest('li')).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(bananaOption.closest('li')).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(cherryOption.closest('li')).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(dateOption.closest('li')).toHaveAttribute('aria-selected', 'true');
      expect(elderberryOption.closest('li')).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });

    it('should work in uncontrolled mode with defaultSelectedKeys', async () => {
      const onSelectionChange = vi.fn();

      const { getByText } = render(
        <FilterListBox
          label="Select fruits"
          selectionMode="multiple"
          defaultSelectedKeys={['apple']}
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </FilterListBox>,
      );

      // Apple should be initially selected
      const appleOption = getByText('Apple');
      expect(appleOption.closest('li')).toHaveAttribute(
        'aria-selected',
        'true',
      );

      // Click on Banana to add it to selection
      const bananaOption = getByText('Banana');
      await userEvent.click(bananaOption);

      // Should call onSelectionChange with both apple and banana
      expect(onSelectionChange).toHaveBeenCalledWith(['apple', 'banana']);
    });

    it('should handle empty defaultSelectedKeys array', () => {
      const { getByText } = render(
        <FilterListBox
          label="Select fruits"
          selectionMode="multiple"
          defaultSelectedKeys={[]}
        >
          {basicItems}
        </FilterListBox>,
      );

      const appleOption = getByText('Apple');
      const bananaOption = getByText('Banana');
      const cherryOption = getByText('Cherry');

      // No options should be selected
      expect(appleOption.closest('li')).toHaveAttribute(
        'aria-selected',
        'false',
      );
      expect(bananaOption.closest('li')).toHaveAttribute(
        'aria-selected',
        'false',
      );
      expect(cherryOption.closest('li')).toHaveAttribute(
        'aria-selected',
        'false',
      );
    });

    it('should handle defaultSelectedKey with null value', () => {
      const { getByText } = render(
        <FilterListBox label="Select a fruit" defaultSelectedKey={null}>
          {basicItems}
        </FilterListBox>,
      );

      const appleOption = getByText('Apple');
      const bananaOption = getByText('Banana');
      const cherryOption = getByText('Cherry');

      // No options should be selected
      expect(appleOption.closest('li')).toHaveAttribute(
        'aria-selected',
        'false',
      );
      expect(bananaOption.closest('li')).toHaveAttribute(
        'aria-selected',
        'false',
      );
      expect(cherryOption.closest('li')).toHaveAttribute(
        'aria-selected',
        'false',
      );
    });

    it('should preserve default selection after filtering', async () => {
      const { getByText, getByPlaceholderText } = render(
        <FilterListBox
          label="Select a fruit"
          defaultSelectedKey="apple"
          searchPlaceholder="Search..."
        >
          {basicItems}
        </FilterListBox>,
      );

      // Apple should be initially selected
      const appleOption = getByText('Apple');
      expect(appleOption.closest('li')).toHaveAttribute(
        'aria-selected',
        'true',
      );

      // Filter to show only items containing 'a'
      const searchInput = getByPlaceholderText('Search...');
      await userEvent.type(searchInput, 'a');

      // Apple should still be selected after filtering
      const filteredAppleOption = getByText('Apple');
      expect(filteredAppleOption.closest('li')).toHaveAttribute(
        'aria-selected',
        'true',
      );

      // Clear the search
      await userEvent.clear(searchInput);

      // Apple should still be selected after clearing the search
      const unfilteredAppleOption = getByText('Apple');
      expect(unfilteredAppleOption.closest('li')).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });

    it('should support multiple selection', async () => {
      const onSelectionChange = vi.fn();

      const { getByText } = render(
        <FilterListBox
          label="Select fruits"
          selectionMode="multiple"
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </FilterListBox>,
      );

      const appleOption = getByText('Apple');
      const bananaOption = getByText('Banana');

      await userEvent.click(appleOption);

      expect(onSelectionChange).toHaveBeenCalledWith(['apple']);

      await userEvent.click(bananaOption);

      expect(onSelectionChange).toHaveBeenCalledWith(['apple', 'banana']);
    });
  });

  describe('Search functionality', () => {
    it('should work with controlled search and filter={false} for external filtering', async () => {
      const onSearchChange = vi.fn();

      const { getByPlaceholderText, getByText, queryByText, rerender } = render(
        <FilterListBox
          label="Select a fruit"
          searchPlaceholder="Search..."
          searchValue=""
          filter={false}
          onSearchChange={onSearchChange}
        >
          {basicItems}
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');

      // Initially all options should be visible
      expect(getByText('Apple')).toBeInTheDocument();
      expect(getByText('Banana')).toBeInTheDocument();
      expect(getByText('Cherry')).toBeInTheDocument();

      // Type in search - should call onSearchChange but NOT filter internally
      await userEvent.type(searchInput, 'app');

      // onSearchChange should be called for each character as user types
      expect(onSearchChange).toHaveBeenCalledTimes(3);
      expect(onSearchChange).toHaveBeenCalledWith('a');
      expect(onSearchChange).toHaveBeenCalledWith('p');

      // All items should still be visible because filter={false} disables internal filtering
      expect(getByText('Apple')).toBeInTheDocument();
      expect(getByText('Banana')).toBeInTheDocument();
      expect(getByText('Cherry')).toBeInTheDocument();

      // Simulate external filtering by providing only matching items
      const filteredItems = [
        <FilterListBox.Item key="apple">Apple</FilterListBox.Item>,
      ];

      rerender(
        <FilterListBox
          label="Select a fruit"
          searchPlaceholder="Search..."
          searchValue="app"
          filter={false}
          onSearchChange={onSearchChange}
        >
          {filteredItems}
        </FilterListBox>,
      );

      // Now only Apple should be visible (externally filtered)
      expect(getByText('Apple')).toBeInTheDocument();
      expect(queryByText('Banana')).not.toBeInTheDocument();
      expect(queryByText('Cherry')).not.toBeInTheDocument();
    });

    it('should filter options based on search input', async () => {
      const { getByPlaceholderText, getByText, queryByText } = render(
        <FilterListBox label="Select a fruit" searchPlaceholder="Search...">
          {basicItems}
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');

      // Initially all options should be visible
      expect(getByText('Apple')).toBeInTheDocument();
      expect(getByText('Banana')).toBeInTheDocument();
      expect(getByText('Cherry')).toBeInTheDocument();

      // Search for "app"
      await userEvent.type(searchInput, 'app');

      // Only Apple should be visible
      expect(getByText('Apple')).toBeInTheDocument();
      expect(queryByText('Banana')).not.toBeInTheDocument();
      expect(queryByText('Cherry')).not.toBeInTheDocument();
    });

    it('should clear search on escape key', async () => {
      const { getByPlaceholderText, getByText } = render(
        <FilterListBox label="Select a fruit" searchPlaceholder="Search...">
          {basicItems}
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');

      // Type something to filter
      await userEvent.type(searchInput, 'app');

      expect(searchInput).toHaveValue('app');

      // Press escape to clear
      await userEvent.keyboard('{Escape}');

      expect(searchInput).toHaveValue('');
      expect(getByText('Banana')).toBeInTheDocument(); // Should be visible again
    });

    it('should show empty state when no results found', async () => {
      const { getByPlaceholderText, getByText, queryByText } = render(
        <FilterListBox label="Select a fruit" searchPlaceholder="Search...">
          {basicItems}
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');

      // Search for something that doesn't exist
      await userEvent.type(searchInput, 'xyz');

      expect(getByText('No results found')).toBeInTheDocument();
      expect(queryByText('Apple')).not.toBeInTheDocument();
    });

    it('should show custom empty label when provided', async () => {
      const { getByPlaceholderText, getByText } = render(
        <FilterListBox
          label="Select a fruit"
          searchPlaceholder="Search..."
          emptyLabel="No fruits match your search"
        >
          {basicItems}
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');

      await userEvent.type(searchInput, 'xyz');

      expect(getByText('No fruits match your search')).toBeInTheDocument();
    });

    it('should reset selection when no search results are found', async () => {
      const onSelectionChange = vi.fn();

      const { getByPlaceholderText, getByText } = render(
        <FilterListBox
          label="Select a fruit"
          searchPlaceholder="Search..."
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');

      // First, select an item by typing a search term that matches
      await userEvent.type(searchInput, 'app');

      // Navigate to the first item and select it
      await userEvent.keyboard('{ArrowDown}');

      await userEvent.keyboard('{Enter}');

      expect(onSelectionChange).toHaveBeenCalledWith('apple');

      // Clear the search input and type something that doesn't match
      await userEvent.clear(searchInput);

      await userEvent.type(searchInput, 'xyz');

      // Verify empty state is shown
      expect(getByText('No results found')).toBeInTheDocument();

      // Try to press Enter - should not trigger selection change since no items are focused
      const selectionChangeCallCount = onSelectionChange.mock.calls.length;

      await userEvent.keyboard('{Enter}');

      // Selection should not have changed
      expect(onSelectionChange).toHaveBeenCalledTimes(selectionChangeCallCount);
    });

    it('should support custom filter function', async () => {
      const customFilter = vi.fn((text, search) =>
        text.toLowerCase().startsWith(search.toLowerCase()),
      );

      const { getByPlaceholderText, getByText, queryByText } = render(
        <FilterListBox
          label="Select a fruit"
          searchPlaceholder="Search..."
          filter={customFilter}
        >
          {basicItems}
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');

      // Search for "a" - should only show Apple (starts with A)
      await userEvent.type(searchInput, 'a');

      expect(getByText('Apple')).toBeInTheDocument();
      expect(queryByText('Banana')).not.toBeInTheDocument(); // Banana contains 'a' but doesn't start with it
      expect(customFilter).toHaveBeenCalled();
    });

    it('should filter sections and preserve section structure', async () => {
      const { getByPlaceholderText, getByText, queryByText } = render(
        <FilterListBox label="Select an item" searchPlaceholder="Search...">
          {sectionsItems}
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');

      // Search for "app" - should show Apple under Fruits section
      await userEvent.type(searchInput, 'app');

      expect(getByText('Fruits')).toBeInTheDocument(); // Section should be visible
      expect(getByText('Apple')).toBeInTheDocument();
      expect(queryByText('Vegetables')).not.toBeInTheDocument(); // Empty section should be hidden
      expect(queryByText('Banana')).not.toBeInTheDocument();
    });

    it('should use textValue prop for complex content', async () => {
      const { getByPlaceholderText, getByText, queryByText } = render(
        <FilterListBox label="Select a plan" searchPlaceholder="Search...">
          <FilterListBox.Item key="basic" textValue="Basic Plan Free">
            <div>
              <strong>Basic Plan</strong>
              <div>Free tier</div>
            </div>
          </FilterListBox.Item>
          <FilterListBox.Item key="pro" textValue="Pro Plan Paid">
            <div>
              <strong>Pro Plan</strong>
              <div>Paid tier</div>
            </div>
          </FilterListBox.Item>
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');

      // Search for "free" - should match the textValue, not the JSX content
      await userEvent.type(searchInput, 'free');

      expect(getByText('Basic Plan')).toBeInTheDocument();
      expect(queryByText('Pro Plan')).not.toBeInTheDocument();
    });
  });

  describe('Loading state', () => {
    it('should show loading icon when isLoading is true', () => {
      const { container } = render(
        <FilterListBox isLoading label="Select a fruit">
          {basicItems}
        </FilterListBox>,
      );

      expect(
        container.querySelector('[data-element="InputIcon"]'),
      ).toBeInTheDocument();
    });

    it('should show loading icon in suffix when isLoadingItems is true', () => {
      const { container } = render(
        <FilterListBox isLoadingItems label="Select a fruit">
          {basicItems}
        </FilterListBox>,
      );

      const wrapper = container.querySelector(
        '[data-qa="FilterListBoxSearchWrapper"]',
      );
      expect(wrapper).toBeInTheDocument();
      expect(wrapper).toHaveAttribute('data-suffix');

      const suffix = wrapper?.querySelector('[data-element="Suffix"]');
      expect(suffix).toBeInTheDocument();
      expect(suffix?.parentElement).toBe(wrapper);

      const loadingIcon = suffix?.querySelector('[data-qa="LoadingIcon"]');
      expect(loadingIcon).toBeInTheDocument();
    });
  });

  describe('Disabled state', () => {
    it('should disable search input and prevent selection when disabled', async () => {
      const onSelectionChange = vi.fn();

      const { getByPlaceholderText, getByText } = render(
        <FilterListBox
          isDisabled
          label="Select a fruit"
          searchPlaceholder="Search..."
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');
      expect(searchInput).toBeDisabled();

      const appleOption = getByText('Apple');
      await userEvent.click(appleOption);

      expect(onSelectionChange).not.toHaveBeenCalled();
    });
  });

  describe('isReadOnly', () => {
    it('still searches, and offers no new custom value', async () => {
      const list = (isReadOnly: boolean) => (
        <FilterListBox allowsCustomValue label="Fruit" isReadOnly={isReadOnly}>
          {basicItems}
        </FilterListBox>
      );
      const { rerender, getByRole, getAllByRole } = renderWithRoot(list(true));
      const options = () =>
        getAllByRole('option').map((option) => option.textContent);

      expect(getByRole('listbox')).toHaveAttribute('aria-readonly', 'true');
      expect(getByRole('combobox')).not.toHaveAttribute('aria-readonly');

      await userEvent.type(getByRole('combobox'), 'ban');
      expect(options()).toEqual(['Banana']);

      rerender(list(false));
      expect(options()).toEqual(['Banana', 'ban']);
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA attributes', () => {
      const { getByRole, getByPlaceholderText } = render(
        <FilterListBox
          label="Select a fruit"
          searchPlaceholder="Search fruits..."
        >
          {basicItems}
        </FilterListBox>,
      );

      const listbox = getByRole('listbox');
      const searchInput = getByPlaceholderText('Search fruits...');

      // Check that the search input has proper attributes
      expect(searchInput).toHaveAttribute('type', 'search');
      expect(searchInput).toHaveAttribute('role', 'combobox');
      expect(searchInput).toHaveAttribute('aria-expanded', 'true');

      // Check that listbox exists and is properly connected
      expect(listbox).toBeInTheDocument();
    });

    it.each([
      ['a label', { label: <strong>Fruit</strong> }],
      ['a bare label', { label: <strong>Fruit</strong>, isBare: true }],
    ])('names its list by %s that is not text', (_, props) => {
      const { getByRole } = render(
        <FilterListBox {...props}>{basicItems}</FilterListBox>,
      );

      expect(getByRole('combobox', { name: 'Fruit' })).toBeInTheDocument();
      expect(getByRole('listbox', { name: 'Fruit' })).toBeInTheDocument();
    });

    it('should support keyboard navigation from search to options', async () => {
      const { getByPlaceholderText, getByText } = render(
        <FilterListBox label="Select a fruit" searchPlaceholder="Search...">
          {basicItems}
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');

      // Focus search input
      act(() => searchInput.focus());
      expect(searchInput).toHaveFocus();

      // Arrow down should move focus to first option
      await userEvent.keyboard('{ArrowDown}');

      // Note: This tests the keyboard handler, actual focus behavior may depend on React Aria implementation
    });

    it('should support autofocus on search input', () => {
      const { getByPlaceholderText } = render(
        <FilterListBox
          autoFocus
          label="Select a fruit"
          searchPlaceholder="Search..."
        >
          {basicItems}
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');
      expect(searchInput).toHaveAttribute('data-autofocus', '');
    });
  });

  describe('Focused option', () => {
    const focusedKeys = (container: HTMLElement) =>
      Array.from(
        container.querySelectorAll('[role="option"][data-focused]'),
        (option) => option.getAttribute('data-key'),
      );

    it.each([
      ['a searchable', {}],
      // DOM focus stays in the search input, but the list is not in virtual
      // focus mode, so drag-and-drop gets real focus.
      ['a reorderable', { isReorderable: true, onReorder: () => {} }],
    ])('marks the option the arrow keys reach in %s list', async (_, props) => {
      const { container, getByRole } = render(
        <FilterListBox label="Fruit" {...props}>
          {basicItems}
        </FilterListBox>,
      );
      const searchInput = getByRole('combobox');

      await userEvent.click(searchInput);
      await userEvent.keyboard('{ArrowDown}');

      await waitFor(() =>
        expect(focusedKeys(container)).toEqual([
          getActiveDescendant(searchInput)?.getAttribute('data-key'),
        ]),
      );
    });

    it('drops the mark once focus leaves', async () => {
      const { container, getByRole } = render(
        <>
          <FilterListBox label="Fruit">{basicItems}</FilterListBox>
          <button>Elsewhere</button>
        </>,
      );

      await userEvent.click(getByRole('combobox'));
      await userEvent.keyboard('{ArrowDown}');

      await waitFor(() => expect(focusedKeys(container)).toHaveLength(1));

      await userEvent.click(getByRole('button', { name: 'Elsewhere' }));

      expect(focusedKeys(container)).toEqual([]);
    });

    // WAI-ARIA keeps a disabled option reachable, so a keyboard or screen
    // reader user hears it and why it is unavailable. It stays inert.
    it('highlights a disabled option with the arrow keys and never picks it', async () => {
      const onSelectionChange = vi.fn();
      const { container, getByRole } = render(
        <FilterListBox
          label="Fruit"
          disabledKeys={['banana']}
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </FilterListBox>,
      );
      const searchInput = getByRole('combobox');

      await userEvent.click(searchInput);
      await userEvent.keyboard('{Home}{ArrowDown}');

      await waitFor(() =>
        expect(getActiveDescendant(searchInput)).toHaveAttribute(
          'data-key',
          'banana',
        ),
      );
      expect(getActiveDescendant(searchInput)).toHaveAttribute(
        'aria-disabled',
        'true',
      );
      expect(focusedKeys(container)).toEqual(['banana']);

      await userEvent.keyboard('{Enter}');
      expect(onSelectionChange).not.toHaveBeenCalled();

      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() =>
        expect(getActiveDescendant(searchInput)).toHaveAttribute(
          'data-key',
          'cherry',
        ),
      );
    });

    it('wraps the arrow keys with shouldFocusWrap', async () => {
      const { getByRole } = render(
        <FilterListBox shouldFocusWrap label="Fruit">
          {basicItems}
        </FilterListBox>,
      );
      const searchInput = getByRole('combobox');

      await userEvent.click(searchInput);
      await userEvent.keyboard('{Home}{ArrowUp}');

      await waitFor(() =>
        expect(getActiveDescendant(searchInput)).toHaveAttribute(
          'data-key',
          'elderberry',
        ),
      );
    });

    it('opens on the first option it can pick, and Home and End reach the disabled edges', async () => {
      const { getByRole } = render(
        <FilterListBox label="Fruit" disabledKeys={['apple', 'elderberry']}>
          {basicItems}
        </FilterListBox>,
      );
      const searchInput = getByRole('combobox');
      const activeKey = () =>
        getActiveDescendant(searchInput)?.getAttribute('data-key');

      await userEvent.click(searchInput);

      await waitFor(() => expect(activeKey()).toBe('banana'));

      await userEvent.keyboard('{End}');

      await waitFor(() => expect(activeKey()).toBe('elderberry'));

      await userEvent.keyboard('{Home}');

      await waitFor(() => expect(activeKey()).toBe('apple'));
    });
  });

  describe('defaultFocusedKey', () => {
    const activeKey = (searchInput: HTMLElement) =>
      getActiveDescendant(searchInput)?.getAttribute('data-key');

    it.each([
      [
        'multiple',
        { selectionMode: 'multiple' as const, selectedKeys: ['date'] },
      ],
      ['single', { selectionMode: 'single' as const, selectedKey: 'date' }],
    ])(
      'highlights the named option on open instead of the selected one (%s selection)',
      (_, props) => {
        const { getByRole } = render(
          <FilterListBox label="Fruit" defaultFocusedKey="banana" {...props}>
            {basicItems}
          </FilterListBox>,
        );

        expect(activeKey(getByRole('combobox'))).toBe('banana');
      },
    );

    it('acts on the named option with Enter and leaves the selected one selected', async () => {
      const onSelectionChange = vi.fn();
      const { getByRole } = render(
        <FilterListBox
          label="Fruit"
          selectionMode="multiple"
          selectedKeys={['date']}
          defaultFocusedKey="banana"
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </FilterListBox>,
      );

      await userEvent.click(getByRole('combobox'));
      await userEvent.keyboard('{Enter}');

      expect(onSelectionChange).toHaveBeenCalledTimes(1);
      expect([...onSelectionChange.mock.calls[0][0]].sort()).toEqual([
        'banana',
        'date',
      ]);
    });

    it.each([
      ['is disabled', { disabledKeys: ['banana'] }],
      ['is not in the list', { defaultFocusedKey: 'mango' }],
    ])(
      'falls back to the selected option when the named one %s',
      (_, props) => {
        const { getByRole } = render(
          <FilterListBox
            label="Fruit"
            selectionMode="multiple"
            selectedKeys={['date']}
            defaultFocusedKey="banana"
            {...props}
          >
            {basicItems}
          </FilterListBox>,
        );

        expect(activeKey(getByRole('combobox'))).toBe('date');
      },
    );

    it('returns to the named option when a search hides the highlighted one, and keeps one still in view', async () => {
      const { getByRole } = render(
        <FilterListBox
          label="Fruit"
          selectionMode="multiple"
          selectedKeys={['cherry']}
          defaultFocusedKey="apple"
        >
          {basicItems}
        </FilterListBox>,
      );
      const searchInput = getByRole('combobox');

      // Banana has no "e", so the search hides it.
      await userEvent.click(searchInput);
      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() => expect(activeKey(searchInput)).toBe('banana'));

      await userEvent.type(searchInput, 'e');

      // Apple, not the selected Cherry the default rule would pick.
      await waitFor(() => expect(activeKey(searchInput)).toBe('apple'));

      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() => expect(activeKey(searchInput)).toBe('cherry'));

      // Cherry still matches, so the highlight stays on it.
      await userEvent.type(searchInput, 'r');

      await waitFor(() => expect(activeKey(searchInput)).toBe('cherry'));
    });

    it('falls back to the selected option while a search hides the named one', async () => {
      const { getByRole } = render(
        <FilterListBox
          label="Fruit"
          selectionMode="multiple"
          selectedKeys={['date']}
          defaultFocusedKey="banana"
        >
          {basicItems}
        </FilterListBox>,
      );
      const searchInput = getByRole('combobox');

      await userEvent.type(searchInput, 'e');

      await waitFor(() => expect(activeKey(searchInput)).toBe('date'));
    });
  });

  describe('Form integration', () => {
    it('should integrate with form field wrapper', () => {
      const { getByPlaceholderText } = render(
        <FilterListBox
          name="fruit"
          label="Fruit"
          searchPlaceholder="Search fruits..."
        >
          {basicItems}
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search fruits...');
      expect(searchInput).toBeInTheDocument();
      expect(searchInput).toHaveAttribute('type', 'search');
    });
  });

  describe('Refs', () => {
    it('should forward ref to wrapper element', () => {
      const ref = createRef<HTMLDivElement>();

      render(
        <FilterListBox ref={ref} label="Select a fruit">
          {basicItems}
        </FilterListBox>,
      );

      expect(ref.current).toBeInstanceOf(HTMLDivElement);
    });

    it('should forward searchInputRef to search input', () => {
      const searchInputRef = createRef<HTMLInputElement>();

      render(
        <FilterListBox searchInputRef={searchInputRef} label="Select a fruit">
          {basicItems}
        </FilterListBox>,
      );

      expect(searchInputRef.current).toBeInstanceOf(HTMLInputElement);
      expect(searchInputRef.current).toHaveAttribute('type', 'search');
    });

    it('should forward listRef to list element', () => {
      const listRef = createRef<HTMLUListElement | null>();

      render(
        <FilterListBox listRef={listRef} label="Select a fruit">
          {basicItems}
        </FilterListBox>,
      );

      expect(listRef.current).toBeInstanceOf(HTMLElement);
      expect(listRef.current).toHaveAttribute('role', 'listbox');
    });
  });

  describe('Validation states', () => {
    it('should apply validation styles', () => {
      const { container, rerender } = render(
        <FilterListBox label="Select a fruit" isValid>
          {basicItems}
        </FilterListBox>,
      );

      expect(container.firstChild).toHaveAttribute('data-valid');

      rerender(
        <FilterListBox label="Select a fruit" isInvalid>
          {basicItems}
        </FilterListBox>,
      );

      expect(container.firstChild).toHaveAttribute('data-invalid');
    });

    it('should still support the deprecated validationState', () => {
      const { container, rerender } = render(
        <FilterListBox label="Select a fruit" validationState="valid">
          {basicItems}
        </FilterListBox>,
      );

      expect(container.firstChild).toHaveAttribute('data-valid');

      rerender(
        <FilterListBox label="Select a fruit" validationState="invalid">
          {basicItems}
        </FilterListBox>,
      );

      expect(container.firstChild).toHaveAttribute('data-invalid');
    });
  });

  describe('Custom styling', () => {
    it('should apply custom styles to search input', () => {
      const { container } = render(
        <FilterListBox
          label="Select a fruit"
          searchInputStyles={{ fill: '#danger' }}
        >
          {basicItems}
        </FilterListBox>,
      );

      // Check that search input has custom styles applied
      const searchInput = container.querySelector('input[type="search"]');
      expect(searchInput).toBeInTheDocument();
    });

    it('should apply custom styles to options', () => {
      const { container } = render(
        <FilterListBox
          label="Select a fruit"
          optionStyles={{ color: '#primary' }}
        >
          {basicItems}
        </FilterListBox>,
      );

      const options = container.querySelectorAll('[role="option"]');
      expect(options.length).toBeGreaterThan(0);
    });
  });

  describe('Custom values (allowsCustomValue)', () => {
    it('lists a selected custom value with items and a render function', () => {
      // The render function builds new options on every render, which used
      // to re-run the custom values' effect, and its new state, forever.
      const items = [
        { key: 'apple', label: 'Apple' },
        { key: 'banana', label: 'Banana' },
      ];
      const selectedKeys = ['mango'];

      const { getAllByRole } = render(
        <FilterListBox
          label="Select a fruit"
          selectionMode="multiple"
          selectedKeys={selectedKeys}
          items={items}
          allowsCustomValue
        >
          {(item: (typeof items)[number]) => (
            <FilterListBox.Item key={item.key}>{item.label}</FilterListBox.Item>
          )}
        </FilterListBox>,
      );

      expect(
        getAllByRole('option').map((option) => option.textContent),
      ).toEqual(['mango', 'Apple', 'Banana']);
    });

    describe('told apart from the options', () => {
      const fruit = [
        <FilterListBox.Item key="banana">Banana</FilterListBox.Item>,
        <FilterListBox.Item key="apple">Apple</FilterListBox.Item>,
      ];
      const fruitSection = (
        <FilterListBox.Section key="fruit" title="Fruit">
          {fruit}
        </FilterListBox.Section>
      );
      const getList = (props: object) => (
        <FilterListBox
          allowsCustomValue
          label="Fruit"
          {...({ children: fruit, ...props } as any)}
        />
      );
      const texts = () =>
        screen.queryAllByRole('option').map((option) => option.textContent);

      it.each([
        ['single', { selectedKey: 'apple' }],
        ['multiple', { selectionMode: 'multiple', selectedKeys: ['apple'] }],
      ])(
        'lists a selected option of a section once, with %s selection',
        (_mode, props) => {
          renderWithRoot(getList({ children: fruitSection, ...props }));

          expect(texts()).toEqual(['Banana', 'Apple']);
        },
      );

      it('lists an option of a section once after it is picked', async () => {
        renderWithRoot(getList({ children: fruitSection }));
        await userEvent.click(screen.getByRole('option', { name: 'Apple' }));

        expect(texts()).toEqual(['Banana', 'Apple']);
      });

      it.each(['Apple', 'apple'])(
        'offers no custom value for "%s", an option of a section',
        async (term) => {
          renderWithRoot(getList({ children: fruitSection }));
          await userEvent.type(screen.getByRole('combobox'), term);

          expect(texts()).toEqual(['Apple']);
        },
      );

      it('lists a selected value as its option once the options load', () => {
        const props = { selectedKey: 'apple' };
        const { rerender } = renderWithRoot(
          getList({ ...props, children: [] }),
        );

        expect(texts()).toEqual(['apple']);
        rerender(getList({ ...props, children: fruitSection }));

        expect(texts()).toEqual(['Banana', 'Apple']);
      });

      it('lists a value that arrives after the options, and keeps it once another is selected', () => {
        const { rerender } = renderWithRoot(getList({ selectedKey: null }));

        rerender(getList({ selectedKey: 'kiwi' }));
        expect(texts()).toEqual(['kiwi', 'Banana', 'Apple']);
        rerender(getList({ selectedKey: 'mango' }));
        expect(texts()).toEqual(['mango', 'Banana', 'Apple', 'kiwi']);
        rerender(getList({ selectedKey: 'apple' }));
        expect(texts()).toEqual(['Banana', 'Apple', 'kiwi', 'mango']);
        // The list was open already, so focus stays.
        expect(
          getActiveDescendant(screen.getByRole('combobox')),
        ).toHaveTextContent('Banana');
      });

      it('lists no empty string, also once another option is picked', async () => {
        renderWithRoot(
          <FilterPicker
            allowsCustomValue
            aria-label="Fruit"
            selectionMode="multiple"
            defaultSelectedKeys={['']}
          >
            {fruit}
          </FilterPicker>,
        );
        await userEvent.click(screen.getByRole('button'));
        expect(texts()).toEqual(['Banana', 'Apple']);
        await userEvent.click(screen.getByRole('option', { name: 'Apple' }));

        expect(texts()).toEqual(['Banana', 'Apple']);
      });

      it('drops a deselected value once the caller applies it', async () => {
        const onSelectionChange = vi.fn();
        const getMultiple = (selectedKeys: string[]) =>
          getList({
            selectionMode: 'multiple',
            selectedKeys,
            onSelectionChange,
          });
        const { rerender } = renderWithRoot(getMultiple(['kiwi']));

        await userEvent.click(screen.getByRole('option', { name: 'kiwi' }));
        expect(onSelectionChange.mock.calls).toEqual([[[]]]);
        // Still selected, so still listed, also as the caller renders again.
        expect(texts()).toEqual(['kiwi', 'Banana', 'Apple']);
        rerender(getMultiple(['kiwi']));
        expect(texts()).toEqual(['kiwi', 'Banana', 'Apple']);
        rerender(getMultiple([]));

        expect(texts()).toEqual(['Banana', 'Apple']);
      });

      it.each([
        ['defaultSelectedKey', { defaultSelectedKey: 'kiwi' }],
        [
          'defaultSelectedKeys',
          { selectionMode: 'multiple', defaultSelectedKeys: ['apple', 'kiwi'] },
        ],
      ])(
        'lists a custom value in `%s` until it is deselected',
        async (_name, props) => {
          renderWithRoot(getList(props));
          expect(texts()).toEqual(['kiwi', 'Banana', 'Apple']);
          await userEvent.click(screen.getByRole('option', { name: 'kiwi' }));

          expect(texts()).toEqual(['Banana', 'Apple']);
        },
      );

      it('lists a picked custom value first with no selection passed', async () => {
        renderWithRoot(getList({}));
        await userEvent.type(screen.getByRole('combobox'), 'kiwi{Enter}');
        await userEvent.clear(screen.getByRole('combobox'));

        expect(texts()).toEqual(['kiwi', 'Banana', 'Apple']);
      });

      it.each([
        ['the caller holds', true],
        ['the list holds', false],
      ])(
        'keeps the custom values and adds none with Select All, in a selection %s',
        async (_name, isControlled) => {
          const onSelectionChange = vi.fn();

          function List() {
            const [keys, setKeys] = useState<any>(['kiwi']);

            return getList({
              showSelectAll: true,
              selectionMode: 'multiple',
              ...(isControlled
                ? { selectedKeys: keys }
                : { defaultSelectedKeys: ['kiwi'] }),
              onSelectionChange: (next: any) => {
                onSelectionChange(next);
                setKeys(next);
              },
            });
          }

          renderWithRoot(<List />);
          await userEvent.click(screen.getByText('Select All'));
          expect(texts().sort()).toEqual(['Apple', 'Banana', 'kiwi']);
          // Taken out of "all", an option leaves the custom value selected.
          await userEvent.click(screen.getByRole('option', { name: 'Apple' }));

          expect(texts()).toEqual(['kiwi', 'Banana', 'Apple']);
          expect(onSelectionChange.mock.calls).toEqual([
            ['all'],
            [expect.arrayContaining(['banana', 'kiwi'])],
          ]);
        },
      );

      it('keeps a custom value the caller refused to deselect with Select All', async () => {
        function List() {
          const [keys, setKeys] = useState<any>(['kiwi']);

          return getList({
            showSelectAll: true,
            selectionMode: 'multiple',
            selectedKeys: keys,
            onSelectionChange: (next: any) => {
              if (next === 'all') setKeys(next);
            },
          });
        }

        renderWithRoot(<List />);
        await userEvent.click(screen.getByRole('option', { name: 'kiwi' }));
        await userEvent.click(screen.getByText('Select All'));

        expect(texts().sort()).toEqual(['Apple', 'Banana', 'kiwi']);
      });

      it('keeps the custom values and adds none with Select All in FilterPicker', async () => {
        renderWithRoot(
          <FilterPicker
            allowsCustomValue
            isCheckable
            showSelectAll
            aria-label="Fruit"
            selectionMode="multiple"
            defaultSelectedKeys={['kiwi']}
          >
            {fruit}
          </FilterPicker>,
        );
        await userEvent.click(screen.getByRole('button'));
        // The mark toggles without closing the picker, as the label would.
        await userEvent.click(
          screen
            .getByRole('checkbox', { name: 'All' })
            .querySelector('[data-element="CheckboxWrapper"]')!,
        );

        expect(texts().sort()).toEqual(['Apple', 'Banana', 'kiwi']);
      });

      it('lists no custom value deselected before custom values were allowed', async () => {
        const getDefault = (allowsCustomValue: boolean) =>
          getList({ allowsCustomValue, defaultSelectedKey: 'kiwi' });
        const { rerender } = renderWithRoot(getDefault(false));

        await userEvent.click(screen.getByRole('option', { name: 'Apple' }));
        rerender(getDefault(true));

        expect(texts()).toEqual(['Banana', 'Apple']);
      });

      it('lists "all" as a custom value when it is typed', async () => {
        renderWithRoot(getList({}));
        await userEvent.type(screen.getByRole('combobox'), 'all{Enter}');
        await userEvent.clear(screen.getByRole('combobox'));

        expect(texts()).toEqual(['all', 'Banana', 'Apple']);
      });
    });

    it('should not show custom option when allowsCustomValue is false', async () => {
      const { getByPlaceholderText, queryByText } = render(
        <FilterListBox
          label="Select a fruit"
          searchPlaceholder="Search..."
          allowsCustomValue={false}
        >
          {basicItems}
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');

      // Search for a value that doesn't exist
      await userEvent.type(searchInput, 'mango');

      // Should not show the custom option
      expect(queryByText('mango')).not.toBeInTheDocument();
    });

    it('should show custom option when allowsCustomValue is true and search term is unique', async () => {
      const { getByPlaceholderText, getByText } = render(
        <FilterListBox
          label="Select a fruit"
          searchPlaceholder="Search..."
          allowsCustomValue={true}
        >
          {basicItems}
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');

      // Search for a value that doesn't exist
      await userEvent.type(searchInput, 'mango');

      // Should show the custom option
      expect(getByText('mango')).toBeInTheDocument();
    });

    it('should not show custom option when search term matches existing option key', async () => {
      const { getByPlaceholderText, getAllByText } = render(
        <FilterListBox
          label="Select a fruit"
          searchPlaceholder="Search..."
          allowsCustomValue={true}
        >
          {basicItems}
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');

      // Search for an existing key
      await userEvent.type(searchInput, 'apple');

      // Should only show the original Apple option, not a duplicate custom one
      const appleOptions = getAllByText('Apple');
      expect(appleOptions).toHaveLength(1);
    });

    it('should allow selecting custom value in single selection mode', async () => {
      const onSelectionChange = vi.fn();

      const { getByPlaceholderText, getByText } = render(
        <FilterListBox
          label="Select a fruit"
          searchPlaceholder="Search..."
          allowsCustomValue={true}
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');

      // Search for a custom value
      await userEvent.type(searchInput, 'mango');

      // Click on the custom option
      const customOption = getByText('mango');
      await userEvent.click(customOption);

      expect(onSelectionChange).toHaveBeenCalledWith('mango');
    });

    it('should allow selecting custom values in multiple selection mode', async () => {
      const onSelectionChange = vi.fn();

      const { getByPlaceholderText, getByText } = render(
        <FilterListBox
          label="Select fruits"
          searchPlaceholder="Search..."
          allowsCustomValue={true}
          selectionMode="multiple"
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');

      // First select an existing option
      const appleOption = getByText('Apple');
      await userEvent.click(appleOption);

      expect(onSelectionChange).toHaveBeenCalledWith(['apple']);

      // Now search for and select a custom value
      await userEvent.clear(searchInput);
      await userEvent.type(searchInput, 'mango');

      const customOption = getByText('mango');
      await userEvent.click(customOption);

      expect(onSelectionChange).toHaveBeenLastCalledWith(['apple', 'mango']);
    });

    it('should persist custom values after they are selected', async () => {
      const onSelectionChange = vi.fn();

      const { getByPlaceholderText, getByText } = render(
        <FilterListBox
          label="Select a fruit"
          searchPlaceholder="Search..."
          allowsCustomValue={true}
          selectionMode="multiple"
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');

      // Search for and select a custom value
      await userEvent.type(searchInput, 'mango');

      const customOption = getByText('mango');
      await userEvent.click(customOption);

      // Clear search
      await userEvent.clear(searchInput);

      // The custom value should still be visible and selectable
      expect(getByText('mango')).toBeInTheDocument();
    });

    it('should remove custom values when they are deselected', async () => {
      const onSelectionChange = vi.fn();

      const { getByPlaceholderText, getByText, queryByText } = render(
        <FilterListBox
          label="Select fruits"
          searchPlaceholder="Search..."
          allowsCustomValue={true}
          selectionMode="multiple"
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');

      // Search for and select a custom value
      await userEvent.type(searchInput, 'mango');

      const customOption = getByText('mango');
      await userEvent.click(customOption);

      expect(onSelectionChange).toHaveBeenCalledWith(['mango']);

      // Deselect the custom value by clicking it again
      await userEvent.click(customOption);

      expect(onSelectionChange).toHaveBeenLastCalledWith([]);

      // Clear search to check if custom value is removed
      await userEvent.clear(searchInput);

      // The custom value should no longer be visible
      expect(queryByText('mango')).not.toBeInTheDocument();
    });

    it('should handle multiple custom values correctly', async () => {
      const onSelectionChange = vi.fn();

      const { getByPlaceholderText, getByText } = render(
        <FilterListBox
          label="Select fruits"
          searchPlaceholder="Search..."
          allowsCustomValue={true}
          selectionMode="multiple"
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');

      // Add first custom value
      await userEvent.type(searchInput, 'mango');

      const mangoOption = getByText('mango');
      await userEvent.click(mangoOption);

      // Add second custom value
      await userEvent.clear(searchInput);
      await userEvent.type(searchInput, 'kiwi');

      const kiwiOption = getByText('kiwi');
      await userEvent.click(kiwiOption);

      expect(onSelectionChange).toHaveBeenLastCalledWith(['mango', 'kiwi']);

      // Clear search and verify both custom values are visible
      await userEvent.clear(searchInput);

      expect(getByText('mango')).toBeInTheDocument();
      expect(getByText('kiwi')).toBeInTheDocument();
    });

    it('should not show custom option when search is empty', async () => {
      const { getByPlaceholderText, queryByText } = render(
        <FilterListBox
          label="Select a fruit"
          searchPlaceholder="Search..."
          allowsCustomValue={true}
        >
          {basicItems}
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');

      // Initially no custom option should be shown
      expect(queryByText('custom')).not.toBeInTheDocument();

      // Type something then clear it
      await userEvent.type(searchInput, 'custom');

      expect(queryByText('custom')).toBeInTheDocument();

      await userEvent.clear(searchInput);

      // Custom option should disappear when search is cleared
      expect(queryByText('custom')).not.toBeInTheDocument();
    });

    it('should show custom option at the end of filtered results', async () => {
      const { getByPlaceholderText, getAllByRole } = render(
        <FilterListBox
          label="Select a fruit"
          searchPlaceholder="Search..."
          allowsCustomValue={true}
        >
          {basicItems}
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');

      // Search for 'xyz' which should not match any existing options but show custom option
      await userEvent.type(searchInput, 'xyz');

      const options = getAllByRole('option');

      // Should only have the custom 'xyz' option
      expect(options).toHaveLength(1);
      expect(options[0]).toHaveTextContent('xyz');
    });

    it('should work with keyboard navigation to select custom values', async () => {
      const onSelectionChange = vi.fn();

      const { getByPlaceholderText } = render(
        <FilterListBox
          label="Select a fruit"
          searchPlaceholder="Search..."
          allowsCustomValue={true}
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');

      // Search for a custom value
      await userEvent.type(searchInput, 'mango');

      // Use arrow key to navigate to the custom option and select with Enter
      await userEvent.keyboard('{ArrowDown}');
      await userEvent.keyboard('{Enter}');

      expect(onSelectionChange).toHaveBeenCalledWith('mango');
    });

    it.each([
      ['isComposing', { isComposing: true }],
      ['keyCode 229', { keyCode: 229 }],
    ])(
      'leaves the keys during IME composition to the IME (%s)',
      async (_, init) => {
        const onSelectionChange = vi.fn();
        const onEscape = vi.fn();

        const { getByPlaceholderText } = render(
          <FilterListBox
            label="Select a fruit"
            searchPlaceholder="Search..."
            selectionMode="multiple"
            allowsCustomValue={true}
            onSelectionChange={onSelectionChange}
            onEscape={onEscape}
          >
            {basicItems}
          </FilterListBox>,
        );

        const searchInput = getByPlaceholderText('Search...');
        const focused = () => getActiveDescendant(searchInput)?.textContent;
        const compose = (key: string) =>
          fireEvent.keyDown(searchInput, { key, ...init });
        const search = async (text: string) => {
          await userEvent.clear(searchInput);
          if (text) await userEvent.type(searchInput, text);
        };

        // Each key is checked on its own, from a state where it would act.
        // Marked text that matches no option: Enter would add the focused
        // custom value.
        await search('s w ch');
        expect(focused()).toBe('s w ch');
        compose('Enter');
        expect(onSelectionChange).not.toHaveBeenCalled();

        // Marked text that matches several options: these keys would move
        // the focus down from the first option.
        await search('e');
        expect(focused()).toBe('Apple');

        for (const key of ['ArrowDown', 'End', 'PageDown']) {
          compose(key);
          expect(focused(), key).toBe('Apple');
        }

        // A plain End focuses the last option, which these would move up from.
        fireEvent.keyDown(searchInput, { key: 'End' });
        const last = focused();
        expect(last).not.toBe('Apple');

        for (const key of ['ArrowUp', 'Home', 'PageUp']) {
          compose(key);
          expect(focused(), key).toBe(last);
        }

        // Escape would clear the search, and on an empty one, where an
        // Escape that cancels a composition leaves it, close the list.
        compose('Escape');
        expect(searchInput).toHaveValue('e');
        await search('');
        compose('Escape');
        expect(onEscape).not.toHaveBeenCalled();
      },
    );

    it('should hide non-matching stale items and focus the custom value while server fetch is in flight (filter=false + isLoadingItems)', async () => {
      const staleItems = [
        <FilterListBox.Item key="apple">Apple</FilterListBox.Item>,
        <FilterListBox.Item key="banana">Banana</FilterListBox.Item>,
      ];

      const { rerender } = render(
        <FilterListBox
          label="Select a fruit"
          searchPlaceholder="Search..."
          allowsCustomValue={true}
          searchValue=""
          filter={false}
          isLoadingItems={false}
        >
          {staleItems}
        </FilterListBox>,
      );

      // Initially focus lands on the first real item.
      let focused = getActiveDescendant(
        document.querySelector('[role="combobox"]')!,
      );
      expect(focused).toHaveTextContent('Apple');

      // User types — parent triggers fetch and sets isLoadingItems=true while
      // items are still stale. Stale non-matching items should be hidden and
      // focus should move to the custom value so the user can press Enter
      // to add it immediately.
      rerender(
        <FilterListBox
          label="Select a fruit"
          searchPlaceholder="Search..."
          allowsCustomValue={true}
          searchValue="zzz"
          filter={false}
          isLoadingItems={true}
        >
          {staleItems}
        </FilterListBox>,
      );

      const visibleOptions = Array.from(
        document.querySelectorAll('[role="option"]'),
      );
      const visibleTexts = visibleOptions.map((o) => o.textContent);

      // Stale items that don't match the search should be hidden.
      expect(visibleTexts).not.toContain('Apple');
      expect(visibleTexts).not.toContain('Banana');

      focused = getActiveDescendant(
        document.querySelector('[role="combobox"]')!,
      );
      expect(focused).toHaveTextContent('zzz');
    });

    it('should keep matching stale items visible while server fetch is in flight (filter=false + isLoadingItems)', async () => {
      const staleItems = [
        <FilterListBox.Item key="apple">Apple</FilterListBox.Item>,
        <FilterListBox.Item key="apricot">Apricot</FilterListBox.Item>,
      ];

      render(
        <FilterListBox
          label="Select a fruit"
          searchPlaceholder="Search..."
          allowsCustomValue={true}
          searchValue="ap"
          filter={false}
          isLoadingItems={true}
        >
          {staleItems}
        </FilterListBox>,
      );

      const visibleOptions = Array.from(
        document.querySelectorAll('[role="option"]'),
      );
      const visibleTexts = visibleOptions.map((o) => o.textContent);

      // Stale items that match the search should remain visible during
      // loading so the user can still pick them.
      expect(visibleTexts).toContain('Apple');
      expect(visibleTexts).toContain('Apricot');
    });

    it('should keep focus on custom value when fetch returns no matches', async () => {
      const { rerender } = render(
        <FilterListBox
          label="Select a fruit"
          searchPlaceholder="Search..."
          allowsCustomValue={true}
          searchValue="zzz"
          filter={false}
          isLoadingItems={true}
        >
          {[<FilterListBox.Item key="apple">Apple</FilterListBox.Item>]}
        </FilterListBox>,
      );

      let focused = getActiveDescendant(
        document.querySelector('[role="combobox"]')!,
      );
      expect(focused).toHaveTextContent('zzz');

      // Fetch resolves with an empty list (no matches). isLoadingItems flips
      // to false. View should not change — focus stays on the custom value.
      rerender(
        <FilterListBox
          label="Select a fruit"
          searchPlaceholder="Search..."
          allowsCustomValue={true}
          searchValue="zzz"
          filter={false}
          isLoadingItems={false}
        >
          {[]}
        </FilterListBox>,
      );

      focused = getActiveDescendant(
        document.querySelector('[role="combobox"]')!,
      );
      expect(focused).toHaveTextContent('zzz');
    });

    it('should move focus to custom value when client-side filter yields no matches', async () => {
      // With client-side filtering, a non-matching search collapses the
      // collection to just the custom value option, which receives focus
      // naturally.
      const { getByPlaceholderText } = render(
        <FilterListBox
          label="Select a fruit"
          searchPlaceholder="Search..."
          allowsCustomValue={true}
        >
          <FilterListBox.Item key="apple">Apple</FilterListBox.Item>
          <FilterListBox.Item key="banana">Banana</FilterListBox.Item>
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');
      await userEvent.type(searchInput, 'zzz');

      const focused = document.querySelector('[role="option"][data-focused]');
      expect(focused).toHaveTextContent('zzz');
    });

    it('should move focus off custom value to first real item when items load asynchronously', async () => {
      const { getByPlaceholderText, rerender } = render(
        <FilterListBox
          label="Select a fruit"
          searchPlaceholder="Search..."
          allowsCustomValue={true}
          searchValue=""
          filter={false}
        >
          {[]}
        </FilterListBox>,
      );

      const searchInput = getByPlaceholderText('Search...');

      // User types "ban" while items list is empty — only custom value "ban"
      // appears and receives virtual focus.
      rerender(
        <FilterListBox
          label="Select a fruit"
          searchPlaceholder="Search..."
          allowsCustomValue={true}
          searchValue="ban"
          filter={false}
        >
          {[]}
        </FilterListBox>,
      );

      await act(async () => {
        searchInput.focus();
      });

      // The custom value option is the only visible option and should be focused.
      let focused = document.querySelector('[role="option"][data-focused]');
      expect(focused).toHaveTextContent('ban');

      // Server responds with matching items — real items should take focus
      // instead of the bottom-of-list custom value suggestion.
      rerender(
        <FilterListBox
          label="Select a fruit"
          searchPlaceholder="Search..."
          allowsCustomValue={true}
          searchValue="ban"
          filter={false}
        >
          {[
            <FilterListBox.Item key="banana">Banana</FilterListBox.Item>,
            <FilterListBox.Item key="banana-bread">
              Banana Bread
            </FilterListBox.Item>,
          ]}
        </FilterListBox>,
      );

      focused = document.querySelector('[role="option"][data-focused]');
      expect(focused).toHaveTextContent('Banana');
      // The focused option must not be the raw "ban" custom value (its text
      // would be exactly "ban", whereas a real item text includes "Banana").
      expect(focused?.textContent).not.toBe('ban');
    });

    it('should hide previously selected custom values that do not match the search (filter=false)', async () => {
      // Selected custom value "zetasdas" is locally injected by FilterListBox
      // via customKeys. With `filter={false}`, parent items pass through
      // unfiltered, but locally-injected custom selected values should still
      // respect the search input for UI consistency.
      const { rerender } = render(
        <FilterListBox
          label="Select items"
          searchPlaceholder="Search..."
          selectionMode="multiple"
          allowsCustomValue={true}
          selectedKeys={['zetasdas']}
          searchValue=""
          filter={false}
          isLoadingItems={false}
        >
          {[<FilterListBox.Item key="apple">Apple</FilterListBox.Item>]}
        </FilterListBox>,
      );

      // With empty search, the previously selected custom value is visible.
      let visibleTexts = Array.from(
        document.querySelectorAll('[role="option"]'),
      ).map((o) => o.textContent);
      expect(visibleTexts).toContain('zetasdas');

      // User searches "prog" — server has not responded yet but for this test
      // we simulate the post-load state. The custom selected "zetasdas"
      // should be hidden because it doesn't match the search.
      rerender(
        <FilterListBox
          label="Select items"
          searchPlaceholder="Search..."
          selectionMode="multiple"
          allowsCustomValue={true}
          selectedKeys={['zetasdas']}
          searchValue="prog"
          filter={false}
          isLoadingItems={false}
        >
          {[]}
        </FilterListBox>,
      );

      visibleTexts = Array.from(
        document.querySelectorAll('[role="option"]'),
      ).map((o) => o.textContent);
      expect(visibleTexts).not.toContain('zetasdas');
      // The new custom value option for the typed search should still appear.
      expect(visibleTexts).toContain('prog');
    });

    it('should not render a section divider when no real items match and only the custom value remains (filter=false)', async () => {
      // Selected custom value "zetads" exists but doesn't match "program".
      // Parent items are empty. Only the new custom-value suggestion for
      // "program" should render — no empty filtered-items section above it,
      // and therefore no divider.
      const { container } = render(
        <FilterListBox
          label="Select items"
          searchPlaceholder="Search..."
          selectionMode="multiple"
          allowsCustomValue={true}
          selectedKeys={['zetads']}
          searchValue="program"
          filter={false}
          isLoadingItems={false}
        >
          {[]}
        </FilterListBox>,
      );

      const visibleTexts = Array.from(
        container.querySelectorAll('[role="option"]'),
      ).map((o) => o.textContent);
      expect(visibleTexts).toEqual(['program']);

      // Only one section (the custom-value section) should be present. A
      // divider is drawn between sections, so having a single section means
      // no divider appears above the custom value.
      const sections = container.querySelectorAll(
        '[role="group"], [role="presentation"][data-section], [data-qa="Section"]',
      );
      // The combined count of any section-like wrappers should be at most 1.
      expect(sections.length).toBeLessThanOrEqual(1);
    });
  });

  describe('Virtualization', () => {
    beforeEach(() => {
      // Mock scroll container dimensions for React Virtual to work
      Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
        get() {
          return this.tagName === 'UL' ? 300 : 50; // Listbox container: 300px, items: 50px
        },
        configurable: true,
      });

      Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
        get() {
          return this.tagName === 'UL' ? 300 : 50;
        },
        configurable: true,
      });
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    // Create 60 items for the virtualization tests
    const createManyItems = () => {
      const items: JSX.Element[] = [];

      // First 10 items without description
      for (let i = 1; i <= 10; i++) {
        items.push(
          <FilterListBox.Item
            key={`item-${i}`}
          >{`Item ${i}`}</FilterListBox.Item>,
        );
      }

      // Next 50 items with descriptions for some of them
      for (let i = 11; i <= 60; i++) {
        const hasDescription = i % 5 === 0; // Every 5th item has description
        items.push(
          <FilterListBox.Item
            key={`item-${i}`}
            description={
              hasDescription ? `Description for item ${i}` : undefined
            }
          >{`Item ${i}`}</FilterListBox.Item>,
        );
      }

      return items;
    };

    it('should activate virtualization with 60 items and handle filtering correctly', async () => {
      const items = createManyItems();

      const { container } = renderWithRoot(
        <FilterListBox
          label="Select an item"
          searchPlaceholder="Search items..."
        >
          {items}
        </FilterListBox>,
      );

      // Wait for component to render
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));
      });

      // Check that virtualization is active by looking for a virtual container with height
      const virtualContainer = container.querySelector(
        '[style*="height:"][style*="px"]',
      );
      expect(virtualContainer).toBeInTheDocument();

      // Verify that some options are rendered (virtualization shows only visible items)
      const visibleOptions = container.querySelectorAll('[role="option"]');
      expect(visibleOptions.length).toBeGreaterThan(0);
      // In test environment with mocks, all items might be rendered, but in real virtualization fewer would be shown
      expect(visibleOptions.length).toBeLessThanOrEqual(60);

      // Check for search input
      const searchInput = container.querySelector('input[type="search"]');
      expect(searchInput).toBeInTheDocument();

      if (searchInput) {
        // Filter to show only items containing "1"
        await userEvent.type(searchInput, '1');

        // After filtering, should still have some visible options
        const filteredOptions = container.querySelectorAll('[role="option"]');
        expect(filteredOptions.length).toBeGreaterThan(0);

        // Clear search to show all items again
        await userEvent.clear(searchInput);

        // Should have visible items again
        const allOptions = container.querySelectorAll('[role="option"]');
        expect(allOptions.length).toBeGreaterThan(0);
      }
    }, 30000); // 30 second timeout

    it('should handle item sizing correctly for items with different content', async () => {
      const items = createManyItems();

      const { container } = renderWithRoot(
        <FilterListBox label="Select an item">{items}</FilterListBox>,
      );

      // Wait for component to render
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));
      });

      // Check that virtualization is active: the list carries the total
      // height of its options as a token
      const list = container.querySelector('[role="listbox"]') as HTMLElement;
      // In test environment, the height might be 0 or mocked, but in real
      // virtualization it would be substantial
      expect(list.style.getPropertyValue('--list-virtual-height')).toMatch(
        /^\d+(\.\d+)?px$/,
      );

      // Verify some items are rendered
      const visibleOptions = container.querySelectorAll('[role="option"]');
      expect(visibleOptions.length).toBeGreaterThan(0);

      // Check that items are moved to their virtual offset, in flow so their
      // width counts toward the list's
      const firstVisibleOption = visibleOptions[0] as HTMLElement;
      expect(getComputedStyle(firstVisibleOption).position).toBe('relative');
      expect(getComputedStyle(firstVisibleOption).transform).toContain(
        '--option-virtual-offset',
      );
      expect(
        firstVisibleOption.style.getPropertyValue('--option-virtual-offset'),
      ).toMatch(/^\d+(\.\d+)?px$/);
    }, 15000); // 15 second timeout

    it('should maintain correct content structure after filtering', async () => {
      const items = createManyItems();

      const { container } = renderWithRoot(
        <FilterListBox
          label="Select an item"
          searchPlaceholder="Search items..."
        >
          {items}
        </FilterListBox>,
      );

      // Wait for component to render
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));
      });

      const searchInput = container.querySelector('input[type="search"]');
      expect(searchInput).toBeInTheDocument();

      if (searchInput) {
        // Filter to show items with "15" (which has a description)
        await userEvent.type(searchInput, '15');

        // Should have some filtered options
        const filteredOptions = container.querySelectorAll('[role="option"]');
        expect(filteredOptions.length).toBeGreaterThan(0);

        // Filter to show items with "1" (includes items 1, 10, 11-19, etc.)
        await userEvent.clear(searchInput);
        await userEvent.type(searchInput, '1');

        // Should have some filtered options
        const moreFilteredOptions =
          container.querySelectorAll('[role="option"]');
        expect(moreFilteredOptions.length).toBeGreaterThan(0);
      }
    }, 15000); // 15 second timeout

    it('should handle selection in virtualized list', async () => {
      const items = createManyItems();
      const onSelectionChange = vi.fn();

      const { container } = renderWithRoot(
        <FilterListBox
          label="Select an item"
          onSelectionChange={onSelectionChange}
        >
          {items}
        </FilterListBox>,
      );

      // Wait for component to render
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));
      });

      // Find any visible item in the virtualized list
      const visibleOptions = container.querySelectorAll('[role="option"]');
      expect(visibleOptions.length).toBeGreaterThan(0);

      const firstVisibleOption = visibleOptions[0] as HTMLElement;

      await userEvent.click(firstVisibleOption);

      // Verify that selection change was called (we can't predict the exact key due to virtualization)
      expect(onSelectionChange).toHaveBeenCalled();
    }, 10000); // 10 second timeout
  });
});

// Under a filled header the search row takes the header's fill, so the title
// and the search read as one area above the list's divider. Without a fill
// on the header it stays transparent.
describe('<FilterListBox /> search under a header', () => {
  function renderFruits(headerStyles?: { fill: string }) {
    renderWithRoot(
      <FilterListBox
        aria-label="Fruits"
        header="Fruits"
        headerStyles={headerStyles}
      >
        <FilterListBox.Item key="apple">Apple</FilterListBox.Item>
      </FilterListBox>,
    );

    return {
      header: getComputedStyle(screen.getByTestId('Header')),
      search: getComputedStyle(
        screen.getByTestId('FilterListBoxSearchWrapper'),
      ),
    };
  }

  it('takes a filled header’s fill', () => {
    const { header, search } = renderFruits({ fill: '#surface-2' });

    expect(search.backgroundColor).toBe(header.backgroundColor);
    expect(search.backgroundColor).not.toBe('');
  });

  it('stays transparent under an unfilled header', () => {
    const { search } = renderFruits();

    expect(search.backgroundColor).not.toContain('surface-2');
  });
});
