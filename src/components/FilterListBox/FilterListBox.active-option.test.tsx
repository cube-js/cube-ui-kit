/**
 * The search input's `aria-activedescendant` names the option the list has
 * focused, which Enter picks. Nothing else tells a screen reader which one it
 * is, so the two must agree, whatever moved the focus and however the options
 * are passed.
 */
import {
  getActiveDescendant,
  renderWithRoot,
  screen,
  userEvent,
} from '../../test';
import { FilterPicker } from '../FilterPicker/FilterPicker';

import { FilterListBox } from './FilterListBox';

import type { ReactNode } from 'react';
import type { CubeFilterListBoxProps } from './FilterListBox';

const NAMES = ['Apple', 'Banana', 'Cherry', 'Grape'];

const renderOption = ({ name }: { name: string }) => (
  <FilterListBox.Item key={name}>{name}</FilterListBox.Item>
);
const asItems = (names: string[]) => ({
  items: names.map((name) => ({ name })),
  children: renderOption,
});
const asElements = (names: string[]) => ({
  children: names.map((name) => renderOption({ name })),
});

const list = (props: Partial<CubeFilterListBoxProps<any>>) => (
  <>
    <FilterListBox aria-label="Fruit" {...(props as any)} />
    <button>After</button>
  </>
);
const input = () => screen.getByRole('combobox');
const option = (name: string) => screen.getByRole('option', { name });
const activeOption = () => getActiveDescendant(input())?.textContent;

