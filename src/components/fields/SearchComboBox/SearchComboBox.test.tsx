import { act, fireEvent, waitFor } from '@testing-library/react';
import { useState } from 'react';

import {
  getActiveDescendant,
  renderWithRoot,
  userEvent,
} from '../../../test/index';
import { startScreenReader } from '../../../test/screen-reader';

import { SearchComboBox } from './SearchComboBox';

const items = [
  { key: 'red', children: 'Red' },
  { key: 'orange', children: 'Orange' },
  { key: 'yellow', children: 'Yellow' },
  { key: 'green', children: 'Green' },
  { key: 'blue', children: 'Blue' },
];

vi.mock('../../../_internal/hooks/use-warn');

describe('<SearchComboBox />', () => {
  it('opens the popover and filters options while typing', async () => {
    const { getByRole, getAllByRole, queryByRole } = renderWithRoot(
      <SearchComboBox label="Colors" placeholder="Search a color">
        {items.map((item) => (
          <SearchComboBox.Item key={item.key}>
            {item.children}
          </SearchComboBox.Item>
        ))}
      </SearchComboBox>,
    );

    const input = getByRole('combobox');

    expect(input).toHaveAttribute('placeholder', 'Search a color');
    expect(queryByRole('listbox')).not.toBeInTheDocument();

    await userEvent.type(input, 're');

    await waitFor(() => {
      expect(getByRole('listbox')).toBeInTheDocument();
      const options = getAllByRole('option');
      // "Red" and "Green" contain "re"
      expect(options).toHaveLength(2);
    });
  });

  it('fires onSelect and clears the input when an option is picked', async () => {
    const onSelect = vi.fn();

    const { getByRole, getAllByRole, queryByRole } = renderWithRoot(
      <SearchComboBox label="Colors" onSelect={onSelect}>
        {items.map((item) => (
          <SearchComboBox.Item key={item.key}>
            {item.children}
          </SearchComboBox.Item>
        ))}
      </SearchComboBox>,
    );

    const input = getByRole('combobox');

    await userEvent.type(input, 're');

    await waitFor(() => {
      expect(queryByRole('listbox')).toBeInTheDocument();
    });

    const options = getAllByRole('option');
    await userEvent.click(options[0]); // "Red"

    await waitFor(() => {
      expect(onSelect).toHaveBeenCalledWith('red', 'Red');
      // Input is cleared after selection
      expect(input).toHaveValue('');
      expect(queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  it('auto-focuses the first match so Enter fires onSelect', async () => {
    const onSelect = vi.fn();

    const { getByRole } = renderWithRoot(
      <SearchComboBox label="Colors" onSelect={onSelect}>
        {items.map((item) => (
          <SearchComboBox.Item key={item.key}>
            {item.children}
          </SearchComboBox.Item>
        ))}
      </SearchComboBox>,
    );

    const input = getByRole('combobox');

    // "re" matches "Red" (first) and "Green"; the first should be auto-focused.
    await userEvent.type(input, 're');

    await waitFor(() => {
      expect(getByRole('listbox')).toBeInTheDocument();
    });

    await userEvent.keyboard('{Enter}');

    await waitFor(() => {
      expect(onSelect).toHaveBeenCalledWith('red', 'Red');
      expect(input).toHaveValue('');
    });
  });

  // WAI-ARIA keeps a disabled option reachable, so a keyboard or screen reader
  // user hears it and why it is unavailable. It stays inert, and the first
  // match the user can pick is still the one typing highlights.
  it('highlights a disabled option with the arrow keys and never picks or submits it', async () => {
    const onSelect = vi.fn();
    const onSubmit = vi.fn();

    const { getByRole } = renderWithRoot(
      <SearchComboBox
        label="Colors"
        disabledKeys={['red']}
        onSelect={onSelect}
        onSubmit={onSubmit}
      >
        {items.map((item) => (
          <SearchComboBox.Item key={item.key}>
            {item.children}
          </SearchComboBox.Item>
        ))}
      </SearchComboBox>,
    );

    const input = getByRole('combobox');
    const active = () => getActiveDescendant(input)?.textContent;

    // "re" matches "Red" (disabled) and "Green": typing highlights Green.
    await userEvent.type(input, 're');
    await waitFor(() => expect(active()).toBe('Green'));

    await userEvent.keyboard('{ArrowUp}');
    await waitFor(() => expect(active()).toBe('Red'));
    expect(getActiveDescendant(input)).toHaveAttribute('aria-disabled', 'true');

    await userEvent.keyboard('{Enter}');
    expect(onSelect).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(input).toHaveValue('re');

    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(active()).toBe('Green'));
    await userEvent.keyboard('{Enter}');
    await waitFor(() =>
      expect(onSelect).toHaveBeenCalledWith('green', 'Green'),
    );
  });

  it('keeps aria-activedescendant in sync with virtual focus', async () => {
    const { getByRole } = renderWithRoot(
      <SearchComboBox label="Colors">
        {items.map((item) => (
          <SearchComboBox.Item key={item.key}>
            {item.children}
          </SearchComboBox.Item>
        ))}
      </SearchComboBox>,
    );

    const input = getByRole('combobox');

    // "re" matches "Red" then "Green"; auto-focus lands on Red.
    await userEvent.type(input, 're');

    await waitFor(() => {
      expect(getActiveDescendant(input)).toHaveAttribute('data-key', 'red');
    });

    await userEvent.keyboard('{ArrowDown}');

    await waitFor(() => {
      expect(getActiveDescendant(input)).toHaveAttribute('data-key', 'green');
    });

    await userEvent.keyboard('{Home}');

    await waitFor(() => {
      expect(getActiveDescendant(input)).toHaveAttribute('data-key', 'red');
    });
  });

  // Typing never highlights a disabled option, so with only disabled matches
  // Enter submits the text, as it does with no match.
  it('submits the text when every match is disabled', async () => {
    const onSelect = vi.fn();
    const onSubmit = vi.fn();

    const { getByRole } = renderWithRoot(
      <SearchComboBox
        label="Colors"
        disabledKeys={['blue']}
        onSelect={onSelect}
        onSubmit={onSubmit}
      >
        {items.map((item) => (
          <SearchComboBox.Item key={item.key}>
            {item.children}
          </SearchComboBox.Item>
        ))}
      </SearchComboBox>,
    );

    const input = getByRole('combobox');

    await userEvent.type(input, 'blu');
    const blue = await waitFor(() => getByRole('option', { name: 'Blue' }));
    expect(blue).toHaveAttribute('aria-disabled', 'true');
    expect(getActiveDescendant(input)).toBeNull();

    await userEvent.keyboard('{Enter}');
    expect(onSelect).not.toHaveBeenCalled();
    expect(onSubmit).toHaveBeenCalled();
  });

  // Typing that filters out the highlighted option moves the highlight to the
  // next one the user can pick, never onto a disabled one.
  describe('when typing filters out the highlighted option', () => {
    const renderColors = (keys: string[]) => {
      const onSelect = vi.fn();
      const onSubmit = vi.fn();
      const utils = renderWithRoot(
        <SearchComboBox
          label="Colors"
          disabledKeys={['blue']}
          onSelect={onSelect}
          onSubmit={onSubmit}
        >
          {keys.map((key) => (
            <SearchComboBox.Item key={key}>
              {key[0].toUpperCase() + key.slice(1)}
            </SearchComboBox.Item>
          ))}
        </SearchComboBox>,
      );

      return { ...utils, onSelect, onSubmit };
    };

    it('moves the highlight past a disabled option', async () => {
      const { getByRole, onSelect, onSubmit } = renderColors([
        'black',
        'blue',
        'blur',
      ]);
      const input = getByRole('combobox');

      await userEvent.type(input, 'bl');
      await waitFor(() =>
        expect(getActiveDescendant(input)).toHaveTextContent('Black'),
      );
      await userEvent.type(input, 'u');
      await waitFor(() =>
        expect(getActiveDescendant(input)).toHaveTextContent('Blur'),
      );
      expect(getByRole('option', { name: 'Blue' })).not.toHaveAttribute(
        'data-focused',
      );

      await userEvent.keyboard('{Enter}');
      await waitFor(() =>
        expect(onSelect).toHaveBeenCalledWith('blur', 'Blur'),
      );
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('submits the text once only disabled options are left', async () => {
      const { getByRole, onSelect, onSubmit } = renderColors(['black', 'blue']);
      const input = getByRole('combobox');

      await userEvent.type(input, 'bl');
      await waitFor(() =>
        expect(getActiveDescendant(input)).toHaveTextContent('Black'),
      );
      await userEvent.type(input, 'u');
      await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
      expect(getByRole('option', { name: 'Blue' })).not.toHaveAttribute(
        'data-focused',
      );

      await userEvent.keyboard('{Enter}');
      expect(onSelect).not.toHaveBeenCalled();
      expect(onSubmit).toHaveBeenCalled();
    });
  });

  it('prefers onSelect over onSubmit when a match is auto-focused', async () => {
    const onSelect = vi.fn();
    const onSubmit = vi.fn();

    const { getByRole } = renderWithRoot(
      <SearchComboBox label="Colors" onSelect={onSelect} onSubmit={onSubmit}>
        {items.map((item) => (
          <SearchComboBox.Item key={item.key}>
            {item.children}
          </SearchComboBox.Item>
        ))}
      </SearchComboBox>,
    );

    const input = getByRole('combobox');

    await userEvent.type(input, 'blu');

    await waitFor(() => {
      expect(getByRole('listbox')).toBeInTheDocument();
    });

    await userEvent.keyboard('{Enter}');

    await waitFor(() => {
      expect(onSelect).toHaveBeenCalledWith('blue', 'Blue');
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('resets and closes the popover after selecting with popoverTrigger="focus"', async () => {
    const onSelect = vi.fn();

    const { getByRole, getAllByRole, queryByRole } = renderWithRoot(
      <SearchComboBox label="Colors" popoverTrigger="focus" onSelect={onSelect}>
        {items.map((item) => (
          <SearchComboBox.Item key={item.key}>
            {item.children}
          </SearchComboBox.Item>
        ))}
      </SearchComboBox>,
    );

    const input = getByRole('combobox');

    // Focusing the input opens the popover (popoverTrigger="focus").
    await userEvent.click(input);

    await waitFor(() => {
      expect(getByRole('listbox')).toBeInTheDocument();
    });

    await userEvent.click(getAllByRole('option')[0]);

    // After the commit the input is cleared and refocused; the programmatic
    // refocus must NOT reopen the popover.
    await waitFor(() => {
      expect(onSelect).toHaveBeenCalled();
      expect(input).toHaveFocus();
    });

    expect(input).toHaveValue('');

    await waitFor(
      () => {
        expect(queryByRole('listbox')).not.toBeInTheDocument();
      },
      { timeout: 2000 },
    );
  });

  it.each([
    ['isComposing', { isComposing: true }],
    ['keyCode 229', { keyCode: 229 }],
  ])(
    'leaves the keys during IME composition to the IME (%s)',
    async (_, init) => {
      const onSelect = vi.fn();
      const onSubmit = vi.fn();

      const { getByRole } = renderWithRoot(
        <SearchComboBox label="Colors" onSelect={onSelect} onSubmit={onSubmit}>
          {items.map((item) => (
            <SearchComboBox.Item key={item.key}>
              {item.children}
            </SearchComboBox.Item>
          ))}
        </SearchComboBox>,
      );

      const input = getByRole('combobox');
      const focused = () =>
        getActiveDescendant(input)?.getAttribute('data-key');
      const compose = (key: string) =>
        fireEvent.keyDown(input, { key, ...init });

      // Each key is checked on its own, from a state where it would act.
      // Marked text that matches two options: Enter would pick the focused
      // one.
      await userEvent.type(input, 're');
      await waitFor(() => expect(focused()).toBe('red'));

      compose('Enter');
      expect(onSelect).not.toHaveBeenCalled();

      // These would move the focus down from the first option.
      for (const key of ['ArrowDown', 'End']) {
        compose(key);
        expect(focused(), key).toBe('red');
      }

      // A plain End focuses the last option, which these would move up from.
      fireEvent.keyDown(input, { key: 'End' });
      expect(focused()).toBe('green');

      for (const key of ['ArrowUp', 'Home']) {
        compose(key);
        expect(focused(), key).toBe('green');
      }

      // Escape would close the list.
      compose('Escape');
      expect(input).toHaveAttribute('aria-expanded', 'true');

      // Marked text that matches nothing: Enter would submit it.
      await userEvent.clear(input);
      await userEvent.type(input, 'ni hao');
      compose('Enter');
      expect(onSubmit).not.toHaveBeenCalled();
      expect(input).toHaveValue('ni hao');
    },
  );

  it('submits raw text via onSubmit when no option is focused', async () => {
    const onSubmit = vi.fn();

    const { getByRole } = renderWithRoot(
      <SearchComboBox label="Search" onSubmit={onSubmit}>
        {items.map((item) => (
          <SearchComboBox.Item key={item.key}>
            {item.children}
          </SearchComboBox.Item>
        ))}
      </SearchComboBox>,
    );

    const input = getByRole('combobox');

    // Type a query that matches no option so nothing is auto-focused.
    await userEvent.type(input, 'zzz');
    await userEvent.keyboard('{Enter}');

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith('zzz');
      expect(input).toHaveValue('');
    });
  });

  it('does not submit when onSubmit is not provided', async () => {
    const { getByRole } = renderWithRoot(
      <SearchComboBox label="Search">
        {items.map((item) => (
          <SearchComboBox.Item key={item.key}>
            {item.children}
          </SearchComboBox.Item>
        ))}
      </SearchComboBox>,
    );

    const input = getByRole('combobox');

    await userEvent.type(input, 'zzz');
    await userEvent.keyboard('{Enter}');

    // Input keeps the typed value (no-op Enter).
    expect(input).toHaveValue('zzz');
  });

  it('announces the empty state to screen readers once the query matches nothing', async () => {
    const { getByRole } = renderWithRoot(
      <SearchComboBox label="Colors">
        {items.map((item) => (
          <SearchComboBox.Item key={item.key}>
            {item.children}
          </SearchComboBox.Item>
        ))}
      </SearchComboBox>,
    );
    const reader = await startScreenReader();

    await userEvent.type(getByRole('combobox'), 'zzz');

    await waitFor(async () =>
      expect(await reader.spokenPhraseLog()).toContain(
        'polite: No results found',
      ),
    );
  });

  it('shows a custom emptyLabel when no results match', async () => {
    const { getByRole } = renderWithRoot(
      <SearchComboBox label="Colors" emptyLabel="Nothing here">
        {items.map((item) => (
          <SearchComboBox.Item key={item.key}>
            {item.children}
          </SearchComboBox.Item>
        ))}
      </SearchComboBox>,
    );

    const input = getByRole('combobox');

    await userEvent.type(input, 'zzz');

    // The popover stays open on a non-empty query and shows the empty state,
    // which describes the listbox. The text is also in the status region that
    // announces it, so it is not unique on the page.
    await waitFor(() => {
      expect(getByRole('listbox')).toHaveAccessibleDescription('Nothing here');
    });
  });

  it('supports external filtering with filter={false}', async () => {
    function ServerSearch() {
      const [value, setValue] = useState('');
      const results = value
        ? items.filter((i) =>
            i.children.toLowerCase().includes(value.toLowerCase()),
          )
        : items;

      return (
        <SearchComboBox
          label="Server"
          filter={false}
          inputValue={value}
          items={results}
          onInputChange={setValue}
        >
          {(item: (typeof items)[number]) => (
            <SearchComboBox.Item key={item.key}>
              {item.children}
            </SearchComboBox.Item>
          )}
        </SearchComboBox>
      );
    }

    const { getByRole, getAllByRole } = renderWithRoot(<ServerSearch />);

    const input = getByRole('combobox');

    await userEvent.type(input, 'blue');

    await waitFor(() => {
      const options = getAllByRole('option');
      // Parent narrowed items to just "Blue"; component shows them as-is.
      expect(options).toHaveLength(1);
      expect(options[0]).toHaveTextContent('Blue');
    });
  });

  it('delays the loading indicator until loadingDelay elapses', async () => {
    vi.useFakeTimers();

    try {
      const { queryByTestId } = renderWithRoot(
        <SearchComboBox label="Colors" isLoading loadingDelay={1000}>
          {items.map((item) => (
            <SearchComboBox.Item key={item.key}>
              {item.children}
            </SearchComboBox.Item>
          ))}
        </SearchComboBox>,
      );

      // Loading icon should not appear immediately or before the delay.
      expect(queryByTestId('LoadingIcon')).not.toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(999);
      });
      expect(queryByTestId('LoadingIcon')).not.toBeInTheDocument();

      // After the delay it becomes visible.
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(queryByTestId('LoadingIcon')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('never shows the loading indicator when the response is faster than the delay', async () => {
    vi.useFakeTimers();

    try {
      const { rerender, queryByTestId } = renderWithRoot(
        <SearchComboBox label="Colors" isLoading loadingDelay={1000}>
          {items.map((item) => (
            <SearchComboBox.Item key={item.key}>
              {item.children}
            </SearchComboBox.Item>
          ))}
        </SearchComboBox>,
      );

      act(() => {
        vi.advanceTimersByTime(500);
      });

      // Response arrives (isLoading -> false) before the delay elapsed.
      rerender(
        <SearchComboBox label="Colors" isLoading={false} loadingDelay={1000}>
          {items.map((item) => (
            <SearchComboBox.Item key={item.key}>
              {item.children}
            </SearchComboBox.Item>
          ))}
        </SearchComboBox>,
      );

      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(queryByTestId('LoadingIcon')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('clears the input with the clear button', async () => {
    const onClear = vi.fn();

    const { getByRole, getByTestId } = renderWithRoot(
      <SearchComboBox label="Colors" onClear={onClear}>
        {items.map((item) => (
          <SearchComboBox.Item key={item.key}>
            {item.children}
          </SearchComboBox.Item>
        ))}
      </SearchComboBox>,
    );

    const input = getByRole('combobox');
    await userEvent.type(input, 'red');

    const clearButton = getByTestId('SearchComboBoxClearButton');
    await userEvent.click(clearButton);

    await waitFor(() => {
      expect(input).toHaveValue('');
      expect(onClear).toHaveBeenCalled();
    });
  });

  it('does not reopen the popover after clear with popoverTrigger="focus"', async () => {
    const onClear = vi.fn();

    const { getByRole, getByTestId, queryByRole } = renderWithRoot(
      <SearchComboBox label="Colors" popoverTrigger="focus" onClear={onClear}>
        {items.map((item) => (
          <SearchComboBox.Item key={item.key}>
            {item.children}
          </SearchComboBox.Item>
        ))}
      </SearchComboBox>,
    );

    const input = getByRole('combobox');

    // Open via focus, type to filter, then close the popover so clear runs
    // while closed (the reopen-on-refocus path).
    await userEvent.click(input);
    await waitFor(() => {
      expect(getByRole('listbox')).toBeInTheDocument();
    });

    await userEvent.type(input, 're');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      expect(queryByRole('listbox')).not.toBeInTheDocument();
    });

    await userEvent.click(getByTestId('SearchComboBoxClearButton'));

    await waitFor(() => {
      expect(input).toHaveValue('');
      expect(onClear).toHaveBeenCalled();
      expect(input).toHaveFocus();
    });

    // Programmatic refocus after clear must not reopen the unfiltered list.
    await waitFor(
      () => {
        expect(queryByRole('listbox')).not.toBeInTheDocument();
      },
      { timeout: 2000 },
    );
  });

  describe('Escape while a load holds the list back', () => {
    // The list is open but waits `loadingDelay` before it shows: to the user
    // it is closed, so Escape cancels it and acts as on a closed list.
    const renderLoading = (
      props: { popoverTrigger?: 'focus' | 'input' } = {},
      onParentKeyDown = vi.fn(),
    ) => {
      // The parent's onKeyDown stands in for a dialog that closes on an
      // Escape the field lets through.
      const view = renderWithRoot(
        <div onKeyDown={onParentKeyDown}>
          <SearchComboBox
            isLoading
            filter={false}
            label="Colors"
            loadingDelay={1000}
            items={[] as typeof items}
            {...props}
          >
            {(item: (typeof items)[number]) => (
              <SearchComboBox.Item key={item.key}>
                {item.children}
              </SearchComboBox.Item>
            )}
          </SearchComboBox>
        </div>,
      );

      return { ...view, input: view.getByRole('combobox'), onParentKeyDown };
    };

    it('lets Escape reach a surrounding dialog, and the list never shows', () => {
      vi.useFakeTimers();

      try {
        const { input, onParentKeyDown, queryByRole } = renderLoading({
          popoverTrigger: 'focus',
        });

        act(() => input.focus());
        fireEvent.keyDown(input, { key: 'Escape' });

        expect(onParentKeyDown).toHaveBeenCalledWith(
          expect.objectContaining({ key: 'Escape' }),
        );

        act(() => {
          vi.advanceTimersByTime(1000);
        });

        expect(queryByRole('listbox')).not.toBeInTheDocument();
        expect(input).toHaveAttribute('aria-expanded', 'false');
      } finally {
        vi.useRealTimers();
      }
    });

    it('clears typed text, as on a closed list, and the list never shows', () => {
      vi.useFakeTimers();

      try {
        const { input, queryByRole } = renderLoading();

        act(() => input.focus());
        fireEvent.change(input, { target: { value: 're' } });
        fireEvent.keyDown(input, { key: 'Escape' });

        expect(input).toHaveValue('');

        act(() => {
          vi.advanceTimersByTime(1000);
        });

        expect(queryByRole('listbox')).not.toBeInTheDocument();
      } finally {
        vi.useRealTimers();
      }
    });
  });

  it('clears the input on Escape when clearable and the popover is closed', async () => {
    const onClear = vi.fn();

    const { getByRole, queryByRole } = renderWithRoot(
      <SearchComboBox label="Colors" onClear={onClear}>
        {items.map((item) => (
          <SearchComboBox.Item key={item.key}>
            {item.children}
          </SearchComboBox.Item>
        ))}
      </SearchComboBox>,
    );

    const input = getByRole('combobox');
    await userEvent.type(input, 'zzz');

    // Close the empty-state popover first so Escape targets the input value.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      expect(queryByRole('listbox')).not.toBeInTheDocument();
    });
    expect(input).toHaveValue('zzz');

    await userEvent.keyboard('{Escape}');

    await waitFor(() => {
      expect(input).toHaveValue('');
      expect(onClear).toHaveBeenCalled();
    });
  });

  it('does not clear on Escape when isClearable={false}', async () => {
    const onClear = vi.fn();
    const onInputChange = vi.fn();

    const { getByRole, queryByRole } = renderWithRoot(
      <SearchComboBox
        isClearable={false}
        label="Colors"
        onClear={onClear}
        onInputChange={onInputChange}
      >
        {items.map((item) => (
          <SearchComboBox.Item key={item.key}>
            {item.children}
          </SearchComboBox.Item>
        ))}
      </SearchComboBox>,
    );

    const input = getByRole('combobox');
    await userEvent.type(input, 'zzz');
    onInputChange.mockClear();

    // Close the empty-state popover first so Escape targets the input value.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      expect(queryByRole('listbox')).not.toBeInTheDocument();
    });

    await userEvent.keyboard('{Escape}');

    // type="search" would clear natively without preventDefault; value must stay.
    expect(input).toHaveValue('zzz');
    expect(onClear).not.toHaveBeenCalled();
    expect(onInputChange).not.toHaveBeenCalled();
  });

  it('does not report open or show the overlay while loading with no results (before loadingDelay)', async () => {
    const onOpenChange = vi.fn();

    const { getByRole, queryByRole } = renderWithRoot(
      <SearchComboBox
        filter={false}
        label="Colors"
        isLoading
        loadingDelay={1000}
        items={[]}
        onOpenChange={onOpenChange}
      >
        {(item: { key: string; children: string }) => (
          <SearchComboBox.Item key={item.key}>
            {item.children}
          </SearchComboBox.Item>
        )}
      </SearchComboBox>,
    );

    const input = getByRole('combobox');
    await userEvent.type(input, 're');

    // Intent is open, but the overlay is suppressed until the delayed loader
    // appears or results arrive — parents must not be told it is open.
    expect(queryByRole('listbox')).not.toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalledWith(true);
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('does not reopen the popover when results arrive after blur during loading', async () => {
    const onBlur = vi.fn();

    function Harness({
      results,
      isLoading,
    }: {
      results: typeof items;
      isLoading: boolean;
    }) {
      return (
        <SearchComboBox
          filter={false}
          label="Colors"
          isLoading={isLoading}
          loadingDelay={1000}
          items={results}
          onBlur={onBlur}
        >
          {(item: (typeof items)[number]) => (
            <SearchComboBox.Item key={item.key}>
              {item.children}
            </SearchComboBox.Item>
          )}
        </SearchComboBox>
      );
    }

    const { getByRole, queryByRole, rerender } = renderWithRoot(
      <>
        <Harness results={[]} isLoading />
        <button type="button">outside</button>
      </>,
    );

    const input = getByRole('combobox');
    await userEvent.type(input, 're');

    // Overlay suppressed while loading with no results — open intent only.
    expect(queryByRole('listbox')).not.toBeInTheDocument();

    // Blur away before results arrive. useOverlay cannot dismiss because the
    // overlay is not mounted; composite blur must clear open intent.
    await userEvent.click(getByRole('button', { name: 'outside' }));

    // useCompositeFocus defers the leave check to the next animation frame.
    await waitFor(() => {
      expect(onBlur).toHaveBeenCalled();
    });
    expect(input).not.toHaveFocus();

    // Results arrive after focus has left — popover must stay closed.
    rerender(
      <>
        <Harness results={items} isLoading={false} />
        <button type="button">outside</button>
      </>,
    );

    expect(queryByRole('listbox')).not.toBeInTheDocument();
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('does not report open when opening an empty collection with no query', async () => {
    const onOpenChange = vi.fn();

    const { getByRole, queryByRole } = renderWithRoot(
      <SearchComboBox label="Colors" items={[]} onOpenChange={onOpenChange}>
        {(item: { key: string; children: string }) => (
          <SearchComboBox.Item key={item.key}>
            {item.children}
          </SearchComboBox.Item>
        )}
      </SearchComboBox>,
    );

    const input = getByRole('combobox');
    await userEvent.click(input);
    await userEvent.keyboard('{ArrowDown}');

    expect(queryByRole('listbox')).not.toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalledWith(true);
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps the shown overlay through a load that empties it, and Enter submits the text instead of a stale option', async () => {
    const onSelect = vi.fn();
    const onSubmit = vi.fn();

    function Harness({
      results,
      isLoading,
    }: {
      results: typeof items;
      isLoading: boolean;
    }) {
      return (
        <SearchComboBox
          filter={false}
          label="Colors"
          isLoading={isLoading}
          loadingDelay={1000}
          items={results}
          onSelect={onSelect}
          onSubmit={onSubmit}
        >
          {(item: (typeof items)[number]) => (
            <SearchComboBox.Item key={item.key}>
              {item.children}
            </SearchComboBox.Item>
          )}
        </SearchComboBox>
      );
    }

    const { getByRole, queryByRole, queryAllByRole, rerender } = renderWithRoot(
      <Harness results={items} isLoading={false} />,
    );

    const input = getByRole('combobox');
    await userEvent.type(input, 're');

    await waitFor(() => {
      expect(queryByRole('listbox')).toBeInTheDocument();
    });

    // Drop results and start loading: the shown overlay stays, saying it is
    // loading rather than that nothing matched, and holds no option.
    rerender(<Harness results={[]} isLoading />);

    expect(getByRole('listbox')).toHaveAccessibleDescription('Loading…');
    expect(queryAllByRole('option')).toHaveLength(0);

    await userEvent.keyboard('{Enter}');

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith('re');
    });
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('skips the built-in Enter when onKeyDown prevents it', async () => {
    let preventEnter = true;
    const onSelect = vi.fn();
    const onKeyDown = vi.fn((e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && preventEnter) e.preventDefault();
    });

    const { getByRole } = renderWithRoot(
      <SearchComboBox label="Colors" onSelect={onSelect} onKeyDown={onKeyDown}>
        {items.map((item) => (
          <SearchComboBox.Item key={item.key}>
            {item.children}
          </SearchComboBox.Item>
        ))}
      </SearchComboBox>,
    );

    const input = getByRole('combobox');

    await userEvent.type(input, 're');

    await waitFor(() => {
      expect(getByRole('listbox')).toBeInTheDocument();
    });

    await userEvent.keyboard('{Enter}');

    expect(onKeyDown).toHaveBeenLastCalledWith(
      expect.objectContaining({ key: 'Enter' }),
    );
    expect(onSelect).not.toHaveBeenCalled();
    expect(input).toHaveValue('re');

    preventEnter = false;
    await userEvent.keyboard('{Enter}');

    await waitFor(() => {
      expect(onSelect).toHaveBeenCalledWith('red', 'Red');
      expect(input).toHaveValue('');
    });
  });
});
