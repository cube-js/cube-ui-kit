import {
  getActiveDescendant,
  renderWithRoot,
  screen,
  userEvent,
} from '../../test';

import { FilterListBox } from './FilterListBox';

import type { CubeFilterListBoxProps } from './FilterListBox';

/**
 * The search input's `aria-activedescendant` names the option the list has
 * focused, which Enter picks. Nothing else tells a screen reader which one it
 * is, so the two must agree after a change that brings no new options.
 */
describe('FilterListBox active option', () => {
  const NAMES = ['Apple', 'Banana', 'Cherry', 'Grape'];
  const ITEMS = NAMES.map((name) => ({ name }));
  const OPTIONS = NAMES.map((name) => (
    <FilterListBox.Item key={name}>{name}</FilterListBox.Item>
  ));
  const renderOption = ({ name }: { name: string }) => (
    <FilterListBox.Item key={name}>{name}</FilterListBox.Item>
  );

  const list = (props: Partial<CubeFilterListBoxProps<any>>) => (
    <>
      <FilterListBox aria-label="Fruit" {...(props as any)} />
      <button>After</button>
    </>
  );
  const input = () => screen.getByRole('combobox');
  const activeOption = () => getActiveDescendant(input())?.textContent;

  describe.each([
    ['a render function', { items: ITEMS, children: renderOption }],
    ['elements', { children: OPTIONS }],
  ])('with options as %s', (_name, options) => {
    it('follows the options that loading hides', async () => {
      const props = { ...options, filter: false as const };
      const { rerender } = renderWithRoot(list(props));

      await userEvent.type(input(), 'rr');
      expect(activeOption()).toBe('Apple');
      rerender(list({ ...props, isLoadingItems: true }));

      expect(activeOption()).toBe('Cherry');
    });

    it('names an option once one is enabled', () => {
      const { rerender } = renderWithRoot(
        list({ ...options, disabledKeys: NAMES }),
      );

      expect(activeOption()).toBeUndefined();
      rerender(list({ ...options, disabledKeys: [] }));

      expect(activeOption()).toBe('Apple');
    });

    it('names the option a pointer focused, as focus comes back', async () => {
      const onSelectionChange = vi.fn();

      renderWithRoot(
        list({ ...options, focusOnHover: true, onSelectionChange }),
      );
      await userEvent.click(input());
      await userEvent.hover(screen.getByRole('option', { name: 'Cherry' }));
      await userEvent.tab();
      expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
      await userEvent.tab({ shift: true });

      expect(input()).toHaveFocus();
      expect(activeOption()).toBe('Cherry');
      await userEvent.keyboard('{Enter}');
      expect(onSelectionChange).toHaveBeenCalledWith('Cherry');
    });
  });
});
