/**
 * ListBox keeps one state object while only focus moves, so an arrow key
 * renders the two options it changes (see `heldState` in `ListBox.tsx`). The
 * other options then act on what they last rendered with: these cases move
 * focus, or change what an option reads, and then act on a skipped option.
 */
import { act, fireEvent, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { StrictMode, useState } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { vi } from 'vitest';

import { renderWithRoot } from '../../test/render';
import { FilterListBox } from '../FilterListBox/FilterListBox';
import { FilterPicker } from '../FilterPicker/FilterPicker';
import { Form } from '../Form';
import { Root } from '../Root/Root';

import { ListBox } from './ListBox';

const renders = vi.hoisted(() => ({ keys: [] as string[], lists: 0 }));

vi.mock('react-aria', async (importOriginal) => {
  const actual: any = await importOriginal();

  return {
    ...actual,
    useOption: (props: any, ...rest: any[]) => {
      renders.keys.push(String(props.key));

      return actual.useOption(props, ...rest);
    },
    useListBox: (...args: any[]) => {
      renders.lists++;

      return actual.useListBox(...args);
    },
  };
});

const KEYS = ['a', 'b', 'c', 'd', 'e'];
const options = KEYS.map((key) => (
  <ListBox.Item key={key}>{`Option ${key}`}</ListBox.Item>
));
const sections = [
  <ListBox.Section key="one" title="One">
    {options.slice(0, 2)}
  </ListBox.Section>,
  <ListBox.Section key="two" title="Two">
    {options.slice(2)}
  </ListBox.Section>,
];

const option = (key: string) =>
  screen.getByRole('option', { name: `Option ${key}` });
const selected = () =>
  screen
    .getAllByRole('option')
    .filter((element) => element.getAttribute('aria-selected') === 'true')
    .map((element) => element.getAttribute('data-key'));

const resetRenders = () => {
  renders.keys = [];
  renders.lists = 0;
};

beforeEach(resetRenders);

describe('ListBox renders per arrow key', () => {
  it.each([
    ['in a flat list', { children: options }],
    ['with sections', { children: sections }],
    ['reorderable', { children: options, isReorderable: true }],
    ['multiple', { children: sections, selectionMode: 'multiple' as const }],
    ['read-only', { children: sections, isReadOnly: true }],
    [
      'with disabled options',
      { children: sections, disabledKeys: ['c'], defaultSelectedKey: 'b' },
    ],
    [
      'with links',
      {
        children: [
          <ListBox.Section key="one" title="One">
            {KEYS.map((key) => (
              <ListBox.Item key={key} {...({ href: `/${key}` } as object)}>
                {`Option ${key}`}
              </ListBox.Item>
            ))}
          </ListBox.Section>,
        ],
      },
    ],
  ])('renders two options per arrow key %s', async (_name, props) => {
    renderWithRoot(<ListBox aria-label="Options" {...(props as any)} />);
    await userEvent.tab();
    await userEvent.keyboard('{Home}{ArrowDown}');
    renders.keys = [];
    await userEvent.keyboard('{ArrowDown}');

    expect(option('c')).toHaveFocus();
    expect(renders.keys.sort()).toEqual(['b', 'c']);
  });

  it.each([
    ['an array made on each render', { selectionMode: 'multiple' as const }],
    ['a single key', {}],
  ])(
    'renders two options per arrow key in a form with no value, with %s',
    async (_name, props) => {
      function FormList() {
        const form = Form.useController();

        return (
          <Form form={form}>
            <ListBox name="options" label="Options" {...(props as any)}>
              {sections}
            </ListBox>
          </Form>
        );
      }

      renderWithRoot(<FormList />);
      await userEvent.tab();
      await userEvent.keyboard('{Home}{ArrowDown}');
      renders.keys = [];
      await userEvent.keyboard('{ArrowDown}');

      expect(renders.keys.sort()).toEqual(['b', 'c']);
      await userEvent.keyboard(' ');
      expect(selected()).toEqual(['c']);
    },
  );
});

/**
 * FilterListBox moves the list's focus from its search input. However its
 * options are passed, a move of focus renders the list once, whoever makes it.
 */
describe('FilterListBox renders per step', () => {
  const renderOption = ({ name }: { name: string }) => (
    <ListBox.Item key={name}>{`Option ${name}`}</ListBox.Item>
  );
  const items = KEYS.map((name) => ({ name }));
  const groups = [
    { title: 'One', items: items.slice(0, 2) },
    { title: 'Two', items: items.slice(2) },
  ];
  const forms: [string, object][] = [
    ['elements', { children: options }],
    ['elements in sections', { children: sections }],
    ['a render function', { items, children: renderOption }],
    [
      'a render function for sections',
      {
        items: groups,
        children: (group: (typeof groups)[0]) => (
          <ListBox.Section key={group.title} title={group.title}>
            {group.items.map(renderOption)}
          </ListBox.Section>
        ),
      },
    ],
  ];

  function FormField(props: object) {
    const form = Form.useController();

    return (
      <Form form={form}>
        <FilterListBox
          name="options"
          label="Options"
          selectionMode="multiple"
          {...(props as any)}
        />
      </Form>
    );
  }

  const components: [string, (props: any) => any][] = [
    [
      'FilterListBox',
      (props) => <FilterListBox focusOnHover aria-label="Options" {...props} />,
    ],
    ['a multiple form field with no value', FormField],
    [
      'FilterPicker',
      (props) => <FilterPicker aria-label="Options" {...props} />,
    ],
  ];
  const cases = components.flatMap(([component, Component]) =>
    forms.map(([form, props]) => [component, form, Component, props] as const),
  );

  const open = async (component: string) => {
    if (component === 'FilterPicker') {
      await userEvent.click(screen.getByRole('button'));
    }
    await userEvent.click(screen.getByRole('combobox'));
  };

  it.each(cases)(
    'renders two options and the list once per arrow key in %s with %s',
    async (component, _form, Component, props) => {
      renderWithRoot(<Component {...props} />);
      await open(component);
      await userEvent.keyboard('{ArrowDown}');
      resetRenders();
      await userEvent.keyboard('{ArrowDown}');

      expect(renders.keys.sort()).toEqual(['b', 'c']);
      expect(renders.lists).toBe(1);
    },
  );

  it.each(components)(
    'renders as much per typed character with a render function as with elements in %s',
    async (component, Component) => {
      const counts: object[] = [];

      for (const [, props] of forms) {
        const { unmount } = renderWithRoot(<Component {...props} />);

        await open(component);
        resetRenders();
        await userEvent.keyboard('d');
        counts.push({ options: renders.keys.length, lists: renders.lists });
        unmount();
      }

      const [flat, inSections, flatFunction, sectionsFunction] = counts;

      expect(flatFunction).toEqual(flat);
      expect(sectionsFunction).toEqual(inSections);
    },
  );

  it.each([
    ['elements', { children: options }],
    ['elements in sections', { children: sections }],
  ])(
    'renders the options no more often for a selected custom value, with %s',
    (_form, props) => {
      const list = (selectedKey: string) => (
        <FilterListBox
          allowsCustomValue
          aria-label="Options"
          selectedKey={selectedKey}
          {...(props as any)}
        />
      );
      const { rerender } = renderWithRoot(list('custom'));

      // Twice each, as with any list: once more as it focuses the active one.
      expect(renders.keys.sort()).toEqual(
        [...KEYS, 'custom'].flatMap((key) => [key, key]).sort(),
      );
      expect(renders.lists).toBe(2);

      rerender(list('a'));
      resetRenders();
      rerender(list('new'));

      // Each option once, and the selected one again.
      expect(renders.keys.length).toBeLessThanOrEqual(KEYS.length + 3);
      expect(renders.lists).toBe(2);
    },
  );

  it('renders each option as often for a custom value the list holds, and with Select All', async () => {
    const count = async (props: object) => {
      resetRenders();

      const { unmount } = renderWithRoot(
        <FilterListBox
          allowsCustomValue
          showSelectAll
          aria-label="Options"
          selectionMode="multiple"
          {...props}
        >
          {options}
        </FilterListBox>,
      );
      const open = { options: renders.keys.length, lists: renders.lists };

      resetRenders();
      await userEvent.click(screen.getByText('Select All'));

      const all = { options: renders.keys.length, lists: renders.lists };

      unmount();

      return { open, all };
    };
    const none = await count({});
    const custom = await count({ defaultSelectedKeys: ['custom'] });

    // One option more is listed, and each renders as often.
    for (const step of ['open', 'all'] as const) {
      expect(custom[step].lists).toBe(none[step].lists);
      expect(custom[step].options / (KEYS.length + 1)).toBe(
        none[step].options / KEYS.length,
      );
    }
  });

  it('renders only the match as the typed text names an option in a section', async () => {
    renderWithRoot(
      <FilterListBox allowsCustomValue aria-label="Options">
        {sections}
      </FilterListBox>,
    );
    await userEvent.type(screen.getByRole('combobox'), 'Option ');
    resetRenders();
    await userEvent.keyboard('d');

    expect(new Set(renders.keys)).toEqual(new Set(['d']));
    expect(renders.lists).toBeLessThanOrEqual(3);
  });

  it.each(cases.filter(([component]) => component !== 'FilterPicker'))(
    'renders the list once as focus enters and leaves %s with %s',
    async (_component, _form, Component, props) => {
      renderWithRoot(<Component {...props} />);
      await userEvent.tab();
      expect(screen.getByRole('combobox')).toHaveFocus();
      expect(renders.lists).toBeGreaterThan(0);
      resetRenders();
      await userEvent.tab();
      expect(renders.lists).toBe(1);
      resetRenders();
      await userEvent.tab({ shift: true });

      expect(renders.lists).toBe(1);
    },
  );

  it('renders a disabled list once as its caller renders', () => {
    const list = () => (
      <FilterListBox isDisabled aria-label="Options">
        {options}
      </FilterListBox>
    );
    const { rerender } = renderWithRoot(list());

    resetRenders();
    rerender(list());

    expect(renders.lists).toBe(1);
  });

  it.each(forms)(
    'renders the list once as a pointer moves focus, with %s',
    async (_form, props) => {
      renderWithRoot(
        <FilterListBox focusOnHover aria-label="Options" {...(props as any)} />,
      );
      await userEvent.click(screen.getByRole('combobox'));
      await userEvent.hover(option('b'));
      resetRenders();
      await userEvent.hover(option('d'));

      expect(screen.getByRole('combobox')).toHaveAttribute(
        'aria-activedescendant',
        option('d').id,
      );
      expect(renders.lists).toBe(1);
    },
  );
});

describe('ListBox options skipped by a render', () => {
  it('adds to the current selection from an option that did not render since', async () => {
    const onSelectionChange = vi.fn();

    renderWithRoot(
      <ListBox
        aria-label="Options"
        selectionMode="multiple"
        onSelectionChange={onSelectionChange}
      >
        {sections}
      </ListBox>,
    );
    await userEvent.click(option('a'));
    await userEvent.click(option('d'));
    await userEvent.click(option('b'));

    expect(onSelectionChange).toHaveBeenLastCalledWith(['a', 'd', 'b']);
    expect(selected()).toEqual(['a', 'b', 'd']);
  });

  it('calls the latest onSelectionChange and onOptionClick', async () => {
    const calls: string[] = [];
    const list = (name: string) => (
      <ListBox
        aria-label="Options"
        onSelectionChange={(key) => calls.push(`${name}:${key}`)}
        onOptionClick={(key) => calls.push(`${name}:click:${key}`)}
      >
        {sections}
      </ListBox>
    );
    const { rerender } = renderWithRoot(list('first'));

    rerender(list('second'));
    await userEvent.click(option('d'));

    expect(calls).toEqual(['second:d', 'second:click:d']);
  });

  it('calls the latest onAction, once it is passed', async () => {
    const calls: string[] = [];
    // With nothing to select or do, a press renders no option either.
    const list = (name?: string) => (
      <ListBox
        aria-label="Options"
        {...({ selectionMode: 'none' } as object)}
        onAction={name ? (key) => calls.push(`${name}:${key}`) : undefined}
      >
        {sections}
      </ListBox>
    );
    const { rerender } = renderWithRoot(list());

    await userEvent.click(option('d'));
    rerender(list('first'));
    await userEvent.click(option('d'));
    rerender(list('second'));
    // A screen reader's click has no press before it to render the option.
    fireEvent.click(option('d'), { detail: 0 });
    rerender(list());
    await userEvent.click(option('d'));

    expect(calls).toEqual(['first:d', 'second:d']);
  });

  it('follows the content and handlers of its options while focus stays', async () => {
    const calls: string[] = [];
    const list = (name: string) => (
      <ListBox aria-label="Options">
        <ListBox.Section title="One">
          {KEYS.map((key) => (
            <ListBox.Item
              key={key}
              textValue={key}
              onAction={() => calls.push(`${name}:${key}`)}
            >
              {`${name} ${key}`}
            </ListBox.Item>
          ))}
        </ListBox.Section>
      </ListBox>
    );
    const { rerender } = renderWithRoot(list('first'));

    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    rerender(list('second'));
    expect(screen.getByRole('option', { name: 'second b' })).toHaveFocus();
    await userEvent.click(screen.getByRole('option', { name: 'second d' }));

    expect(calls).toEqual(['second:d']);
  });

  it('gives its options ids that follow its own', () => {
    function FormList({ id }: { id: string }) {
      const form = Form.useController();

      return (
        <Form form={form}>
          <ListBox name="options" id={id} label="Options">
            {sections}
          </ListBox>
        </Form>
      );
    }

    const { rerender } = renderWithRoot(<FormList id="first" />);

    expect(option('d')).toHaveAttribute('id', 'first-option-d');
    rerender(<FormList id="second" />);
    expect(screen.getByRole('listbox')).toHaveAttribute('id', 'second');
    expect(option('d')).toHaveAttribute('id', 'second-option-d');
  });

  it('takes focus off a disabled option where none can hold it', () => {
    const stateRef: any = { current: null };

    renderWithRoot(
      <ListBox
        aria-label="Options"
        stateRef={stateRef}
        selectionMode="multiple"
        selectionBehavior="replace"
        disabledKeys={['c']}
      >
        {sections}
      </ListBox>,
    );
    act(() => stateRef.current.selectionManager.setFocusedKey('c'));

    expect(stateRef.current.selectionManager.focusedKey).toBeNull();
  });

  it('keeps a controlled selection the caller does not change', async () => {
    const onSelectionChange = vi.fn();

    renderWithRoot(
      <ListBox
        aria-label="Options"
        selectedKey="a"
        onSelectionChange={onSelectionChange}
      >
        {sections}
      </ListBox>,
    );
    await userEvent.click(option('c'));
    await userEvent.click(option('c'));

    expect(onSelectionChange.mock.calls).toEqual([['c'], ['c']]);
    expect(selected()).toEqual(['a']);
  });

  it('follows a controlled selection changed from outside', async () => {
    function Controlled() {
      const [key, setKey] = useState<any>('a');

      return (
        <>
          <button onClick={() => setKey('e')}>Pick e</button>
          <button onClick={() => setKey(null)}>Clear</button>
          <ListBox
            aria-label="Options"
            selectedKey={key}
            onSelectionChange={setKey}
          >
            {sections}
          </ListBox>
        </>
      );
    }

    renderWithRoot(<Controlled />);
    await userEvent.click(screen.getByText('Pick e'));
    expect(selected()).toEqual(['e']);
    await userEvent.click(option('b'));
    expect(selected()).toEqual(['b']);
    await userEvent.click(screen.getByText('Clear'));
    expect(selected()).toEqual([]);
  });

  it('tells every option selected from the option with the key "all"', () => {
    const list = (selectedKeys: 'all' | string[]) => (
      <ListBox
        aria-label="Options"
        selectionMode="multiple"
        selectedKeys={selectedKeys}
      >
        <ListBox.Item key="all">All</ListBox.Item>
        <ListBox.Item key="other">Other</ListBox.Item>
      </ListBox>
    );
    const { rerender } = renderWithRoot(list('all'));

    expect(selected()).toEqual(['all', 'other']);
    rerender(list(['all']));
    expect(selected()).toEqual(['all']);
    rerender(list('all'));
    expect(selected()).toEqual(['all', 'other']);
  });

  it('selects all by key again after an option was taken out', async () => {
    renderWithRoot(
      <ListBox aria-label="Options" selectionMode="multiple">
        {sections}
      </ListBox>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{Control>}a{/Control}');
    expect(selected()).toEqual(KEYS);
    await userEvent.click(option('b'));
    await userEvent.click(option('b'));
    expect(selected()).toEqual(KEYS);
    // Every key is in the selection now, so this one changes nothing, and
    // must not leave the manager thinking so for good.
    await userEvent.keyboard('{Control>}a{/Control}');
    await userEvent.click(option('c'));
    expect(selected()).toEqual(['a', 'b', 'd', 'e']);
    await userEvent.keyboard('{Control>}a{/Control}');
    expect(selected()).toEqual(KEYS);
  });

  it('checks "Select All" as options are picked one by one', async () => {
    renderWithRoot(
      <ListBox showSelectAll aria-label="Options" selectionMode="multiple">
        {sections}
      </ListBox>,
    );

    const selectAll = screen.getByRole('checkbox');

    await userEvent.click(option('a'));
    expect(selectAll).toHaveAttribute('aria-checked', 'mixed');
    for (const key of ['b', 'c', 'd', 'e']) await userEvent.click(option(key));
    expect(selectAll).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(selectAll);
    expect(selected()).toEqual([]);
    await userEvent.click(selectAll);
    expect(selected()).toEqual(KEYS);
  });

  it('moves focus in a read-only list and keeps its selection', async () => {
    const onSelectionChange = vi.fn();
    const list = (isReadOnly: boolean) => (
      <ListBox
        aria-label="Options"
        isReadOnly={isReadOnly}
        defaultSelectedKey="a"
        onSelectionChange={onSelectionChange}
      >
        {sections}
      </ListBox>
    );
    const { rerender } = renderWithRoot(list(true));

    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown} ');
    await userEvent.click(option('d'));
    expect(onSelectionChange).not.toHaveBeenCalled();
    expect(selected()).toEqual(['a']);

    rerender(list(false));
    await userEvent.click(option('d'));
    expect(selected()).toEqual(['d']);
  });

  it('follows disabledKeys and selectionMode changed while mounted', async () => {
    const list = (props: object) => (
      <ListBox aria-label="Options" {...props}>
        {sections}
      </ListBox>
    );
    const { rerender } = renderWithRoot(list({ selectionMode: 'single' }));

    rerender(list({ selectionMode: 'single', disabledKeys: ['b'] }));
    expect(option('b')).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(option('b'));
    expect(selected()).toEqual([]);

    rerender(list({ selectionMode: 'multiple' }));
    expect(option('b')).not.toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(option('b'));
    await userEvent.click(option('c'));
    expect(selected()).toEqual(['b', 'c']);
  });

  it('follows each selection setting changed on its own', async () => {
    const onSelectionChange = vi.fn();
    const list = (props: object) => (
      <ListBox
        aria-label="Options"
        onSelectionChange={onSelectionChange}
        {...props}
      >
        {sections}
      </ListBox>
    );
    const { rerender } = renderWithRoot(list({}));

    await userEvent.click(option('a'));
    rerender(list({ disallowEmptySelection: true }));
    await userEvent.click(option('a'));
    expect(selected()).toEqual(['a']);

    onSelectionChange.mockClear();
    await userEvent.click(option('a'));
    expect(onSelectionChange).not.toHaveBeenCalled();
    rerender(
      list({
        disallowEmptySelection: true,
        allowDuplicateSelectionEvents: true,
      }),
    );
    await userEvent.click(option('a'));
    expect(onSelectionChange).toHaveBeenCalledTimes(1);
  });

  it('adds to the selection once selectionMode turns multiple', async () => {
    const list = (selectionMode: 'single' | 'multiple') => (
      <ListBox aria-label="Options" selectionMode={selectionMode}>
        {sections}
      </ListBox>
    );
    const { rerender } = renderWithRoot(list('single'));

    await userEvent.click(option('a'));
    rerender(list('multiple'));
    await userEvent.click(option('b'));

    expect(selected()).toEqual(['a', 'b']);
  });

  it('focuses the option under the pointer with focusOnHover', async () => {
    renderWithRoot(
      <ListBox focusOnHover aria-label="Options">
        {sections}
      </ListBox>,
    );
    await userEvent.hover(option('b'));
    await userEvent.hover(option('d'));

    expect(option('d')).toHaveFocus();
    expect(option('d')).toHaveAttribute('tabindex', '0');
    expect(option('b')).toHaveAttribute('tabindex', '-1');
  });

  it('moves focus to the next option when the focused one goes', async () => {
    const list = (keys: string[]) => (
      <ListBox aria-label="Options">
        {keys.map((key) => (
          <ListBox.Item key={key}>{`Option ${key}`}</ListBox.Item>
        ))}
      </ListBox>
    );
    const { rerender } = renderWithRoot(list(KEYS));

    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(option('c')).toHaveFocus();
    rerender(list(['a', 'b', 'd', 'e']));
    expect(option('d')).toHaveFocus();
  });

  it('reorders by key and keeps focus on the moved option', async () => {
    function Reorderable() {
      const [keys, setKeys] = useState(KEYS);

      return (
        <ListBox isReorderable aria-label="Options" onReorder={setKeys}>
          {keys.map((key) => (
            <ListBox.Item key={key}>{`Option ${key}`}</ListBox.Item>
          ))}
        </ListBox>
      );
    }

    renderWithRoot(<Reorderable />);
    await userEvent.tab();
    await userEvent.keyboard('{Alt>}{ArrowDown}{ArrowDown}{/Alt}');

    expect(
      screen
        .getAllByRole('option')
        .map((element) => element.getAttribute('data-key')),
    ).toEqual(['b', 'c', 'a', 'd', 'e']);
    expect(option('a')).toHaveFocus();
  });

  it('selects on focus with selectionBehavior="replace"', async () => {
    renderWithRoot(
      <ListBox
        aria-label="Options"
        selectionMode="multiple"
        selectionBehavior="replace"
      >
        {sections}
      </ListBox>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    expect(selected()).toEqual(['b']);
    await userEvent.keyboard('{Shift>}{ArrowDown}{ArrowDown}{/Shift}');
    expect(selected()).toEqual(['b', 'c', 'd']);
    await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}');
    expect(selected()).toEqual(['b', 'c']);
  });

  it('works in Strict Mode', async () => {
    renderWithRoot(
      <StrictMode>
        <ListBox
          aria-label="Options"
          selectionMode="multiple"
          defaultSelectedKeys={['a']}
        >
          {sections}
        </ListBox>
      </StrictMode>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown} {ArrowDown}');

    expect(option('c')).toHaveFocus();
    expect(selected()).toEqual(['a', 'b']);
  });

  it('renders the selection on the server and hydrates it', async () => {
    const app = (
      <Root>
        <ListBox aria-label="Options" selectedKey="b">
          {sections}
        </ListBox>
      </Root>
    );
    const container = document.createElement('div');

    document.body.append(container);
    container.innerHTML = renderToString(app);
    expect(selected()).toEqual(['b']);

    const root = await act(async () => hydrateRoot(container, app));

    expect(selected()).toEqual(['b']);
    await act(async () => root.unmount());
    container.remove();
  });
});
