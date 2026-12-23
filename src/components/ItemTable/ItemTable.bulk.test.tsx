import {
  hoverWithPointer,
  renderWithRoot,
  screen,
  userEvent,
  waitFor,
  within,
} from '../../test';
import { Menu } from '../Menu/Menu';

import { ItemTable } from './ItemTable';

import type { CubeItemTableColumn, CubeTableBulkAction } from './types';

interface Row {
  id: string;
  name: string;
  status: 'running' | 'stopped';
}

const COLUMNS: CubeItemTableColumn<Row>[] = [
  { key: 'name', title: 'Name', isRowHeader: true },
];

const ROWS: Row[] = [
  { id: 'r0', name: 'row-0', status: 'running' },
  { id: 'r1', name: 'row-1', status: 'stopped' },
  { id: 'r2', name: 'row-2', status: 'stopped' },
];

const bar = () => screen.queryByTestId('ItemTableBulkBar');
const rowBoxes = () =>
  Array.from(
    screen.getByRole('grid').querySelectorAll('tbody input[type=checkbox]'),
  ) as HTMLInputElement[];

function actions(
  overrides: Partial<
    Extract<CubeTableBulkAction<Row>, { onAction: unknown }>
  > = {},
): CubeTableBulkAction<Row>[] {
  return [{ key: 'go', label: 'Go', onAction: vi.fn(), ...overrides }];
}

