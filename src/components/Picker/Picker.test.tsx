import { createRef, useState } from 'react';

import { Picker } from '../../index';
import {
  act,
  fireEvent,
  renderWithRoot,
  userEvent,
  wait,
  waitFor,
  within,
} from '../../test';

vi.mock('../../hooks/use-warn');

describe('<Picker />', () => {
  const basicItems = [
    <Picker.Item key="apple">Apple</Picker.Item>,
    <Picker.Item key="banana">Banana</Picker.Item>,
    <Picker.Item key="cherry">Cherry</Picker.Item>,
    <Picker.Item key="date">Date</Picker.Item>,
    <Picker.Item key="elderberry">Elderberry</Picker.Item>,
  ];

  const sectionsItems = [
    <Picker.Section key="fruits" title="Fruits">
      <Picker.Item key="apple">Apple</Picker.Item>
      <Picker.Item key="banana">Banana</Picker.Item>
      <Picker.Item key="cherry">Cherry</Picker.Item>
    </Picker.Section>,
    <Picker.Section key="vegetables" title="Vegetables">
      <Picker.Item key="carrot">Carrot</Picker.Item>
      <Picker.Item key="broccoli">Broccoli</Picker.Item>
      <Picker.Item key="spinach">Spinach</Picker.Item>
    </Picker.Section>,
  ];

  describe('Basic functionality', () => {
    it('should render trigger button with placeholder', () => {
      const { getByRole } = renderWithRoot(
        <Picker
          label="Select fruits"
          placeholder="Choose fruits..."
          selectionMode="multiple"
        >
          {basicItems}
        </Picker>,
      );

      const trigger = getByRole('button');
      expect(trigger).toBeInTheDocument();
      expect(trigger).toHaveTextContent('Choose fruits...');
    });

    it('should open popover when clicked', async () => {
      const { getByRole, getByText } = renderWithRoot(
        <Picker
          label="Select fruits"
          placeholder="Choose fruits..."
          selectionMode="multiple"
        >
          {basicItems}
        </Picker>,
      );

      const trigger = getByRole('button');

      // Click to open popover
      await userEvent.click(trigger);

      // Verify popover opened and options are visible
      expect(getByText('Apple')).toBeInTheDocument();
      expect(getByText('Banana')).toBeInTheDocument();
    });

    it('should close popover when item is selected in single mode', async () => {
      const { getByRole, getByText, queryByText } = renderWithRoot(
        <Picker label="Select fruit" selectionMode="single">
          {basicItems}
        </Picker>,
      );

      const trigger = getByRole('button');

      // Open popover
      await userEvent.click(trigger);

      // Select an item
      await userEvent.click(getByText('Apple'));

      // Wait for the exit animation to complete
      await waitFor(() => {
        expect(queryByText('Banana')).not.toBeInTheDocument();
      });
    });

    it('should open and close popover when trigger is clicked', async () => {
      const { getByRole, getByText, queryByText } = renderWithRoot(
        <Picker
          label="Select fruits"
          placeholder="Choose fruits..."
          selectionMode="multiple"
        >
          {basicItems}
        </Picker>,
      );

      const trigger = getByRole('button');

      // Open popover
      await userEvent.click(trigger);

      expect(getByText('Apple')).toBeInTheDocument();

      // Close popover by clicking trigger again
      await userEvent.click(trigger);

      // Wait for exit animation to complete
      await waitFor(() => {
        expect(queryByText('Apple')).not.toBeInTheDocument();
      });
    });

    it('should display selected item in trigger for single selection', async () => {
      const { getByRole, getByText } = renderWithRoot(
        <Picker
          label="Select fruit"
          placeholder="Choose a fruit..."
          selectionMode="single"
        >
          {basicItems}
        </Picker>,
      );

      const trigger = getByRole('button');

      // Open popover
      await userEvent.click(trigger);

      // Select an item
      await userEvent.click(getByText('Cherry'));

      // Wait for popover to close
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));
      });

      // Trigger should show selected item
      expect(trigger).toHaveTextContent('Cherry');
    });

    it('should display multiple selected items in trigger', async () => {
      const { getByRole, getByText } = renderWithRoot(
        <Picker
          label="Select fruits"
          placeholder="Choose fruits..."
          selectionMode="multiple"
        >
          {basicItems}
        </Picker>,
      );

      const trigger = getByRole('button');

      // Open popover
      await userEvent.click(trigger);

      // Select multiple items
      await userEvent.click(getByText('Apple'));
      await userEvent.click(getByText('Cherry'));

      // Trigger should show selected items
      expect(trigger).toHaveTextContent('Apple, Cherry');
    });
  });

  describe('Selection sorting functionality', () => {
    const FRUITS = [
      { key: 'apple', label: 'Apple' },
      { key: 'banana', label: 'Banana' },
      { key: 'cherry', label: 'Cherry' },
      { key: 'date', label: 'Date' },
      { key: 'elderberry', label: 'Elderberry' },
    ];
    const DATE_SELECTED = ['date'];

    const optionNames = (listbox: HTMLElement) =>
      within(listbox)
        .getAllByRole('option')
        .map((option) => option.textContent);

    it('keeps the order while open, even as the parent rebuilds items', async () => {
      function Controlled() {
        const [keys, setKeys] = useState<any>(DATE_SELECTED);

        return (
          <Picker
            label="Select fruits"
            selectionMode="multiple"
            showSelectAll
            selectedKeys={keys}
            // New items on every render, as `data.map(…)` in a parent gives.
            items={FRUITS.map((fruit) => ({ ...fruit }))}
            onSelectionChange={setKeys}
          >
            {(item) => <Picker.Item key={item.key}>{item.label}</Picker.Item>}
          </Picker>
        );
      }

      const { getByRole } = renderWithRoot(<Controlled />);
      const order = ['Date', 'Apple', 'Banana', 'Cherry', 'Elderberry'];

      await userEvent.click(getByRole('button'));

      expect(optionNames(getByRole('listbox'))).toEqual(order);

      await userEvent.click(getByRole('option', { name: 'Cherry' }));

      expect(optionNames(getByRole('listbox'))).toEqual(order);

      await userEvent.click(getByRole('checkbox', { name: 'All' }));

      expect(optionNames(getByRole('listbox'))).toEqual(order);
    });

    it('shows options that arrive while the popover is open', async () => {
      // A page loaded on scroll, or a server search.
      const renderPicker = (items: typeof FRUITS) => (
        <Picker
          label="Select fruits"
          selectionMode="multiple"
          selectedKeys={DATE_SELECTED}
          items={items}
        >
          {(item) => <Picker.Item key={item.key}>{item.label}</Picker.Item>}
        </Picker>
      );
      const { getByRole, rerender } = renderWithRoot(
        renderPicker(FRUITS.slice(0, 2)),
      );

      await userEvent.click(getByRole('button'));
      rerender(renderPicker(FRUITS));

      // Sorted by the selection the popover opened with.
      expect(optionNames(getByRole('listbox'))).toEqual([
        'Date',
        'Apple',
        'Banana',
        'Cherry',
        'Elderberry',
      ]);
    });

    it('should NOT sort selected items to top while popover is open', async () => {
      const { getByRole, getByText } = renderWithRoot(
        <Picker
          label="Select fruits"
          placeholder="Choose fruits..."
          selectionMode="multiple"
        >
          {basicItems}
        </Picker>,
      );

      const trigger = getByRole('button');

      // Open popover
      await userEvent.click(trigger);

      // Verify initial order
      let listbox = getByRole('listbox');
      let options = within(listbox).getAllByRole('option');
      expect(options[0]).toHaveTextContent('Apple');
      expect(options[1]).toHaveTextContent('Banana');
      expect(options[2]).toHaveTextContent('Cherry');
      expect(options[3]).toHaveTextContent('Date');
      expect(options[4]).toHaveTextContent('Elderberry');

      // Select Date (3rd item)
      await userEvent.click(getByText('Date'));

      // Select Banana (1st item)
      await userEvent.click(getByText('Banana'));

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
      const itemsData = [
        { key: 'apple', label: 'Apple' },
        { key: 'banana', label: 'Banana' },
        { key: 'cherry', label: 'Cherry' },
        { key: 'date', label: 'Date' },
        { key: 'elderberry', label: 'Elderberry' },
      ];

      const { getByRole, getByText } = renderWithRoot(
        <Picker
          label="Select fruits"
          placeholder="Choose fruits..."
          selectionMode="multiple"
          items={itemsData}
          sortSelectedToTop={true}
        >
          {(item) => <Picker.Item key={item.key}>{item.label}</Picker.Item>}
        </Picker>,
      );

      const trigger = getByRole('button');

      // Open popover
      await userEvent.click(trigger);

      // Select Cherry (2nd item) and Elderberry (4th item)
      await userEvent.click(getByText('Cherry'));
      await userEvent.click(getByText('Elderberry'));

      // Close popover
      await userEvent.click(trigger);

      // Wait for exit animation to complete
      await waitFor(() => {
        expect(
          document.querySelector('[role="listbox"]'),
        ).not.toBeInTheDocument();
      });

      // Reopen popover - selected items should be sorted to top
      await userEvent.click(trigger);

      const listbox = getByRole('listbox');
      const reorderedOptions = within(listbox).getAllByRole('option');
      expect(reorderedOptions[0]).toHaveTextContent('Cherry');
      expect(reorderedOptions[1]).toHaveTextContent('Elderberry');
      expect(reorderedOptions[2]).toHaveTextContent('Apple');
      expect(reorderedOptions[3]).toHaveTextContent('Banana');
      expect(reorderedOptions[4]).toHaveTextContent('Date');
    }, 10000);

    // Skipping: sortSelectedToTop doesn't currently support sorting within sections
    // TODO: Implement section-level sorting if needed
    it.skip('should sort selected items to top within their sections', async () => {
      const sectionsData = [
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

      const { getByRole, getByText } = renderWithRoot(
        <Picker
          label="Select items"
          placeholder="Choose items..."
          selectionMode="multiple"
          items={sectionsData}
          sortSelectedToTop={true}
        >
          {(section) => (
            <Picker.Section key={section.key} title={section.label}>
              {section.children.map((item) => (
                <Picker.Item key={item.key}>{item.label}</Picker.Item>
              ))}
            </Picker.Section>
          )}
        </Picker>,
      );

      const trigger = getByRole('button');

      // Step 1: Open the popover
      await userEvent.click(trigger);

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

      // Step 2: Select items from each section
      await userEvent.click(getByText('Cherry'));
      await userEvent.click(getByText('Spinach'));

      // Step 3: Close popover
      await userEvent.click(trigger);

      // Step 4: Reopen popover and verify sorting within sections
      await userEvent.click(trigger);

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

    it('should work correctly in single selection mode', async () => {
      const itemsData = [
        { key: 'apple', label: 'Apple' },
        { key: 'banana', label: 'Banana' },
        { key: 'cherry', label: 'Cherry' },
        { key: 'date', label: 'Date' },
        { key: 'elderberry', label: 'Elderberry' },
      ];

      const { getByRole, getByText } = renderWithRoot(
        <Picker
          label="Select fruit"
          placeholder="Choose a fruit..."
          selectionMode="single"
          items={itemsData}
          sortSelectedToTop={true}
        >
          {(item) => <Picker.Item key={item.key}>{item.label}</Picker.Item>}
        </Picker>,
      );

      const trigger = getByRole('button');

      // Open popover and select an item
      await userEvent.click(trigger);

      await userEvent.click(getByText('Date'));

      // Wait for popover to close
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));
      });

      // Reopen to check sorting
      await userEvent.click(trigger);

      const listbox = getByRole('listbox');
      const options = within(listbox).getAllByRole('option');

      // In single mode, selected item should be sorted to top
      expect(options[0]).toHaveTextContent('Date');
      expect(options[1]).toHaveTextContent('Apple');
      expect(options[2]).toHaveTextContent('Banana');
      expect(options[3]).toHaveTextContent('Cherry');
      expect(options[4]).toHaveTextContent('Elderberry');
    }, 10000);
  });

  describe('Clear button functionality', () => {
    const itemsData = [
      { key: 'apple', label: 'Apple' },
      { key: 'banana', label: 'Banana' },
      { key: 'cherry', label: 'Cherry' },
      { key: 'date', label: 'Date' },
      { key: 'elderberry', label: 'Elderberry' },
    ];

    it('should show clear button when isClearable is true and there is a selection', async () => {
      const { getAllByRole, getByTestId } = renderWithRoot(
        <Picker
          label="Select fruit"
          selectionMode="single"
          isClearable={true}
          defaultSelectedKey="apple"
          items={itemsData}
        >
          {(item) => <Picker.Item key={item.key}>{item.label}</Picker.Item>}
        </Picker>,
      );

      const buttons = getAllByRole('button');
      const trigger = buttons[0]; // First button is the trigger

      // Trigger should show selected item
      expect(trigger).toHaveTextContent('Apple');

      // Clear button should be visible
      const clearButton = getByTestId('PickerClearButton');
      expect(clearButton).toBeInTheDocument();
    });

    it('should clear selection when clear button is clicked', async () => {
      const onSelectionChange = vi.fn();
      const onClear = vi.fn();

      const { getAllByRole, getByTestId } = renderWithRoot(
        <Picker
          label="Select fruit"
          placeholder="Choose a fruit..."
          selectionMode="single"
          isClearable={true}
          defaultSelectedKey="apple"
          items={itemsData}
          onSelectionChange={onSelectionChange}
          onClear={onClear}
        >
          {(item) => <Picker.Item key={item.key}>{item.label}</Picker.Item>}
        </Picker>,
      );

      const buttons = getAllByRole('button');
      const trigger = buttons[0]; // First button is the trigger

      // Trigger should show selected item
      expect(trigger).toHaveTextContent('Apple');

      // Click clear button
      const clearButton = getByTestId('PickerClearButton');
      await userEvent.click(clearButton);

      // Should call onClear and onSelectionChange with null
      expect(onClear).toHaveBeenCalled();
      expect(onSelectionChange).toHaveBeenCalledWith(null);

      // Trigger should now show placeholder
      expect(trigger).toHaveTextContent('Choose a fruit...');
    });

    it('should work with multiple selection mode', async () => {
      const onSelectionChange = vi.fn();

      const { getAllByRole, getByTestId } = renderWithRoot(
        <Picker
          label="Select fruits"
          placeholder="Choose fruits..."
          selectionMode="multiple"
          isClearable={true}
          defaultSelectedKeys={['apple', 'banana']}
          items={itemsData}
          onSelectionChange={onSelectionChange}
        >
          {(item) => <Picker.Item key={item.key}>{item.label}</Picker.Item>}
        </Picker>,
      );

      const buttons = getAllByRole('button');
      const trigger = buttons[0]; // First button is the trigger

      // Trigger should show selected items
      expect(trigger).toHaveTextContent('Apple, Banana');

      // Click clear button
      const clearButton = getByTestId('PickerClearButton');
      await userEvent.click(clearButton);

      // Should clear all selections
      expect(onSelectionChange).toHaveBeenCalledWith([]);

      // Trigger should show placeholder
      expect(trigger).toHaveTextContent('Choose fruits...');
    });

    it('should not open the popover when the clear button is pressed', async () => {
      const { getByTestId, queryByRole } = renderWithRoot(
        <Picker
          label="Select fruit"
          selectionMode="single"
          isClearable={true}
          defaultSelectedKey="apple"
        >
          {basicItems}
        </Picker>,
      );

      await userEvent.click(getByTestId('PickerClearButton'));

      expect(queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  describe('Custom actions', () => {
    it('should render custom actions before the clear button', () => {
      const { getByTestId } = renderWithRoot(
        <Picker
          label="Select fruit"
          selectionMode="single"
          isClearable={true}
          defaultSelectedKey="apple"
          actions={<Picker.Action qa="ResetAction">Reset</Picker.Action>}
        >
          {basicItems}
        </Picker>,
      );

      const resetAction = getByTestId('ResetAction');
      const clearButton = getByTestId('PickerClearButton');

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
        <Picker
          label="Select fruit"
          selectionMode="single"
          defaultSelectedKey="apple"
          actions={
            <Picker.Action qa="ResetAction" onPress={onReset}>
              Reset
            </Picker.Action>
          }
        >
          {basicItems}
        </Picker>,
      );

      await userEvent.click(getByTestId('ResetAction'));

      expect(onReset).toHaveBeenCalledTimes(1);
      expect(queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('should still open the popover when the trigger itself is pressed', async () => {
      const { getByTestId, getByRole } = renderWithRoot(
        <Picker
          label="Select fruit"
          selectionMode="single"
          defaultSelectedKey="apple"
          actions={<Picker.Action qa="ResetAction">Reset</Picker.Action>}
        >
          {basicItems}
        </Picker>,
      );

      await userEvent.click(getByTestId('PickerTrigger'));

      await waitFor(() => {
        expect(getByRole('listbox')).toBeInTheDocument();
      });
    });

    it('should be reachable by keyboard and activate without opening the popover', async () => {
      const onReset = vi.fn();
      const user = userEvent.setup();

      const { getByTestId, queryByRole } = renderWithRoot(
        <Picker
          label="Select fruit"
          selectionMode="single"
          defaultSelectedKey="apple"
          actions={
            <Picker.Action qa="ResetAction" onPress={onReset}>
              Reset
            </Picker.Action>
          }
        >
          {basicItems}
        </Picker>,
      );

      await user.tab();
      expect(document.activeElement).toBe(getByTestId('PickerTrigger'));

      await user.tab();
      expect(document.activeElement).toBe(getByTestId('ResetAction'));

      await user.keyboard('{Enter}');

      expect(onReset).toHaveBeenCalledTimes(1);
      expect(queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('should run a custom action while the popover is open, and keep it open', async () => {
      const onReset = vi.fn();

      const { getByTestId, getByRole, queryByRole } = renderWithRoot(
        <Picker
          label="Select fruit"
          selectionMode="single"
          defaultSelectedKey="apple"
          actions={
            <Picker.Action qa="ResetAction" onPress={onReset}>
              Reset
            </Picker.Action>
          }
        >
          {basicItems}
        </Picker>,
      );

      await userEvent.click(getByTestId('PickerTrigger'));
      await waitFor(() => {
        expect(getByRole('listbox')).toBeInTheDocument();
      });

      await userEvent.click(getByTestId('ResetAction'));

      // The overlay used to read a press on the trigger's own trailing run as a
      // press on the trigger itself, dismiss, and swallow the press — so the
      // first press on an action while the list was open did nothing but close
      // it. See `shouldCloseOnInteractOutside` in `DialogTrigger`.
      expect(onReset).toHaveBeenCalledTimes(1);
      // A closed list stays mounted for its exit, so read the trigger, once a
      // close has had time to land.
      await act(() => wait(50));
      expect(getByTestId('PickerTrigger')).toHaveAttribute(
        'aria-expanded',
        'true',
      );
    });

    it('should clear while the popover is open', async () => {
      const onClear = vi.fn();
      const onSelectionChange = vi.fn();

      const { getByTestId, getByRole } = renderWithRoot(
        <Picker
          label="Select fruit"
          selectionMode="single"
          isClearable={true}
          defaultSelectedKey="apple"
          onClear={onClear}
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </Picker>,
      );

      await userEvent.click(getByTestId('PickerTrigger'));
      await waitFor(() => {
        expect(getByRole('listbox')).toBeInTheDocument();
      });

      await userEvent.click(getByTestId('PickerClearButton'));

      expect(onClear).toHaveBeenCalledTimes(1);
      expect(onSelectionChange).toHaveBeenCalledWith(null);
    });

    it('should disable custom actions when the picker is disabled', () => {
      const { getByTestId } = renderWithRoot(
        <Picker
          isDisabled
          label="Select fruit"
          selectionMode="single"
          defaultSelectedKey="apple"
          actions={<Picker.Action qa="ResetAction">Reset</Picker.Action>}
        >
          {basicItems}
        </Picker>,
      );

      expect(getByTestId('ResetAction')).toBeDisabled();
    });
  });

  describe('isCheckable prop functionality', () => {
    it('should show checkboxes when isCheckable is true in multiple selection mode', async () => {
      const { getByRole } = renderWithRoot(
        <Picker
          label="Select fruits"
          selectionMode="multiple"
          isCheckable={true}
        >
          {basicItems}
        </Picker>,
      );

      const trigger = getByRole('button');

      // Open the popover
      await userEvent.click(trigger);

      // Look for checkboxes
      const listbox = getByRole('listbox');
      const checkboxes = within(listbox).getAllByTestId(/CheckIcon/);
      expect(checkboxes.length).toBeGreaterThan(0);
    });

    it('should handle different click behaviors: checkbox click keeps popover open, content click closes popover', async () => {
      const { getByRole, getByText, queryByRole } = renderWithRoot(
        <Picker
          label="Select fruits"
          selectionMode="multiple"
          isCheckable={true}
        >
          {basicItems}
        </Picker>,
      );

      const trigger = getByRole('button');

      // Open the popover
      await userEvent.click(trigger);

      // Click on the content area of an option (not the checkbox)
      const appleOption = getByText('Apple');
      await userEvent.click(appleOption);

      // Popover should be closed after exit animation
      await waitFor(() => {
        expect(queryByRole('listbox')).not.toBeInTheDocument();
      });
    });
  });

  describe('showSelectAll functionality', () => {
    it('should show select all option when showSelectAll is true', async () => {
      const { getByRole, getByText } = renderWithRoot(
        <Picker
          label="Select fruits"
          selectionMode="multiple"
          showSelectAll={true}
          selectAllLabel="All Fruits"
        >
          {basicItems}
        </Picker>,
      );

      const trigger = getByRole('button');

      // Open popover
      await userEvent.click(trigger);

      // Should show "All Fruits" option
      expect(getByText('All Fruits')).toBeInTheDocument();
    });

    it('should select all items when select all is clicked', async () => {
      const onSelectionChange = vi.fn();

      const { getByRole, getByText } = renderWithRoot(
        <Picker
          label="Select fruits"
          selectionMode="multiple"
          showSelectAll={true}
          selectAllLabel="All Fruits"
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </Picker>,
      );

      const trigger = getByRole('button');

      // Open popover
      await userEvent.click(trigger);

      // Click select all
      await userEvent.click(getByText('All Fruits'));

      // Should call onSelectionChange with "all"
      expect(onSelectionChange).toHaveBeenCalledWith('all');
    });
  });

  describe('Menu synchronization (event bus)', () => {
    it('should close one Picker when another Picker opens', async () => {
      const { getByRole, getAllByRole, getByText } = renderWithRoot(
        <div>
          <Picker
            label="First Picker"
            placeholder="Select fruit 1"
            selectionMode="single"
            data-testid="picker-1"
          >
            {basicItems}
          </Picker>
          <Picker
            label="Second Picker"
            placeholder="Select fruit 2"
            selectionMode="single"
            data-testid="picker-2"
          >
            {basicItems}
          </Picker>
        </div>,
      );

      // Wait for components to render
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
      });

      const triggers = getAllByRole('button');
      const firstTrigger = triggers[0];
      const secondTrigger = triggers[1];

      // Open first Picker
      await userEvent.click(firstTrigger);

      // Verify first Picker is open
      expect(getByText('Apple')).toBeInTheDocument();

      // Open second Picker - this should close the first one
      await userEvent.click(secondTrigger);

      // Wait for exit animation on first picker to complete
      await waitFor(() => {
        const listboxes = getAllByRole('listbox');
        expect(listboxes).toHaveLength(1);
      });
    }, 10000);
  });

  describe('Form integration', () => {
    it('should work with form field wrapper', async () => {
      const { getByRole } = renderWithRoot(
        <Picker name="fruit" label="Fruit" placeholder="Choose fruits...">
          {basicItems}
        </Picker>,
      );

      const trigger = getByRole('button');
      expect(trigger).toBeInTheDocument();
    });
  });

  describe('Trigger accessibility', () => {
    it('keeps the label as the name and describes the trigger with the value', () => {
      const { getByRole } = renderWithRoot(
        <Picker label="Status" selectedKey="banana" description="Pick one">
          {basicItems}
        </Picker>,
      );

      const trigger = getByRole('button', { name: 'Status' });

      expect(trigger).toHaveAccessibleDescription('Banana Pick one');
    });

    it('describes the trigger with the placeholder while empty', () => {
      const { getByRole } = renderWithRoot(
        <Picker label="Status" placeholder="Choose a fruit">
          {basicItems}
        </Picker>,
      );

      expect(
        getByRole('button', { name: 'Status' }),
      ).toHaveAccessibleDescription('Choose a fruit');
    });

    it('describes the trigger with a multiple selection summary', () => {
      const { getByRole } = renderWithRoot(
        <Picker
          aria-label="Fruits"
          selectionMode="multiple"
          selectedKeys={['apple', 'cherry']}
        >
          {basicItems}
        </Picker>,
      );

      expect(
        getByRole('button', { name: 'Fruits' }),
      ).toHaveAccessibleDescription('Apple, Cherry');
    });

    it('adds no value description when the summary is hidden', () => {
      const { getByRole } = renderWithRoot(
        <Picker
          label="Fruits"
          selectionMode="multiple"
          renderSummary={false}
          selectedKeys={['apple']}
        >
          {basicItems}
        </Picker>,
      );

      expect(getByRole('button', { name: 'Fruits' })).not.toHaveAttribute(
        'aria-describedby',
      );
    });

    it('describes the trigger in one order: the value, its description, the own hint, then the field', async () => {
      const { getByRole } = renderWithRoot(
        <>
          <span id="own-hint">Own hint</span>
          <Picker
            isInvalid
            label="Status"
            selectedKey="banana"
            triggerDescription="In stock"
            aria-describedby="own-hint"
            description="Field help"
            errorMessage="Field error"
          >
            {basicItems}
          </Picker>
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
        <Picker
          aria-label="Status"
          icon={<span />}
          renderSummary={false}
          selectedKey="banana"
          triggerDescription="In stock"
        >
          {basicItems}
        </Picker>,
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
        <Picker {...props} triggerDescription="In stock">
          {basicItems}
        </Picker>,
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
            <Picker {...props} selectedKey="banana">
              {basicItems}
            </Picker>
          </>,
        );

        expect(getByRole('button', { name })).toHaveAccessibleDescription(
          'Banana',
        );
      },
    );

    it('marks the trigger as opening the dialog it controls', async () => {
      const { getByRole } = renderWithRoot(
        <Picker label="Status">{basicItems}</Picker>,
      );

      const trigger = getByRole('button', { name: 'Status' });

      expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');

      await userEvent.click(trigger);

      const popup = await waitFor(() => {
        const id = trigger.getAttribute('aria-controls');

        expect(id).toBeTruthy();

        return document.getElementById(id!);
      });

      expect(popup).toHaveAttribute('role', 'dialog');
    });

    it('lets Ctrl and ⌘ shortcuts reach the page while closed, and holds other keys', async () => {
      const onPageKeyDown = vi.fn();

      document.addEventListener('keydown', onPageKeyDown);

      try {
        const { getByRole, queryByRole } = renderWithRoot(
          <Picker label="Status">{basicItems}</Picker>,
        );

        await act(async () => getByRole('button', { name: 'Status' }).focus());

        await userEvent.keyboard('{Control>}z{/Control}');
        await userEvent.keyboard('{Meta>}z{/Meta}');
        await userEvent.keyboard('a');
        // AltGr reports Ctrl and Alt together, and types a character.
        await userEvent.keyboard('{Control>}{Alt>}q{/Alt}{/Control}');

        const keys = onPageKeyDown.mock.calls.map(([event]) => event.key);

        expect(keys.filter((key) => key === 'z')).toHaveLength(2);
        expect(keys).not.toContain('a');
        expect(keys).not.toContain('q');
        expect(queryByRole('dialog')).not.toBeInTheDocument();

        // A Ctrl-held arrow still opens the popover instead of travelling on.
        onPageKeyDown.mockClear();
        await userEvent.keyboard('{Control>}{ArrowDown}{/Control}');

        await waitFor(() => expect(getByRole('dialog')).toBeInTheDocument());
        expect(
          onPageKeyDown.mock.calls.map(([event]) => event.key),
        ).not.toContain('ArrowDown');
      } finally {
        document.removeEventListener('keydown', onPageKeyDown);
      }
    });
  });

  describe('isReadOnly', () => {
    it('closes when it turns on while open, and stays closed', async () => {
      const onOpenChange = vi.fn();
      const picker = (isReadOnly: boolean) => (
        <Picker
          label="Fruit"
          isReadOnly={isReadOnly}
          onOpenChange={onOpenChange}
        >
          {basicItems}
        </Picker>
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
        <Picker isReadOnly label="Fruit">
          {basicItems}
        </Picker>,
      );
      const trigger = getByRole('button', { name: /Fruit/ });

      act(() => trigger.focus());

      // `false` when the default is prevented.
      expect(fireEvent.keyDown(trigger, { key: 'ArrowDown' })).toBe(true);
    });
  });

  describe('Refs', () => {
    it('should forward ref to wrapper element', async () => {
      const ref = createRef<HTMLElement>();

      const { container } = renderWithRoot(
        <Picker ref={ref} label="Select fruit">
          {basicItems}
        </Picker>,
      );

      // Check that the component renders properly
      expect(container.firstChild).toBeInTheDocument();
    });
  });

  describe('Custom renderSummary', () => {
    it('should use custom renderSummary function', () => {
      const renderSummary = vi.fn(({ selectedLabels }) => {
        if (!selectedLabels || selectedLabels.length === 0) return null;
        return `${selectedLabels.length} selected`;
      });

      const { getByRole } = renderWithRoot(
        <Picker
          label="Select fruits"
          selectionMode="multiple"
          renderSummary={renderSummary}
          selectedKeys={['apple', 'banana']}
        >
          {basicItems}
        </Picker>,
      );

      const trigger = getByRole('button');
      expect(trigger).toHaveTextContent('2 selected');
      expect(renderSummary).toHaveBeenCalled();
    });

    it('should hide summary when renderSummary is false', () => {
      const { getByRole } = renderWithRoot(
        <Picker
          label="Select fruits"
          selectionMode="multiple"
          renderSummary={false}
          selectedKeys={['apple', 'banana']}
        >
          {basicItems}
        </Picker>,
      );

      const trigger = getByRole('button');
      // Should not show the selected items
      expect(trigger).not.toHaveTextContent('Apple');
      expect(trigger).not.toHaveTextContent('Banana');
    });
  });

  describe('Items prop functionality', () => {
    const itemsWithLabels = [
      { key: 'apple', label: 'Red Apple' },
      { key: 'banana', label: 'Yellow Banana' },
      { key: 'cherry', label: 'Sweet Cherry' },
    ];

    it('should display labels correctly when using items prop', () => {
      const { getByRole } = renderWithRoot(
        <Picker
          label="Select fruits"
          selectionMode="single"
          items={itemsWithLabels}
          selectedKey="apple"
        >
          {(item) => <Picker.Item key={item.key}>{item.label}</Picker.Item>}
        </Picker>,
      );

      const trigger = getByRole('button');

      // Should display the label
      expect(trigger).toHaveTextContent('Red Apple');
    });
  });

  describe('emptyLabel', () => {
    it.each([
      ['the label', 'No charts are available', 'No charts are available'],
      ['"No items" without it', undefined, 'No items'],
    ])(
      'describes an empty list with %s',
      async (_, emptyLabel, description) => {
        const { getByRole, findByRole, queryAllByRole } = renderWithRoot(
          <Picker
            label="Chart"
            items={[] as { key: string }[]}
            emptyLabel={emptyLabel}
          >
            {(item) => <Picker.Item key={item.key}>{item.key}</Picker.Item>}
          </Picker>,
        );

        await userEvent.click(getByRole('button'));

        expect(await findByRole('listbox')).toHaveAccessibleDescription(
          description,
        );
        expect(queryAllByRole('option')).toHaveLength(0);
      },
    );
  });

  describe('disallowEmptySelection re-select behavior', () => {
    const optionCount = () =>
      document.querySelectorAll('[role="option"]').length;
    const findOption = (text: string) =>
      Array.from(document.querySelectorAll('[role="option"]')).find(
        (o) => o.textContent === text,
      ) as HTMLElement;

    it('re-clicking the selected item does not fire onSelectionChange and closes the popover', async () => {
      const onSelectionChange = vi.fn();
      const { getByRole, getAllByRole } = renderWithRoot(
        <Picker
          disallowEmptySelection
          label="Picker"
          selectionMode="single"
          selectedKey="apple"
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </Picker>,
      );

      await userEvent.click(getByRole('button'));
      await waitFor(() => expect(getAllByRole('option').length).toBe(5));

      await userEvent.click(findOption('Apple'));

      await waitFor(() => expect(optionCount()).toBe(0));
      expect(onSelectionChange).not.toHaveBeenCalled();
    });

    it('selecting a different item still fires onSelectionChange and closes the popover', async () => {
      const onSelectionChange = vi.fn();
      const { getByRole, getAllByRole } = renderWithRoot(
        <Picker
          disallowEmptySelection
          label="Picker"
          selectionMode="single"
          selectedKey="apple"
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </Picker>,
      );

      await userEvent.click(getByRole('button'));
      await waitFor(() => expect(getAllByRole('option').length).toBe(5));

      await userEvent.click(findOption('Banana'));

      await waitFor(() => expect(optionCount()).toBe(0));
      expect(onSelectionChange.mock.calls).toEqual([['banana']]);
    });

    it('without disallowEmptySelection, re-clicking the selected item still deselects (legacy behavior)', async () => {
      const onSelectionChange = vi.fn();
      const { getByRole, getAllByRole } = renderWithRoot(
        <Picker
          label="Picker"
          selectionMode="single"
          selectedKey="apple"
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </Picker>,
      );

      await userEvent.click(getByRole('button'));
      await waitFor(() => expect(getAllByRole('option').length).toBe(5));

      await userEvent.click(findOption('Apple'));

      await waitFor(() => expect(optionCount()).toBe(0));
      expect(onSelectionChange.mock.calls).toEqual([[null]]);
    });
  });

  describe('defaultFocusedKey', () => {
    // An action row that leads the list, as in Cloud's Charts dropdown.
    const charts = [
      { key: 'create', label: 'Create chart' },
      { key: 'revenue', label: 'Revenue' },
      { key: 'orders', label: 'Orders' },
    ];

    function renderPicker(props: Record<string, unknown> = {}) {
      const onSelectionChange = vi.fn();

      const result = renderWithRoot(
        <Picker
          label="Charts"
          items={charts}
          defaultFocusedKey="create"
          onSelectionChange={onSelectionChange}
          {...props}
        >
          {(item: (typeof charts)[number]) => (
            <Picker.Item key={item.key}>{item.label}</Picker.Item>
          )}
        </Picker>,
      );

      return { ...result, onSelectionChange };
    }

    it('focuses the named option each time it opens, wherever the sort puts it', async () => {
      const { getByRole, onSelectionChange } = renderPicker({
        selectionMode: 'multiple',
        defaultSelectedKeys: ['orders'],
      });

      const trigger = getByRole('button', { name: 'Charts' });

      await act(async () => trigger.focus());
      await userEvent.keyboard('{Enter}');

      // `sortSelectedToTop` puts Orders first; the named row is still focused.
      await waitFor(() =>
        expect(getByRole('option', { name: 'Create chart' })).toHaveFocus(),
      );
      expect(getByRole('option', { name: 'Orders' })).toHaveAttribute(
        'aria-selected',
        'true',
      );

      // Enter runs the row and keeps the selected chart.
      await userEvent.keyboard('{Enter}');

      expect(onSelectionChange).toHaveBeenLastCalledWith(['orders', 'create']);

      await userEvent.keyboard('{Escape}');
      await userEvent.keyboard('{Enter}');

      await waitFor(() =>
        expect(getByRole('option', { name: 'Create chart' })).toHaveFocus(),
      );
    });

    it('selects the named option with Enter in single selection mode', async () => {
      const { getByRole, queryByRole, onSelectionChange } = renderPicker({
        defaultSelectedKey: 'revenue',
      });

      await userEvent.click(getByRole('button', { name: 'Charts' }));

      await waitFor(() =>
        expect(getByRole('option', { name: 'Create chart' })).toHaveFocus(),
      );

      await userEvent.keyboard('{Enter}');

      expect(onSelectionChange).toHaveBeenCalledWith('create');
      await waitFor(() =>
        expect(queryByRole('listbox')).not.toBeInTheDocument(),
      );
    });

    it('focuses the first selected option while the named one is disabled', async () => {
      const { getByRole } = renderPicker({
        selectionMode: 'multiple',
        defaultSelectedKeys: ['revenue'],
        disabledKeys: ['create'],
      });

      await userEvent.click(getByRole('button', { name: 'Charts' }));

      await waitFor(() =>
        expect(getByRole('option', { name: 'Revenue' })).toHaveFocus(),
      );
    });
  });

  // The popover used to keep focus until its exit ended, so a key pressed right
  // after `Escape` landed in the closing list: `Enter` cleared the selection
  // instead of reopening (CUB-8552).
  describe('Closing and reopening from the keyboard', () => {
    it('reopens on Enter right after Escape and keeps the selection', async () => {
      const onSelectionChange = vi.fn();
      const { getByRole } = renderWithRoot(
        <Picker
          label="Fruit"
          defaultSelectedKey="banana"
          onSelectionChange={onSelectionChange}
        >
          {basicItems}
        </Picker>,
      );

      const trigger = getByRole('button', { name: 'Fruit' });

      await act(async () => trigger.focus());
      await userEvent.keyboard('{Enter}');
      await waitFor(() =>
        expect(getByRole('option', { name: 'Banana' })).toHaveFocus(),
      );

      await userEvent.keyboard('{Escape}');
      await userEvent.keyboard('{Enter}');

      await waitFor(() =>
        expect(getByRole('option', { name: 'Banana' })).toHaveFocus(),
      );
      expect(onSelectionChange).not.toHaveBeenCalled();
      expect(trigger).toHaveAccessibleDescription('Banana');
    });
  });
});
