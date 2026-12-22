import { fireEvent } from '@testing-library/react';
import { useState } from 'react';

import {
  act,
  renderWithForm,
  renderWithRoot,
  screen,
  userEvent,
  wait,
  waitFor,
  within,
} from '../../test';
import { getTreeRowId } from '../Tree/row-id';

import { FilterPicker } from './FilterPicker';

import type { CubeTreeNodeData } from '../Tree/types';

vi.mock('../../hooks/use-warn');

const GROUPS: CubeTreeNodeData[] = [
  {
    key: 'engineering',
    title: 'Engineering',
    children: [
      { key: 'engineering:ada', title: 'Ada Lovelace' },
      { key: 'engineering:alan', title: 'Alan Turing' },
      { key: 'engineering:grace', title: 'Grace Hopper' },
    ],
  },
  {
    key: 'design',
    title: 'Design',
    children: [
      { key: 'design:dieter', title: 'Dieter Rams' },
      { key: 'design:susan', title: 'Susan Kare' },
    ],
  },
  {
    key: 'support',
    title: 'Support',
    children: [
      { key: 'support:ada', title: 'Ada Lovelace' },
      { key: 'support:linus', title: 'Linus Torvalds' },
    ],
  },
  { key: 'contractors', title: 'Contractors', isLeaf: true },
];

const ENGINEERING = [
  'engineering',
  'engineering:ada',
  'engineering:alan',
  'engineering:grace',
];

const row = (key: string) =>
  document.querySelector<HTMLElement>(`[data-qa-key="${key}"]`);

// The row's checkbox reports the state to assistive tech; the row mirrors it
// in mods, which jsdom reads without the checkbox's `indeterminate` property.
const checkState = (key: string) => {
  const el = row(key);
  if (!el) return undefined;
  if (el.hasAttribute('data-indeterminate')) return 'mixed';
  return el.hasAttribute('data-checked') ? 'true' : 'false';
};

const search = () =>
  document.querySelector<HTMLInputElement>('[data-qa="FilterTreeSearch"]')!;