describe.each([
  ['`items` and a render function', asItems],
  ['elements', asElements],
])('FilterListBox active option, with options as %s', (_name, getOptions) => {
  const options = getOptions(NAMES);

  describe.each([
    ['FilterListBox', FilterListBox],
    ['FilterPicker', FilterPicker],
  ])('a typed custom value in %s', (name, Component: any) => {
    it.each([
      ['End', '{End}'],
      ['ArrowDown', '{ArrowDown}{ArrowDown}'],
    ])('is reached with %s and picked with Enter', async (_key, keys) => {
      const onSelectionChange = vi.fn();

      renderWithRoot(
        <Component
          allowsCustomValue
          aria-label="Fruit"
          onSelectionChange={onSelectionChange}
          {...options}
        />,
      );
      await userEvent.click(
        name === 'FilterPicker' ? screen.getByRole('button') : input(),
      );
      await userEvent.keyboard('ap');
      expect(activeOption()).toBe('Apple');
      await userEvent.keyboard(keys);
      expect(activeOption()).toBe('ap');
      await userEvent.keyboard('{Enter}');

      expect(onSelectionChange.mock.calls).toEqual([['ap']]);
    });
  });

  describe.each([
    ['FilterListBox', FilterListBox],
    ['FilterPicker', FilterPicker],
  ])('a selected custom value in %s', (name, Component: any) => {
    const open = async (props: object) => {
      renderWithRoot(
        <Component
          allowsCustomValue
          aria-label="Fruit"
          {...options}
          {...props}
        />,
      );
      await userEvent.click(
        name === 'FilterPicker' ? screen.getByRole('button') : input(),
      );
    };

    it.each([
      ['single', { selectedKey: 'kiwi' }],
      ['multiple', { selectionMode: 'multiple', selectedKeys: ['kiwi'] }],
    ])(
      'is active as the list opens, with %s selection',
      async (_mode, props) => {
        await open(props);

        expect(activeOption()).toBe('kiwi');
      },
    );

    it('is none for an empty string', async () => {
      await open({ selectedKey: '' });

      expect(screen.getAllByRole('option')).toHaveLength(NAMES.length);
      expect(activeOption()).toBe('Apple');
    });

    it('gives way to `defaultFocusedKey`', async () => {
      await open({ selectedKey: 'kiwi', defaultFocusedKey: 'Banana' });

      expect(option('kiwi')).toBeInTheDocument();
      expect(activeOption()).toBe('Banana');
    });
  });

  describe('with a selection the list holds', () => {
    it.each([
      ['defaultSelectedKey', { defaultSelectedKey: 'Cherry' }, 'Cherry'],
      [
        'defaultSelectedKeys',
        {
          selectionMode: 'multiple',
          defaultSelectedKeys: ['Grape', 'Cherry'],
        },
        'Grape',
      ],
      [
        'a custom value in `defaultSelectedKey`',
        { allowsCustomValue: true, defaultSelectedKey: 'kiwi' },
        'kiwi',
      ],
      [
        '`defaultSelectedKeys` set to "all"',
        { selectionMode: 'multiple', defaultSelectedKeys: 'all' },
        'Apple',
      ],
      [
        '`defaultFocusedKey` beside it',
        { defaultSelectedKey: 'Cherry', defaultFocusedKey: 'Banana' },
        'Banana',
      ],
    ])('opens on the right option, with %s', (_name, props, expected) => {
      renderWithRoot(list({ ...options, ...(props as object) }));

      expect(activeOption()).toBe(expected);
    });

    it('returns to the option picked last once a search hid it', async () => {
      renderWithRoot(list({ ...options, defaultSelectedKey: 'Banana' }));
      await userEvent.click(option('Cherry'));
      await userEvent.type(input(), 'no such fruit');
      expect(activeOption()).toBeUndefined();
      await userEvent.clear(input());

      expect(activeOption()).toBe('Cherry');
    });
  });

  it('keeps focus on the typed value as focus leaves and returns, and for equal `disabledKeys`', async () => {
    const getList = () =>
      list({ ...options, allowsCustomValue: true, disabledKeys: ['Banana'] });
    const { rerender } = renderWithRoot(getList());

    await userEvent.type(input(), 'ap{End}');
    await userEvent.tab();
    await userEvent.tab({ shift: true });
    expect(input()).toHaveFocus();
    expect(activeOption()).toBe('ap');
    rerender(getList());

    expect(activeOption()).toBe('ap');
  });

  it('focuses the typed value while it is alone, then the first match to arrive', async () => {
    const onSelectionChange = vi.fn();
    const getList = (names: string[]) =>
      list({
        ...getOptions(names),
        allowsCustomValue: true,
        onSelectionChange,
      });
    const { rerender } = renderWithRoot(getList(NAMES));

    await userEvent.type(input(), 'kiwi');
    expect(activeOption()).toBe('kiwi');
    rerender(getList([...NAMES, 'Kiwi, gold', 'Kiwi, green']));
    expect(activeOption()).toBe('Kiwi, gold');
    // Reached again, it keeps focus as more matches arrive.
    await userEvent.keyboard('{End}');
    rerender(getList([...NAMES, 'Kiwi, gold', 'Kiwi, green', 'Kiwi, red']));
    expect(activeOption()).toBe('kiwi');
    await userEvent.keyboard('{Enter}');

    expect(onSelectionChange).toHaveBeenLastCalledWith('kiwi');
  });

  it('keeps focus on the typed value as Enter picks and deselects it', async () => {
    const onSelectionChange = vi.fn();

    renderWithRoot(
      list({
        ...options,
        allowsCustomValue: true,
        selectionMode: 'multiple',
        onSelectionChange,
      }),
    );
    await userEvent.type(input(), 'ap{End}{Enter}{Enter}');
    expect(activeOption()).toBe('ap');
    await userEvent.keyboard('{Enter}');

    expect(onSelectionChange.mock.calls).toEqual([[['ap']], [[]], [['ap']]]);
  });

  it('keeps focus where the arrow keys moved it from the option the typed text names', async () => {
    const getList = () =>
      list({
        ...getOptions(['main', 'main-2', 'main-3', 'other']),
        allowsCustomValue: true,
        disabledKeys: ['other'],
      });
    const { rerender } = renderWithRoot(getList());

    await userEvent.type(input(), 'main{ArrowDown}');
    expect(activeOption()).toBe('main-2');
    rerender(getList());

    expect(activeOption()).toBe('main-2');
  });

  it('keeps focus on the option the typed text names once the search is cleared', async () => {
    renderWithRoot(list({ ...options, allowsCustomValue: true }));
    await userEvent.type(input(), 'Cherry');
    expect(activeOption()).toBe('Cherry');
    await userEvent.keyboard('{Escape}');

    expect(input()).toHaveValue('');
    expect(activeOption()).toBe('Cherry');
  });

  it('follows the options that loading hides', async () => {
    const onSelectionChange = vi.fn();
    const props = { ...options, filter: false as const, onSelectionChange };
    const { rerender } = renderWithRoot(list(props));

    await userEvent.type(input(), 'rr');
    expect(activeOption()).toBe('Apple');
    rerender(list({ ...props, isLoadingItems: true }));
    expect(activeOption()).toBe('Cherry');
    await userEvent.keyboard('{Enter}');

    expect(onSelectionChange.mock.calls).toEqual([['Cherry']]);
  });

  it('names an option once one is enabled', async () => {
    const onSelectionChange = vi.fn();
    const props = { ...options, onSelectionChange };
    const { rerender } = renderWithRoot(
      list({ ...props, disabledKeys: NAMES }),
    );

    expect(activeOption()).toBeUndefined();
    rerender(list({ ...props, disabledKeys: [] }));
    expect(activeOption()).toBe('Apple');
    await userEvent.type(input(), '{Enter}');

    expect(onSelectionChange.mock.calls).toEqual([['Apple']]);
  });

  it('reaches the options of a list with every one disabled', async () => {
    renderWithRoot(list({ ...options, disabledKeys: NAMES }));
    await userEvent.type(input(), '{ArrowDown}{ArrowDown}');

    expect(activeOption()).toBe('Banana');
  });

  it('names an option again after the list was disabled', async () => {
    const onSelectionChange = vi.fn();
    const props = {
      ...options,
      defaultFocusedKey: 'Cherry',
      onSelectionChange,
    };
    const { rerender } = renderWithRoot(list(props));

    await userEvent.type(input(), '{ArrowDown}');
    expect(activeOption()).toBe('Grape');
    rerender(list({ ...props, isDisabled: true }));
    expect(activeOption()).toBeUndefined();
    rerender(list(props));
    expect(activeOption()).toBe('Cherry');
    await userEvent.type(input(), '{Enter}');

    expect(onSelectionChange.mock.calls).toEqual([['Cherry']]);
  });

  it('names the option a click focused', async () => {
    const onSelectionChange = vi.fn();

    renderWithRoot(
      list({ ...options, selectionMode: 'multiple', onSelectionChange }),
    );
    await userEvent.click(input());
    await userEvent.click(option('Cherry'));
    expect(activeOption()).toBe('Cherry');
    await userEvent.type(input(), '{Enter}');

    expect(onSelectionChange.mock.calls).toEqual([[['Cherry']], [[]]]);
  });

  it.each([
    ['at once', async () => {}],
    [
      'after focus leaves and returns',
      async () => {
        await userEvent.tab();
        expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
        await userEvent.tab({ shift: true });
      },
    ],
  ])('names the option a pointer focused, %s', async (_when, leave) => {
    const onSelectionChange = vi.fn();

    renderWithRoot(list({ ...options, focusOnHover: true, onSelectionChange }));
    await userEvent.click(input());
    await userEvent.hover(option('Cherry'));
    await leave();
    expect(input()).toHaveFocus();
    expect(activeOption()).toBe('Cherry');
    await userEvent.keyboard('{Enter}');

    expect(onSelectionChange.mock.calls).toEqual([['Cherry']]);
  });
});

