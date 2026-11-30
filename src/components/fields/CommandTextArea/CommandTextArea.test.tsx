import { act, fireEvent, waitFor } from '@testing-library/react';

import {
  getActiveDescendant,
  renderWithForm,
  renderWithRoot,
  userEvent,
} from '../../../test/index';

import { CommandTextArea } from './CommandTextArea';

vi.mock('../../../_internal/hooks/use-warn');

const commands = [
  { key: '/clear', description: 'Clear conversation', textValue: '/clear' },
  { key: '/help', description: 'Show help', textValue: '/help' },
  { key: '/share', description: 'Share conversation', textValue: '/share' },
  {
    key: '/summarize',
    description: 'Summarize thread',
    textValue: '/summarize',
  },
];

const commandItems = commands.map((c) => (
  <CommandTextArea.Item key={c.key} textValue={c.textValue}>
    {c.key}
  </CommandTextArea.Item>
));

describe('<CommandTextArea />', () => {
  it('renders as a textarea and does not show a listbox by default', () => {
    const { getByRole, queryByRole } = renderWithRoot(
      <CommandTextArea label="Message" placeholder="Type / to see commands…">
        {commandItems}
      </CommandTextArea>,
    );

    expect(getByRole('combobox')).toBeInTheDocument();
    expect(queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('shows a listbox when a slash command is typed at the start', async () => {
    const { getByRole, queryByRole } = renderWithRoot(
      <CommandTextArea label="Message">{commandItems}</CommandTextArea>,
    );

    const input = getByRole('combobox');

    await userEvent.type(input, '/c');

    await waitFor(() => {
      expect(queryByRole('listbox')).toBeInTheDocument();
      expect(input).toHaveAttribute('aria-expanded', 'true');
    });
  });

  it('does not show a listbox for a normal (non-command) query', async () => {
    const { getByRole, queryByRole } = renderWithRoot(
      <CommandTextArea label="Message">{commandItems}</CommandTextArea>,
    );

    const input = getByRole('combobox');
    await userEvent.type(input, 'hello world');

    expect(queryByRole('listbox')).not.toBeInTheDocument();
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('filters options by the typed token', async () => {
    const { getByRole, getAllByRole } = renderWithRoot(
      <CommandTextArea label="Message">{commandItems}</CommandTextArea>,
    );

    const input = getByRole('combobox');
    await userEvent.type(input, '/s');

    await waitFor(() => {
      // /share and /summarize match "/s"
      expect(getAllByRole('option')).toHaveLength(2);
    });
  });

  it('matches an option by its (text) children when the textValue differs', async () => {
    const { getByRole, getAllByRole, queryByRole } = renderWithRoot(
      <CommandTextArea label="Message">
        <CommandTextArea.Item key="a" textValue="/xxx">
          /alpha
        </CommandTextArea.Item>
        <CommandTextArea.Item key="b" textValue="/yyy">
          /beta
        </CommandTextArea.Item>
      </CommandTextArea>,
    );

    const input = getByRole('combobox');
    // "/al" matches neither textValue but does match the "/alpha" children.
    await userEvent.type(input, '/al');

    await waitFor(() => expect(queryByRole('listbox')).toBeInTheDocument());
    await waitFor(() => {
      const options = getAllByRole('option').map((o) => o.textContent);
      expect(options).toEqual(['/alpha']);
    });
  });

  it('matches an option by its (text) description', async () => {
    const { getByRole, getAllByRole, queryByRole } = renderWithRoot(
      <CommandTextArea label="Message">
        <CommandTextArea.Item
          key="/clear"
          textValue="/clear"
          description="run /reset first"
        >
          /clear
        </CommandTextArea.Item>
        <CommandTextArea.Item
          key="/help"
          textValue="/help"
          description="Show help"
        >
          /help
        </CommandTextArea.Item>
      </CommandTextArea>,
    );

    const input = getByRole('combobox');
    // "/re" isn't in any command's textValue/children, but the /clear option's
    // description contains "/reset".
    await userEvent.type(input, '/re');

    await waitFor(() => expect(queryByRole('listbox')).toBeInTheDocument());
    await waitFor(() => {
      const options = getAllByRole('option');
      expect(options).toHaveLength(1);
      expect(options[0].textContent).toContain('/clear');
    });
  });

  it('highlights the typed token within the matching option', async () => {
    const { getByRole, queryByRole } = renderWithRoot(
      <CommandTextArea label="Message">{commandItems}</CommandTextArea>,
    );

    const input = getByRole('combobox');
    await userEvent.type(input, '/cl');

    await waitFor(() => expect(queryByRole('listbox')).toBeInTheDocument());
    await waitFor(() => {
      const option = getByRole('option');
      const mark = option.querySelector('mark');
      expect(mark).not.toBeNull();
      // The trigger char is stripped from the query, so "cl" is highlighted
      // within the "/clear" children.
      expect(mark?.textContent).toBe('cl');
    });
  });

  it('highlights the matched substring within the description', async () => {
    const { getByRole, queryByRole } = renderWithRoot(
      <CommandTextArea label="Message">
        <CommandTextArea.Item
          key="/clear"
          textValue="/clear"
          description="Clear conversation"
        >
          /clear
        </CommandTextArea.Item>
      </CommandTextArea>,
    );

    const input = getByRole('combobox');
    // "/co" matches the description ("Clear c[o]nversation") but not the command.
    await userEvent.type(input, '/co');

    await waitFor(() => expect(queryByRole('listbox')).toBeInTheDocument());
    await waitFor(() => {
      const description = getByRole('option').querySelector(
        '[data-element="Description"]',
      );
      const mark = description?.querySelector('mark');
      expect(mark).not.toBeNull();
      expect(mark?.textContent?.toLowerCase()).toBe('co');
    });
  });

  // WAI-ARIA keeps a disabled option reachable, so a keyboard or screen reader
  // user hears it and why it is unavailable. It inserts nothing, and the list
  // still opens on the first command the user can insert.
  it('highlights a disabled command with the arrow keys and never inserts it', async () => {
    const onCommand = vi.fn();
    const { getByRole } = renderWithRoot(
      <CommandTextArea
        label="Message"
        disabledKeys={['/clear']}
        onCommand={onCommand}
      >
        {commandItems}
      </CommandTextArea>,
    );

    const input = getByRole('combobox') as HTMLTextAreaElement;
    const activeKey = () =>
      getActiveDescendant(input)?.getAttribute('data-key');

    await userEvent.type(input, '/');
    await waitFor(() => expect(activeKey()).toBe('/help'));

    await userEvent.keyboard('{ArrowUp}');
    await waitFor(() => expect(activeKey()).toBe('/clear'));
    expect(getActiveDescendant(input)).toHaveAttribute('aria-disabled', 'true');

    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('{Tab}');
    expect(onCommand).not.toHaveBeenCalled();
    expect(input.value).toBe('/');
    expect(activeKey()).toBe('/clear');

    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(activeKey()).toBe('/help'));
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(input.value).toBe('/help '));
  });

  // A token that matches only a disabled command still opens the list, so the
  // user hears that it exists and is unavailable. Nothing is highlighted.
  it('lists a token that matches only a disabled command', async () => {
    const onCommand = vi.fn();
    const { getByRole } = renderWithRoot(
      <CommandTextArea
        label="Message"
        disabledKeys={['/clear']}
        onCommand={onCommand}
      >
        {commandItems}
      </CommandTextArea>,
    );
    const input = getByRole('combobox') as HTMLTextAreaElement;

    await userEvent.type(input, '/cl');
    const option = await waitFor(() => getByRole('option', { name: '/clear' }));
    expect(option).toHaveAttribute('aria-disabled', 'true');
    expect(getActiveDescendant(input)).toBeNull();

    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(getActiveDescendant(input)).toBe(option));
    await userEvent.keyboard('{Enter}');
    expect(onCommand).not.toHaveBeenCalled();
    expect(input.value).toBe('/cl');
  });

  it('inserts the full command on Enter', async () => {
    const onCommand = vi.fn();
    const { getByRole, queryByRole } = renderWithRoot(
      <CommandTextArea label="Message" onCommand={onCommand}>
        {commandItems}
      </CommandTextArea>,
    );

    const input = getByRole('combobox') as HTMLTextAreaElement;
    await userEvent.type(input, '/cl');

    await waitFor(() => expect(queryByRole('listbox')).toBeInTheDocument());
    // Wait until the first option is virtually focused (auto-focus init).
    await waitFor(() =>
      expect(getActiveDescendant(input)).toHaveAttribute('data-key', '/clear'),
    );

    await userEvent.keyboard('{Enter}');

    await waitFor(() => {
      expect(input.value).toBe('/clear ');
    });
    expect(onCommand).toHaveBeenCalledWith('/clear', expect.any(Object));
  });

  it.each([
    ['isComposing', { isComposing: true }],
    ['keyCode 229', { keyCode: 229 }],
  ])(
    'leaves the keys during IME composition to the IME (%s)',
    async (_, init) => {
      const onCommand = vi.fn();
      const { getByRole } = renderWithRoot(
        <CommandTextArea label="Message" onCommand={onCommand}>
          {commandItems}
        </CommandTextArea>,
      );

      const input = getByRole('combobox') as HTMLTextAreaElement;
      const focused = () =>
        getActiveDescendant(input)?.getAttribute('data-key');
      const compose = (key: string) =>
        fireEvent.keyDown(input, { key, ...init });

      // Each key is checked on its own, from a state where it would act. A
      // token every command matches: Enter and Tab would insert the focused
      // one.
      await userEvent.type(input, '/');
      await waitFor(() => expect(focused()).toBe('/clear'));

      for (const key of ['Enter', 'Tab']) {
        compose(key);
        expect(onCommand, key).not.toHaveBeenCalled();
      }

      // These would move the focus down from the first option.
      for (const key of ['ArrowDown', 'End']) {
        compose(key);
        expect(focused(), key).toBe('/clear');
      }

      // A plain End focuses the last option, which these would move up from.
      fireEvent.keyDown(input, { key: 'End' });
      expect(focused()).toBe('/summarize');

      for (const key of ['ArrowUp', 'Home']) {
        compose(key);
        expect(focused(), key).toBe('/summarize');
      }

      // Escape would dismiss the list.
      compose('Escape');
      expect(input).toHaveAttribute('aria-expanded', 'true');
      expect(input).toHaveValue('/');
    },
  );

  it('closes the popover with Escape and keeps the text', async () => {
    const { getByRole, queryByRole } = renderWithRoot(
      <CommandTextArea label="Message">{commandItems}</CommandTextArea>,
    );

    const input = getByRole('combobox') as HTMLTextAreaElement;
    await userEvent.type(input, '/c');

    await waitFor(() => expect(queryByRole('listbox')).toBeInTheDocument());

    await userEvent.keyboard('{Escape}');

    await waitFor(() => {
      expect(queryByRole('listbox')).not.toBeInTheDocument();
    });
    expect(input.value).toBe('/c');
  });

  it('navigates options with ArrowDown and inserts on Enter', async () => {
    const { getByRole, queryByRole } = renderWithRoot(
      <CommandTextArea label="Message">{commandItems}</CommandTextArea>,
    );

    const input = getByRole('combobox') as HTMLTextAreaElement;
    await userEvent.type(input, '/');

    await waitFor(() => expect(queryByRole('listbox')).toBeInTheDocument());
    // Auto-focus lands on the first option (/clear).
    await waitFor(() =>
      expect(getActiveDescendant(input)).toHaveAttribute('data-key', '/clear'),
    );

    await userEvent.keyboard('{ArrowDown}'); // -> /help (second option)
    await waitFor(() =>
      expect(getActiveDescendant(input)).toHaveAttribute('data-key', '/help'),
    );
    await userEvent.keyboard('{Enter}');

    await waitFor(() => {
      expect(input.value).toBe('/help ');
    });
  });

  it('supports a configurable mention trigger anywhere in the text', async () => {
    const { getByRole, queryByRole } = renderWithRoot(
      <CommandTextArea
        label="Message"
        triggers={[{ char: '@', atLineStart: false }]}
      >
        <CommandTextArea.Item key="@john" textValue="@john">
          John
        </CommandTextArea.Item>
        <CommandTextArea.Item key="@jane" textValue="@jane">
          Jane
        </CommandTextArea.Item>
      </CommandTextArea>,
    );

    const input = getByRole('combobox') as HTMLTextAreaElement;
    await userEvent.type(input, 'hi @j');

    await waitFor(() => {
      expect(queryByRole('listbox')).toBeInTheDocument();
    });
    // Wait for auto-focus to land on the first matching option (@john).
    await waitFor(() =>
      expect(getActiveDescendant(input)).toHaveAttribute('data-key', '@john'),
    );

    await userEvent.keyboard('{Enter}');

    await waitFor(() => {
      // First matching option is @john (focus starts on the first visible item).
      expect(input.value).toBe('hi @john ');
    });
  });

  it('opens the popover for a line-start trigger on a non-first line', async () => {
    const { getByRole, queryByRole } = renderWithRoot(
      <CommandTextArea label="Message" defaultValue={'Hello\n'}>
        {commandItems}
      </CommandTextArea>,
    );

    const input = getByRole('combobox') as HTMLTextAreaElement;
    // Caret is at the end of the default value; typing "/c" puts it at the
    // start of the second line.
    await userEvent.type(input, '/c');

    await waitFor(() => {
      expect(queryByRole('listbox')).toBeInTheDocument();
      expect(input).toHaveAttribute('aria-expanded', 'true');
    });
  });

  it('does not open the popover when the line-start trigger is not at a line start', async () => {
    const { getByRole, queryByRole } = renderWithRoot(
      <CommandTextArea label="Message">{commandItems}</CommandTextArea>,
    );

    const input = getByRole('combobox') as HTMLTextAreaElement;
    // "hi /c" — the slash is mid-line, not at a line start, so the default
    // atLineStart trigger should not fire.
    await userEvent.type(input, 'hi /c');

    await waitFor(() => {
      expect(queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  it('works without a form', async () => {
    const { getByRole } = renderWithRoot(
      <CommandTextArea label="Message">{commandItems}</CommandTextArea>,
    );
    const input = getByRole('combobox');
    await act(async () => {
      await userEvent.type(input, 'Hello');
    });
    expect(input).toHaveValue('Hello');
  });

  it('integrates with Form', async () => {
    const { getByRole, formInstance } = renderWithForm(
      <CommandTextArea label="Message" name="message">
        {commandItems}
      </CommandTextArea>,
    );
    const input = getByRole('combobox');
    await act(async () => {
      await userEvent.type(input, 'Hello');
    });
    expect(formInstance.getFieldValue('message')).toEqual('Hello');
  });

  it('mounts a caret anchor inside the input wrapper for popover positioning', async () => {
    const { getByRole, queryByRole, container } = renderWithRoot(
      <CommandTextArea label="Message">{commandItems}</CommandTextArea>,
    );

    // The anchor is a hidden, zero-size element kept inside the input wrapper
    // so react-aria can measure it. jsdom can't lay out text, so we only
    // assert presence/placement — not coordinates.
    const anchorBefore = container.querySelector('[data-caret-anchor]');
    expect(anchorBefore).not.toBeNull();
    expect(anchorBefore?.closest('[data-qa="InputWrapper"]')).not.toBeNull();

    const input = getByRole('combobox');
    await userEvent.type(input, '/c');

    await waitFor(() => expect(queryByRole('listbox')).toBeInTheDocument());
    const anchorDuring = container.querySelector('[data-caret-anchor]');
    expect(anchorDuring).not.toBeNull();
    expect(anchorDuring?.closest('[data-qa="InputWrapper"]')).not.toBeNull();

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(queryByRole('listbox')).not.toBeInTheDocument());
  });

  it('moves virtual focus off a filtered-out option as the token narrows', async () => {
    const { getByRole, queryByRole } = renderWithRoot(
      <CommandTextArea label="Message">{commandItems}</CommandTextArea>,
    );

    const input = getByRole('combobox') as HTMLTextAreaElement;
    await userEvent.type(input, '/');

    await waitFor(() => expect(queryByRole('listbox')).toBeInTheDocument());
    // Auto-focus lands on the first option (/clear).
    await waitFor(() =>
      expect(getActiveDescendant(input)).toHaveAttribute('data-key', '/clear'),
    );

    // Narrow the token so /clear no longer matches ("/h" -> /help, /share).
    await userEvent.type(input, 'h');

    // Focus must move to the first still-visible option instead of staying on
    // the now-hidden /clear, so Enter commits a command the user can see.
    await waitFor(() =>
      expect(getActiveDescendant(input)).toHaveAttribute('data-key', '/help'),
    );

    await userEvent.keyboard('{Enter}');

    await waitFor(() => {
      expect(input.value).toBe('/help ');
    });
  });

  it('seeds an uncontrolled textarea from defaultValue', () => {
    const { getByRole } = renderWithRoot(
      <CommandTextArea label="Message" defaultValue="Hello there">
        {commandItems}
      </CommandTextArea>,
    );

    expect(getByRole('combobox')).toHaveValue('Hello there');
  });
});

describe('CommandTextArea consumer contracts', () => {
  /**
   * Without the range, the only way to learn where a pick landed is to diff the
   * new value against the previous one and search for the inserted text — which
   * cannot tell two occurrences apart when one option's text is a prefix of
   * another's. `commit` computes the range to place the caret; these assert it
   * is reported rather than discarded.
   */
  it('reports where the pick was inserted', async () => {
    const onCommand = vi.fn();
    const { getByRole, queryByRole } = renderWithRoot(
      <CommandTextArea label="Message" onCommand={onCommand}>
        {commandItems}
      </CommandTextArea>,
    );

    const input = getByRole('combobox') as HTMLTextAreaElement;

    await userEvent.type(input, '/cl');
    await waitFor(() => expect(queryByRole('listbox')).toBeInTheDocument());
    await waitFor(() =>
      expect(getActiveDescendant(input)).toHaveAttribute('data-key', '/clear'),
    );
    await userEvent.keyboard('{Enter}');

    await waitFor(() => expect(input.value).toBe('/clear '));

    const [, item] = onCommand.mock.calls.at(-1)!;

    expect(item.start).toBe(0);
    // `end` excludes the trailing space that `insertSpaceAfter` adds.
    expect(item.end).toBe('/clear'.length);
    expect(input.value.slice(item.start, item.end)).toBe('/clear');
  });

  it('reports a range that is correct after leading text', async () => {
    const onCommand = vi.fn();
    const { getByRole, queryByRole } = renderWithRoot(
      <CommandTextArea
        label="Message"
        triggers={[{ char: '/', atLineStart: false }]}
        onCommand={onCommand}
      >
        {commandItems}
      </CommandTextArea>,
    );

    const input = getByRole('combobox') as HTMLTextAreaElement;

    await userEvent.type(input, 'run /cl');
    await waitFor(() => expect(queryByRole('listbox')).toBeInTheDocument());
    await waitFor(() =>
      expect(getActiveDescendant(input)).toHaveAttribute('data-key', '/clear'),
    );
    await userEvent.keyboard('{Enter}');

    await waitFor(() => expect(input.value).toBe('run /clear '));

    const [, item] = onCommand.mock.calls.at(-1)!;

    expect(item.start).toBe('run '.length);
    expect(input.value.slice(item.start, item.end)).toBe('/clear');
  });

  /**
   * A consumer with its own `Enter` behaviour has to tell "pick the focused
   * option" from "submit". Its `onKeyDown` runs first (by design), so it needs
   * the open state from somewhere other than the event — previously only
   * `aria-expanded` on the DOM, which is not a contract.
   */
  it('reports the popover open state', async () => {
    const onOpenChange = vi.fn();
    const { getByRole, queryByRole } = renderWithRoot(
      <CommandTextArea label="Message" onOpenChange={onOpenChange}>
        {commandItems}
      </CommandTextArea>,
    );

    const input = getByRole('combobox') as HTMLTextAreaElement;

    // Mounting closed is not a change, so nothing is reported yet.
    expect(onOpenChange).not.toHaveBeenCalled();

    await userEvent.type(input, '/cl');
    await waitFor(() => expect(queryByRole('listbox')).toBeInTheDocument());
    await waitFor(() => expect(onOpenChange).toHaveBeenLastCalledWith(true));

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(queryByRole('listbox')).not.toBeInTheDocument());
    await waitFor(() => expect(onOpenChange).toHaveBeenLastCalledWith(false));
  });

  it('reports the active trigger token', async () => {
    const onActiveTokenChange = vi.fn();
    const { getByRole } = renderWithRoot(
      <CommandTextArea
        label="Message"
        onActiveTokenChange={onActiveTokenChange}
      >
        {commandItems}
      </CommandTextArea>,
    );

    const input = getByRole('combobox') as HTMLTextAreaElement;

    expect(onActiveTokenChange).not.toHaveBeenCalled();

    await userEvent.type(input, '/cl');

    await waitFor(() => {
      const token = onActiveTokenChange.mock.calls.at(-1)?.[0];

      expect(token).toMatchObject({ token: '/cl', start: 0, end: 3 });
      expect(token.trigger.char).toBe('/');
    });

    // Deleting back past the trigger clears the token.
    await userEvent.clear(input);
    await waitFor(() =>
      expect(onActiveTokenChange).toHaveBeenLastCalledWith(null),
    );
  });
});

describe('<CommandTextArea /> null value', () => {
  it('clears when a controlled value is set to null', () => {
    const { getByRole, rerender } = renderWithRoot(
      <CommandTextArea label="Message" value="Hello" onChange={() => {}}>
        {commandItems}
      </CommandTextArea>,
    );

    expect(getByRole('combobox')).toHaveValue('Hello');

    rerender(
      <CommandTextArea
        label="Message"
        value={null as unknown as string}
        onChange={() => {}}
      >
        {commandItems}
      </CommandTextArea>,
    );

    expect(getByRole('combobox')).toHaveValue('');
  });
});
