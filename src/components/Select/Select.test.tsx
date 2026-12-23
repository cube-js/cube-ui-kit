import { createRef } from 'react';

import {
  act,
  renderWithForm,
  renderWithRoot,
  screen,
  userEvent,
  wait,
  waitFor,
  waitForElementToBeRemoved,
  within,
} from '../../test/index';
import { startScreenReader } from '../../test/screen-reader';

import { Select } from './Select';

vi.mock('../../hooks/use-warn');

const letters = [
  <Select.Item key="a">Alpha</Select.Item>,
  <Select.Item key="b">Bravo</Select.Item>,
  <Select.Item key="c">Charlie</Select.Item>,
];

const fifty = Array.from({ length: 50 }, (_, index) => (
  <Select.Item key={`item-${index + 1}`}>{`Item ${index + 1}`}</Select.Item>
));

function getTrigger() {
  return screen.getByTestId('Select');
}

async function focusTrigger() {
  await act(async () => getTrigger().focus());
}

describe('<Select />', () => {
  it('forwards its ref to the field', () => {
    let field: HTMLDivElement | null = null;
    const { getByTestId } = renderWithRoot(
      <Select
        ref={(node) => {
          field = node;
        }}
        label="test"
        qa="Fruit"
      >
        <Select.Item key="1">Blue</Select.Item>
      </Select>,
    );

    expect(field).toContainElement(getByTestId('Fruit'));
  });

  it('should select value', async () => {
    const { getByRole, getAllByRole } = renderWithRoot(
      <Select label="test" name="test">
        <Select.Item key="1">Blue</Select.Item>
        <Select.Item key="2">Red</Select.Item>
        <Select.Item key="3">Green</Select.Item>
      </Select>,
    );

    const select = getByRole('button');
    await userEvent.click(select);

    const options = getAllByRole('option');
    await userEvent.click(options[1]);

    expect(select).toHaveTextContent('Red');
  });

  it('should interop with <Form />', async () => {
    const { getByRole, getAllByRole, formInstance } = renderWithForm(
      <Select label="test" name="test">
        <Select.Item key="1">Blue</Select.Item>
        <Select.Item key="2">Red</Select.Item>
        <Select.Item key="3">Green</Select.Item>
      </Select>,
    );

    const select = getByRole('button');
    await userEvent.click(select);

    const options = getAllByRole('option');
    await userEvent.click(options[1]);

    expect(select).toHaveTextContent('Red');
    expect(formInstance.getValue('test')).toBe('2');
  });

  it('should close popover when clicking trigger the second time', async () => {
    const { getByRole, queryByRole } = renderWithRoot(
      <Select label="test" name="test">
        <Select.Item key="1">Blue</Select.Item>
        <Select.Item key="2">Red</Select.Item>
        <Select.Item key="3">Green</Select.Item>
      </Select>,
    );

    const select = getByRole('button');

    // First click - open the popover
    await userEvent.click(select);

    // Check that the listbox is visible
    const listbox = queryByRole('listbox');
    expect(listbox).toBeInTheDocument();

    // Second click - should close the popover
    await userEvent.click(select);

    // Wait for the exit transition to complete and element to be removed
    await waitForElementToBeRemoved(() => queryByRole('listbox'));
  });

  describe('Custom actions', () => {
    const items = [
      <Select.Item key="1">Blue</Select.Item>,
      <Select.Item key="2">Red</Select.Item>,
    ];

    it('should render custom actions before the clear button', () => {
      const { getByTestId } = renderWithRoot(
        <Select
          isClearable
          label="test"
          defaultSelectedKey="1"
          actions={<Select.Action qa="ResetAction">Reset</Select.Action>}
        >
          {items}
        </Select>,
      );

      const resetAction = getByTestId('ResetAction');
      const clearButton = getByTestId('SelectClearButton');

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
        <Select
          label="test"
          defaultSelectedKey="1"
          actions={
            <Select.Action qa="ResetAction" onPress={onReset}>
              Reset
            </Select.Action>
          }
        >
          {items}
        </Select>,
      );

      await userEvent.click(getByTestId('ResetAction'));

      expect(onReset).toHaveBeenCalledTimes(1);
      expect(queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('should run a custom action while the popover is open, and keep it open', async () => {
      const onReset = vi.fn();

      const { getByTestId, queryByRole } = renderWithRoot(
        <Select
          label="test"
          defaultSelectedKey="1"
          actions={
            <Select.Action qa="ResetAction" onPress={onReset}>
              Reset
            </Select.Action>
          }
        >
          {items}
        </Select>,
      );

      await userEvent.click(getByTestId('Select'));
      expect(queryByRole('listbox')).toBeInTheDocument();

      await userEvent.click(getByTestId('ResetAction'));

      // `useOverlay`'s dismiss predicate used to read a press on the trigger's
      // own trailing run as a press on the trigger, dismiss, and swallow it.
      expect(onReset).toHaveBeenCalledTimes(1);
      // A closed list stays mounted for its exit, so read the trigger, once a
      // close has had time to land.
      await act(() => wait(50));
      expect(getByTestId('Select')).toHaveAttribute('aria-expanded', 'true');
    });

    it('should clear while the popover is open', async () => {
      const onClear = vi.fn();

      const { getByTestId } = renderWithRoot(
        <Select
          isClearable
          label="test"
          defaultSelectedKey="1"
          onClear={onClear}
        >
          {items}
        </Select>,
      );

      await userEvent.click(getByTestId('Select'));
      await userEvent.click(getByTestId('SelectClearButton'));

      expect(onClear).toHaveBeenCalledTimes(1);
    });

    it('should still open the popover when the trigger itself is pressed', async () => {
      const { getByTestId, queryByRole } = renderWithRoot(
        <Select
          label="test"
          defaultSelectedKey="1"
          actions={<Select.Action qa="ResetAction">Reset</Select.Action>}
        >
          {items}
        </Select>,
      );

      await userEvent.click(getByTestId('Select'));

      expect(queryByRole('listbox')).toBeInTheDocument();
    });
  });

  describe('read-only', () => {
    it('does not open, step or typeahead to another value', async () => {
      const onSelectionChange = vi.fn();
      const onOpenChange = vi.fn();

      renderWithRoot(
        <Select
          isReadOnly
          label="Letter"
          defaultSelectedKey="a"
          onSelectionChange={onSelectionChange}
          onOpenChange={onOpenChange}
        >
          {letters}
        </Select>,
      );

      const trigger = getTrigger();

      await userEvent.click(trigger);
      expect(trigger).toHaveFocus();
      await focusTrigger();
      await userEvent.keyboard('{ArrowDown}');
      await userEvent.keyboard('{Enter}');
      await userEvent.keyboard('{ArrowRight}');
      await userEvent.keyboard('c');

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(trigger).toHaveTextContent('Alpha');
      expect(onSelectionChange).not.toHaveBeenCalled();
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('keeps the trigger focusable and enabled', () => {
      renderWithRoot(
        <Select isReadOnly label="Letter" defaultSelectedKey="a">
          {letters}
        </Select>,
      );

      expect(getTrigger()).not.toBeDisabled();
      expect(screen.getByRole('button', { name: /Letter/ })).toBe(getTrigger());
    });
  });

  describe('onOpenChange', () => {
    it('fires once per real transition and not on mount', async () => {
      const onOpenChange = vi.fn();

      renderWithRoot(
        <Select label="Letter" onOpenChange={onOpenChange}>
          {letters}
        </Select>,
      );

      expect(onOpenChange).not.toHaveBeenCalled();

      await userEvent.click(getTrigger());
      expect(onOpenChange.mock.calls).toEqual([[true]]);

      await userEvent.keyboard('{Escape}');
      expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
    });
  });

  describe('popup size', () => {
    it.each([
      ['medium', 'medium'],
      ['large', 'large'],
    ])('a %s field opens %s options', async (size, optionSize) => {
      renderWithRoot(
        <Select label="Letter" size={size}>
          {letters}
        </Select>,
      );

      await userEvent.click(getTrigger());

      for (const option of screen.getAllByRole('option')) {
        expect(option).toHaveAttribute('data-size', optionSize);
      }
    });
  });

  describe('sections', () => {
    it('keeps the divider between sections out of the listbox structure', async () => {
      renderWithRoot(
        <Select label="Colour">
          <Select.Section title="Warm">
            <Select.Item key="red">Red</Select.Item>
          </Select.Section>
          <Select.Section title="Cool">
            <Select.Item key="blue">Blue</Select.Item>
          </Select.Section>
        </Select>,
      );

      await userEvent.click(getTrigger());

      const listbox = screen.getByRole('listbox');

      expect(within(listbox).queryByRole('separator')).not.toBeInTheDocument();
      expect(within(listbox).getAllByRole('group')).toHaveLength(2);
      // The divider stays on screen, as presentation only.
      expect(within(listbox).getByTestId('Divider')).toHaveAttribute(
        'role',
        'presentation',
      );
    });
  });

  describe('trigger props', () => {
    it('focuses the trigger with autoFocus', () => {
      renderWithRoot(
        <Select autoFocus label="Letter">
          {letters}
        </Select>,
      );

      expect(getTrigger()).toHaveFocus();
    });

    it('forwards inputProps to the trigger', () => {
      renderWithRoot(
        <Select label="Letter" inputProps={{ 'data-x': '1' }}>
          {letters}
        </Select>,
      );

      expect(getTrigger()).toHaveAttribute('data-x', '1');
    });

    it.each([
      ['the caret', {}],
      ['a custom rightIcon', { rightIcon: <span /> }],
    ])('replaces the loading icon with loadingIndicator (%s)', (_, props) => {
      renderWithRoot(
        <Select
          isLoading
          label="Letter"
          loadingIndicator={<span data-qa="CustomLoader" />}
          {...props}
        >
          {letters}
        </Select>,
      );

      expect(screen.getByTestId('CustomLoader')).toBeInTheDocument();
      expect(screen.queryByTestId('LoadingIcon')).not.toBeInTheDocument();
    });

    it('fills popoverRef with the popover element', async () => {
      const popoverRef = createRef<HTMLDivElement>();

      renderWithRoot(
        <Select label="Letter" popoverRef={popoverRef}>
          {letters}
        </Select>,
      );

      await userEvent.click(getTrigger());

      expect(popoverRef.current).toContainElement(screen.getByRole('listbox'));
    });
  });

  describe('clearing', () => {
    it('reports the cleared value once', async () => {
      const onSelectionChange = vi.fn();
      const onClear = vi.fn();

      renderWithRoot(
        <Select
          isClearable
          label="Letter"
          defaultSelectedKey="a"
          onSelectionChange={onSelectionChange}
          onClear={onClear}
        >
          {letters}
        </Select>,
      );

      await userEvent.click(screen.getByTestId('SelectClearButton'));

      expect(onSelectionChange.mock.calls).toEqual([[null]]);
      expect(onClear).toHaveBeenCalledTimes(1);
      expect(getTrigger()).toHaveFocus();
    });

    it('does not open the trigger tooltip when it hands focus back', async () => {
      renderWithRoot(
        <Select
          isClearable
          label="Letter"
          tooltip="Pick a letter"
          defaultSelectedKey="a"
        >
          {letters}
        </Select>,
      );

      const clear = screen.getByTestId('SelectClearButton');

      await act(async () => clear.focus());
      await userEvent.keyboard('{Enter}');

      expect(getTrigger()).toHaveFocus();
      expect(getTrigger()).toHaveTextContent('');
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('cannot clear while loading', () => {
      renderWithRoot(
        <Select
          isClearable
          isLoading
          isDisabled={false}
          label="Letter"
          defaultSelectedKey="a"
        >
          {letters}
        </Select>,
      );

      expect(screen.queryByTestId('SelectClearButton')).not.toBeInTheDocument();
    });
  });

  describe('loading and disabled', () => {
    it('does not open or typeahead while loading', async () => {
      const onSelectionChange = vi.fn();

      renderWithRoot(
        <Select
          isLoading
          label="Letter"
          defaultSelectedKey="a"
          onSelectionChange={onSelectionChange}
        >
          {letters}
        </Select>,
      );

      const trigger = getTrigger();

      await userEvent.click(trigger);
      expect(trigger).toHaveAttribute('aria-expanded', 'false');

      await focusTrigger();
      await userEvent.keyboard('c');

      expect(trigger).toHaveTextContent('Alpha');
      expect(onSelectionChange).not.toHaveBeenCalled();
    });

    it.each([
      ['isDisabled', { isDisabled: true }],
      ['isLoading', { isLoading: true }],
      ['isReadOnly', { isReadOnly: true }],
    ])('closes when %s turns on while open', async (_, lockProps) => {
      const onOpenChange = vi.fn();
      const ui = (props = {}) => (
        <Select label="Letter" onOpenChange={onOpenChange} {...props}>
          {letters}
        </Select>
      );

      const { rerender } = renderWithRoot(ui());

      await userEvent.click(getTrigger());
      expect(getTrigger()).toHaveAttribute('aria-expanded', 'true');

      rerender(ui(lockProps));

      await waitFor(() =>
        expect(getTrigger()).toHaveAttribute('aria-expanded', 'false'),
      );
      expect(onOpenChange).toHaveBeenLastCalledWith(false);

      rerender(ui());

      expect(getTrigger()).toHaveAttribute('aria-expanded', 'false');
      await waitFor(() =>
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument(),
      );
      expect(getTrigger()).toHaveAttribute('aria-expanded', 'false');
    });
  });

  describe('opening focus', () => {
    it('opens on the last option with ArrowUp, even with a selection', async () => {
      renderWithRoot(
        <Select label="Item" defaultSelectedKey="item-40">
          {fifty}
        </Select>,
      );

      await focusTrigger();
      await userEvent.keyboard('{ArrowUp}');

      await waitFor(() =>
        expect(screen.getByRole('option', { name: 'Item 50' })).toHaveFocus(),
      );
    });

    it.each(['{ArrowDown}', '{Enter}'])(
      'opens on the selected option with %s',
      async (key) => {
        renderWithRoot(
          <Select label="Item" defaultSelectedKey="item-40">
            {fifty}
          </Select>,
        );

        await focusTrigger();
        await userEvent.keyboard(key);

        await waitFor(() =>
          expect(screen.getByRole('option', { name: 'Item 40' })).toHaveFocus(),
        );
      },
    );

    it('opens on the first option, not the one focused last time', async () => {
      renderWithRoot(<Select label="Letter">{letters}</Select>);

      await focusTrigger();
      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() =>
        expect(screen.getByRole('option', { name: 'Alpha' })).toHaveFocus(),
      );

      await userEvent.keyboard('{ArrowDown}');
      expect(screen.getByRole('option', { name: 'Bravo' })).toHaveFocus();

      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(getTrigger()).toHaveFocus());
      await waitFor(() =>
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument(),
      );

      await userEvent.keyboard('{ArrowDown}');

      await waitFor(() =>
        expect(screen.getByRole('option', { name: 'Alpha' })).toHaveFocus(),
      );
    });

    // A closed list stays mounted while it plays its exit, and reopened inside
    // that window it used to keep focus on the trigger (CUB-8552).
    it('opens on the first option when reopened during its exit, and closes on Escape', async () => {
      renderWithRoot(<Select label="Letter">{letters}</Select>);

      await focusTrigger();
      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() =>
        expect(screen.getByRole('option', { name: 'Alpha' })).toHaveFocus(),
      );

      await userEvent.keyboard('{ArrowDown}');
      expect(screen.getByRole('option', { name: 'Bravo' })).toHaveFocus();

      await userEvent.keyboard('{Escape}');

      // Closed, but still mounted for its exit: the window under test.
      expect(getTrigger()).toHaveAttribute('aria-expanded', 'false');
      expect(screen.getByRole('listbox')).toBeInTheDocument();

      await focusTrigger();
      await userEvent.keyboard('{ArrowDown}');

      await waitFor(() =>
        expect(screen.getByRole('option', { name: 'Alpha' })).toHaveFocus(),
      );

      await userEvent.keyboard('{Escape}');
      await waitFor(() =>
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument(),
      );
    });

    // The list opens on an option the user can pick. WAI-ARIA keeps a
    // disabled option focusable, so the arrow keys still reach the one past it.
    it('opens past disabled options at either end and still reaches them', async () => {
      renderWithRoot(
        <Select label="Item" disabledKeys={['item-1', 'item-50']}>
          {fifty}
        </Select>,
      );

      await focusTrigger();
      await userEvent.keyboard('{ArrowUp}');

      await waitFor(() =>
        expect(screen.getByRole('option', { name: 'Item 49' })).toHaveFocus(),
      );

      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() =>
        expect(screen.getByRole('option', { name: 'Item 50' })).toHaveFocus(),
      );
      expect(screen.getByRole('option', { name: 'Item 50' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
    });

    // When the focused option goes away while the list is open, focus moves
    // on to the next option the user can pick, not onto a disabled one.
    it('moves focus past a disabled option when the focused one goes away', async () => {
      const fruits = (keys: string[]) => (
        <Select label="Fruit" disabledKeys={['banana']}>
          {keys.map((key) => (
            <Select.Item key={key}>{key}</Select.Item>
          ))}
        </Select>
      );
      const { rerender } = renderWithRoot(
        fruits(['apple', 'banana', 'cherry']),
      );

      await focusTrigger();
      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() =>
        expect(screen.getByRole('option', { name: 'apple' })).toHaveFocus(),
      );

      rerender(fruits(['banana', 'cherry']));
      await waitFor(() =>
        expect(screen.getByRole('option', { name: 'cherry' })).toHaveFocus(),
      );
    });

    it('stops on a disabled option with the arrow keys and never picks it', async () => {
      const onSelectionChange = vi.fn();
      renderWithRoot(
        <Select
          label="Fruit"
          defaultSelectedKey="apple"
          disabledKeys={['banana']}
          onSelectionChange={onSelectionChange}
        >
          <Select.Item key="apple">Apple</Select.Item>
          <Select.Item key="banana" description="Out of stock">
            Banana
          </Select.Item>
          <Select.Item key="cherry">Cherry</Select.Item>
        </Select>,
      );
      const reader = await startScreenReader();

      await focusTrigger();
      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() =>
        expect(screen.getByRole('option', { name: 'Apple' })).toHaveFocus(),
      );

      await userEvent.keyboard('{ArrowDown}');
      const banana = screen.getByRole('option', { name: 'Banana' });
      await waitFor(() => expect(banana).toHaveFocus());
      expect(banana).toHaveAttribute('aria-disabled', 'true');
      await waitFor(async () =>
        expect(await reader.lastSpokenPhrase()).toMatch(
          /^option, Banana, Out of stock\b.*disabled/,
        ),
      );

      await userEvent.keyboard('{Enter}');
      await userEvent.keyboard(' ');
      await userEvent.click(banana);
      expect(onSelectionChange).not.toHaveBeenCalled();
      // A closed list stays mounted for its exit, so read the trigger.
      await act(() => wait(50));
      expect(getTrigger()).toHaveAttribute('aria-expanded', 'true');

      await act(async () => banana.focus());
      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() =>
        expect(screen.getByRole('option', { name: 'Cherry' })).toHaveFocus(),
      );
    });
  });

  describe('trigger description', () => {
    it('describes the trigger with `triggerDescription`, the own hint, then the field', async () => {
      const { getByRole } = renderWithRoot(
        <>
          <span id="own-hint">Own hint</span>
          <Select
            isInvalid
            label="Status"
            selectedKey="b"
            triggerDescription="In stock"
            aria-describedby="own-hint"
            description="Field help"
            errorMessage="Field error"
          >
            {letters}
          </Select>
        </>,
      );

      await waitFor(() =>
        expect(
          getByRole('button', { name: 'Bravo Status' }),
        ).toHaveAccessibleDescription(
          'In stock Own hint Field help Field error',
        ),
      );
    });

    it('keeps an `aria-describedby` from `inputProps`', () => {
      const { getByRole } = renderWithRoot(
        <>
          <span id="own-hint">Own hint</span>
          <Select
            label="Status"
            triggerDescription="In stock"
            inputProps={{ 'aria-describedby': 'own-hint' }}
          >
            {letters}
          </Select>
        </>,
      );

      expect(getByRole('button')).toHaveAccessibleDescription(
        'In stock Own hint',
      );
    });

    it('adds no description without `triggerDescription`', () => {
      const { getByRole } = renderWithRoot(
        <Select label="Status" selectedKey="b">
          {letters}
        </Select>,
      );

      expect(getByRole('button')).not.toHaveAttribute('aria-describedby');
    });
  });
});