describe('ItemTable bulk actions', () => {
  it('implies multiple selection', () => {
    renderWithRoot(
      <ItemTable data={ROWS} columns={COLUMNS} bulkActions={actions()} />,
    );

    // A bulk action with no way to select rows is a contradiction.
    expect(rowBoxes()).toHaveLength(3);
    expect(screen.getByRole('grid')).toHaveAttribute(
      'aria-multiselectable',
      'true',
    );
  });

  it('yields to an explicit selectionMode', () => {
    renderWithRoot(
      <ItemTable
        data={ROWS}
        columns={COLUMNS}
        bulkActions={actions()}
        selectionMode="none"
      />,
    );

    expect(rowBoxes()).toHaveLength(0);
  });

  it('stays hidden until something is selected', async () => {
    renderWithRoot(
      <ItemTable data={ROWS} columns={COLUMNS} bulkActions={actions()} />,
    );

    expect(bar()).toBeNull();

    await userEvent.click(rowBoxes()[0]);

    await waitFor(() => expect(bar()).not.toBeNull());
    expect(within(bar()!).getByText('1 selected')).toBeInTheDocument();
  });

  it('hands the action the selected rows', async () => {
    const onAction = vi.fn();

    renderWithRoot(
      <ItemTable
        data={ROWS}
        columns={COLUMNS}
        bulkActions={actions({ onAction })}
      />,
    );

    await userEvent.click(rowBoxes()[0]);
    await userEvent.click(rowBoxes()[2]);
    await userEvent.click(await screen.findByRole('button', { name: 'Go' }));

    await waitFor(() =>
      expect(onAction).toHaveBeenCalledWith(
        [
          expect.objectContaining({ id: 'r0' }),
          expect.objectContaining({ id: 'r2' }),
        ],
        expect.objectContaining({ setLoading: expect.any(Function) }),
      ),
    );
  });

  it('clears the selection once the action resolves', async () => {
    renderWithRoot(
      <ItemTable data={ROWS} columns={COLUMNS} bulkActions={actions()} />,
    );

    await userEvent.click(rowBoxes()[0]);
    await userEvent.click(await screen.findByRole('button', { name: 'Go' }));

    // The rows an action just deleted or moved are usually gone.
    await waitFor(() => expect(bar()).toBeNull());
  });

  it('keeps the selection with deselectAfter: false', async () => {
    renderWithRoot(
      <ItemTable
        data={ROWS}
        columns={COLUMNS}
        bulkActions={actions({ deselectAfter: false })}
      />,
    );

    await userEvent.click(rowBoxes()[0]);
    await userEvent.click(await screen.findByRole('button', { name: 'Go' }));

    // An action that only reads does not consume the selection.
    await waitFor(() =>
      expect(within(bar()!).getByText('1 selected')).toBeInTheDocument(),
    );
  });

  it('disables an action that cannot apply', async () => {
    renderWithRoot(
      <ItemTable
        data={ROWS}
        columns={COLUMNS}
        bulkActions={actions({
          isDisabled: (rows) => rows.some((row) => row.status === 'running'),
          disabledTooltip: 'A running deployment cannot be deleted',
        })}
      />,
    );

    await userEvent.click(rowBoxes()[0]);

    // The disabled action carries the tooltip explaining why it cannot run, so
    // it stays hoverable and is disabled through ARIA rather than the native
    // attribute, which would make the browser drop that hover.
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Go' })).toHaveAttribute(
        'aria-disabled',
        'true',
      ),
    );

    await hoverWithPointer(screen.getByRole('button', { name: 'Go' }));

    await waitFor(() =>
      expect(
        screen.getByText('A running deployment cannot be deleted'),
      ).toBeInTheDocument(),
    );

    await userEvent.click(rowBoxes()[0]);
    await userEvent.click(rowBoxes()[1]);

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Go' })).not.toBeDisabled(),
    );
  });

  it('uses the native attribute for a disabled action without a tooltip', async () => {
    renderWithRoot(
      <ItemTable
        data={ROWS}
        columns={COLUMNS}
        bulkActions={actions({
          isDisabled: (rows) => rows.some((row) => row.status === 'running'),
        })}
      />,
    );

    await userEvent.click(rowBoxes()[0]);

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Go' })).toBeDisabled(),
    );
  });

  it('clears from the bar', async () => {
    renderWithRoot(
      <ItemTable data={ROWS} columns={COLUMNS} bulkActions={actions()} />,
    );

    await userEvent.click(rowBoxes()[0]);
    await userEvent.click(
      await screen.findByRole('button', { name: 'Clear selection' }),
    );

    await waitFor(() => expect(bar()).toBeNull());
  });

  it('clears on Escape', async () => {
    renderWithRoot(
      <ItemTable data={ROWS} columns={COLUMNS} bulkActions={actions()} />,
    );

    await userEvent.click(rowBoxes()[0]);
    await waitFor(() => expect(bar()).not.toBeNull());

    rowBoxes()[0].focus();
    await userEvent.keyboard('{Escape}');

    await waitFor(() => expect(bar()).toBeNull());
  });

  it('takes a menu or an onAction, never both', () => {
    const menu = () => <Menu>{[]}</Menu>;
    const base = { key: 'a', label: 'A' };
    const actions: CubeTableBulkAction<Row>[] = [
      { ...base, menu, closeOnSelect: false },
      { ...base, onAction: () => {}, deselectAfter: false },
      // @ts-expect-error -- one or the other
      { ...base, menu, onAction: () => {} },
      // @ts-expect-error -- a menu never clears the selection
      { ...base, menu, deselectAfter: false },
      // @ts-expect-error -- there is no menu to close
      { ...base, onAction: () => {}, closeOnSelect: false },
      // @ts-expect-error -- it has to do something
      base,
    ];

    expect(actions).toHaveLength(6);
  });

  describe('checkbox visibility', () => {
    const root = () =>
      screen.getByRole('grid').closest('[data-qa="ItemTable"]')!;

    it('hides the checkboxes at rest until a row is selected', async () => {
      renderWithRoot(
        <ItemTable data={ROWS} columns={COLUMNS} bulkActions={actions()} />,
      );

      // The styles show them on row hover or focus; the browser suite checks
      // the paint.
      expect(root()).toHaveAttribute('data-auto-hide-selection');

      await userEvent.click(rowBoxes()[0]);

      // With a selection, every checkbox shows, so the rest are one click away.
      await waitFor(() =>
        expect(root()).not.toHaveAttribute('data-auto-hide-selection'),
      );

      // And they hide again once the selection clears.
      rowBoxes()[0].focus();
      await userEvent.keyboard('{Escape}');

      await waitFor(() =>
        expect(root()).toHaveAttribute('data-auto-hide-selection'),
      );
    });

    it('keeps them in view in a table that only selects', () => {
      renderWithRoot(
        <ItemTable data={ROWS} columns={COLUMNS} selectionMode="multiple" />,
      );

      // With no bulk action, the checkbox is the only sign rows select.
      expect(root()).not.toHaveAttribute('data-auto-hide-selection');
    });
  });

  describe('placement', () => {
    it('floats outside the toolbar by default', async () => {
      renderWithRoot(
        <ItemTable
          data={ROWS}
          columns={COLUMNS}
          bulkActions={actions()}
          isSearchable
        />,
      );

      await userEvent.click(rowBoxes()[0]);

      await waitFor(() => expect(bar()).not.toBeNull());
      expect(bar()!.closest('[data-qa="ItemTableToolbar"]')).toBeNull();
      expect(bar()).toHaveAttribute('data-floating');
    });

    it('takes the actions group with placement="toolbar"', async () => {
      renderWithRoot(
        <ItemTable
          data={ROWS}
          columns={COLUMNS}
          bulkActions={actions()}
          bulkBarPlacement="toolbar"
          actions={<button type="button">Create</button>}
        />,
      );

      expect(
        screen.getByRole('button', { name: 'Create' }),
      ).toBeInTheDocument();

      await userEvent.click(rowBoxes()[0]);

      await waitFor(() =>
        expect(bar()!.closest('[data-qa="ItemTableToolbar"]')).not.toBeNull(),
      );
      // The two compete for the same space, so the bar replaces the group
      // rather than sitting beside it.
      expect(screen.queryByRole('button', { name: 'Create' })).toBeNull();
      expect(bar()).not.toHaveAttribute('data-floating');
    });

    it('sizes its buttons with toolbarSize in the toolbar, but not floating', async () => {
      const sizes = () =>
        within(bar()!)
          .getAllByRole('button')
          .map((button) => button.getAttribute('data-size'));
      const { rerender } = renderWithRoot(
        <ItemTable
          data={ROWS}
          columns={COLUMNS}
          bulkActions={actions()}
          bulkBarPlacement="toolbar"
          toolbarSize="medium"
        />,
      );

      await userEvent.click(rowBoxes()[0]);
      await waitFor(() => expect(bar()).not.toBeNull());

      // The action, then the clear button.
      expect(sizes()).toEqual(['medium', 'medium']);

      // Floating over the rows, the bar is no part of the toolbar.
      rerender(
        <ItemTable
          data={ROWS}
          columns={COLUMNS}
          bulkActions={actions()}
          toolbarSize="medium"
        />,
      );

      expect(sizes()).toEqual(['small', 'small']);
    });

    it('brings the toolbar into existence when there is none', async () => {
      renderWithRoot(
        <ItemTable
          data={ROWS}
          columns={COLUMNS}
          bulkActions={actions()}
          bulkBarPlacement="toolbar"
        />,
      );

      expect(screen.queryByTestId('ItemTableToolbar')).toBeNull();

      await userEvent.click(rowBoxes()[0]);

      await waitFor(() =>
        expect(screen.getByTestId('ItemTableToolbar')).toBeInTheDocument(),
      );
    });
  });
});
