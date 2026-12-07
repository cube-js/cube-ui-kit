import { useVirtualizer } from '@tanstack/react-virtual';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';

import { act, fireEvent, renderWithRoot, screen, waitFor } from '../../test';
import { startScreenReader } from '../../test/screen-reader';
import { Menu } from '../Menu';

import { getTreeRowId } from './row-id';
import { Tree } from './Tree';

import type { CubeTreeNodeData, TreeLoadDataNode } from './types';

/**
 * Capture every `scrollToIndex` call across every virtualizer instance.
 *
 * The global setup mock creates a fresh `vi.fn()` per render, so a
 * naive "latest" ref would lose calls when re-renders (e.g. selection
 * changes triggering Tree re-renders) replace the mock between the
 * effect's call and the test's assertion. We share one accumulator
 * across all virtualizer instances instead.
 */
const scrollToIndexCalls: Array<[number, unknown]> = [];
const installVirtualizerSpy = () => {
  scrollToIndexCalls.length = 0;
  (useVirtualizer as unknown as ReturnType<typeof vi.fn>).mockImplementation(
    ({ count = 0, getItemKey }: any) => {
      return {
        getVirtualItems: () =>
          Array.from({ length: count }, (_, index) => ({
            index,
            key: typeof getItemKey === 'function' ? getItemKey(index) : index,
            start: index * 40,
            size: 40,
          })),
        getTotalSize: () => count * 40,
        scrollToIndex: (index: number, options?: unknown) => {
          scrollToIndexCalls.push([index, options]);
        },
        measure: vi.fn(),
        measureElement: vi.fn(),
      };
    },
  );
};

const SAMPLE: CubeTreeNodeData[] = [
  {
    key: 'fruits',
    title: 'Fruits',
    children: [
      { key: 'apple', title: 'Apple' },
      { key: 'banana', title: 'Banana' },
    ],
  },
  {
    key: 'vegetables',
    title: 'Vegetables',
    children: [
      { key: 'carrot', title: 'Carrot' },
      { key: 'potato', title: 'Potato' },
    ],
  },
];

