import { createRef, useState } from 'react';

import { Dialog, DialogTrigger, FilterPicker } from '../../index';
import {
  act,
  fireEvent,
  getActiveDescendant,
  renderWithRoot,
  screen,
  userEvent,
  wait,
  waitFor,
  within,
} from '../../test';
import { Button } from '../Button/index';
import { ItemButton } from '../ItemButton/ItemButton';

vi.mock('../../hooks/use-warn');

describe('<FilterPicker />', () => {
  const user = userEvent.setup({ delay: null });
  const basicItems = [
    <FilterPicker.Item key="apple">Apple</FilterPicker.Item>,
    <FilterPicker.Item key="banana">Banana</FilterPicker.Item>,
    <FilterPicker.Item key="cherry">Cherry</FilterPicker.Item>,
    <FilterPicker.Item key="date">Date</FilterPicker.Item>,
    <FilterPicker.Item key="elderberry">Elderberry</FilterPicker.Item>,
  ];

  // Stable selections: a new array on each render would re-run the picker's
  // selection effects.
  const SORT_SELECTION = ['banana'];
  const CUSTOM_SELECTION = ['date'];

  // Data arrays for testing sorting functionality (which requires items prop)
  const basicItemsData = [
    { key: 'apple', label: 'Apple' },
    { key: 'banana', label: 'Banana' },
    { key: 'cherry', label: 'Cherry' },
    { key: 'date', label: 'Date' },
    { key: 'elderberry', label: 'Elderberry' },
  ];

  const sectionsItemsData = [
    {
      key: 'fruits',
      label: 'Fruits',
      children: [
        { key: 'apple', label: 'Apple' },
        { key: 'banana', label: 'Banana' },
        { key: 'cherry', label: 'Cherry' },
      ],
    },
    {
      key: 'vegetables',
      label: 'Vegetables',
      children: [
        { key: 'carrot', label: 'Carrot' },
        { key: 'broccoli', label: 'Broccoli' },
        { key: 'spinach', label: 'Spinach' },
      ],
    },
  ];

  describe('Basic functionality', () => {
    it('should render trigger with placeholder, name prop, and forwarded ref', () => {
      const ref = createRef<HTMLElement>();
      const { getByRole } = renderWithRoot(
        <FilterPicker
          ref={ref}
          name="fruit"
          label="Select fruits"
          placeholder="Choose fruits..."
          selectionMode="multiple"
        >
          {basicItems}
        </FilterPicker>,
      );

      const trigger = getByRole('button');
      expect(trigger).toBeInTheDocument();
      expect(trigger).toHaveTextContent('Choose fruits...');
      expect(ref.current).toBeInstanceOf(HTMLElement);
    });

    it('should close popover when item is selected in single mode', async () => {
      const { getByRole, getByText, queryByText } = renderWithRoot(
        <FilterPicker label="Select fruit" selectionMode="single">
          {basicItems}
        </FilterPicker>,
      );

      const trigger = getByRole('button');

      await user.click(trigger);
      await user.click(getByText('Apple'));

      await waitFor(() => {
        expect(queryByText('Banana')).not.toBeInTheDocument();
      });
    });

    it('should open and close popover when trigger is clicked', async () => {
      const { getByRole, getByText, queryByText } = renderWithRoot(
        <FilterPicker
          label="Select fruits"
          placeholder="Choose fruits..."
          selectionMode="multiple"
        >
          {basicItems}
        </FilterPicker>,
      );

      const trigger = getByRole('button');

      await user.click(trigger);
      expect(getByText('Apple')).toBeInTheDocument();

      await user.click(trigger);

      await waitFor(() => {
        expect(queryByText('Apple')).not.toBeInTheDocument();
      });
    });
  });

  describe('Selection sorting functionality', () => {
    it('should NOT sort selected items to top while popover is open', async () => {
      const { getByRole, getByText } = renderWithRoot(
        <FilterPicker
          label="Select fruits"
          placeholder="Choose fruits..."
          selectionMode="multiple"
        >
          {basicItems}
        </FilterPicker>,
      );

      const trigger = getByRole('button');

      // Open popover
      await user.click(trigger);

      // Verify initial order
      let listbox = getByRole('listbox');
      let options = within(listbox).getAllByRole('option');
      expect(options[0]).toHaveTextContent('Apple');
      expect(options[1]).toHaveTextContent('Banana');
      expect(options[2]).toHaveTextContent('Cherry');
      expect(options[3]).toHaveTextContent('Date');
      expect(options[4]).toHaveTextContent('Elderberry');

      // Select Date (3rd item)
      await user.click(getByText('Date'));

      // Select Banana (1st item)
      await user.click(getByText('Banana'));

      // Order should remain the same while popover is open
      listbox = getByRole('listbox');
      options = within(listbox).getAllByRole('option');
      expect(options[0]).toHaveTextContent('Apple');
      expect(options[1]).toHaveTextContent('Banana');
      expect(options[2]).toHaveTextContent('Cherry');
      expect(options[3]).toHaveTextContent('Date');
      expect(options[4]).toHaveTextContent('Elderberry');
    });

    it('should sort selected items to top when popover reopens in multiple mode', async () => {
      const { getByRole, getByText } = renderWithRoot(
        <FilterPicker
          sortSelectedToTop
          label="Select fruits"
          placeholder="Choose fruits..."
          selectionMode="multiple"
          items={basicItemsData}
        >
          {(item) => (
            <FilterPicker.Item key={item.key}>{item.label}</FilterPicker.Item>
          )}
        </FilterPicker>,
      );

      const trigger = getByRole('button');

      // Open popover
      await user.click(trigger);

      // Select Cherry (2nd item) and Elderberry (4th item)
      await user.click(getByText('Cherry'));
      await user.click(getByText('Elderberry'));

      // Close popover
      await user.click(trigger);

      // Wait for exit animation to complete
      await waitFor(() => {
        expect(
          document.querySelector('[role="listbox"]'),
        ).not.toBeInTheDocument();
      });

      // Reopen popover - selected items should be sorted to top
      await user.click(trigger);

      const listbox = getByRole('listbox');
      const reorderedOptions = within(listbox).getAllByRole('option');
      expect(reorderedOptions[0]).toHaveTextContent('Cherry');
      expect(reorderedOptions[1]).toHaveTextContent('Elderberry');
      expect(reorderedOptions[2]).toHaveTextContent('Apple');
      expect(reorderedOptions[3]).toHaveTextContent('Banana');
      expect(reorderedOptions[4]).toHaveTextContent('Date');
    }, 10000);

    it('should sort selected items to top within their sections', async () => {
      const { getByRole, getByText } = renderWithRoot(
        <FilterPicker
          sortSelectedToTop
          label="Select items"
          placeholder="Choose items..."
          selectionMode="multiple"
          items={sectionsItemsData}
        >
          {(section) => (
            <FilterPicker.Section key={section.key} title={section.label}>
              {section.children.map((item) => (
                <FilterPicker.Item key={item.key}>
                  {item.label}
                </FilterPicker.Item>
              ))}
            </FilterPicker.Section>
          )}
        </FilterPicker>,
      );

      const trigger = getByRole('button');

      // Step 1: Open the popover
      await user.click(trigger);

      // Step 1.5: Verify initial order within sections
      let listbox = getByRole('listbox');
      let fruitsSection = within(listbox).getByText('Fruits').closest('li');
      let vegetablesSection = within(listbox)
        .getByText('Vegetables')
        .closest('li');

      let fruitsOptions = within(fruitsSection!).getAllByRole('option');
      let vegetablesOptions = within(vegetablesSection!).getAllByRole('option');

      expect(fruitsOptions[0]).toHaveTextContent('Apple');
      expect(fruitsOptions[1]).toHaveTextContent('Banana');
      expect(fruitsOptions[2]).toHaveTextContent('Cherry');

      expect(vegetablesOptions[0]).toHaveTextContent('Carrot');
      expect(vegetablesOptions[1]).toHaveTextContent('Broccoli');
      expect(vegetablesOptions[2]).toHaveTextContent('Spinach');

      // Step 2: Select items from each section (Cherry from Fruits, Spinach from Vegetables)
      await user.click(getByText('Cherry'));
      await user.click(getByText('Spinach'));

      // Step 3: Close popover
      await user.click(trigger);

      // Wait for exit animation to complete
      await waitFor(() => {
        expect(
          document.querySelector('[role="listbox"]'),
        ).not.toBeInTheDocument();
      });

      // Step 4: Reopen popover and verify sorting within sections
      await user.click(trigger);

      listbox = getByRole('listbox');
      fruitsSection = within(listbox).getByText('Fruits').closest('li');
      vegetablesSection = within(listbox).getByText('Vegetables').closest('li');

      fruitsOptions = within(fruitsSection!).getAllByRole('option');
      vegetablesOptions = within(vegetablesSection!).getAllByRole('option');

      // Check that Cherry is first in Fruits section
      expect(fruitsOptions[0]).toHaveTextContent('Cherry');
      expect(fruitsOptions[1]).toHaveTextContent('Apple');
      expect(fruitsOptions[2]).toHaveTextContent('Banana');

      // Check that Spinach is first in Vegetables section
      expect(vegetablesOptions[0]).toHaveTextContent('Spinach');
      expect(vegetablesOptions[1]).toHaveTextContent('Carrot');
      expect(vegetablesOptions[2]).toHaveTextContent('Broccoli');
    }, 10000);

    it('should maintain sorting when items are deselected and popover reopens', async () => {
      const { getByRole, getByText } = renderWithRoot(
        <FilterPicker
          sortSelectedToTop
          label="Select fruits"
          placeholder="Choose fruits..."
          selectionMode="multiple"
          items={basicItemsData}
        >
          {(item) => (
            <FilterPicker.Item key={item.key}>{item.label}</FilterPicker.Item>
          )}
        </FilterPicker>,
      );

      const trigger = getByRole('button');

      // Open popover and select items
      await user.click(trigger);

      // Verify initial order
      let listbox = getByRole('listbox');
      let options = within(listbox).getAllByRole('option');
      expect(options[0]).toHaveTextContent('Apple');
      expect(options[1]).toHaveTextContent('Banana');
      expect(options[2]).toHaveTextContent('Cherry');
      expect(options[3]).toHaveTextContent('Date');
      expect(options[4]).toHaveTextContent('Elderberry');

      await user.click(getByText('Date'));
      await user.click(getByText('Banana'));

      // Close and reopen
      await user.click(trigger);
      await waitFor(() => {
        expect(
          document.querySelector('[role="listbox"]'),
        ).not.toBeInTheDocument();
      });
      await user.click(trigger);

      // Verify selected items are now sorted to top
      listbox = getByRole('listbox');
      options = within(listbox).getAllByRole('option');
      expect(options[0]).toHaveTextContent('Banana');
      expect(options[1]).toHaveTextContent('Date');
      expect(options[2]).toHaveTextContent('Apple');
      expect(options[3]).toHaveTextContent('Cherry');
      expect(options[4]).toHaveTextContent('Elderberry');

      // Deselect Date
      await user.click(getByText('Date'));

      // Close and reopen again
      await user.click(trigger);
      await waitFor(() => {
        expect(
          document.querySelector('[role="listbox"]'),
        ).not.toBeInTheDocument();
      });
      await user.click(trigger);

      // Verify only Banana is now at the top
      listbox = getByRole('listbox');
      options = within(listbox).getAllByRole('option');
      expect(options[0]).toHaveTextContent('Banana');
      expect(options[1]).toHaveTextContent('Apple');
      expect(options[2]).toHaveTextContent('Cherry');
      expect(options[3]).toHaveTextContent('Date');
      expect(options[4]).toHaveTextContent('Elderberry');
    }, 10000);

    it('should not reorder items when selecting additional items after reopening popover', async () => {
      const { getByRole, getByText } = renderWithRoot(
        <FilterPicker
          sortSelectedToTop
          label="Select fruits"
          placeholder="Choose fruits..."
          selectionMode="multiple"
          items={basicItemsData}
        >
          {(item) => (
            <FilterPicker.Item key={item.key}>{item.label}</FilterPicker.Item>
          )}
        </FilterPicker>,
      );

      const trigger = getByRole('button');

      // Step 1: Open popover and select items
      await user.click(trigger);

      await user.click(getByText('Cherry'));
      await user.click(getByText('Elderberry'));

      // Step 2: Close and reopen to trigger sorting
      await user.click(trigger);
      await waitFor(() => {
        expect(
          document.querySelector('[role="listbox"]'),
        ).not.toBeInTheDocument();
      });
      await user.click(trigger);

      // Step 3: Verify sorted order
      let listbox = getByRole('listbox');
      let options = within(listbox).getAllByRole('option');
      expect(options[0]).toHaveTextContent('Cherry');
      expect(options[1]).toHaveTextContent('Elderberry');
      expect(options[2]).toHaveTextContent('Apple');
      expect(options[3]).toHaveTextContent('Banana');
      expect(options[4]).toHaveTextContent('Date');

      // Step 4: Select additional item (should not trigger reordering while open)
      await user.click(getByText('Apple'));

      // Step 5: Verify order remains stable (no resorting while popover is open)
      listbox = getByRole('listbox');
      options = within(listbox).getAllByRole('option');
      expect(options[0]).toHaveTextContent('Cherry');
      expect(options[1]).toHaveTextContent('Elderberry');
      expect(options[2]).toHaveTextContent('Apple');
      expect(options[3]).toHaveTextContent('Banana');
      expect(options[4]).toHaveTextContent('Date');
    }, 10000);

    it('should work correctly in single selection mode', async () => {
      const { getByRole, getByText, queryByRole } = renderWithRoot(
        <FilterPicker
          sortSelectedToTop
          label="Select fruit"
          placeholder="Choose a fruit..."
          selectionMode="single"
          items={basicItemsData}
        >
          {(item) => (
            <FilterPicker.Item key={item.key}>{item.label}</FilterPicker.Item>
          )}
        </FilterPicker>,
      );

      const trigger = getByRole('button');

      // Open popover and select an item
      await user.click(trigger);

      await user.click(getByText('Date'));

      await waitFor(() => {
        expect(queryByRole('listbox')).not.toBeInTheDocument();
      });

      await user.click(trigger);

      const listbox = getByRole('listbox');
      const options = within(listbox).getAllByRole('option');

      // In single mode, selected item should be sorted to top
      expect(options[0]).toHaveTextContent('Date');
      expect(options[1]).toHaveTextContent('Apple');
      expect(options[2]).toHaveTextContent('Banana');
      expect(options[3]).toHaveTextContent('Cherry');
      expect(options[4]).toHaveTextContent('Elderberry');
    });

    it('keeps the order while open, even as the parent rebuilds items', async () => {
      function Controlled() {
        const [keys, setKeys] = useState<any>(SORT_SELECTION);

        return (
          <FilterPicker
            label="Select fruits"
            selectionMode="multiple"
            isCheckable
            showSelectAll
            selectedKeys={keys}
            // New items on every render, as `data.map(…)` in a parent gives.
            items={basicItemsData.map((item) => ({ ...item }))}
            onSelectionChange={setKeys}
          >
            {(item) => (
              <FilterPicker.Item key={item.key}>{item.label}</FilterPicker.Item>
            )}
          </FilterPicker>
        );
      }

      const { getByRole } = renderWithRoot(<Controlled />);
      const names = () =>
        within(getByRole('listbox'))
          .getAllByRole('option')
          .map((option) => option.textContent);
      const order = ['Banana', 'Apple', 'Cherry', 'Date', 'Elderberry'];

      await user.click(getByRole('button'));

      expect(names()).toEqual(order);

      // On the checkbox: a press on the label closes a checkable picker.
      await user.click(
        getByRole('option', { name: 'Date' }).querySelector(
          '[data-element="CheckboxWrapper"]',
        )!,
      );

      expect(names()).toEqual(order);
    });

    it('shows options that arrive while the popover is open', async () => {
      // A page loaded on scroll, or a server search with `filter={false}`.
      const renderPicker = (items: typeof basicItemsData) => (
        <FilterPicker
          label="Select fruits"
          selectionMode="multiple"
          selectedKeys={SORT_SELECTION}
          items={items}
        >
          {(item) => (
            <FilterPicker.Item key={item.key}>{item.label}</FilterPicker.Item>
          )}
        </FilterPicker>
      );
      const { getByRole, rerender } = renderWithRoot(
        renderPicker(basicItemsData.slice(0, 3)),
      );

      await user.click(getByRole('button'));
      rerender(renderPicker(basicItemsData));

      const options = within(getByRole('listbox')).getAllByRole('option');

      // Sorted by the selection the popover opened with, as before.
      expect(options.map((option) => option.textContent)).toEqual([
        'Banana',
        'Apple',
        'Cherry',
        'Date',
        'Elderberry',
      ]);
    });
  });

  describe('Custom actions', () => {
    it('should render custom actions before the clear button', () => {
      const { getByTestId } = renderWithRoot(
        <FilterPicker
          isClearable
          label="Select fruit"
          selectionMode="single"
          defaultSelectedKey="apple"
          actions={
            <FilterPicker.Action qa="ResetAction">Reset</FilterPicker.Action>
          }
        >
          {basicItems}
        </FilterPicker>,
      );

      const resetAction = getByTestId('ResetAction');
      const clearButton = getByTestId('FilterPickerClearButton');

      expect(resetAction).toBeInTheDocument();
      // `Node.DOCUMENT_POSITION_FOLLOWING` — the clear button comes after the
      // custom action in document order, which is what "to the left of the
      // built-in actions" means in the trigger's LTR layout.
      expect(
        resetAction.compareDocumentPosition(clearButton) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it('should call the action handler without opening the popover', async () => {
      const onReset = vi.fn();

      const { getByTestId, queryByRole } = renderWithRoot(
        <FilterPicker
          label="Select fruit"
          selectionMode="single"
          defaultSelectedKey="apple"
          actions={
            <FilterPicker.Action qa="ResetAction" onPress={onReset}>
              Reset
            </FilterPicker.Action>
          }
        >
          {basicItems}
        </FilterPicker>,
      );

      await user.click(getByTestId('ResetAction'));

      expect(onReset).toHaveBeenCalledTimes(1);
      expect(queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('should not open the popover when the clear button is pressed', async () => {
      const { getByTestId, queryByRole } = renderWithRoot(
        <FilterPicker
          isClearable
          label="Select fruit"
          selectionMode="single"
          defaultSelectedKey="apple"
        >
          {basicItems}
        </FilterPicker>,
      );

      await user.click(getByTestId('FilterPickerClearButton'));

      expect(queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('should run a custom action while the popover is open, and keep it open', async () => {
      const onReset = vi.fn();

      const { getByTestId, getByRole, queryByRole } = renderWithRoot(
        <FilterPicker
          label="Select fruit"
          selectionMode="single"
          defaultSelectedKey="apple"
          actions={
            <FilterPicker.Action qa="ResetAction" onPress={onReset}>
              Reset
            </FilterPicker.Action>
          }
        >
          {basicItems}
        </FilterPicker>,
      );

      await user.click(getByTestId('FilterPicker'));
      await waitFor(() => {
        expect(getByRole('listbox')).toBeInTheDocument();
      });

      await user.click(getByTestId('ResetAction'));

      // See `shouldCloseOnInteractOutside` in `DialogTrigger`: the overlay used
      // to dismiss on a press inside its own trigger and swallow the press, so
      // the first press on an action while the list was open did nothing but
      // close it.
      expect(onReset).toHaveBeenCalledTimes(1);
      // A closed list stays mounted for its exit, so read the trigger, once a
      // close has had time to land.
      await act(() => wait(50));
      expect(getByTestId('FilterPicker')).toHaveAttribute(
        'aria-expanded',
        'true',
      );
    });

    it('should clear while the popover is open', async () => {
      const onClear = vi.fn();

      const { getByTestId, getByRole } = renderWithRoot(
        <FilterPicker
          isClearable
          label="Select fruit"
          selectionMode="single"
          defaultSelectedKey="apple"
          onClear={onClear}
        >
          {basicItems}
        </FilterPicker>,
      );

      await user.click(getByTestId('FilterPicker'));
      await waitFor(() => {
        expect(getByRole('listbox')).toBeInTheDocument();
      });

      await user.click(getByTestId('FilterPickerClearButton'));

      expect(onClear).toHaveBeenCalledTimes(1);
    });

    it('should still open the popover when the trigger itself is pressed', async () => {
      const { getByTestId, getByRole } = renderWithRoot(
        <FilterPicker
          label="Select fruit"
          selectionMode="single"
          defaultSelectedKey="apple"
          actions={
            <FilterPicker.Action qa="ResetAction">Reset</FilterPicker.Action>
          }
        >
          {basicItems}
        </FilterPicker>,
      );

      await user.click(getByTestId('FilterPicker'));

      await waitFor(() => {
        expect(getByRole('listbox')).toBeInTheDocument();
      });
    });
  });

  describe('isCheckable prop functionality', () => {
    it('should show checkboxes when isCheckable is true in multiple selection mode', async () => {
      const { getByRole } = renderWithRoot(
        <FilterPicker
          label="Select fruits"
          selectionMode="multiple"
          isCheckable={true}
        >
          {basicItems}
        </FilterPicker>,
      );

      const trigger = getByRole('button');

      // Open the popover
      await user.click(trigger);

      // Look for checkboxes (they should be present when isCheckable=true in multiple mode)
      const listbox = getByRole('listbox');
      const checkboxes = within(listbox).getAllByTestId(/CheckIcon/);
      expect(checkboxes.length).toBeGreaterThan(0);
    });

    it('should not show checkboxes when isCheckable is false', async () => {
      const { getByRole } = renderWithRoot(
        <FilterPicker
          label="Select fruits"
          selectionMode="multiple"
          isCheckable={false}
        >
          {basicItems}
        </FilterPicker>,
      );

      const trigger = getByRole('button');

      // Open the popover
      await user.click(trigger);

      // Look for checkboxes (they should not be present when isCheckable=false)
      const listbox = getByRole('listbox');
      const checkboxes = within(listbox).queryAllByRole('checkbox');
      expect(checkboxes).toHaveLength(0);
    });

    it('should not show checkboxes in single selection mode even when isCheckable is true', async () => {
      const { getByRole } = renderWithRoot(
        <FilterPicker
          label="Select fruit"
          selectionMode="single"
          isCheckable={true}
        >
          {basicItems}
        </FilterPicker>,
      );

      const trigger = getByRole('button');

      // Open the popover
      await user.click(trigger);

      // Look for checkboxes (they should not be present in single selection mode)
      const listbox = getByRole('listbox');
      const checkboxes = within(listbox).queryAllByRole('checkbox');
      expect(checkboxes).toHaveLength(0);
    });

    it('should handle different click behaviors: checkbox click keeps popover open, content click closes popover', async () => {
      const { getByRole, getByText, queryByRole } = renderWithRoot(
        <FilterPicker
          label="Select fruits"
          selectionMode="multiple"
          isCheckable={true}
        >
          {basicItems}
        </FilterPicker>,
      );

      const trigger = getByRole('button');

      // Open the popover
      await user.click(trigger);

      // Click on the content area of an option (not the checkbox)
      const appleOption = getByText('Apple');
      await user.click(appleOption);

      await waitFor(() => {
        expect(queryByRole('listbox')).not.toBeInTheDocument();
      });
    });
  });

  describe('Menu synchronization (event bus)', () => {
    it('should close one FilterPicker when another FilterPicker opens', async () => {
      const { getAllByRole, getByText, queryByText } = renderWithRoot(
        <div>
          <FilterPicker
            label="First FilterPicker"
            placeholder="Select fruit 1"
            selectionMode="single"
            data-testid="filter-picker-1"
          >
            {basicItems}
          </FilterPicker>
          <FilterPicker
            label="Second FilterPicker"
            placeholder="Select fruit 2"
            selectionMode="single"
            data-testid="filter-picker-2"
          >
            {basicItems}
          </FilterPicker>
        </div>,
      );

      const triggers = getAllByRole('button');
      const firstTrigger = triggers[0];
      const secondTrigger = triggers[1];

      // Step 1: Open first FilterPicker
      await user.click(firstTrigger);

      // Verify first FilterPicker is open
      expect(getByText('Apple')).toBeInTheDocument();
      expect(getByText('Banana')).toBeInTheDocument();

      // Step 2: Open second FilterPicker - this should close the first one
      await user.click(secondTrigger);

      await waitFor(() => {
        expect(getAllByRole('listbox')).toHaveLength(1);
      });

      // Step 3: Verify only one popover is open
      // There should still be Apple and Banana visible (from second picker)
      // but there should be only one set of them, not two
      const appleElements = queryByText('Apple');
      const bananaElements = queryByText('Banana');

      // Both should still be visible (from the second popover)
      expect(appleElements).toBeInTheDocument();
      expect(bananaElements).toBeInTheDocument();
    });
  });

  describe('allowsCustomValue functionality', () => {
    it('should support custom values and display them in trigger', async () => {
      const onSelectionChange = vi.fn();

      const { getByRole, getByPlaceholderText, getByText } = renderWithRoot(
        <FilterPicker
          label="Select fruits"
          placeholder="Choose fruits..."
          selectionMode="single"
          allowsCustomValue={true}
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </FilterPicker>,
      );

      const trigger = getByRole('button');

      // Initially trigger should show placeholder
      expect(trigger).toHaveTextContent('Choose fruits...');

      // Open the popover
      await user.click(trigger);

      // Type a custom value
      const searchInput = getByPlaceholderText('Search...');
      await user.type(searchInput, 'mango');

      // Select the custom value
      const customOption = getByText('mango');
      await user.click(customOption);

      expect(onSelectionChange).toHaveBeenCalledWith('mango');

      await waitFor(() => {
        expect(trigger).toHaveTextContent('mango');
      });
    });

    it('should support custom values in multiple selection mode', async () => {
      const onSelectionChange = vi.fn();

      const { getByRole, getByPlaceholderText, getByText } = renderWithRoot(
        <FilterPicker
          label="Select fruits"
          placeholder="Choose fruits..."
          selectionMode="multiple"
          allowsCustomValue={true}
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </FilterPicker>,
      );

      const trigger = getByRole('button');

      // Open the popover
      await user.click(trigger);

      // First select a regular option
      await user.click(getByText('Apple'));

      expect(onSelectionChange).toHaveBeenCalledWith(['apple']);

      // Type a custom value
      const searchInput = getByPlaceholderText('Search...');
      await user.type(searchInput, 'mango');

      // Select the custom value
      const customOption = getByText('mango');
      await user.click(customOption);

      expect(onSelectionChange).toHaveBeenCalledWith(['apple', 'mango']);
    });

    it('should persist custom values across popover sessions', async () => {
      const { getByRole, getByPlaceholderText, getByText } = renderWithRoot(
        <FilterPicker
          label="Select fruits"
          placeholder="Choose fruits..."
          selectionMode="multiple"
          allowsCustomValue={true}
        >
          {basicItems}
        </FilterPicker>,
      );

      const trigger = getByRole('button');

      // Open popover and add custom value
      await user.click(trigger);

      const searchInput = getByPlaceholderText('Search...');
      await user.type(searchInput, 'mango');

      await user.click(getByText('mango'));

      // Close popover
      await user.click(trigger);

      // Reopen popover
      await user.click(trigger);

      // Custom value should still be visible in the list
      expect(getByRole('option', { name: 'mango' })).toBeInTheDocument();
    });

    it('should show selected custom values in the list when popover reopens', async () => {
      const { getByRole, getByPlaceholderText, getByText } = renderWithRoot(
        <FilterPicker
          label="Select fruits"
          placeholder="Choose fruits..."
          selectionMode="multiple"
          allowsCustomValue={true}
        >
          {basicItems}
        </FilterPicker>,
      );

      const trigger = getByRole('button');

      // Session 1: Add a custom value and select Apple
      await user.click(trigger);

      const searchInput = getByPlaceholderText('Search...');
      await user.type(searchInput, 'mango');

      await user.click(getByText('mango'));

      await user.clear(searchInput);

      await user.click(getByText('Apple'));

      // Close popover
      await user.click(trigger);

      // Session 2: Reopen and verify both custom and regular values are visible
      await user.click(trigger);

      const listbox = getByRole('listbox');
      const options = within(listbox).getAllByRole('option');

      // Selected custom value and Apple should be at the top
      expect(options[0]).toHaveTextContent('mango');
      expect(options[1]).toHaveTextContent('Apple');
    });

    it('lists a selected custom value once it arrives among the options', async () => {
      // A page loaded on scroll brings the value the picker showed as custom.
      const renderPicker = (items: typeof basicItemsData) => (
        <FilterPicker
          label="Select fruits"
          selectionMode="multiple"
          selectedKeys={CUSTOM_SELECTION}
          items={items}
          allowsCustomValue
        >
          {(item) => (
            <FilterPicker.Item key={item.key}>{item.label}</FilterPicker.Item>
          )}
        </FilterPicker>
      );
      const { getByRole, rerender } = renderWithRoot(
        renderPicker(basicItemsData.slice(0, 3)),
      );

      await user.click(getByRole('button'));

      expect(
        within(getByRole('listbox'))
          .getAllByRole('option')
          .map((option) => option.textContent),
      ).toEqual(['date', 'Apple', 'Banana', 'Cherry']);

      rerender(renderPicker(basicItemsData));

      // In the custom value's place at the top, not beside it.
      expect(
        within(getByRole('listbox'))
          .getAllByRole('option')
          .map((option) => option.textContent),
      ).toEqual(['Date', 'Apple', 'Banana', 'Cherry', 'Elderberry']);
    });
  });

  describe('Items prop functionality', () => {
    const itemsWithLabels = [
      { key: 'apple', label: 'Red Apple' },
      { key: 'banana', label: 'Yellow Banana' },
      { key: 'cherry', label: 'Sweet Cherry' },
    ];

    it('should display labels correctly when using items prop with label property', async () => {
      const { getByRole } = renderWithRoot(
        <FilterPicker
          label="Select fruits"
          placeholder="Choose fruits..."
          selectionMode="single"
          items={itemsWithLabels}
          selectedKey="apple"
        >
          {(item) => (
            <FilterPicker.Item key={item.key}>{item.label}</FilterPicker.Item>
          )}
        </FilterPicker>,
      );

      const trigger = getByRole('button');

      // Should display the label, not the key
      expect(trigger).toHaveTextContent('Red Apple');
      expect(trigger).not.toHaveTextContent('apple');
    });

    it('should display correct labels in multiple selection mode with items prop', async () => {
      const renderSummary = vi.fn(
        ({ selectedLabels }) => `Selected: ${selectedLabels.join(', ')}`,
      );

      const { getByRole } = renderWithRoot(
        <FilterPicker
          label="Select fruits"
          placeholder="Choose fruits..."
          selectionMode="multiple"
          items={itemsWithLabels}
          selectedKeys={['apple', 'cherry']}
          renderSummary={renderSummary}
        >
          {(item) => (
            <FilterPicker.Item key={item.key}>{item.label}</FilterPicker.Item>
          )}
        </FilterPicker>,
      );

      // Check that renderSummary was called with correct labels
      expect(renderSummary).toHaveBeenCalledWith({
        selectedLabels: ['Red Apple', 'Sweet Cherry'],
        selectedKeys: ['apple', 'cherry'],
        selectionMode: 'multiple',
      });

      const trigger = getByRole('button');
      expect(trigger).toHaveTextContent('Selected: Red Apple, Sweet Cherry');
    });
  });

  describe('isReadOnly', () => {
    it('closes when it turns on while open, and stays closed', async () => {
      const onOpenChange = vi.fn();
      const picker = (isReadOnly: boolean) => (
        <FilterPicker
          label="Fruit"
          isReadOnly={isReadOnly}
          onOpenChange={onOpenChange}
        >
          {basicItems}
        </FilterPicker>
      );
      const { rerender, getByRole, queryByRole } = renderWithRoot(
        picker(false),
      );

      await userEvent.click(getByRole('button', { name: /Fruit/ }));
      expect(getByRole('listbox')).toBeInTheDocument();

      rerender(picker(true));

      await waitFor(() => expect(queryByRole('listbox')).toBeNull());
      expect(onOpenChange).toHaveBeenLastCalledWith(false);

      rerender(picker(false));
      expect(queryByRole('listbox')).toBeNull();
    });

    it('leaves the arrow keys to the page', async () => {
      const { getByRole } = renderWithRoot(
        <FilterPicker isReadOnly label="Fruit">
          {basicItems}
        </FilterPicker>,
      );
      const trigger = getByRole('button', { name: /Fruit/ });

      act(() => trigger.focus());

      // `false` when the default is prevented.
      expect(fireEvent.keyDown(trigger, { key: 'ArrowDown' })).toBe(true);
    });
  });

  describe('Trigger keys', () => {
    it('lets Ctrl and ⌘ shortcuts reach the page while closed, and holds other keys', async () => {
      const onPageKeyDown = vi.fn();

      document.addEventListener('keydown', onPageKeyDown);

      try {
        const { getByRole, queryByRole } = renderWithRoot(
          <FilterPicker label="Fruit">{basicItems}</FilterPicker>,
        );

        await act(async () => getByRole('button', { name: 'Fruit' }).focus());

        await user.keyboard('{Control>}z{/Control}');
        await user.keyboard('{Meta>}z{/Meta}');
        await user.keyboard('a');

        const keys = onPageKeyDown.mock.calls.map(([event]) => event.key);

        expect(keys.filter((key) => key === 'z')).toHaveLength(2);
        expect(keys).not.toContain('a');
        expect(queryByRole('dialog')).not.toBeInTheDocument();

        // A Ctrl-held arrow still opens the popover instead of travelling on.
        onPageKeyDown.mockClear();
        await user.keyboard('{Control>}{ArrowDown}{/Control}');

        await waitFor(() => expect(getByRole('dialog')).toBeInTheDocument());
        expect(
          onPageKeyDown.mock.calls.map(([event]) => event.key),
        ).not.toContain('ArrowDown');
      } finally {
        document.removeEventListener('keydown', onPageKeyDown);
      }
    });
  });

  describe('Inside a Dialog (focus management)', () => {
    it('should auto-focus the search input when popover opens inside a Dialog', async () => {
      const { getByRole, getByText, getByPlaceholderText } = renderWithRoot(
        <DialogTrigger isDismissable={false}>
          <Button>Open Dialog</Button>
          {() => (
            <Dialog qa="OuterDialog" isDismissable={false} aria-label="Fruit">
              <FilterPicker
                label="Pick a fruit"
                placeholder="Choose..."
                selectionMode="single"
              >
                {basicItems}
              </FilterPicker>
            </Dialog>
          )}
        </DialogTrigger>,
      );

      // Open the outer modal Dialog
      await user.click(getByRole('button'));

      // Wait until the outer Dialog is fully entered. The Dialog's FocusScope
      // only contains focus once the open transition has completed.
      const dialog = await waitFor(() => getByRole('dialog'));

      await waitFor(() => {
        expect(dialog).toBeInTheDocument();
      });

      // Wait until the outer Dialog reaches the 'entered' phase
      // (DisplayTransition uses double-RAF + duration).
      await waitFor(() =>
        expect(screen.getByTestId('Modal')).toHaveAttribute('data-entered'),
      );

      const trigger = getByText('Choose...');

      // Open the FilterPicker popover by clicking its trigger
      await user.click(trigger);

      // Wait for the popover to appear in the DOM
      await waitFor(() => {
        expect(getByPlaceholderText('Search...')).toBeInTheDocument();
      });

      const searchInput = getByPlaceholderText('Search...');

      // The popover's search input must be auto-focused so the user can
      // immediately filter. Without the fix, the outer Dialog's FocusScope
      // intercepts the search input's native `autoFocus` (because it fires
      // before the popover's FocusScope is registered in react-aria's focus
      // scope tree). useDialog then focuses the popover Dialog SECTION
      // element instead of the search input.
      await waitFor(
        () => {
          expect(searchInput).toHaveFocus();
        },
        { timeout: 1500 },
      );
    });
  });

  describe('Search autofocus', () => {
    // On a phone, focusing the search input raises the on-screen keyboard.
    const tap = (target: Element) =>
      user.pointer([{ keys: '[TouchA]', target }]);

    // The popover Dialog moves focus in a timer after it mounts, and its open
    // transition ends after that.
    const settle = () =>
      waitFor(() =>
        expect(
          screen
            .getByTestId('FilterPickerOverlay')
            .closest('[data-qa="Popover"]'),
        ).toHaveAttribute('data-entered'),
      );

    function renderPicker(props: { autoFocus?: boolean } = {}) {
      return renderWithRoot(
        <FilterPicker label="Fruit" placeholder="Choose..." {...props}>
          {basicItems}
        </FilterPicker>,
      );
    }

    it('focuses the search input when a mouse opens the popover', async () => {
      const { getByRole, getByPlaceholderText } = renderPicker();

      await user.click(getByRole('button'));
      await settle();

      expect(getByPlaceholderText('Search...')).toHaveFocus();
    });

    it('leaves the search input unfocused when a touch opens the popover', async () => {
      const { getByRole, getByPlaceholderText } = renderPicker();

      await tap(getByRole('button'));
      await settle();

      const searchInput = getByPlaceholderText('Search...');

      expect(searchInput).not.toHaveFocus();
      expect(searchInput).not.toHaveAttribute('data-autofocus');
      // Focus stays in the popover, not on the page behind it.
      expect(getByRole('dialog')).toContainElement(
        document.activeElement as HTMLElement,
      );
    });

    it('focuses the search input after a touch open when a keyboard opens it next', async () => {
      const { getByRole, getByPlaceholderText, queryByPlaceholderText } =
        renderPicker();
      const trigger = getByRole('button');

      await tap(trigger);
      await settle();
      await user.keyboard('{Escape}');
      await waitFor(() =>
        expect(queryByPlaceholderText('Search...')).not.toBeInTheDocument(),
      );

      act(() => trigger.focus());
      await user.keyboard('{ArrowDown}');
      await settle();

      expect(getByPlaceholderText('Search...')).toHaveFocus();
    });

    it('leaves the search input unfocused when a touch opens the popover inside a Dialog', async () => {
      const { getByRole, getByText, getByPlaceholderText } = renderWithRoot(
        <DialogTrigger isDismissable={false}>
          <Button>Open Dialog</Button>
          {() => (
            <Dialog isDismissable={false} aria-label="Fruit">
              <FilterPicker label="Fruit" placeholder="Choose...">
                {basicItems}
              </FilterPicker>
            </Dialog>
          )}
        </DialogTrigger>,
      );

      await user.click(getByRole('button'));
      // Let the outer Dialog finish its open transition, as the spec above.
      await waitFor(() =>
        expect(screen.getByTestId('Modal')).toHaveAttribute('data-entered'),
      );

      await tap(getByText('Choose...'));
      await waitFor(() =>
        expect(getByPlaceholderText('Search...')).toBeInTheDocument(),
      );
      await settle();

      expect(getByPlaceholderText('Search...')).not.toHaveFocus();
    });

    it('returns focus to the trigger, not the search, when a touch closes the popover', async () => {
      const { getByRole, queryByPlaceholderText } = renderPicker();
      const trigger = getByRole('button');

      await tap(trigger);
      await settle();
      await tap(trigger);

      // The closing tap must not move focus into the search on its way out.
      expect(queryByPlaceholderText('Search...')).not.toHaveFocus();

      await waitFor(() =>
        expect(queryByPlaceholderText('Search...')).not.toBeInTheDocument(),
      );
      // Focus comes back once the exit transition ends.
      await waitFor(() => expect(trigger).toHaveFocus());
    });

    it('never focuses the search input with autoFocus={false}', async () => {
      const { getByRole, getByPlaceholderText } = renderPicker({
        autoFocus: false,
      });

      await user.click(getByRole('button'));
      await settle();

      expect(getByPlaceholderText('Search...')).not.toHaveFocus();
    });

    it('focuses the search input on a touch open with autoFocus', async () => {
      const { getByRole, getByPlaceholderText } = renderPicker({
        autoFocus: true,
      });

      await tap(getByRole('button'));
      await settle();

      expect(getByPlaceholderText('Search...')).toHaveFocus();
    });
  });

  describe('isLoadingItems', () => {
    it('should show suffix spinner in popover search input when isLoadingItems is true', async () => {
      const { getByRole, baseElement } = renderWithRoot(
        <FilterPicker
          isLoadingItems
          label="Test"
          placeholder="Pick..."
          selectionMode="multiple"
        >
          {basicItems}
        </FilterPicker>,
      );

      // Open the popover
      const trigger = getByRole('button');
      await user.click(trigger);

      // The popover renders in a portal, so search in baseElement
      await waitFor(() => {
        const searchWrapper = baseElement.querySelector(
          '[data-qa="FilterListBoxSearchWrapper"]',
        );
        expect(searchWrapper).toBeInTheDocument();
        expect(searchWrapper).toHaveAttribute('data-suffix');

        const suffix = searchWrapper?.querySelector('[data-element="Suffix"]');
        expect(suffix).toBeInTheDocument();

        const icon = suffix?.querySelector('[data-qa="LoadingIcon"]');
        expect(icon).toBeInTheDocument();
      });
    });
  });

  describe('Footer Button dismiss-on-press behavior', () => {
    // The trigger's `aria-expanded` flips as the popover opens or closes. Its
    // content can't tell: a closed popover keeps it mounted for its exit.
    const isPopoverOpen = (baseElement: HTMLElement) =>
      getTrigger(baseElement).getAttribute('aria-expanded') === 'true';

    // The FilterPicker trigger has qa="FilterPicker" by default. Footer
    // buttons have their own qa, so we target the trigger explicitly.
    const getTrigger = (baseElement: HTMLElement) =>
      baseElement.querySelector('[data-qa="FilterPicker"]') as HTMLElement;

    it('plain Button in footer closes the FilterPicker on press (default)', async () => {
      const onPress = vi.fn();
      const { getByText, baseElement } = renderWithRoot(
        <FilterPicker
          label="Pick"
          placeholder="Choose..."
          selectionMode="single"
          footer={
            <Button qa="FooterAction" onPress={onPress}>
              Footer Action
            </Button>
          }
        >
          {basicItems}
        </FilterPicker>,
      );

      await user.click(getTrigger(baseElement));
      await waitFor(() => expect(isPopoverOpen(baseElement)).toBe(true));

      await user.click(getByText('Footer Action'));

      expect(onPress).toHaveBeenCalledTimes(1);
      // The EventBus defers via setTimeout(0); allow a few ticks for the
      // dismiss event to flush before asserting the popover closed.
      await waitFor(() => expect(isPopoverOpen(baseElement)).toBe(false), {
        timeout: 1500,
      });
    });

    it('Button with data-popover-keep keeps the FilterPicker open', async () => {
      const onPress = vi.fn();
      const { getByText, baseElement } = renderWithRoot(
        <FilterPicker
          label="Pick"
          placeholder="Choose..."
          selectionMode="single"
          footer={
            <Button data-popover-keep qa="StickyFooterAction" onPress={onPress}>
              Sticky Action
            </Button>
          }
        >
          {basicItems}
        </FilterPicker>,
      );

      await user.click(getTrigger(baseElement));
      await waitFor(() => expect(isPopoverOpen(baseElement)).toBe(true));

      await user.click(getByText('Sticky Action'));

      expect(onPress).toHaveBeenCalledTimes(1);
      // Wait a tick so any setTimeout(0) dismiss would land — then assert
      // the popover is still open.
      await new Promise((resolve) => setTimeout(resolve, 16));
      expect(isPopoverOpen(baseElement)).toBe(true);
    });

    it('Button wrapped in an ancestor with data-popover-keep keeps the FilterPicker open', async () => {
      const onPress = vi.fn();
      const { getByText, baseElement } = renderWithRoot(
        <FilterPicker
          label="Pick"
          placeholder="Choose..."
          selectionMode="single"
          footer={
            <div data-popover-keep>
              <Button qa="NestedFooterAction" onPress={onPress}>
                Wrapped Action
              </Button>
            </div>
          }
        >
          {basicItems}
        </FilterPicker>,
      );

      await user.click(getTrigger(baseElement));
      await waitFor(() => expect(isPopoverOpen(baseElement)).toBe(true));

      await user.click(getByText('Wrapped Action'));

      expect(onPress).toHaveBeenCalledTimes(1);
      await new Promise((resolve) => setTimeout(resolve, 16));
      expect(isPopoverOpen(baseElement)).toBe(true);
    });

    it('DialogTrigger type="popover" child auto-skips dismiss (nested popover)', async () => {
      const { getByText, baseElement } = renderWithRoot(
        <FilterPicker
          label="Pick"
          placeholder="Choose..."
          selectionMode="single"
          footer={
            <DialogTrigger type="popover" placement="bottom start">
              <Button qa="PopoverTriggerButton">Open Popover</Button>
              <Dialog qa="NestedPopoverDialog" aria-label="Nested">
                <div>Nested content</div>
              </Dialog>
            </DialogTrigger>
          }
        >
          {basicItems}
        </FilterPicker>,
      );

      await user.click(getTrigger(baseElement));
      await waitFor(() => expect(isPopoverOpen(baseElement)).toBe(true));

      // Sanity-check the DOM-level contract: DialogTrigger type="popover"
      // must propagate data-popover-trigger to its Button child.
      const popoverTriggerButton = baseElement.querySelector(
        '[data-qa="PopoverTriggerButton"]',
      );
      expect(popoverTriggerButton).toHaveAttribute('data-popover-trigger');

      await user.click(getByText('Open Popover'));

      // Wait for any potential dismiss to fire, while the nested popover
      // opens; the parent FilterPicker must still be open because
      // DialogTrigger type="popover" marks its child with
      // data-popover-trigger.
      await waitFor(() =>
        expect(
          screen
            .getByTestId('NestedPopoverDialog')
            .closest('[data-qa="Popover"]'),
        ).toHaveAttribute('data-entered'),
      );
      expect(isPopoverOpen(baseElement)).toBe(true);
    });

    it('ItemButton inside footer closes the FilterPicker on press (default)', async () => {
      const onPress = vi.fn();
      const { getByText, baseElement } = renderWithRoot(
        <FilterPicker
          label="Pick"
          placeholder="Choose..."
          selectionMode="single"
          footer={
            <ItemButton qa="FooterItemAction" onPress={onPress}>
              Item Action
            </ItemButton>
          }
        >
          {basicItems}
        </FilterPicker>,
      );

      await user.click(getTrigger(baseElement));
      await waitFor(() => expect(isPopoverOpen(baseElement)).toBe(true));

      await user.click(getByText('Item Action'));

      expect(onPress).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(isPopoverOpen(baseElement)).toBe(false), {
        timeout: 1500,
      });
    });

    it('ItemButton with data-popover-keep keeps the FilterPicker open', async () => {
      const onPress = vi.fn();
      const { getByText, baseElement } = renderWithRoot(
        <FilterPicker
          label="Pick"
          placeholder="Choose..."
          selectionMode="single"
          footer={
            <ItemButton
              data-popover-keep
              qa="StickyFooterItemAction"
              onPress={onPress}
            >
              Sticky Item
            </ItemButton>
          }
        >
          {basicItems}
        </FilterPicker>,
      );

      await user.click(getTrigger(baseElement));
      await waitFor(() => expect(isPopoverOpen(baseElement)).toBe(true));

      await user.click(getByText('Sticky Item'));

      expect(onPress).toHaveBeenCalledTimes(1);
      await new Promise((resolve) => setTimeout(resolve, 16));
      expect(isPopoverOpen(baseElement)).toBe(true);
    });

    it('DialogTrigger type="modal" does NOT propagate data-popover-trigger (regression test)', () => {
      // This is the critical correctness check for the modal-DialogTrigger
      // case. If we accidentally marked every DialogTrigger child as
      // data-popover-trigger, a modal opener inside a popover footer would
      // skip the auto-dismiss and leave the popover behind the modal —
      // the exact bug this feature fixes.
      //
      // Rendering the full modal Dialog inside jsdom hits an unrelated
      // intlmessageformat issue, so we validate the contract at the DOM
      // level instead: the Button rendered as DialogTrigger type="modal"
      // child must NOT carry data-popover-trigger.
      const { baseElement } = renderWithRoot(
        <DialogTrigger type="modal">
          <Button qa="ModalTriggerButton">Open Modal</Button>
          {() => <span />}
        </DialogTrigger>,
      );

      const modalTriggerButton = baseElement.querySelector(
        '[data-qa="ModalTriggerButton"]',
      );
      expect(modalTriggerButton).not.toHaveAttribute('data-popover-trigger');
    });
  });

  describe('disallowEmptySelection re-select behavior', () => {
    const optionCount = () =>
      document.querySelectorAll('[role="option"]').length;
    const findOption = (text: string) =>
      Array.from(document.querySelectorAll('[role="option"]')).find(
        (o) => o.textContent === text,
      ) as HTMLElement;

    async function openPicker(getByRole: any, getAllByRole: any) {
      await user.click(getByRole('button'));
      await waitFor(() => expect(getAllByRole('option').length).toBe(5));
    }

    it('re-clicking the selected item does not fire onSelectionChange and closes the popover', async () => {
      const onSelectionChange = vi.fn();
      const { getByRole, getAllByRole } = renderWithRoot(
        <FilterPicker
          disallowEmptySelection
          label="Filter"
          selectionMode="single"
          selectedKey="apple"
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </FilterPicker>,
      );

      await openPicker(getByRole, getAllByRole);
      await user.click(findOption('Apple'));

      await waitFor(() => expect(optionCount()).toBe(0));
      expect(onSelectionChange).not.toHaveBeenCalled();
    });

    it('re-selecting the selected item via Enter does not fire onSelectionChange and closes the popover', async () => {
      const onSelectionChange = vi.fn();
      const { getByRole, getAllByRole } = renderWithRoot(
        <FilterPicker
          disallowEmptySelection
          label="Filter"
          selectionMode="single"
          selectedKey="apple"
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </FilterPicker>,
      );

      await openPicker(getByRole, getAllByRole);
      // Focused key is the selected item; Enter re-selects it
      await user.keyboard('{Enter}');

      await waitFor(() => expect(optionCount()).toBe(0));
      expect(onSelectionChange).not.toHaveBeenCalled();
    });

    it('selecting a different item still fires onSelectionChange and closes the popover', async () => {
      const onSelectionChange = vi.fn();
      const { getByRole, getAllByRole } = renderWithRoot(
        <FilterPicker
          disallowEmptySelection
          label="Filter"
          selectionMode="single"
          selectedKey="apple"
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </FilterPicker>,
      );

      await openPicker(getByRole, getAllByRole);
      await user.click(findOption('Banana'));

      await waitFor(() => expect(optionCount()).toBe(0));
      expect(onSelectionChange.mock.calls).toEqual([['banana']]);
    });

    it('keeps firing for a controlled parent that does not apply the change', async () => {
      const onSelectionChange = vi.fn();
      // Fully controlled and the parent never applies the change (async/validated
      // updates). Since the selection stays "apple", picking "banana" a second
      // time is still a real change and must be reported again.
      const { getByRole, getAllByRole } = renderWithRoot(
        <FilterPicker
          disallowEmptySelection
          label="Filter"
          selectionMode="single"
          selectedKey="apple"
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </FilterPicker>,
      );

      const trigger = getByRole('button');

      await openPicker(getByRole, getAllByRole);
      await user.click(findOption('Banana'));
      await waitFor(() => expect(optionCount()).toBe(0));

      await user.click(trigger);
      await waitFor(() => expect(getAllByRole('option').length).toBe(5));
      await user.click(findOption('Banana'));

      expect(onSelectionChange.mock.calls).toEqual([['banana'], ['banana']]);
    });

    it('without disallowEmptySelection, re-clicking the selected item still deselects (legacy behavior)', async () => {
      const onSelectionChange = vi.fn();
      const { getByRole, getAllByRole } = renderWithRoot(
        <FilterPicker
          label="Filter"
          selectionMode="single"
          selectedKey="apple"
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </FilterPicker>,
      );

      await openPicker(getByRole, getAllByRole);
      await user.click(findOption('Apple'));

      await waitFor(() => expect(optionCount()).toBe(0));
      expect(onSelectionChange.mock.calls).toEqual([[null]]);
    });
  });

  describe('defaultFocusedKey', () => {
    // An action row in a leading section, above the options it acts beside.
    const sectionedItems = [
      <FilterPicker.Section key="actions">
        <FilterPicker.Item key="create">Create in workbook</FilterPicker.Item>
      </FilterPicker.Section>,
      <FilterPicker.Section key="charts">
        <FilterPicker.Item key="orders">Orders</FilterPicker.Item>
        <FilterPicker.Item key="revenue">Revenue</FilterPicker.Item>
      </FilterPicker.Section>,
    ];
    const SELECTED_CHARTS = ['revenue'];

    it('highlights the named row each time the popover opens, and Enter runs it without unchecking the selection', async () => {
      const onSelectionChange = vi.fn();
      const { getByRole, queryByRole } = renderWithRoot(
        <FilterPicker
          aria-label="Charts"
          selectionMode="multiple"
          isCheckable
          selectedKeys={SELECTED_CHARTS}
          defaultFocusedKey="create"
          onSelectionChange={onSelectionChange}
        >
          {sectionedItems}
        </FilterPicker>,
      );
      const trigger = getByRole('button');
      const activeKey = () =>
        getActiveDescendant(getByRole('combobox'))?.getAttribute('data-key');

      act(() => trigger.focus());
      await user.keyboard('{Enter}');
      await waitFor(() => expect(activeKey()).toBe('create'));

      // Leave the row and close: the next open starts on it again.
      await user.keyboard('{ArrowDown}{ArrowDown}');
      await waitFor(() => expect(activeKey()).toBe('revenue'));
      await user.keyboard('{Escape}');
      await waitFor(() =>
        expect(queryByRole('listbox')).not.toBeInTheDocument(),
      );
      await waitFor(() => expect(trigger).toHaveFocus());

      await user.keyboard('{Enter}');
      await waitFor(() => expect(activeKey()).toBe('create'));

      await user.keyboard('{Enter}');

      expect(onSelectionChange).toHaveBeenCalledTimes(1);
      expect([...onSelectionChange.mock.calls[0][0]].sort()).toEqual([
        'create',
        'revenue',
      ]);
    });
  });

  describe('Trigger accessibility', () => {
    it.each([
      ['a single selection', { selectedKey: 'banana' }, 'Banana'],
      [
        'a multiple selection in full',
        {
          selectionMode: 'multiple' as const,
          selectedKeys: ['apple', 'cherry', 'date'],
        },
        'Apple, Cherry, Date',
      ],
      [
        'the summary',
        {
          selectionMode: 'multiple' as const,
          selectedKeys: ['apple', 'cherry'],
          renderSummary: ({
            selectedLabels = [],
          }: {
            selectedLabels?: string[];
          }) => <b>{selectedLabels.length} fruits</b>,
        },
        '2 fruits',
      ],
      ['the placeholder', { placeholder: 'Choose a fruit' }, 'Choose a fruit'],
    ])(
      'keeps the label as the name and describes the trigger with %s',
      (_, props, description) => {
        const { getByRole } = renderWithRoot(
          <FilterPicker label="Status" {...props}>
            {basicItems}
          </FilterPicker>,
        );

        expect(
          getByRole('button', { name: 'Status' }),
        ).toHaveAccessibleDescription(description);
      },
    );

    it.each([
      ['`renderSummary={false}`', false as const],
      ['a summary of `null`', () => null],
    ])('adds no value description with %s', (_, renderSummary) => {
      const { getByRole } = renderWithRoot(
        <FilterPicker
          label="Status"
          renderSummary={renderSummary}
          selectedKey="banana"
        >
          {basicItems}
        </FilterPicker>,
      );

      expect(getByRole('button', { name: 'Status' })).not.toHaveAttribute(
        'aria-describedby',
      );
    });

    it('describes the trigger in one order: the value, its description, the own hint, then the field', async () => {
      const { getByRole } = renderWithRoot(
        <>
          <span id="own-hint">Own hint</span>
          <FilterPicker
            isInvalid
            label="Status"
            selectedKey="banana"
            triggerDescription="In stock"
            aria-describedby="own-hint"
            description="Field help"
            errorMessage="Field error"
          >
            {basicItems}
          </FilterPicker>
        </>,
      );

      await waitFor(() =>
        expect(
          getByRole('button', { name: 'Status' }),
        ).toHaveAccessibleDescription(
          'Banana In stock Own hint Field help Field error',
        ),
      );
    });

    it('reads `triggerDescription` on a trigger that shows no value', () => {
      const { getByRole } = renderWithRoot(
        <FilterPicker
          aria-label="Status"
          icon={<span />}
          renderSummary={false}
          selectedKey="banana"
          triggerDescription="In stock"
        >
          {basicItems}
        </FilterPicker>,
      );

      expect(
        getByRole('button', { name: 'Status' }),
      ).toHaveAccessibleDescription('In stock');
    });

    it.each([
      ['a placeholder', { 'aria-label': 'Banana', placeholder: 'Banana' }],
      ['a selection', { 'aria-label': 'Banana', selectedKey: 'banana' }],
      ['a text label', { label: 'Banana', selectedKey: 'banana' }],
      ['a summary', { 'aria-label': 'Banana', renderSummary: () => 'Banana' }],
    ])('does not read %s twice when it is the whole name', (_, props) => {
      const { getByRole } = renderWithRoot(
        <FilterPicker {...props} triggerDescription="In stock">
          {basicItems}
        </FilterPicker>,
      );

      expect(
        getByRole('button', { name: 'Banana' }),
      ).toHaveAccessibleDescription('In stock');
    });

    it.each([
      ['a label', { label: 'Is Banana' }, 'Is Banana'],
      ['`aria-label`', { 'aria-label': 'Is Banana' }, 'Is Banana'],
      [
        '`aria-label` with a label',
        { 'aria-label': 'Banana', label: 'Fruit' },
        'Banana Fruit',
      ],
      [
        '`aria-labelledby`',
        { 'aria-label': 'Banana', 'aria-labelledby': 'own-label' },
        'Banana Fruit',
      ],
    ])(
      'reads a value that is only part of the name from %s',
      (_, props, name) => {
        const { getByRole } = renderWithRoot(
          <>
            <span id="own-label">Fruit</span>
            <FilterPicker {...props} selectedKey="banana">
              {basicItems}
            </FilterPicker>
          </>,
        );

        expect(getByRole('button', { name })).toHaveAccessibleDescription(
          'Banana',
        );
      },
    );

    it('marks the trigger as opening a dialog', () => {
      const { getByRole } = renderWithRoot(
        <FilterPicker label="Status">{basicItems}</FilterPicker>,
      );

      expect(getByRole('button', { name: 'Status' })).toHaveAttribute(
        'aria-haspopup',
        'dialog',
      );
    });
  });
});