describe('<FilterPicker treeData />', () => {
  const user = userEvent.setup({ delay: null });

  it('checks by its checkboxes in a read-only Form it opts out of', async () => {
    const { getByRole, formInstance } = renderWithForm(
      <FilterPicker
        isReadOnly={false}
        name="people"
        label="People"
        treeData={GROUPS}
        selectionMode="multiple"
      />,
      { formProps: { isReadOnly: true } },
    );

    await user.click(getByRole('button', { name: /People/ }));

    const checkbox = within(row('contractors')!).getByRole('checkbox');

    expect(checkbox).not.toHaveAttribute('aria-readonly');
    await user.click(checkbox);
    expect(formInstance.getValues()).toEqual({ people: ['contractors'] });
  });

  const open = async (getByRole: (role: string, options?: any) => any) => {
    await user.click(getByRole('button', { name: /Groups/ }));
    await waitFor(() => expect(search()).toHaveFocus());
  };

  // A search that leaves only rows that can't expand must not drop their
  // chevron slot: the rows would shift sideways while the user types.
  //
  // 15 s: whichever test of this file runs first pays its cold first render
  // (about 1 s alone, against 0.2–0.35 s for the rest), which went past the
  // 5 s default under the full suite's load. If this test stops being the
  // first, move the timeout to the one that is.
  it('keeps the chevron slot while a search leaves only leaves', async () => {
    const { getByRole } = renderWithRoot(
      <FilterPicker label="Groups" treeData={GROUPS} />,
    );

    await open(getByRole);
    await user.type(search(), 'Contractors');

    await waitFor(() => expect(row('engineering')).toBeNull());
    // The checkbox stays in the prefix, after the chevron slot. With no slot
    // it would move into the icon slot, where a chevron sits.
    expect(
      row('contractors')!.querySelector(
        '[data-element="Icon"] [type="checkbox"]',
      ),
    ).toBeNull();
    expect(
      row('contractors')!.querySelector(
        '[data-element="Prefix"] [type="checkbox"]',
      ),
    ).toBeInTheDocument();
  }, 15_000);

  it('leaves the search unfocused when a touch opens the popover', async () => {
    const { getByRole } = renderWithRoot(
      <FilterPicker label="Groups" treeData={GROUPS} />,
    );

    await user.pointer([
      { keys: '[TouchA]', target: getByRole('button', { name: /Groups/ }) },
    ]);
    await waitFor(() => expect(search()).toBeInTheDocument());
    // The popover Dialog moves focus in a timer after it mounts, and its open
    // transition ends after that.
    await waitFor(() =>
      expect(
        screen
          .getByTestId('FilterPickerOverlay')
          .closest('[data-qa="Popover"]'),
      ).toHaveAttribute('data-entered'),
    );

    expect(search()).not.toHaveFocus();
  });

  it('checks the subtree of a parent key and half-checks a partly checked parent', async () => {
    const { getByRole } = renderWithRoot(
      <FilterPicker
        label="Groups"
        treeData={GROUPS}
        defaultSelectedKeys={['design', 'engineering:ada']}
        defaultExpandedKeys={['engineering', 'design']}
      />,
    );

    await open(getByRole);

    expect(checkState('design')).toBe('true');
    expect(checkState('design:dieter')).toBe('true');
    expect(checkState('design:susan')).toBe('true');
    expect(checkState('engineering')).toBe('mixed');
    expect(checkState('engineering:ada')).toBe('true');
    expect(checkState('engineering:alan')).toBe('false');
  });

  it('checks a parent with its children and reports every fully checked key in tree order', async () => {
    const onSelectionChange = vi.fn();
    const { getByRole } = renderWithRoot(
      <FilterPicker
        label="Groups"
        treeData={GROUPS}
        onSelectionChange={onSelectionChange}
      />,
    );

    await open(getByRole);
    await user.click(within(row('engineering')!).getByRole('checkbox'));

    expect(onSelectionChange).toHaveBeenLastCalledWith(ENGINEERING);
    expect(checkState('engineering')).toBe('true');
    // A checkbox click hands focus back to the search.
    await waitFor(() => expect(search()).toHaveFocus());
  });

  it('toggles a row when it is pressed and keeps the popover open', async () => {
    const onSelectionChange = vi.fn();
    const { getByRole } = renderWithRoot(
      <FilterPicker
        label="Groups"
        treeData={GROUPS}
        defaultExpandedKeys={['design']}
        onSelectionChange={onSelectionChange}
      />,
    );

    await open(getByRole);
    await user.click(within(row('design:susan')!).getByText('Susan Kare'));

    expect(onSelectionChange).toHaveBeenLastCalledWith(['design:susan']);
    expect(checkState('design')).toBe('mixed');
    // A closed popover keeps its rows through its exit, so read the trigger.
    await act(() => wait(50));
    expect(getByRole('button', { name: /Groups/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('keeps the ancestors of a match with only the matching branch, expanded', async () => {
    const { getByRole } = renderWithRoot(
      <FilterPicker label="Groups" treeData={GROUPS} />,
    );

    await open(getByRole);
    await user.keyboard('ada');

    await waitFor(() => expect(row('support:ada')).toBeInTheDocument());
    expect(row('engineering:ada')).toBeInTheDocument();
    expect(row('engineering:alan')).toBeNull();
    expect(row('support:linus')).toBeNull();
    expect(row('design')).toBeNull();
    expect(row('engineering')).toHaveAttribute('aria-expanded', 'true');

    // A parent that matches by name keeps its whole subtree.
    await user.clear(search());
    await user.keyboard('design');
    await waitFor(() => expect(row('engineering')).toBeNull());
    expect(row('design')).toHaveAttribute('aria-expanded', 'false');
  });

  it('passes the node to a filter, which can match on its key', async () => {
    // Matches a member by its group in the key, and no parent on its own.
    const filter = vi.fn(
      (_textValue: string, inputValue: string, node?: CubeTreeNodeData) =>
        !!node && !node.children && node.key.startsWith(`${inputValue}:`),
    );
    const { getByRole } = renderWithRoot(
      <FilterPicker label="Groups" treeData={GROUPS} filter={filter} />,
    );

    await open(getByRole);
    await user.keyboard('design');

    await waitFor(() => expect(row('design:dieter')).toBeInTheDocument());
    expect(row('design:susan')).toBeInTheDocument();
    expect(row('engineering')).toBeNull();
    // Kept as the ancestor of its matches, so opened.
    expect(row('design')).toHaveAttribute('aria-expanded', 'true');
    expect(filter).toHaveBeenCalledWith(
      'Dieter Rams',
      'design',
      expect.objectContaining({ key: 'design:dieter' }),
    );

    // The title alone no longer finds the row.
    await user.clear(search());
    await user.keyboard('Dieter');
    await waitFor(() => expect(row('design:dieter')).toBeNull());
  });

  it('keeps the nodes a search hides checked when a visible one is unchecked', async () => {
    const onSelectionChange = vi.fn();
    const { getByRole } = renderWithRoot(
      <FilterPicker
        label="Groups"
        treeData={GROUPS}
        defaultSelectedKeys={['engineering']}
        onSelectionChange={onSelectionChange}
      />,
    );

    await open(getByRole);
    await user.keyboard('ada');
    await waitFor(() => expect(row('engineering:ada')).toBeInTheDocument());

    await user.click(within(row('engineering:ada')!).getByRole('checkbox'));

    expect(onSelectionChange).toHaveBeenLastCalledWith([
      'engineering:alan',
      'engineering:grace',
    ]);
    expect(checkState('engineering')).toBe('mixed');
  });

  it('brings back the expansion it had once the search clears', async () => {
    const { getByRole } = renderWithRoot(
      <FilterPicker
        label="Groups"
        treeData={GROUPS}
        defaultExpandedKeys={['design']}
      />,
    );

    await open(getByRole);
    await user.keyboard('ada');
    await waitFor(() =>
      expect(row('support')).toHaveAttribute('aria-expanded', 'true'),
    );

    await user.keyboard('{Escape}');

    await waitFor(() => expect(search()).toHaveValue(''));
    expect(row('design')).toHaveAttribute('aria-expanded', 'true');
    expect(row('support')).toHaveAttribute('aria-expanded', 'false');
    expect(row('engineering')).toHaveAttribute('aria-expanded', 'false');
  });

  it('starts the search expansion over when a controlled query comes back', async () => {
    const picker = (searchValue: string) => (
      <FilterPicker
        label="Groups"
        treeData={GROUPS}
        searchValue={searchValue}
        onSearchChange={() => {}}
      />
    );
    const { getByRole, rerender } = renderWithRoot(picker('ada'));

    await open(getByRole);
    expect(row('engineering')).toHaveAttribute('aria-expanded', 'true');

    // Caret to the start of the text, then Left collapses the active row.
    await user.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}');
    expect(row('engineering')).toHaveAttribute('aria-expanded', 'false');

    rerender(picker(''));
    rerender(picker('ada'));
    expect(row('engineering')).toHaveAttribute('aria-expanded', 'true');
  });

  it('moves the active row with the arrow keys and toggles it with Space', async () => {
    const onSelectionChange = vi.fn();
    const { getByRole } = renderWithRoot(
      <FilterPicker
        label="Groups"
        treeData={GROUPS}
        onSelectionChange={onSelectionChange}
      />,
    );

    await open(getByRole);

    const activeRow = () =>
      document.getElementById(
        search().getAttribute('aria-activedescendant') ?? '',
      );

    // The input points at a real row: the id scheme matches React Aria's.
    expect(activeRow()).toBe(row('engineering'));
    expect(search().getAttribute('aria-activedescendant')).toBe(
      getTreeRowId(search().getAttribute('aria-controls')!, 'engineering'),
    );

    await user.keyboard('{ArrowDown}');
    expect(activeRow()).toBe(row('design'));

    await user.keyboard(' ');
    expect(onSelectionChange).toHaveBeenLastCalledWith([
      'design',
      'design:dieter',
      'design:susan',
    ]);
    expect(search()).toHaveFocus();
  });

  it('expands with ArrowRight and collapses with ArrowLeft only at the edges of the text', async () => {
    const { getByRole } = renderWithRoot(
      <FilterPicker label="Groups" treeData={GROUPS} />,
    );

    await open(getByRole);

    await user.keyboard('{ArrowRight}');
    expect(row('engineering')).toHaveAttribute('aria-expanded', 'true');

    // Expanded, Right steps into the first child; Left goes back up.
    await user.keyboard('{ArrowRight}');
    expect(search().getAttribute('aria-activedescendant')).toBe(
      row('engineering:ada')!.id,
    );
    await user.keyboard('{ArrowLeft}');
    expect(search().getAttribute('aria-activedescendant')).toBe(
      row('engineering')!.id,
    );
    await user.keyboard('{ArrowLeft}');
    expect(row('engineering')).toHaveAttribute('aria-expanded', 'false');

    // With the caret inside the text, the arrows move the caret.
    await user.keyboard('en{ArrowLeft}');
    expect(search().selectionStart).toBe(1);
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(search().selectionStart).toBe(0);
  });

  it('toggles the active row on Enter and closes the popover', async () => {
    const onSelectionChange = vi.fn();
    const { getByRole } = renderWithRoot(
      <FilterPicker
        label="Groups"
        treeData={GROUPS}
        onSelectionChange={onSelectionChange}
      />,
    );

    await open(getByRole);
    await user.keyboard('contr{Enter}');

    expect(onSelectionChange).toHaveBeenLastCalledWith(['contractors']);
    await waitFor(() => expect(search()).toBeNull());
  });

  it.each([
    ['isComposing', { isComposing: true }],
    ['keyCode 229', { keyCode: 229 }],
  ])(
    'leaves the keys during IME composition to the IME (%s)',
    async (_, init) => {
      const onSelectionChange = vi.fn();
      const { getByRole } = renderWithRoot(
        <FilterPicker
          label="Groups"
          treeData={GROUPS}
          onSelectionChange={onSelectionChange}
        />,
      );

      await open(getByRole);

      const active = () => search().getAttribute('aria-activedescendant');
      const compose = (key: string) =>
        fireEvent.keyDown(search(), { key, ...init });

      // Each key is checked on its own, from a state where it would act.
      // Marked text that matches a row in two groups: Enter would check the
      // active row, the first group, and close the popover.
      await user.keyboard('ada');
      const first = active();
      expect(first).toBe(row('engineering')!.id);

      compose('Enter');
      expect(onSelectionChange).not.toHaveBeenCalled();
      expect(search()).toBeInTheDocument();

      for (const key of ['ArrowDown', 'End', 'PageDown']) {
        compose(key);
        expect(active(), key).toBe(first);
      }

      // A plain End activates the last row, which these would move up from.
      fireEvent.keyDown(search(), { key: 'End' });
      expect(active()).toBe(row('support:ada')!.id);

      for (const key of ['ArrowUp', 'Home', 'PageUp']) {
        compose(key);
        expect(active(), key).toBe(row('support:ada')!.id);
      }

      // A plain Home activates an open group: at the end of the text,
      // ArrowRight would step into it, and at the start ArrowLeft would close
      // it.
      fireEvent.keyDown(search(), { key: 'Home' });
      expect(active()).toBe(row('engineering')!.id);

      compose('ArrowRight');
      expect(active()).toBe(row('engineering')!.id);

      search().setSelectionRange(0, 0);
      compose('ArrowLeft');
      expect(row('engineering')).toHaveAttribute('aria-expanded', 'true');

      // Escape would clear the search.
      compose('Escape');
      expect(search()).toHaveValue('ada');
    },
  );

  it('summarises the topmost checked nodes and clears them', async () => {
    const onSelectionChange = vi.fn();
    const { getByRole, getByLabelText } = renderWithRoot(
      <FilterPicker
        isClearable
        label="Groups"
        placeholder="Pick groups"
        treeData={GROUPS}
        defaultSelectedKeys={['design', 'engineering:ada']}
        onSelectionChange={onSelectionChange}
      />,
    );

    const trigger = getByRole('button', { name: /Groups/ });
    expect(trigger).toHaveTextContent('Ada Lovelace, Design');

    await user.click(getByLabelText('Clear value'));

    expect(onSelectionChange).toHaveBeenLastCalledWith([]);
    expect(trigger).toHaveTextContent('Pick groups');
  });

  it('follows controlled expandedKeys and reports changes outside a search', async () => {
    const onExpand = vi.fn();

    function Controlled() {
      const [expandedKeys, setExpandedKeys] = useState<string[]>([]);

      return (
        <FilterPicker
          label="Groups"
          treeData={GROUPS}
          expandedKeys={expandedKeys}
          onExpand={(keys) => {
            onExpand(keys);
            setExpandedKeys(keys);
          }}
        />
      );
    }

    const { getByRole } = renderWithRoot(<Controlled />);

    await open(getByRole);
    await user.keyboard('{ArrowRight}');

    expect(onExpand).toHaveBeenLastCalledWith(['engineering']);
    expect(row('engineering')).toHaveAttribute('aria-expanded', 'true');

    // A search expands on its own and reports nothing.
    await user.keyboard('linus');
    await waitFor(() =>
      expect(row('support')).toHaveAttribute('aria-expanded', 'true'),
    );
    expect(onExpand).toHaveBeenCalledTimes(1);
  });

  it('passes every checked key, in tree order, to renderSummary', () => {
    const renderSummary = vi.fn(() => 'summary');
    renderWithRoot(
      <FilterPicker
        label="Groups"
        treeData={GROUPS}
        defaultSelectedKeys={['design', 'engineering:ada']}
        renderSummary={renderSummary}
      />,
    );

    expect(renderSummary).toHaveBeenLastCalledWith(
      expect.objectContaining({
        selectedLabels: ['Ada Lovelace', 'Design'],
        selectedKeys: [
          'engineering:ada',
          'design',
          'design:dieter',
          'design:susan',
        ],
      }),
    );
  });

  it('follows controlled selectedKeys holding a parent key', async () => {
    function Controlled() {
      const [keys, setKeys] = useState<string[]>(['design']);

      return (
        <FilterPicker
          label="Groups"
          treeData={GROUPS}
          selectedKeys={keys}
          defaultExpandedKeys={['design']}
          onSelectionChange={(next) => setKeys(next as string[])}
        />
      );
    }

    const { getByRole } = renderWithRoot(<Controlled />);

    await open(getByRole);
    expect(checkState('design:susan')).toBe('true');

    await user.click(within(row('design:susan')!).getByRole('checkbox'));

    expect(checkState('design')).toBe('mixed');
    expect(checkState('design:dieter')).toBe('true');
    expect(checkState('design:susan')).toBe('false');
    expect(getByRole('button', { name: /Groups/ })).toHaveTextContent(
      'Dieter Rams',
    );
  });

  it('lets Tab move on from the search to the footer', async () => {
    const { getByRole } = renderWithRoot(
      <FilterPicker
        label="Groups"
        treeData={GROUPS}
        defaultExpandedKeys={['engineering']}
        footer={<button type="button">Apply</button>}
      />,
    );

    await open(getByRole);
    await user.tab();

    expect(getByRole('button', { name: 'Apply' })).toHaveFocus();
  });

  it('keeps the active row when Space unchecks it', async () => {
    const onSelectionChange = vi.fn();
    const { getByRole } = renderWithRoot(
      <FilterPicker
        label="Groups"
        treeData={GROUPS}
        defaultSelectedKeys={['design']}
        onSelectionChange={onSelectionChange}
      />,
    );

    await open(getByRole);
    expect(search().getAttribute('aria-activedescendant')).toBe(
      row('design')!.id,
    );

    await user.keyboard(' ');
    expect(onSelectionChange).toHaveBeenLastCalledWith([]);
    expect(search().getAttribute('aria-activedescendant')).toBe(
      row('design')!.id,
    );

    await user.keyboard(' ');
    expect(onSelectionChange).toHaveBeenLastCalledWith([
      'design',
      'design:dieter',
      'design:susan',
    ]);
  });

  it('keeps a parent whose checkbox is disabled, and leaves Enter on it a no-op', async () => {
    const onSelectionChange = vi.fn();
    const data: CubeTreeNodeData[] = [
      {
        key: 'locked',
        title: 'Locked',
        isCheckboxDisabled: true,
        children: [
          { key: 'locked:a', title: 'Member A' },
          { key: 'locked:b', title: 'Member B' },
        ],
      },
      { key: 'contractors', title: 'Contractors', isLeaf: true },
    ];
    const { getByRole } = renderWithRoot(
      <FilterPicker
        label="Groups"
        treeData={data}
        defaultSelectedKeys={['locked']}
        onSelectionChange={onSelectionChange}
      />,
    );

    expect(getByRole('button', { name: /Groups/ })).toHaveTextContent('Locked');

    await open(getByRole);
    expect(checkState('locked')).toBe('true');

    await user.keyboard('{Enter}');
    expect(onSelectionChange).not.toHaveBeenCalled();
    expect(search()).toBeInTheDocument();

    await user.click(within(row('contractors')!).getByRole('checkbox'));
    expect(onSelectionChange).toHaveBeenLastCalledWith([
      'locked',
      'locked:a',
      'locked:b',
      'contractors',
    ]);
  });

  it('keeps a grandparent key whose subtree passes through a locked parent', async () => {
    const onSelectionChange = vi.fn();
    const data: CubeTreeNodeData[] = [
      {
        key: 'org',
        title: 'Organisation',
        children: [
          {
            key: 'locked',
            title: 'Locked',
            isCheckboxDisabled: true,
            children: [
              { key: 'locked:a', title: 'Member A' },
              { key: 'locked:b', title: 'Member B' },
            ],
          },
          { key: 'org:c', title: 'Member C' },
        ],
      },
      { key: 'contractors', title: 'Contractors', isLeaf: true },
    ];
    const { getByRole } = renderWithRoot(
      <FilterPicker
        label="Groups"
        treeData={data}
        defaultSelectedKeys={['org']}
        defaultExpandedKeys={['org', 'locked']}
        onSelectionChange={onSelectionChange}
      />,
    );

    await open(getByRole);
    expect(checkState('org')).toBe('true');
    expect(checkState('locked:a')).toBe('true');

    await user.click(within(row('contractors')!).getByRole('checkbox'));
    expect(onSelectionChange).toHaveBeenLastCalledWith([
      'org',
      'locked',
      'locked:a',
      'locked:b',
      'org:c',
      'contractors',
    ]);

    await user.click(within(row('org')!).getByRole('checkbox'));
    expect(onSelectionChange).toHaveBeenLastCalledWith(['contractors']);
  });

  it('opens a matching node that has a match below it, every time the query is typed', async () => {
    const data: CubeTreeNodeData[] = [
      {
        key: 'support',
        title: 'Support',
        children: [
          { key: 'support:bot', title: 'Support Bot' },
          { key: 'support:linus', title: 'Linus Torvalds' },
        ],
      },
    ];
    const { getByRole } = renderWithRoot(
      <FilterPicker label="Groups" treeData={data} />,
    );

    await open(getByRole);
    await user.keyboard('support');
    await waitFor(() =>
      expect(row('support')).toHaveAttribute('aria-expanded', 'true'),
    );
    // The match keeps its whole subtree.
    expect(row('support:linus')).toBeInTheDocument();

    // Collapse it, clear, and type the same query again: it opens again.
    await user.click(within(row('support')!).getByLabelText(/Collapse/));
    expect(row('support')).toHaveAttribute('aria-expanded', 'false');
    await user.clear(search());
    await user.keyboard('support');
    await waitFor(() =>
      expect(row('support')).toHaveAttribute('aria-expanded', 'true'),
    );
  });

  it('keeps the expansion it was left with across closing and reopening', async () => {
    const { getByRole } = renderWithRoot(
      <FilterPicker label="Groups" treeData={GROUPS} />,
    );

    await open(getByRole);
    await user.keyboard('{ArrowDown}{ArrowRight}');
    expect(row('design')).toHaveAttribute('aria-expanded', 'true');

    await user.keyboard('{Escape}');
    await waitFor(() => expect(search()).toBeNull());

    await open(getByRole);
    expect(row('design')).toHaveAttribute('aria-expanded', 'true');
  });

  it('points at no tree while a search finds nothing', async () => {
    const { getByRole } = renderWithRoot(
      <FilterPicker label="Groups" treeData={GROUPS} />,
    );

    await open(getByRole);
    expect(search()).toHaveAttribute('aria-controls');

    await user.keyboard('zzz');
    await waitFor(() => expect(search()).not.toHaveAttribute('aria-controls'));
    expect(search()).not.toHaveAttribute('aria-activedescendant');
  });

  it('steps Left to a disabled parent, which the keyboard reaches too', async () => {
    const data: CubeTreeNodeData[] = [
      {
        key: 'org',
        title: 'Org',
        children: [
          {
            key: 'team',
            title: 'Team',
            isDisabled: true,
            children: [{ key: 'team:ada', title: 'Ada Lovelace' }],
          },
        ],
      },
    ];
    const { getByRole } = renderWithRoot(
      <FilterPicker
        label="Groups"
        treeData={data}
        defaultExpandedKeys={['org', 'team']}
      />,
    );

    await open(getByRole);
    await user.keyboard('{End}{ArrowLeft}');

    expect(search().getAttribute('aria-activedescendant')).toBe(
      row('team')!.id,
    );
  });

  // WAI-ARIA keeps a disabled tree item reachable, so a keyboard or screen
  // reader user hears it and why it is unavailable. It stays inert, and the
  // tree still opens on the first row the user can use.
  it.each([
    ['single', { selectionMode: 'single' as const }],
    ['checkable', {}],
  ])(
    'highlights a disabled row with the arrow keys and never picks or checks it (%s)',
    async (_, props) => {
      const onSelectionChange = vi.fn();
      const data: CubeTreeNodeData[] = [
        { key: 'alpha', title: 'Alpha', isLeaf: true },
        { key: 'beta', title: 'Beta', isLeaf: true, isDisabled: true },
        { key: 'gamma', title: 'Gamma', isLeaf: true },
      ];
      const { getByRole } = renderWithRoot(
        <FilterPicker
          label="Groups"
          treeData={data}
          onSelectionChange={onSelectionChange}
          {...props}
        />,
      );
      const active = () => search().getAttribute('aria-activedescendant');

      await open(getByRole);
      expect(active()).toBe(row('alpha')!.id);

      await user.keyboard('{ArrowDown}');
      expect(active()).toBe(row('beta')!.id);
      expect(row('beta')).toHaveAttribute('aria-disabled', 'true');

      await user.keyboard('{Enter}');
      expect(onSelectionChange).not.toHaveBeenCalled();
      expect(search()).toHaveFocus();

      await user.keyboard('{ArrowDown}');
      expect(active()).toBe(row('gamma')!.id);
      await user.keyboard('{ArrowUp}');
      expect(active()).toBe(row('beta')!.id);
    },
  );

  // The tree's own highlight is never a disabled row, not even one that holds
  // the value or is the only match of a search.
  describe('highlight on its own', () => {
    const data: CubeTreeNodeData[] = [
      { key: 'alpha', title: 'Alpha', isLeaf: true },
      { key: 'beta', title: 'Beta', isLeaf: true, isDisabled: true },
      { key: 'gamma', title: 'Gamma', isLeaf: true },
    ];
    const active = () => search().getAttribute('aria-activedescendant');

    it.each([
      [
        'a disabled selected row',
        { selectionMode: 'single' as const, defaultSelectedKey: 'beta' },
        'alpha',
      ],
      [
        'a disabled checked row',
        { defaultSelectedKeys: ['beta', 'gamma'] },
        'gamma',
      ],
    ])('opens past %s', async (_, props, expected) => {
      const { getByRole } = renderWithRoot(
        <FilterPicker label="Groups" treeData={data} {...props} />,
      );

      await open(getByRole);
      expect(active()).toBe(row(expected)!.id);
    });

    it('highlights nothing when a search matches only a disabled row', async () => {
      const { getByRole } = renderWithRoot(
        <FilterPicker label="Groups" selectionMode="single" treeData={data} />,
      );

      await open(getByRole);
      await user.type(search(), 'bet');
      expect(row('beta')).toBeInTheDocument();
      expect(active()).toBeFalsy();
    });
  });

  it('holds its value as a form field', async () => {
    const { getByRole, formInstance } = renderWithForm(
      <FilterPicker name="groups" label="Groups" treeData={GROUPS} />,
      { formProps: { defaultValues: { groups: ['support'] } } },
    );

    expect(getByRole('button', { name: /Groups/ })).toHaveTextContent(
      'Support',
    );

    await open(getByRole);
    await user.click(within(row('contractors')!).getByRole('checkbox'));

    expect(formInstance.getValue('groups')).toEqual([
      'support',
      'support:ada',
      'support:linus',
      'contractors',
    ]);
  });
});

describe('<FilterPicker treeData selectionMode="single" />', () => {
  const user = userEvent.setup({ delay: null });

  const trigger = (getByRole: (role: string, options?: any) => any) =>
    getByRole('button', { name: /Person/ });

  const open = async (getByRole: (role: string, options?: any) => any) => {
    await user.click(trigger(getByRole));
    await waitFor(() => expect(search()).toHaveFocus());
  };

  it('opens a parent on a press, and picks a leaf on a press and closes', async () => {
    const onSelectionChange = vi.fn();
    const { getByRole } = renderWithRoot(
      <FilterPicker
        label="Person"
        treeData={GROUPS}
        selectionMode="single"
        onSelectionChange={onSelectionChange}
      />,
    );

    await open(getByRole);
    expect(document.querySelector('[role="checkbox"]')).toBeNull();

    await user.click(within(row('design')!).getByText('Design'));
    expect(row('design:susan')).toBeInTheDocument();
    expect(onSelectionChange).not.toHaveBeenCalled();

    await user.click(within(row('design:susan')!).getByText('Susan Kare'));

    expect(onSelectionChange).toHaveBeenLastCalledWith('design:susan');
    await waitFor(() => expect(search()).toBeNull());
    expect(trigger(getByRole)).toHaveTextContent('Susan Kare');
  });

  // The tree has no read-only state of its own, and stays pressable while the
  // popover plays its exit.
  it('picks nothing from the tree of a picker that turned read-only', async () => {
    const onSelectionChange = vi.fn();
    const picker = (isReadOnly: boolean) => (
      <FilterPicker
        label="Person"
        treeData={GROUPS}
        selectionMode="single"
        defaultSelectedKey="support:linus"
        defaultExpandedKeys={['design']}
        isReadOnly={isReadOnly}
        onSelectionChange={onSelectionChange}
      />
    );
    const { getByRole, rerender } = renderWithRoot(picker(false));

    await open(getByRole);

    const leaf = within(row('design:susan')!).getByText('Susan Kare');

    rerender(picker(true));
    expect(leaf).toBeInTheDocument();
    await user.click(leaf);

    expect(onSelectionChange).not.toHaveBeenCalled();
    expect(trigger(getByRole)).toHaveTextContent('Linus Torvalds');
  });

  it('opens on the picked leaf, marked selected and active', async () => {
    const { getByRole } = renderWithRoot(
      <FilterPicker
        label="Person"
        treeData={GROUPS}
        selectionMode="single"
        defaultSelectedKey="support:linus"
      />,
    );

    expect(trigger(getByRole)).toHaveTextContent('Linus Torvalds');

    await open(getByRole);

    expect(row('support:linus')).toHaveAttribute('aria-selected', 'true');
    expect(row('support:ada')).toHaveAttribute('aria-selected', 'false');
    // A parent can't be picked, so it doesn't say it isn't.
    expect(row('support')).not.toHaveAttribute('aria-selected');
    expect(row('engineering')).not.toBeNull();
    expect(row('engineering:ada')).toBeNull();
    expect(search().getAttribute('aria-activedescendant')).toBe(
      row('support:linus')!.id,
    );
  });

  it('reports the ancestors it opens to a controlled expansion', async () => {
    const onExpand = vi.fn();
    const { getByRole } = renderWithRoot(
      <FilterPicker
        label="Person"
        treeData={GROUPS}
        selectionMode="single"
        selectedKey="design:dieter"
        expandedKeys={['engineering']}
        onExpand={onExpand}
      />,
    );

    await open(getByRole);

    expect(onExpand).toHaveBeenLastCalledWith(['engineering', 'design']);
  });

  it('opens a parent with Enter and picks a leaf with Enter', async () => {
    const onSelectionChange = vi.fn();
    const { getByRole } = renderWithRoot(
      <FilterPicker
        label="Person"
        treeData={GROUPS}
        selectionMode="single"
        onSelectionChange={onSelectionChange}
      />,
    );

    await open(getByRole);
    // The first row, Engineering, is active.
    await user.keyboard('{Enter}');
    expect(row('engineering:ada')).toBeInTheDocument();
    expect(onSelectionChange).not.toHaveBeenCalled();

    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');

    expect(onSelectionChange).toHaveBeenLastCalledWith('engineering:alan');
    await waitFor(() => expect(search()).toBeNull());
  });

  it('opens an empty folder on a press rather than picking it', async () => {
    const onSelectionChange = vi.fn();
    const onExpand = vi.fn();
    const { getByRole } = renderWithRoot(
      <FilterPicker
        label="Person"
        treeData={[
          { key: 'alumni', title: 'Alumni', children: [] },
          { key: 'interns', title: 'Interns', isLeaf: false },
        ]}
        selectionMode="single"
        onSelectionChange={onSelectionChange}
        onExpand={onExpand}
      />,
    );

    await open(getByRole);
    await user.click(within(row('alumni')!).getByText('Alumni'));
    await user.click(within(row('interns')!).getByText('Interns'));

    expect(onExpand).toHaveBeenLastCalledWith(['alumni', 'interns']);
    expect(onSelectionChange).not.toHaveBeenCalled();
    expect(search()).toBeInTheDocument();
  });

  it('picks the active leaf with Space while the search is empty', async () => {
    const onSelectionChange = vi.fn();
    const { getByRole } = renderWithRoot(
      <FilterPicker
        label="Person"
        treeData={GROUPS}
        selectionMode="single"
        onSelectionChange={onSelectionChange}
      />,
    );

    await open(getByRole);
    await user.keyboard('{End} ');

    expect(onSelectionChange).toHaveBeenLastCalledWith('contractors');
  });

  it('gives renderSummary the picked leaf', () => {
    const renderSummary = vi.fn(() => 'Summary');
    renderWithRoot(
      <FilterPicker
        label="Person"
        treeData={GROUPS}
        selectionMode="single"
        defaultSelectedKey="design:susan"
        renderSummary={renderSummary}
      />,
    );

    expect(renderSummary).toHaveBeenLastCalledWith(
      expect.objectContaining({
        selectedLabel: 'Susan Kare',
        selectedKey: 'design:susan',
        selectionMode: 'single',
      }),
    );
  });

  it('leaves the search unfocused when a touch opens a folder', async () => {
    const { getByRole } = renderWithRoot(
      <FilterPicker label="Person" treeData={GROUPS} selectionMode="single" />,
    );

    await user.pointer([{ keys: '[TouchA]', target: trigger(getByRole) }]);
    await waitFor(() => expect(search()).toBeInTheDocument());
    await user.pointer([
      {
        keys: '[TouchA]',
        target: within(row('design')!).getByText('Design'),
      },
    ]);
    // The refocus would land in a timer.
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(row('design:susan')).toBeInTheDocument();
    expect(search()).not.toHaveFocus();
  });

  it('hands focus back to the search after a mouse press that started elsewhere', async () => {
    const { getByRole } = renderWithRoot(
      <FilterPicker
        label="Person"
        treeData={GROUPS}
        selectionMode="single"
        header={<span>Header text</span>}
      />,
    );

    await open(getByRole);
    // A click on the popover's own text takes focus from the search first.
    await user.click(document.querySelector('[data-qa="FilterTreeWrapper"]')!);
    await user.click(within(row('design')!).getByText('Design'));

    await waitFor(() => expect(search()).toHaveFocus());
  });

  it('sets the Item props of each row from treeItemProps', async () => {
    const { getByRole } = renderWithRoot(
      <FilterPicker
        label="Person"
        treeData={GROUPS}
        selectionMode="single"
        defaultExpandedKeys={['design']}
        treeItemProps={(node, { isLeaf }) => ({
          suffix: (
            <span data-qa={`Mark-${node.key}`}>
              {isLeaf ? 'leaf' : 'folder'}
            </span>
          ),
        })}
      />,
    );

    await open(getByRole);

    expect(within(row('design')!).getByTestId('Mark-design')).toHaveTextContent(
      'folder',
    );
    expect(
      within(row('design:susan')!).getByTestId('Mark-design:susan'),
    ).toHaveTextContent('leaf');
  });

  it('picks the first matching leaf with Enter, not the folder above it', async () => {
    const onSelectionChange = vi.fn();
    const { getByRole } = renderWithRoot(
      <FilterPicker
        label="Person"
        treeData={GROUPS}
        selectionMode="single"
        onSelectionChange={onSelectionChange}
      />,
    );

    await open(getByRole);
    await user.keyboard('grace');
    await waitFor(() => expect(row('engineering:grace')).toBeInTheDocument());
    await user.keyboard('{Enter}');

    expect(onSelectionChange).toHaveBeenLastCalledWith('engineering:grace');
  });

  it('picks a match of a search', async () => {
    const onSelectionChange = vi.fn();
    const { getByRole } = renderWithRoot(
      <FilterPicker
        label="Person"
        treeData={GROUPS}
        selectionMode="single"
        onSelectionChange={onSelectionChange}
      />,
    );

    await open(getByRole);
    await user.keyboard('grace');
    await user.click(
      within(row('engineering:grace')!).getByText('Grace Hopper'),
    );

    expect(onSelectionChange).toHaveBeenLastCalledWith('engineering:grace');
  });

  it('clears the pick on a second press, as the list does', async () => {
    const onSelectionChange = vi.fn();
    const { getByRole } = renderWithRoot(
      <FilterPicker
        label="Person"
        treeData={GROUPS}
        selectionMode="single"
        defaultSelectedKey="contractors"
        onSelectionChange={onSelectionChange}
      />,
    );

    await open(getByRole);
    await user.click(within(row('contractors')!).getByText('Contractors'));

    expect(onSelectionChange).toHaveBeenLastCalledWith(null);
  });

  it('keeps the pick on a second press with disallowEmptySelection, and closes', async () => {
    const onSelectionChange = vi.fn();
    const { getByRole } = renderWithRoot(
      <FilterPicker
        disallowEmptySelection
        label="Person"
        treeData={GROUPS}
        selectionMode="single"
        defaultSelectedKey="contractors"
        onSelectionChange={onSelectionChange}
      />,
    );

    await open(getByRole);
    await user.click(within(row('contractors')!).getByText('Contractors'));

    expect(onSelectionChange).not.toHaveBeenCalled();
    await waitFor(() => expect(search()).toBeNull());
    expect(trigger(getByRole)).toHaveTextContent('Contractors');
  });

  it('holds one key as a form field', async () => {
    const { getByRole, formInstance } = renderWithForm(
      <FilterPicker
        name="person"
        label="Person"
        treeData={GROUPS}
        selectionMode="single"
      />,
      { formProps: { defaultValues: { person: 'design:dieter' } } },
    );

    expect(trigger(getByRole)).toHaveTextContent('Dieter Rams');

    await open(getByRole);
    await user.click(within(row('contractors')!).getByText('Contractors'));

    expect(formInstance.getValue('person')).toBe('contractors');
  });
});

// Tree mode draws FilterListBox's search row under the header: a filled
// header gives it the same fill, so the title and the search read as one area.
describe('<FilterPicker treeData /> search under a filled header', () => {
  it('takes the header’s fill', async () => {
    const user = userEvent.setup({ delay: null });
    const { getByRole } = renderWithRoot(
      <FilterPicker
        label="Groups"
        treeData={GROUPS}
        header="Teams"
        headerStyles={{ fill: '#surface-2' }}
      />,
    );

    await user.click(getByRole('button', { name: /Groups/ }));

    const header = await waitFor(() =>
      document.querySelector<HTMLElement>(
        '[data-qa="FilterTreeWrapper"] [data-qa="Header"]',
      ),
    );
    const row = document.querySelector<HTMLElement>(
      '[data-qa="FilterTreeWrapper"] [data-qa="FilterListBoxSearchWrapper"]',
    );

    expect(header).not.toBeNull();
    expect(getComputedStyle(row!).backgroundColor).toBe(
      getComputedStyle(header!).backgroundColor,
    );
  });
});