describe('FilterListBox active option', () => {
  it('keeps focus where the arrow keys left it when the caller selects by number', async () => {
    const getList = (children: ReactNode) =>
      list({ children: children as any, selectedKey: 2 });
    const numbers = () =>
      ['1', '2', '3'].map((name) => renderOption({ name })) as ReactNode;
    const { rerender } = renderWithRoot(getList(numbers()));

    expect(activeOption()).toBe('2');
    await userEvent.type(input(), '{ArrowDown}');
    rerender(getList(numbers()));

    expect(activeOption()).toBe('3');
  });

  it('focuses the first option, not one keyed "null", with nothing selected', () => {
    renderWithRoot(
      list({
        children: ['Apple', 'null', 'undefined'].map((name) =>
          renderOption({ name }),
        ) as any,
        selectedKey: null,
      }),
    );

    expect(activeOption()).toBe('Apple');
  });

  it('never focuses a section whose key is the typed text', async () => {
    renderWithRoot(
      list({
        allowsCustomValue: true,
        filter: false,
        children: (
          <FilterListBox.Section key="fruit" title="Fruit">
            {NAMES.map((name) => renderOption({ name }))}
          </FilterListBox.Section>
        ) as any,
      }),
    );
    await userEvent.type(input(), 'fruit');

    expect(activeOption()).toBe('Apple');
  });

  it('focuses the option in a section that the typed text names', async () => {
    renderWithRoot(
      list({
        allowsCustomValue: true,
        children: (
          <FilterListBox.Section key="branches" title="Branches">
            {['main-2', 'main'].map((name) => renderOption({ name }))}
          </FilterListBox.Section>
        ) as any,
      }),
    );
    await userEvent.type(input(), 'main');

    expect(screen.getAllByRole('option')).toHaveLength(2);
    expect(activeOption()).toBe('main');
  });

  it('focuses the first match to arrive in a section that was empty', async () => {
    const getList = (names: string[]) =>
      list({
        allowsCustomValue: true,
        filter: false,
        children: (
          <FilterListBox.Section key="fruit" title="Fruit">
            {names.map((name) => renderOption({ name }))}
          </FilterListBox.Section>
        ) as any,
      });
    const { rerender } = renderWithRoot(getList([]));

    await userEvent.type(input(), 'kiwi');
    expect(activeOption()).toBe('kiwi');
    rerender(getList(['Kiwi, gold', 'Kiwi, green']));

    expect(activeOption()).toBe('Kiwi, gold');
  });

  it('scrolls to no option as focus enters and leaves the field', async () => {
    renderWithRoot(list(asItems(NAMES)));
    await userEvent.type(input(), '{ArrowDown}');

    // Every option reads as out of view, so any scroll to one shows.
    const scrollIntoView = vi.fn();
    const rect = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({ top: 500, height: 32 } as DOMRect);
    const original = Element.prototype.scrollIntoView;

    Element.prototype.scrollIntoView = scrollIntoView;
    await userEvent.tab();
    await userEvent.tab({ shift: true });
    Element.prototype.scrollIntoView = original;
    rect.mockRestore();

    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