describe('<Tree />', () => {
  it('renders the root nodes and respects defaultExpandedKeys', () => {
    const { getByText, queryByText } = renderWithRoot(
      <Tree treeData={SAMPLE} defaultExpandedKeys={['fruits']} />,
    );

    expect(getByText('Fruits')).toBeInTheDocument();
    expect(getByText('Vegetables')).toBeInTheDocument();
    expect(getByText('Apple')).toBeInTheDocument();
    expect(getByText('Banana')).toBeInTheDocument();
    expect(queryByText('Carrot')).not.toBeInTheDocument();
  });

  it('toggles expansion when clicking the expand button', async () => {
    const onExpand = vi.fn();
    const { getByText, queryByText, getAllByRole } = renderWithRoot(
      <Tree treeData={SAMPLE} onExpand={onExpand} />,
    );

    expect(queryByText('Apple')).not.toBeInTheDocument();

    const rows = getAllByRole('row');
    const fruitsToggle = rows[0].querySelector(
      'button[data-element="Toggle"]',
    ) as HTMLButtonElement;
    await act(async () => await userEvent.click(fruitsToggle));

    expect(getByText('Apple')).toBeInTheDocument();
    expect(onExpand).toHaveBeenCalled();
    const [keys, info] = onExpand.mock.calls[0];
    expect(keys).toContain('fruits');
    expect(info.expanded).toBe(true);
    expect(info.node.key).toBe('fruits');
  });

  it('reports the correct toggled node across multiple uncontrolled toggles', async () => {
    const onExpand = vi.fn();
    const { getAllByRole } = renderWithRoot(
      <Tree
        treeData={SAMPLE}
        defaultExpandedKeys={['fruits']}
        onExpand={onExpand}
      />,
    );

    const rows = getAllByRole('row');
    const fruitsToggle = rows[0].querySelector(
      'button[data-element="Toggle"]',
    ) as HTMLButtonElement;
    const vegetablesToggle = rows[3].querySelector(
      'button[data-element="Toggle"]',
    ) as HTMLButtonElement;

    await act(async () => await userEvent.click(vegetablesToggle));
    let [, info] = onExpand.mock.calls[onExpand.mock.calls.length - 1];
    expect(info.expanded).toBe(true);
    expect(info.node.key).toBe('vegetables');

    await act(async () => await userEvent.click(fruitsToggle));
    [, info] = onExpand.mock.calls[onExpand.mock.calls.length - 1];
    expect(info.expanded).toBe(false);
    expect(info.node.key).toBe('fruits');

    await act(async () => await userEvent.click(vegetablesToggle));
    [, info] = onExpand.mock.calls[onExpand.mock.calls.length - 1];
    expect(info.expanded).toBe(false);
    expect(info.node.key).toBe('vegetables');
  });

  describe('checkable mode', () => {
    it('renders checkboxes when isCheckable is true', () => {
      const { getAllByRole } = renderWithRoot(
        <Tree isCheckable treeData={SAMPLE} defaultExpandedKeys={['fruits']} />,
      );

      // Root + 2 leaves of "fruits" + Vegetables = 4 visible rows
      const checkboxes = getAllByRole('checkbox');
      expect(checkboxes.length).toBeGreaterThanOrEqual(3);
    });

    // A leaf keeps an empty chevron slot only to line up with rows that have
    // a chevron. A tree with none puts the checkbox where a checkable
    // ListBox's sits, so a tree-mode FilterPicker lines up with a list.
    it('keeps no empty chevron slot when no row can expand', () => {
      const { container } = renderWithRoot(
        <Tree
          isCheckable
          treeData={[
            { key: 'a', title: 'Admins' },
            { key: 'b', title: 'Analysts' },
          ]}
        />,
      );

      expect(
        container.querySelector('[data-element="Toggle"]'),
      ).not.toBeInTheDocument();
      expect(
        container.querySelector('[data-element="Prefix"] [type="checkbox"]'),
      ).not.toBeInTheDocument();
      expect(
        container.querySelectorAll('[data-element="Icon"] [type="checkbox"]'),
      ).toHaveLength(2);
    });

    it('keeps the chevron slot on leaves next to a row that can expand', () => {
      const { container } = renderWithRoot(
        <Tree isCheckable treeData={SAMPLE} defaultExpandedKeys={['fruits']} />,
      );
      const leafRow = container.querySelector(
        '[data-qa-key="apple"]',
      ) as HTMLElement;
      const parentRow = container.querySelector(
        '[data-qa-key="fruits"]',
      ) as HTMLElement;

      expect(
        leafRow.querySelector('[data-element="Toggle"]'),
      ).toBeInTheDocument();
      expect(
        parentRow.querySelector('[data-element="Toggle"]'),
      ).toBeInTheDocument();
      expect(
        leafRow.querySelector('[data-element="Prefix"] [type="checkbox"]'),
      ).toBeInTheDocument();
    });

    it('cascades a parent check to all children (uncontrolled)', async () => {
      const onCheck = vi.fn();
      const { getAllByRole } = renderWithRoot(
        <Tree
          isCheckable
          treeData={SAMPLE}
          defaultExpandedKeys={['fruits']}
          onCheck={onCheck}
        />,
      );

      const checkboxes = getAllByRole('checkbox') as HTMLInputElement[];
      // first checkbox should be the "Fruits" parent
      await act(async () => await userEvent.click(checkboxes[0]));

      expect(onCheck).toHaveBeenCalled();
      const [keys] = onCheck.mock.calls[onCheck.mock.calls.length - 1];
      expect(keys).toEqual(
        expect.arrayContaining(['fruits', 'apple', 'banana']),
      );
    });

    it('emits halfChecked when only some children are checked', async () => {
      const onCheck = vi.fn();
      const { getAllByRole } = renderWithRoot(
        <Tree
          isCheckable
          treeData={SAMPLE}
          defaultExpandedKeys={['fruits']}
          onCheck={onCheck}
        />,
      );

      const checkboxes = getAllByRole('checkbox') as HTMLInputElement[];
      // checkboxes order: Fruits, Apple, Banana, Vegetables
      await act(async () => await userEvent.click(checkboxes[1]));

      const lastCall = onCheck.mock.calls[onCheck.mock.calls.length - 1];
      const [, info] = lastCall;
      expect(info.halfCheckedKeys).toContain('fruits');
    });

    it('respects controlled checkedKeys (array form)', async () => {
      function Wrapper() {
        const [keys, setKeys] = useState<string[]>([]);
        return (
          <Tree
            isCheckable
            treeData={SAMPLE}
            defaultExpandedKeys={['fruits']}
            checkedKeys={keys}
            onCheck={(next) => setKeys(next as string[])}
          />
        );
      }

      const { getAllByRole } = renderWithRoot(<Wrapper />);

      const checkboxes = getAllByRole('checkbox') as HTMLInputElement[];
      await act(async () => await userEvent.click(checkboxes[1])); // Apple

      // Apple was the second checkbox
      expect(checkboxes[1]).toBeChecked();
    });

    it('returns object shape from onCheck when checkedKeys is an object', async () => {
      const onCheck = vi.fn();
      const { getAllByRole } = renderWithRoot(
        <Tree
          isCheckable
          treeData={SAMPLE}
          defaultExpandedKeys={['fruits']}
          checkedKeys={{ checked: [], halfChecked: [] }}
          onCheck={onCheck}
        />,
      );

      const checkboxes = getAllByRole('checkbox') as HTMLInputElement[];
      await act(async () => await userEvent.click(checkboxes[1]));

      const [arg] = onCheck.mock.calls[0];
      expect(arg).toHaveProperty('checked');
      expect(arg).toHaveProperty('halfChecked');
    });

    it('checks only the clicked child under a parent the object form lists as checked', async () => {
      const onCheck = vi.fn();
      const { getByRole } = renderWithRoot(
        <Tree
          isCheckable
          treeData={SAMPLE}
          defaultExpandedKeys={['fruits']}
          checkedKeys={{ checked: ['fruits'], halfChecked: [] }}
          onCheck={onCheck}
        />,
      );

      await act(
        async () =>
          await userEvent.click(getByRole('checkbox', { name: 'Apple' })),
      );

      expect(onCheck.mock.calls[0][0]).toEqual({
        checked: ['apple'],
        halfChecked: ['fruits'],
      });
    });

    it('keeps a parent a check completed checked when children load later (uncontrolled)', async () => {
      const { getByRole, rerender } = renderWithRoot(
        <Tree isCheckable treeData={SAMPLE} defaultExpandedKeys={['fruits']} />,
      );

      for (const name of ['Apple', 'Banana']) {
        await act(
          async () => await userEvent.click(getByRole('checkbox', { name })),
        );
      }

      const grown: CubeTreeNodeData[] = [
        {
          ...SAMPLE[0],
          children: [
            ...SAMPLE[0].children!,
            { key: 'cherry', title: 'Cherry' },
          ],
        },
        SAMPLE[1],
      ];
      rerender(
        <Tree isCheckable treeData={grown} defaultExpandedKeys={['fruits']} />,
      );

      expect(getByRole('checkbox', { name: 'Fruits' })).toBeChecked();
      expect(getByRole('checkbox', { name: 'Cherry' })).toBeChecked();
    });

    it('marks the grandparent fully checked when completing a sibling subtree (uncontrolled)', async () => {
      // Three-level tree:
      //   root → [groupA → [a1, a2], groupB → [b1, b2]]
      // Default-checked: a1, a2, b1 (only leaves, like a typical consumer
      // would persist). Toggling b1 → b2 → b1 → b2 (or just toggling b2)
      // should leave `root` fully checked because every leaf is checked.
      const data: CubeTreeNodeData[] = [
        {
          key: 'root',
          title: 'Root',
          children: [
            {
              key: 'groupA',
              title: 'Group A',
              children: [
                { key: 'a1', title: 'A1' },
                { key: 'a2', title: 'A2' },
              ],
            },
            {
              key: 'groupB',
              title: 'Group B',
              children: [
                { key: 'b1', title: 'B1' },
                { key: 'b2', title: 'B2' },
              ],
            },
          ],
        },
      ];

      const onCheck = vi.fn();
      const { getAllByRole } = renderWithRoot(
        <Tree
          isCheckable
          treeData={data}
          defaultExpandedKeys={['root', 'groupA', 'groupB']}
          defaultCheckedKeys={['a1', 'a2', 'b1']}
          onCheck={onCheck}
        />,
      );

      const checkboxes = getAllByRole('checkbox') as HTMLInputElement[];
      // Order: root, groupA, a1, a2, groupB, b1, b2
      const rootCheckbox = checkboxes[0];
      const b2Checkbox = checkboxes[6];

      expect(rootCheckbox).not.toBeChecked();
      expect(b2Checkbox).not.toBeChecked();

      await act(async () => await userEvent.click(b2Checkbox));

      // Every leaf is now checked → the root checkbox must reflect that.
      expect(b2Checkbox).toBeChecked();
      expect(rootCheckbox).toBeChecked();

      const [keys] = onCheck.mock.calls[onCheck.mock.calls.length - 1];
      expect(keys).toEqual(
        expect.arrayContaining([
          'root',
          'groupA',
          'groupB',
          'a1',
          'a2',
          'b1',
          'b2',
        ]),
      );
    });

    it('skips checkboxes for nodes with isCheckable={false}', () => {
      const data: CubeTreeNodeData[] = [
        {
          key: 'a',
          title: 'A',
          isCheckable: false,
        },
        { key: 'b', title: 'B' },
      ];
      const { getAllByRole } = renderWithRoot(
        <Tree isCheckable treeData={data} />,
      );
      // Only "B" should have a checkbox
      expect(getAllByRole('checkbox').length).toBe(1);
    });

    it('checks the subtree of a parent key passed without its children', async () => {
      const onCheck = vi.fn();
      const { getByRole } = renderWithRoot(
        <Tree
          isCheckable
          treeData={SAMPLE}
          defaultExpandedKeys={['fruits']}
          defaultCheckedKeys={['fruits']}
          onCheck={onCheck}
        />,
      );

      expect(getByRole('checkbox', { name: 'Fruits' })).toBeChecked();
      expect(getByRole('checkbox', { name: 'Apple' })).toBeChecked();
      expect(getByRole('checkbox', { name: 'Banana' })).toBeChecked();

      await act(
        async () =>
          await userEvent.click(getByRole('checkbox', { name: 'Apple' })),
      );

      const [keys, info] = onCheck.mock.calls[onCheck.mock.calls.length - 1];
      expect(keys).toEqual(['banana']);
      expect(info.halfCheckedKeys).toEqual(['fruits']);
    });

    it('checks the subtree of a parent key whose own checkbox is disabled', () => {
      const { getByRole } = renderWithRoot(
        <Tree
          isCheckable
          treeData={[{ ...SAMPLE[0], isCheckboxDisabled: true }, SAMPLE[1]]}
          defaultExpandedKeys={['fruits']}
          defaultCheckedKeys={['fruits']}
        />,
      );

      expect(getByRole('checkbox', { name: 'Fruits' })).toBeChecked();
      expect(getByRole('checkbox', { name: 'Apple' })).toBeChecked();
      expect(getByRole('checkbox', { name: 'Banana' })).toBeChecked();
    });

    it('cascades through a node whose own checkbox is disabled', async () => {
      const data: CubeTreeNodeData[] = [
        {
          key: 'food',
          title: 'Food',
          children: [{ ...SAMPLE[0], isCheckboxDisabled: true }, SAMPLE[1]],
        },
      ];
      const onCheck = vi.fn();
      const { getByRole, unmount } = renderWithRoot(
        <Tree
          isCheckable
          treeData={data}
          defaultExpandedKeys={['food', 'fruits', 'vegetables']}
          defaultCheckedKeys={['food']}
        />,
      );

      // A grandparent key reaches the leaves below the locked parent.
      expect(getByRole('checkbox', { name: 'Food' })).toBeChecked();
      expect(getByRole('checkbox', { name: 'Apple' })).toBeChecked();
      expect(getByRole('checkbox', { name: 'Carrot' })).toBeChecked();
      unmount();

      const view = renderWithRoot(
        <Tree
          isCheckable
          treeData={data}
          defaultExpandedKeys={['food', 'fruits', 'vegetables']}
          onCheck={onCheck}
        />,
      );
      const lastKeys = () =>
        [...onCheck.mock.calls[onCheck.mock.calls.length - 1][0]].sort();
      const click = (name: string) =>
        act(
          async () =>
            await userEvent.click(view.getByRole('checkbox', { name })),
        );

      // Completing the unlocked branch leaves the locked one alone.
      await click('Carrot');
      await click('Potato');
      expect(lastKeys()).toEqual(['carrot', 'potato', 'vegetables']);

      await click('Food');
      expect(lastKeys()).toEqual([
        'apple',
        'banana',
        'carrot',
        'food',
        'fruits',
        'potato',
        'vegetables',
      ]);

      await click('Food');
      expect(lastKeys()).toEqual([]);
    });

    it('puts the checked state on the checkbox, not on the row', () => {
      const { getByRole } = renderWithRoot(
        <Tree
          isCheckable
          treeData={SAMPLE}
          defaultCheckedKeys={['apple']}
          defaultExpandedKeys={['fruits']}
        />,
      );

      const fruits = getByRole('row', { name: 'Fruits' });
      expect(fruits).not.toHaveAttribute('aria-checked');
      expect(fruits).toHaveAttribute('data-indeterminate');
      expect(
        (getByRole('checkbox', { name: 'Fruits' }) as HTMLInputElement)
          .indeterminate,
      ).toBe(true);
    });

    it('names a checkbox by textValue when the title is an element', () => {
      const { getByRole } = renderWithRoot(
        <Tree
          isCheckable
          treeData={[
            { key: 'a', title: <strong>Alpha</strong>, textValue: 'Alpha' },
          ]}
        />,
      );

      expect(getByRole('checkbox', { name: 'Alpha' })).toBeInTheDocument();
    });
  });

  it('derives row ids from its id', () => {
    renderWithRoot(<Tree id="catalog" treeData={SAMPLE} />);

    expect(document.getElementById(getTreeRowId('catalog', 'fruits'))).toBe(
      screen.getByRole('row', { name: /Fruits/ }),
    );
  });

  describe('selection', () => {
    it('does not render checkboxes when isCheckable is omitted', () => {
      const { queryAllByRole } = renderWithRoot(
        <Tree treeData={SAMPLE} defaultExpandedKeys={['fruits']} />,
      );
      expect(queryAllByRole('checkbox').length).toBe(0);
    });

    it('fires onSelect with the toggled key when clicking a row', async () => {
      const onSelect = vi.fn();
      const { getAllByRole } = renderWithRoot(
        <Tree
          treeData={SAMPLE}
          defaultExpandedKeys={['fruits']}
          onSelect={onSelect}
        />,
      );

      const rows = getAllByRole('row');
      // Click on the title cell of "Apple"
      await act(async () => await userEvent.click(rows[1]));

      expect(onSelect).toHaveBeenCalled();
      const [keys, info] = onSelect.mock.calls[0];
      expect(keys.length).toBe(1);
      expect(info.node).toBeDefined();
    });

    it('emits only visible keys when selecting all in multiple mode', async () => {
      const onSelect = vi.fn();
      const { getAllByRole } = renderWithRoot(
        <Tree
          treeData={SAMPLE}
          defaultExpandedKeys={['fruits']}
          selectionMode="multiple"
          onSelect={onSelect}
        />,
      );

      // Focus the tree, then trigger Ctrl+A to select all visible rows.
      const rows = getAllByRole('row');
      await act(async () => await userEvent.click(rows[0]));
      onSelect.mockClear();
      await act(async () => await userEvent.keyboard('{Control>}a{/Control}'));

      expect(onSelect).toHaveBeenCalled();
      const [keys, info] = onSelect.mock.calls[onSelect.mock.calls.length - 1];
      // `vegetables` is collapsed, so its children must NOT be in the
      // emitted selection — only the visible rows are.
      expect(new Set(keys)).toEqual(
        new Set(['fruits', 'apple', 'banana', 'vegetables']),
      );
      expect(keys).not.toContain('carrot');
      expect(keys).not.toContain('potato');
      expect(info.selectedNodes.map((n) => n.key)).not.toContain('carrot');
      expect(info.selectedNodes.map((n) => n.key)).not.toContain('potato');
    });

    it('does not call onSelect when selectionMode is "none"', async () => {
      const onSelect = vi.fn();
      const { getAllByRole } = renderWithRoot(
        <Tree
          treeData={SAMPLE}
          defaultExpandedKeys={['fruits']}
          selectionMode="none"
          onSelect={onSelect}
        />,
      );

      const rows = getAllByRole('row');
      await act(async () => await userEvent.click(rows[1]));

      expect(onSelect).not.toHaveBeenCalled();
    });
  });

  describe('disabled', () => {
    it('marks all rows as disabled when isDisabled is true', () => {
      const { getAllByRole } = renderWithRoot(
        <Tree isDisabled treeData={SAMPLE} defaultExpandedKeys={['fruits']} />,
      );

      const rows = getAllByRole('row');
      for (const row of rows) {
        expect(row).toHaveAttribute('aria-disabled', 'true');
      }
    });

    it('marks individual rows as disabled when node.isDisabled is true', () => {
      const data: CubeTreeNodeData[] = [
        { key: 'a', title: 'A', isDisabled: true },
        { key: 'b', title: 'B' },
      ];
      const { getAllByRole } = renderWithRoot(<Tree treeData={data} />);

      const rows = getAllByRole('row');
      expect(rows[0]).toHaveAttribute('aria-disabled', 'true');
      expect(rows[1]).not.toHaveAttribute('aria-disabled', 'true');
    });

    // WAI-ARIA keeps a disabled tree item focusable, so a keyboard user
    // reaches it and hears why it is unavailable. It stays inert.
    const ALPHA_BETA_GAMMA: CubeTreeNodeData[] = [
      { key: 'a', title: 'Alpha' },
      {
        key: 'b',
        title: 'Beta',
        isDisabled: true,
        children: [{ key: 'b1', title: 'Beta child' }],
      },
      { key: 'c', title: 'Gamma' },
    ];

    it('stops on a disabled row with the arrow keys and never selects it', async () => {
      const onSelect = vi.fn();
      const { getByRole } = renderWithRoot(
        <Tree
          aria-label="Files"
          selectionMode="single"
          treeData={ALPHA_BETA_GAMMA}
          onSelect={onSelect}
        />,
      );
      const alpha = getByRole('row', { name: 'Alpha' });
      const beta = getByRole('row', { name: 'Beta' });
      const gamma = getByRole('row', { name: 'Gamma' });

      await act(async () => alpha.focus());
      await userEvent.keyboard('{ArrowDown}');
      expect(beta).toHaveFocus();
      expect(beta).toHaveAttribute('aria-disabled', 'true');

      await userEvent.keyboard('{Enter}');
      await userEvent.keyboard(' ');
      await userEvent.click(beta);
      expect(onSelect).not.toHaveBeenCalled();

      await act(async () => beta.focus());
      await userEvent.keyboard('{ArrowDown}');
      expect(gamma).toHaveFocus();
      await userEvent.keyboard('{ArrowUp}');
      expect(beta).toHaveFocus();

      // The same handler runs for a row that can be selected.
      await userEvent.click(alpha);
      expect(onSelect).toHaveBeenCalled();
    });

    it('never runs the row action or expands a disabled row', async () => {
      const onRowAction = vi.fn();
      const { getByRole, queryByRole } = renderWithRoot(
        <Tree
          aria-label="Files"
          treeData={ALPHA_BETA_GAMMA}
          _onRowAction={onRowAction}
        />,
      );
      const alpha = getByRole('row', { name: 'Alpha' });
      const beta = getByRole('row', { name: 'Beta' });

      await act(async () => alpha.focus());
      await userEvent.keyboard('{ArrowDown}');
      expect(beta).toHaveFocus();

      await userEvent.keyboard('{Enter}');
      await userEvent.keyboard('{ArrowRight}');
      await userEvent.click(
        beta.querySelector('button[data-element="Toggle"]') as HTMLElement,
      );
      expect(onRowAction).not.toHaveBeenCalled();
      expect(beta).not.toHaveAttribute('aria-expanded', 'true');
      expect(queryByRole('row', { name: 'Beta child' })).toBeNull();

      await act(async () => alpha.focus());
      await userEvent.keyboard('{Enter}');
      expect(onRowAction).toHaveBeenCalledExactlyOnceWith('a');
    });

    // With no row action and no selection, React Aria expands a parent row on
    // Enter, Space or a click. A disabled parent stays collapsed.
    it('never expands a disabled parent on a press without a row action', async () => {
      const treeData: CubeTreeNodeData[] = [
        {
          key: 'a',
          title: 'Alpha',
          children: [
            { key: 'a1', title: 'Alpha one' },
            { key: 'a2', title: 'Alpha two' },
          ],
        },
        {
          key: 'b',
          title: 'Beta',
          isDisabled: true,
          children: [
            { key: 'b1', title: 'Beta one' },
            { key: 'b2', title: 'Beta two' },
          ],
        },
      ];
      const { getByRole, queryByRole } = renderWithRoot(
        <Tree aria-label="Files" selectionMode="none" treeData={treeData} />,
      );
      const alpha = getByRole('row', { name: 'Alpha' });
      const beta = getByRole('row', { name: 'Beta' });

      await act(async () => alpha.focus());
      await userEvent.keyboard('{ArrowDown}');
      expect(beta).toHaveFocus();

      // Each press would toggle it, so check after every one.
      for (const press of [
        () => userEvent.keyboard('{Enter}'),
        () => userEvent.keyboard(' '),
        () => userEvent.click(beta),
      ]) {
        await press();
        expect(beta).toHaveAttribute('aria-expanded', 'false');
        expect(queryByRole('row', { name: 'Beta one' })).toBeNull();
      }

      // The same press expands a parent you can use.
      await userEvent.click(alpha);
      expect(alpha).toHaveAttribute('aria-expanded', 'true');
    });

    it('announces a disabled row when the arrow keys reach it', async () => {
      const { getByRole } = renderWithRoot(
        <Tree aria-label="Files" treeData={ALPHA_BETA_GAMMA} />,
      );
      const reader = await startScreenReader();

      await act(async () => getByRole('row', { name: 'Alpha' }).focus());
      await userEvent.keyboard('{ArrowDown}');
      await waitFor(async () =>
        expect(await reader.lastSpokenPhrase()).toMatch(
          /^row, Beta\b.*disabled/,
        ),
      );
    });

    it('keeps a fully disabled tree out of the keyboard order', async () => {
      const { getAllByRole } = renderWithRoot(
        <Tree aria-label="Files" isDisabled treeData={ALPHA_BETA_GAMMA} />,
      );

      await userEvent.tab();
      for (const row of getAllByRole('row')) {
        expect(row).not.toHaveFocus();
      }
    });
  });

  describe('loadData', () => {
    it('fires loadData on first expansion of a non-leaf with no children', async () => {
      const data: CubeTreeNodeData[] = [
        { key: 'lazy', title: 'Lazy', isLeaf: false },
      ];

      let resolveLoad: (() => void) | null = null;
      const loadData = vi.fn(
        (_node: TreeLoadDataNode) =>
          new Promise<void>((resolve) => {
            resolveLoad = () => resolve();
          }),
      );

      const { getAllByRole } = renderWithRoot(
        <Tree treeData={data} loadData={loadData} />,
      );

      const toggle = getAllByRole('row')[0].querySelector(
        'button[data-element="Toggle"]',
      ) as HTMLButtonElement;
      await act(async () => await userEvent.click(toggle));

      expect(loadData).toHaveBeenCalledTimes(1);
      expect(loadData.mock.calls[0][0].key).toBe('lazy');

      await act(async () => {
        resolveLoad?.();
      });
    });

    it('does not fire loadData when isLeaf is true', async () => {
      const data: CubeTreeNodeData[] = [
        { key: 'leaf', title: 'Leaf', isLeaf: true },
      ];
      const loadData = vi.fn(() => Promise.resolve());
      const { getAllByRole } = renderWithRoot(
        <Tree treeData={data} loadData={loadData} />,
      );
      const row = getAllByRole('row')[0];
      const toggle = row.querySelector(
        'button[data-element="Toggle"]',
      ) as HTMLButtonElement | null;
      // Either no toggle, or clicking it does nothing
      if (toggle) {
        await act(async () => await userEvent.click(toggle));
      }
      expect(loadData).not.toHaveBeenCalled();
    });
  });

  describe('controlled expansion', () => {
    it('honors a controlled expandedKeys array', async () => {
      const { rerender, getByText, queryByText } = renderWithRoot(
        <Tree treeData={SAMPLE} expandedKeys={[]} />,
      );

      expect(queryByText('Apple')).not.toBeInTheDocument();

      rerender(<Tree treeData={SAMPLE} expandedKeys={['fruits']} />);

      await waitFor(() => {
        expect(getByText('Apple')).toBeInTheDocument();
      });
    });

    it('expands ancestors when autoExpandParent is true', async () => {
      // "apple" lives under "fruits"; passing only the deep key with
      // autoExpandParent should auto-expand the parent.
      const { getByText } = renderWithRoot(
        <Tree autoExpandParent treeData={SAMPLE} expandedKeys={['apple']} />,
      );

      await waitFor(() => {
        expect(getByText('Apple')).toBeInTheDocument();
      });
    });

    it('expands ancestors when autoExpandParent is true in uncontrolled mode', async () => {
      // Same as above, but with `defaultExpandedKeys` (uncontrolled). The
      // parent expansion must apply equally to the default keys.
      const { getByText } = renderWithRoot(
        <Tree
          autoExpandParent
          treeData={SAMPLE}
          defaultExpandedKeys={['apple']}
        />,
      );

      await waitFor(() => {
        expect(getByText('Apple')).toBeInTheDocument();
      });
    });
  });

  describe('ref forwarding', () => {
    it('populates the forwarded ref with the inner scroll container', () => {
      // The forwarded ref points at the inner scroll viewport so
      // consumers can drive `scrollTop` directly. The role="treegrid"
      // element (used by `useTree` internally) sits one level above.
      const ref = createRef<HTMLDivElement>();
      renderWithRoot(<Tree ref={ref} treeData={SAMPLE} />);
      expect(ref.current).toBeInstanceOf(HTMLElement);
      expect(ref.current?.getAttribute('data-qa')).toBe('TreeScrollContainer');
      expect(ref.current?.parentElement?.getAttribute('role')).toBe('treegrid');
    });

    it('keeps keyboard navigation working when a ref is forwarded', async () => {
      // Regression: previously `useTree` was wired to the internal ref
      // while the DOM node received only the external ref, so keyboard
      // handlers silently broke whenever a consumer forwarded a ref.
      const user = userEvent.setup();
      const ref = createRef<HTMLDivElement>();
      const { getAllByRole } = renderWithRoot(
        <Tree
          ref={ref}
          treeData={SAMPLE}
          defaultExpandedKeys={['fruits', 'vegetables']}
        />,
      );

      const rows = getAllByRole('row');
      // Focus the tree — react-aria's `useTree` should now be able to
      // route keyboard events because `treeRef.current` is set.
      act(() => rows[0].focus());
      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(document.activeElement).toBe(rows[1]);
      });
    });
  });

  describe('per-row menu', () => {
    const TREE_MENU = (
      <>
        <Menu.Item key="rename">Rename</Menu.Item>
        <Menu.Item key="delete">Delete</Menu.Item>
      </>
    );

    it('renders a `⋮` overflow trigger when contextMenu is `true`', () => {
      const { getAllByLabelText } = renderWithRoot(
        <Tree
          contextMenu
          treeData={SAMPLE}
          defaultExpandedKeys={['fruits']}
          menu={TREE_MENU}
        />,
      );

      // 3 visible non-empty menus in expanded subtree (Fruits + Apple + Banana
      // + Vegetables = 4 visible rows total).
      const triggers = getAllByLabelText('Actions');
      expect(triggers.length).toBe(4);
    });

    it('hides the `⋮` trigger when contextMenu is `"context-only"`', () => {
      const { queryAllByLabelText } = renderWithRoot(
        <Tree
          treeData={SAMPLE}
          defaultExpandedKeys={['fruits']}
          menu={TREE_MENU}
          contextMenu="context-only"
        />,
      );

      expect(queryAllByLabelText('Actions').length).toBe(0);
    });

    it('does not render any menu when contextMenu is omitted', () => {
      const { queryAllByLabelText } = renderWithRoot(
        <Tree
          treeData={SAMPLE}
          defaultExpandedKeys={['fruits']}
          menu={TREE_MENU}
        />,
      );

      expect(queryAllByLabelText('Actions').length).toBe(0);
    });

    it('per-node `data.menu` overrides the tree-level menu', () => {
      const data: CubeTreeNodeData[] = [
        { key: 'a', title: 'A', menu: null },
        { key: 'b', title: 'B' },
      ];
      const { queryAllByLabelText } = renderWithRoot(
        <Tree contextMenu treeData={data} menu={TREE_MENU} />,
      );

      // Row "a" has `menu: null` → no overflow trigger.
      // Row "b" inherits → has overflow trigger.
      expect(queryAllByLabelText('Actions').length).toBe(1);
    });

    it('fires onAction with (action, key) when a menu item is selected', async () => {
      const onAction = vi.fn();
      const { getAllByLabelText, getByText } = renderWithRoot(
        <Tree
          contextMenu
          treeData={SAMPLE}
          defaultExpandedKeys={['fruits']}
          menu={TREE_MENU}
          onAction={onAction}
        />,
      );

      // Open the first row's overflow menu (row "Fruits").
      const triggers = getAllByLabelText('Actions');
      await act(async () => await userEvent.click(triggers[0]));

      // Click the "Rename" item.
      await act(async () => await userEvent.click(getByText('Rename')));

      expect(onAction).toHaveBeenCalledWith('rename', 'fruits');
    });

    it('forwards menu actions to a consumer-supplied `menuProps.onAction`', async () => {
      const treeOnAction = vi.fn();
      const menuOnAction = vi.fn();
      const { getAllByLabelText, getByText } = renderWithRoot(
        <Tree
          contextMenu
          treeData={SAMPLE}
          defaultExpandedKeys={['fruits']}
          menu={TREE_MENU}
          menuProps={{ onAction: menuOnAction }}
          onAction={treeOnAction}
        />,
      );

      const triggers = getAllByLabelText('Actions');
      await act(async () => await userEvent.click(triggers[0]));
      await act(async () => await userEvent.click(getByText('Rename')));

      expect(treeOnAction).toHaveBeenCalledWith('rename', 'fruits');
      // Consumer's onAction must also fire with the same normalized key.
      expect(menuOnAction).toHaveBeenCalledWith('rename');
    });

    /**
     * A row menu whose items depend on data that arrives later — a preview action
     * that only becomes available once its file list has loaded, which is the
     * shape Cube Cloud's schema editor uses.
     *
     * `TreeNode` hands those items to `useContextMenu` as part of its
     * `defaultMenuProps` and never calls `update()`, so while the hook merged the
     * defaults at open time the OPEN menu was frozen: the item appeared only
     * after a close and reopen.
     */
    it('adds an item to an open right-click menu when the tree-level menu changes', async () => {
      let revealPreview: () => void = () => {};

      const LiveMenuTree = () => {
        const [hasPreview, setHasPreview] = useState(false);

        revealPreview = () => setHasPreview(true);

        return (
          <Tree
            contextMenu="context-only"
            treeData={SAMPLE}
            defaultExpandedKeys={['fruits']}
            menu={() => (
              <>
                {hasPreview ? (
                  <Menu.Item key="preview">Preview</Menu.Item>
                ) : null}
                <Menu.Item key="delete">Delete</Menu.Item>
              </>
            )}
          />
        );
      };

      const { getAllByRole, getByText, queryByText } = renderWithRoot(
        <LiveMenuTree />,
      );

      const rows = getAllByRole('row');
      await act(async () => {
        await userEvent.pointer({ keys: '[MouseRight>]', target: rows[0] });
      });

      await waitFor(() => {
        expect(getByText('Delete')).toBeInTheDocument();
      });
      expect(queryByText('Preview')).not.toBeInTheDocument();

      // The data lands while the menu is open. Nothing closes or reopens it.
      await act(async () => {
        revealPreview();
      });

      await waitFor(() => {
        expect(getByText('Preview')).toBeInTheDocument();
      });
      expect(getByText('Delete')).toBeInTheDocument();
    });

    it('forwards `menuProps.onAction` for the right-click context menu too', async () => {
      const treeOnAction = vi.fn();
      const menuOnAction = vi.fn();
      const { getAllByRole, getByText } = renderWithRoot(
        <Tree
          contextMenu="context-only"
          treeData={SAMPLE}
          defaultExpandedKeys={['fruits']}
          menu={TREE_MENU}
          menuProps={{ onAction: menuOnAction }}
          onAction={treeOnAction}
        />,
      );

      const rows = getAllByRole('row');
      await act(async () => {
        await userEvent.pointer({ keys: '[MouseRight>]', target: rows[0] });
      });
      await act(async () => await userEvent.click(getByText('Delete')));

      expect(treeOnAction).toHaveBeenCalledWith('delete', 'fruits');
      expect(menuOnAction).toHaveBeenCalledWith('delete');
    });

    // A disabled row is inert, as an ItemTable row is: it has no menu. A
    // right-click falls through to the browser's own, Shift+F10 opens nothing,
    // and its `⋮` trigger stays, disabled.
    it.each([
      ['"context-only"', 'context-only' as const],
      ['`true`', true as const],
    ])(
      'opens no menu on a disabled row with contextMenu %s',
      async (_, contextMenu) => {
        const data: CubeTreeNodeData[] = [
          { key: 'a', title: 'Alpha' },
          { key: 'b', title: 'Beta', isDisabled: true },
        ];
        const { getAllByRole, getByRole, queryByRole } = renderWithRoot(
          <Tree
            aria-label="Files"
            contextMenu={contextMenu}
            treeData={data}
            menu={TREE_MENU}
            // A row's own disabled state wins over the trigger's props.
            menuTriggerProps={{ isDisabled: false }}
          />,
        );
        const [alpha, beta] = getAllByRole('row');

        if (contextMenu === true) {
          expect(
            beta.querySelector('button[aria-label="Actions"]'),
          ).toBeDisabled();
        }

        await act(async () => {
          await userEvent.pointer({ keys: '[MouseRight>]', target: beta });
        });
        expect(queryByRole('menu')).toBeNull();

        await act(async () => alpha.focus());
        await userEvent.keyboard('{ArrowDown}');
        expect(beta).toHaveFocus();
        await userEvent.keyboard('{Shift>}{F10}{/Shift}');
        expect(queryByRole('menu')).toBeNull();

        // The same keys open the menu of a row you can use.
        await userEvent.keyboard('{ArrowUp}');
        await userEvent.keyboard('{Shift>}{F10}{/Shift}');
        await waitFor(() => expect(getByRole('menu')).toBeInTheDocument());
      },
    );

    // The Menu key opens the row's `⋮` menu like Shift+F10, and only once:
    // the `contextmenu` a browser also sends for the key opens nothing.
    it('opens the ⋮ menu once on the Menu key', async () => {
      const data: CubeTreeNodeData[] = [{ key: 'a', title: 'Alpha' }];
      const { getByRole, findAllByRole } = renderWithRoot(
        <Tree
          aria-label="Files"
          contextMenu
          treeData={data}
          menu={TREE_MENU}
        />,
      );
      const row = getByRole('row');

      await act(async () => row.focus());
      // Held while the echo arrives: the guard's time limit starts at the release.
      await userEvent.keyboard('{ContextMenu>}');

      const [opened] = await findAllByRole('menu');
      let isBrowserMenu = true;

      act(() => {
        isBrowserMenu = fireEvent.contextMenu(opened, { button: 0 });
      });
      await userEvent.keyboard('{/ContextMenu}');

      expect(isBrowserMenu).toBe(false);
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(await findAllByRole('menu')).toHaveLength(1);
      expect(row.querySelector('button[aria-label="Actions"]')).toHaveAttribute(
        'aria-expanded',
        'true',
      );
    });

    // Rows keep their element when `isDisabled` changes, so the right-click
    // menu has to follow the change rather than what the row was at mount.
    it('follows a row that becomes disabled or enabled', async () => {
      const tree = (isDisabled: boolean) => (
        <Tree
          aria-label="Files"
          contextMenu="context-only"
          menu={TREE_MENU}
          treeData={[{ key: 'a', title: 'Alpha', isDisabled }]}
        />
      );
      const { getByRole, queryByRole, rerender } = renderWithRoot(tree(true));

      rerender(tree(false));
      await act(async () => {
        await userEvent.pointer({
          keys: '[MouseRight>]',
          target: getByRole('row'),
        });
      });
      await waitFor(() => expect(getByRole('menu')).toBeInTheDocument());

      // A menu open when its row becomes disabled stays until dismissed.
      rerender(tree(true));
      expect(getByRole('menu')).toBeInTheDocument();
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(queryByRole('menu')).toBeNull());

      // Not prevented: the browser shows its own menu.
      expect(fireEvent.contextMenu(getByRole('row'))).toBe(true);
      expect(queryByRole('menu')).toBeNull();
    });
  });

  describe('scroll-into-view via virtualizer', () => {
    beforeEach(() => {
      installVirtualizerSpy();
    });

    it('scrolls focused row into view via the virtualizer (not querySelector)', async () => {
      // Regression: the previous implementation used
      // `querySelector + scrollIntoView`, which silently no-ops when the
      // target row is outside the virtualizer's rendered window.
      const user = userEvent.setup();
      const { getAllByRole } = renderWithRoot(
        <Tree
          treeData={SAMPLE}
          defaultExpandedKeys={['fruits', 'vegetables']}
        />,
      );

      const rows = getAllByRole('row');
      act(() => rows[0].focus());

      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(document.activeElement).toBe(rows[1]);
      });

      // After ArrowDown moves focus to row 1 ('apple'), the focused-key
      // effect should drive the virtualizer to index 1 with align:auto.
      const indices = scrollToIndexCalls.map(([i]) => i);
      expect(indices).toContain(1);
      const aliasedCall = scrollToIndexCalls.find(([i]) => i === 1);
      expect(aliasedCall?.[1]).toMatchObject({ align: 'auto' });
    });

    it('scrolls when controlled selectedKeys changes externally', async () => {
      // The selection manager's `focusedKey` only updates on user
      // interaction, so a parent flipping `selectedKeys` programmatically
      // must trigger a separate scroll path. Without this, opening a
      // file from outside the tree would not bring its row into view.
      function Harness({ selected }: { selected: string }) {
        return (
          <Tree
            treeData={SAMPLE}
            defaultExpandedKeys={['fruits', 'vegetables']}
            selectedKeys={[selected]}
          />
        );
      }

      const { rerender } = renderWithRoot(<Harness selected="apple" />);

      // Reset so we only assert the *next* programmatic update triggers
      // a scroll (initial mount may have already scrolled to 'apple').
      scrollToIndexCalls.length = 0;

      rerender(<Harness selected="potato" />);

      await waitFor(() => {
        // 'potato' is the last visible row when both folders are
        // expanded: fruits(0), apple(1), banana(2), vegetables(3),
        // carrot(4), potato(5).
        const indices = scrollToIndexCalls.map(([i]) => i);
        expect(indices).toContain(5);
      });
    });

    it('does not scroll for selectedKeys whose parents are still collapsed', async () => {
      // Until parents expand, the row is not in `visibleNodes`, so
      // `findIndex` returns -1 and we should *not* call scrollToIndex
      // with a bogus value. The scroll fires once expansion brings the
      // row into the visible set.
      function Harness({
        selected,
        expanded,
      }: {
        selected: string;
        expanded: string[];
      }) {
        return (
          <Tree
            treeData={SAMPLE}
            expandedKeys={expanded}
            selectedKeys={[selected]}
          />
        );
      }

      const { rerender } = renderWithRoot(
        <Harness selected="apple" expanded={[]} />,
      );

      // 'apple' hidden under collapsed 'fruits' — no scroll target yet.
      // Reset to filter out any incidental calls during initial mount.
      scrollToIndexCalls.length = 0;

      // Expand parent — now 'apple' is at index 1 and the effect retries.
      rerender(<Harness selected="apple" expanded={['fruits']} />);

      await waitFor(() => {
        const indices = scrollToIndexCalls.map(([i]) => i);
        expect(indices).toContain(1);
      });
    });

    it('does not yank the viewport back to selectedKeys after keyboard nav', async () => {
      // Regression: a single shared "last scrolled" ref between the
      // focused-key and selectedKeys effects caused them to fight.
      // After keyboard nav moved focus to row N, the focus effect would
      // overwrite the ref. The very next parent re-render (e.g. one
      // that allocates a fresh `selectedKeys={[value]}` array) would
      // re-run the selectedKeys effect, see the ref no longer matches
      // its own target, and yank the viewport back.
      const user = userEvent.setup();
      function Harness({ selected }: { selected: string }) {
        return (
          <Tree
            treeData={SAMPLE}
            defaultExpandedKeys={['fruits', 'vegetables']}
            // Each render creates a fresh array reference — exactly
            // the pattern that triggered the bug.
            selectedKeys={[selected]}
          />
        );
      }

      const { getAllByRole, rerender } = renderWithRoot(
        <Harness selected="apple" />,
      );

      // Move keyboard focus from apple (row 1) down to banana (row 2).
      const rows = getAllByRole('row');
      act(() => rows[1].focus());
      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(document.activeElement).toBe(rows[2]);
      });

      // Drop pre-banana scroll calls so we only assert what happens AFTER
      // keyboard nav settles.
      scrollToIndexCalls.length = 0;

      // Force a parent re-render with the SAME selected value but a new
      // array identity (the realistic trigger). Without the fix, the
      // selectedKeys effect would re-run and call scrollToIndex(1) for
      // 'apple', moving the viewport off banana.
      rerender(<Harness selected="apple" />);

      // Give effects a chance to fire.
      await new Promise((resolve) => setTimeout(resolve, 50));

      const indices = scrollToIndexCalls.map(([i]) => i);
      // No scroll back to apple's index (1). Effect 1 already wrote to
      // its own ref for banana, and effect 2's ref still says apple,
      // so it bails.
      expect(indices).not.toContain(1);
    });
  });

  describe('expandable rows with fewer than two children (CUB-5381)', () => {
    const row = (name: string) => screen.getByRole('row', { name });

    it('reports aria-expanded and toggles with the arrow keys on a single-child row', async () => {
      const { queryByText } = renderWithRoot(
        <Tree
          treeData={[
            {
              key: 'parent',
              title: 'Parent',
              children: [{ key: 'child', title: 'Child' }],
            },
            { key: 'leaf', title: 'Leaf' },
          ]}
        />,
      );

      expect(row('Parent')).toHaveAttribute('aria-expanded', 'false');
      expect(row('Leaf')).not.toHaveAttribute('aria-expanded');

      act(() => row('Parent').focus());
      await userEvent.keyboard('{ArrowRight}');

      expect(row('Parent')).toHaveAttribute('aria-expanded', 'true');
      expect(queryByText('Child')).toBeInTheDocument();
      expect(row('Child')).not.toHaveAttribute('aria-expanded');

      await userEvent.keyboard('{ArrowLeft}');

      expect(row('Parent')).toHaveAttribute('aria-expanded', 'false');
      expect(queryByText('Child')).not.toBeInTheDocument();
    });

    it('reports aria-expanded and toggles with the arrow keys on a lazy row', async () => {
      const loadData = vi.fn(() => new Promise<void>(() => {}));
      renderWithRoot(
        <Tree
          treeData={[{ key: 'lazy', title: 'Lazy', isLeaf: false }]}
          loadData={loadData}
        />,
      );

      expect(row('Lazy')).toHaveAttribute('aria-expanded', 'false');

      act(() => row('Lazy').focus());
      await userEvent.keyboard('{ArrowRight}');

      expect(row('Lazy')).toHaveAttribute('aria-expanded', 'true');
      expect(loadData).toHaveBeenCalledTimes(1);

      await userEvent.keyboard('{ArrowLeft}');

      expect(row('Lazy')).toHaveAttribute('aria-expanded', 'false');
    });
  });

  describe('keys from a row checkbox (CUB-5357)', () => {
    it('lets Escape and Tab reach an ancestor and holds other keys', async () => {
      const seen: string[] = [];
      const { getAllByRole } = renderWithRoot(
        <div onKeyDown={(event) => seen.push(event.key)}>
          <Tree
            isCheckable
            selectionMode="none"
            treeData={SAMPLE}
            defaultExpandedKeys={['fruits']}
          />
        </div>,
      );

      // ArrowRight on a leaf row (Apple) moves focus to its checkbox.
      act(() => getAllByRole('row')[1].focus());
      await userEvent.keyboard('{ArrowRight}');
      expect(document.activeElement).toBe(getAllByRole('checkbox')[1]);
      seen.length = 0;

      // Not ArrowUp/ArrowDown: React Aria re-dispatches those from inside a
      // row to the grid for row navigation, so they never reach the wrapper.
      await userEvent.keyboard('{Enter}z');
      expect(seen).toEqual([]);

      await userEvent.keyboard('{Escape}');
      expect(seen).toEqual(['Escape']);

      // Tab last: it moves focus.
      await userEvent.keyboard('{Tab}');
      expect(seen).toEqual(['Escape', 'Tab']);
    });
  });

  describe('Space chaining in checkable trees', () => {
    it('toggles the checkbox AND selects the row in selectionMode=single', async () => {
      const onCheck = vi.fn();
      const onSelect = vi.fn();
      const { getAllByRole } = renderWithRoot(
        <Tree
          isCheckable
          treeData={SAMPLE}
          defaultExpandedKeys={['fruits']}
          onCheck={onCheck}
          onSelect={onSelect}
        />,
      );

      // Apple (a leaf) is the second row when Fruits is expanded.
      const rows = getAllByRole('row');
      await act(async () => {
        rows[1].focus();
        await userEvent.keyboard(' ');
      });

      // Pre-Phase-1 behavior: react-aria's onKeyDown was chained via
      // mergeProps, so Space toggled the checkbox AND selected the
      // focused row. Both must continue to fire after the refactor.
      expect(onCheck).toHaveBeenCalled();
      expect(onSelect).toHaveBeenCalled();
      const [keys] = onSelect.mock.calls[0];
      expect(keys).toContain('apple');
    });
  });
});
