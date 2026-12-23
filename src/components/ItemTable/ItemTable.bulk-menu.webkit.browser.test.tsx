import { useLayoutEffect, useState } from 'react';
import { page, userEvent } from 'vitest/browser';

import { act, renderWithRoot, screen, wait } from '../../test';
import { useAlertDialogAPI } from '../AlertDialog/AlertDialogApiProvider';
import { Button } from '../Button/Button';
import { CommandMenu } from '../CommandMenu/CommandMenu';
import { Dialog } from '../Dialog/Dialog';
import { DialogContainer } from '../Dialog/DialogContainer';
import { Menu } from '../Menu/Menu';
import { TextInput } from '../TextInput/TextInput';

import { ItemTable } from './ItemTable';

import type { Key } from '@react-types/shared';
import type { CubeCommandMenuProps } from '../CommandMenu/CommandMenu';
import type { CubeItemTableProps, CubeTableBulkAction } from './types';

/**
 * A bulk action that opens a menu, and where focus goes when the bar goes away.
 * Runs in Chromium and WebKit: WebKit focuses no button on a mouse press.
 */

interface Row {
  id: string;
  name: string;
}

const ROWS: Row[] = Array.from({ length: 200 }, (_, i) => ({
  id: `r${i}`,
  name: `row-${i}`,
}));

const LABELS = ['Finance', 'Marketing', 'Sales'];

const renderCell = vi.fn((_value: unknown, row: Row) => row.name);

const COLUMNS: CubeItemTableProps<Row>['columns'] = [
  { key: 'name', title: 'Name', isRowHeader: true, render: renderCell },
];

const WIDE = 1000;
const PHONE = 390;

/**
 * A menu component of the page's own, as a consumer writes one: it keeps the
 * ticks itself, so a tick renders the menu and not the table, and passes on
 * what the bar gives it.
 */
function LabelMenu({
  count,
  ...props
}: { count: number } & Partial<CubeCommandMenuProps<object>>) {
  const [ticked, setTicked] = useState<string[]>([]);

  return (
    <CommandMenu
      searchPlaceholder={`Label ${count} items`}
      {...props}
      selectionMode="multiple"
      selectedKeys={ticked}
      onSelectionChange={setTicked}
    >
      {LABELS.map((name) => (
        <CommandMenu.Item key={name} id={name}>
          {name}
        </CommandMenu.Item>
      ))}
    </CommandMenu>
  );
}

function LabelTable({
  width = WIDE,
  closeOnSelect,
  label,
  others = [],
  ...props
}: Partial<CubeItemTableProps<Row>> & {
  width?: number;
  closeOnSelect?: boolean;
  label?: Partial<Extract<CubeTableBulkAction<Row>, { menu: unknown }>>;
  others?: CubeTableBulkAction<Row>[];
}) {
  return (
    // oxlint-disable-next-line tasty/no-style-prop -- a plain frame that sets the table's width
    <div style={{ width }}>
      <ItemTable<Row>
        ariaLabel="Items"
        data={ROWS}
        columns={COLUMNS}
        height="400px"
        paginationMode="off"
        defaultSelectedKeys={['r0', 'r1']}
        bulkActions={[
          {
            key: 'label',
            label: 'Label',
            closeOnSelect,
            menu: (rows) => <LabelMenu count={rows.length} />,
            ...label,
          },
          ...others,
        ]}
        {...props}
      />
    </div>
  );
}

const DELETE = {
  key: 'delete',
  label: 'Delete',
  onAction: () => {},
} satisfies CubeTableBulkAction<Row>;

const nextFrame = () =>
  new Promise((resolve) => requestAnimationFrame(() => resolve(null)));

const bar = () => screen.queryByTestId('ItemTableBulkBar');
const button = (name: string) => screen.getByRole('button', { name });
const search = () => screen.queryByRole('searchbox');
const actionsTrigger = () => screen.getByTestId('ItemTableBulkActionsMenu');
const labelItem = () => screen.getByRole('menuitem', { name: 'Label' });
const selectAll = () => screen.getByRole('checkbox', { name: 'Select all' });

async function mount(ui: React.ReactElement) {
  renderWithRoot(ui);
  await act(nextFrame);
  await vi.waitFor(() => expect(bar()).toBeVisible());
}

async function pressKey(element: HTMLElement, key = '{Enter}') {
  act(() => element.focus());
  await userEvent.keyboard(key);
}

/** Opens the folded Actions menu by keyboard, and focuses one of its items. */
async function focusFolded(name: string) {
  await pressKey(actionsTrigger());
  const item = await screen.findByRole('menuitem', { name });
  await vi.waitFor(() =>
    expect(item.closest('[role="menu"]')).toContainElement(
      document.activeElement as HTMLElement,
    ),
  );
  act(() => item.focus());

  return item;
}

/** Opens the label menu by keyboard, in either form of the bar. */
async function openLabels(isFolded: boolean) {
  await pressKey(isFolded ? await focusFolded('Label') : button('Label'));
  await vi.waitFor(() => expect(search()).toHaveFocus());
}

/**
 * Waits for the trigger to say its menu is closed. The menu's content can't
 * tell: it stays in the page until its exit ends, and in a file's first test
 * WebKit can take seconds to play that.
 */
const menuClosed = (trigger: () => HTMLElement) =>
  vi.waitFor(() => expect(trigger()).toHaveAttribute('aria-expanded', 'false'));

const FORMS = [
  ['wide', false],
  ['folded', true],
] as const;

describe('ItemTable bulk action with a menu', () => {
  beforeEach(async () => {
    await page.viewport(1200, 800);
    renderCell.mockClear();
  });

  describe.each(FORMS)('%s', (_, isFolded) => {
    const props = isFolded
      ? { width: PHONE, others: [DELETE] }
      : { width: WIDE, others: [DELETE] };
    const labelTrigger = () => (isFolded ? labelItem() : button('Label'));

    it('stays open while items are ticked, and renders no table cell', async () => {
      await mount(<LabelTable {...props} closeOnSelect={false} />);
      renderCell.mockClear();

      await openLabels(isFolded);
      expect(search()).toHaveAttribute('placeholder', 'Label 2 items');
      await userEvent.keyboard('{ArrowDown}{ArrowDown}');
      await userEvent.keyboard('sal');
      await userEvent.keyboard('{Enter}');
      await vi.waitFor(() =>
        expect(
          screen.getByRole('menuitemcheckbox', { name: 'Sales' }),
        ).toBeChecked(),
      );
      await userEvent.keyboard('{Escape}');
      await userEvent.click(
        await screen.findByRole('menuitemcheckbox', { name: 'Finance' }),
      );
      await vi.waitFor(() =>
        expect(
          screen.getByRole('menuitemcheckbox', { name: 'Finance' }),
        ).toBeChecked(),
      );
      await act(() => wait(50));
      expect(labelTrigger()).toHaveAttribute('aria-expanded', 'true');

      act(() => search()!.focus());
      await userEvent.keyboard('{Escape}');
      await menuClosed(labelTrigger);

      expect(bar()).toHaveTextContent('2 selected');
      expect(renderCell).toHaveBeenCalledTimes(0);
    });

    it('closes on a pick by default, and keeps the selection', async () => {
      await mount(<LabelTable {...props} />);
      await openLabels(isFolded);
      await userEvent.keyboard('sal{Enter}');

      await menuClosed(isFolded ? actionsTrigger : labelTrigger);
      await vi.waitFor(() =>
        expect(isFolded ? actionsTrigger() : button('Label')).toHaveFocus(),
      );
      expect(bar()).toHaveTextContent('2 selected');
    });

    it('clears a typed search on Escape, then closes and returns focus', async () => {
      await mount(<LabelTable {...props} />);
      await openLabels(isFolded);
      await userEvent.keyboard('sal');
      await userEvent.keyboard('{Escape}');
      await vi.waitFor(() => expect(search()).toHaveValue(''));
      await act(() => wait(50));
      expect(search()).toHaveFocus();

      await userEvent.keyboard('{Escape}');
      await menuClosed(labelTrigger);

      if (isFolded) {
        expect(labelItem()).toHaveFocus();
        await userEvent.keyboard('{Escape}');
        await menuClosed(actionsTrigger);
        await vi.waitFor(() => expect(actionsTrigger()).toHaveFocus());
      } else {
        await vi.waitFor(() => expect(button('Label')).toHaveFocus());
      }

      expect(bar()).toHaveTextContent('2 selected');
    });

    it('opens nothing while disabled', async () => {
      const menu = vi.fn(() => <Menu>{[]}</Menu>);

      await mount(
        <LabelTable
          {...props}
          label={{
            isDisabled: () => true,
            disabledTooltip: 'No labels yet',
            menu,
          }}
        />,
      );

      const trigger = isFolded ? await focusFolded('Label') : button('Label');
      const menus = screen.queryAllByRole('menu').length;

      expect(trigger).toHaveAttribute('aria-disabled', 'true');
      // React Aria opens no tooltip on a page's first hover.
      await userEvent.hover(screen.getByText('2 selected'));
      await userEvent.hover(trigger);
      expect(await screen.findByText('No labels yet')).toBeVisible();
      // Past a submenu's 200ms hover delay.
      await act(() => wait(300));
      await userEvent.click(trigger, { force: true });
      await pressKey(trigger);
      await act(() => wait(50));

      expect(screen.queryAllByRole('menu')).toHaveLength(menus);
      expect(trigger).not.toHaveAttribute('aria-expanded', 'true');
    });

    it('moves focus to Select all when a pick by key clears the selection', async () => {
      function Clearing() {
        const [keys, setKeys] = useState<Key[] | 'all'>(['r0', 'r1']);

        return (
          <LabelTable
            {...props}
            selectedKeys={keys}
            label={{
              menu: () => (
                <CommandMenu onAction={() => setKeys([])}>
                  <CommandMenu.Item id="clear">Archive</CommandMenu.Item>
                </CommandMenu>
              ),
            }}
            onSelectionChange={setKeys}
          />
        );
      }

      await mount(<Clearing />);
      await openLabels(isFolded);
      await userEvent.keyboard('arc{Enter}');

      await vi.waitFor(() => expect(bar()).toBeNull());
      await vi.waitFor(() => expect(selectAll()).toHaveFocus());
      // Nothing that closes later takes it back.
      await act(() => wait(500));
      expect(selectAll()).toHaveFocus();
    });
  });

  it('looks like any other action, with no caret', async () => {
    await mount(<LabelTable others={[DELETE]} />);

    expect(button('Label').querySelector('svg')).toBeNull();
    expect(button('Label')).toHaveAttribute('data-type', 'outline');
  });

  it('opens above the floating bar and below the toolbar one', async () => {
    const { rerender } = renderWithRoot(<LabelTable />);

    await act(nextFrame);
    await openLabels(false);

    const menuRect = () =>
      screen.getByTestId('CommandMenu').getBoundingClientRect();

    await vi.waitFor(() =>
      expect(
        bar()!.getBoundingClientRect().top - menuRect().bottom,
      ).toBeGreaterThanOrEqual(4),
    );
    await userEvent.keyboard('{Escape}');
    await menuClosed(() => button('Label'));

    rerender(<LabelTable bulkBarPlacement="toolbar" />);
    await openLabels(false);
    await vi.waitFor(() =>
      expect(menuRect().top).toBeGreaterThanOrEqual(
        button('Label').getBoundingClientRect().bottom,
      ),
    );
  });

  it('stays inside a phone screen, over the Actions menu', async () => {
    await page.viewport(PHONE, 800);
    await mount(<LabelTable width={PHONE - 16} others={[DELETE]} />);
    await userEvent.click(actionsTrigger());
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Label' }),
    );
    await vi.waitFor(() => expect(search()).toBeVisible());

    await vi.waitFor(() => {
      const rect = screen.getByTestId('CommandMenu').getBoundingClientRect();

      expect(rect.left).toBeGreaterThanOrEqual(0);
      expect(rect.right).toBeLessThanOrEqual(PHONE);
      expect(rect.top).toBeGreaterThanOrEqual(0);
      expect(rect.bottom).toBeLessThanOrEqual(800);
    });
  });

  it('stays a button when it is the only action of a narrow table', async () => {
    await mount(<LabelTable width={PHONE} />);

    expect(screen.queryByTestId('ItemTableBulkActionsMenu')).toBeNull();
    await openLabels(false);
  });
});

describe('ItemTable focus when the bulk bar goes away', () => {
  beforeEach(() => page.viewport(1200, 800));

  it('moves to Select all after a key press on an action', async () => {
    await mount(<LabelTable others={[DELETE]} />);
    await pressKey(button('Delete'));

    await vi.waitFor(() => expect(bar()).toBeNull());
    await vi.waitFor(() => expect(selectAll()).toHaveFocus());
  });

  it('moves to Select all after a key press on a folded action', async () => {
    await mount(<LabelTable width={PHONE} others={[DELETE]} />);
    await pressKey(await focusFolded('Delete'));

    await vi.waitFor(() => expect(bar()).toBeNull());
    await vi.waitFor(() => expect(selectAll()).toHaveFocus());
  });

  it('moves to Select all once a slow action settles, wherever the pointer went', async () => {
    let finish = () => {};
    const slow: CubeTableBulkAction<Row> = {
      ...DELETE,
      onAction: (_rows, { setLoading }) => {
        setLoading(true);

        return new Promise<void>((resolve) => {
          finish = resolve;
        });
      },
    };

    await mount(<LabelTable others={[slow]} />);
    await pressKey(button('Delete'));
    await userEvent.hover(screen.getByText('row-3'));
    await act(async () => finish());

    await vi.waitFor(() => expect(bar()).toBeNull());
    await vi.waitFor(() => expect(selectAll()).toHaveFocus());
  });

  it('moves to Select all after a key press on Clear selection', async () => {
    await mount(<LabelTable />);
    await pressKey(button('Clear selection'), ' ');

    await vi.waitFor(() => expect(bar()).toBeNull());
    await vi.waitFor(() => expect(selectAll()).toHaveFocus());
  });

  it('moves to the first control of a table with no header', async () => {
    await mount(<LabelTable isHeaderHidden />);
    await pressKey(button('Clear selection'));

    await vi.waitFor(() => expect(bar()).toBeNull());
    await vi.waitFor(() =>
      expect(screen.getAllByRole('checkbox')[0]).toHaveFocus(),
    );
  });

  it('leaves focus where the action moved it', async () => {
    await mount(
      <>
        <input aria-label="Reason" />
        <LabelTable
          others={[
            {
              ...DELETE,
              onAction: () => screen.getByLabelText('Reason').focus(),
            },
          ]}
        />
      </>,
    );
    await pressKey(button('Delete'));

    await vi.waitFor(() => expect(bar()).toBeNull());
    await act(() => wait(100));
    expect(screen.getByLabelText('Reason')).toHaveFocus();
  });

  it('changes nothing after a mouse press', async () => {
    await mount(<LabelTable />);
    // A key press before it doesn't count.
    await pressKey(button('Clear selection'), '{Shift}');
    await userEvent.click(button('Clear selection'));

    await vi.waitFor(() => expect(bar()).toBeNull());
    await act(() => wait(100));
    expect(document.body).toHaveFocus();
  });

  it('changes nothing when a row’s own checkbox clears the selection', async () => {
    await mount(<LabelTable defaultSelectedKeys={['r0']} />);
    const box = screen.getAllByRole('checkbox', { name: 'Select row' })[0];

    await pressKey(box, ' ');

    await vi.waitFor(() => expect(bar()).toBeNull());
    await act(() => wait(100));
    expect(box).toHaveFocus();
  });
});

/** Focuses the page's own field as the dialog that holds it unmounts. */
function FocusReasonOnClose() {
  useLayoutEffect(() => () => screen.getByLabelText('Reason').focus(), []);

  return null;
}

/** A dialog's content, with a button that opens one more dialog. */
function NestedDialog() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button onPress={() => setIsOpen(true)}>Details</Button>
      <DialogContainer isOpen={isOpen} onDismiss={() => setIsOpen(false)}>
        <Dialog aria-label="Details">All of it goes</Dialog>
      </DialogContainer>
    </>
  );
}

/**
 * A table whose Delete asks for confirmation. It clears the selection `delay`
 * ms after the confirm, or, with no `delay`, as soon as the dialog opens.
 */
function ConfirmTable({
  delay,
  content = 'They go for good',
  ...props
}: {
  delay?: number;
  content?: React.ReactNode;
  width?: number;
}) {
  const { open } = useAlertDialogAPI();

  const onAction: CubeTableBulkAction<Row>['onAction'] = async (
    _rows,
    { setLoading },
  ) => {
    const answer = open({
      title: 'Delete the items?',
      content,
      actions: { confirm: { children: 'Confirm' }, cancel: true },
    });

    if (delay == null) return;

    await answer;
    setLoading(true);
    await wait(delay);
  };

  return (
    <>
      <input aria-label="Reason" />
      <LabelTable {...props} others={[{ ...DELETE, onAction }]} />
    </>
  );
}

/**
 * A table whose Delete opens the page's own dialog and clears the selection at
 * once. The dialog's button closes it and opens another. With `hasField`, a text
 * field takes focus instead, in the commit that removes the bar.
 */
function TwoDialogsTable({
  hasField,
  ...props
}: {
  width?: number;
  hasField?: boolean;
}) {
  const [keys, setKeys] = useState<Key[] | 'all'>(['r0', 'r1']);
  const [step, setStep] = useState<'confirm' | 'done' | null>(null);
  const close = () => setStep(null);

  const onAction = () => {
    setKeys([]);
    setStep('confirm');
  };

  return (
    <>
      <LabelTable
        {...props}
        selectedKeys={keys}
        others={[{ ...DELETE, onAction }]}
        onSelectionChange={setKeys}
      />
      <DialogContainer isOpen={step === 'confirm'} onDismiss={close}>
        <Dialog role="alertdialog" aria-label="Delete the items?">
          {hasField && <TextInput autoFocus aria-label="Reason" />}
          <Button autoFocus={!hasField} onPress={() => setStep('done')}>
            Confirm
          </Button>
        </Dialog>
      </DialogContainer>
      <DialogContainer isOpen={step === 'done'} onDismiss={close}>
        <Dialog aria-label="Deleted">
          <Button autoFocus>Undo</Button>
        </Dialog>
      </DialogContainer>
    </>
  );
}

const dialog = (role = 'alertdialog') => screen.queryByRole(role);

/** Past React Aria's frame, in which it returns focus, and the bar's own. */
async function dialogGone() {
  await vi.waitFor(() => expect(dialog()).toBeNull());
  await act(nextFrame);
  await act(nextFrame);
  await act(nextFrame);
}

describe('ItemTable focus after a bulk action that opened a dialog', () => {
  beforeEach(() => page.viewport(1200, 800));

  describe.each(FORMS)('%s', (_, isFolded) => {
    const width = isFolded ? PHONE : WIDE;

    async function openConfirm(ui: React.ReactElement) {
      await mount(ui);
      await pressKey(isFolded ? await focusFolded('Delete') : button('Delete'));
      await vi.waitFor(() => expect(button('Confirm')).toHaveFocus());
    }

    // While the dialog is open or in its exit, and after it.
    it.each([0, 150, 600])(
      'moves to Select all when a confirmed request takes %i ms',
      async (delay) => {
        await openConfirm(<ConfirmTable width={width} delay={delay} />);
        await userEvent.keyboard('{Enter}');

        await dialogGone();
        await vi.waitFor(() => expect(bar()).toBeNull());
        await vi.waitFor(() => expect(selectAll()).toHaveFocus());
      },
    );

    it('moves to Select all when Escape closes the dialog', async () => {
      await openConfirm(<ConfirmTable width={width} />);
      expect(screen.queryByText('2 selected')).toBeNull();
      await userEvent.keyboard('{Escape}');

      await dialogGone();
      expect(selectAll()).toHaveFocus();
    });

    it('waits for a dialog opened from that dialog', async () => {
      await openConfirm(
        <ConfirmTable width={width} content={<NestedDialog />} />,
      );
      await pressKey(button('Details'));
      await vi.waitFor(() =>
        expect(dialog('dialog')).toContainElement(
          document.activeElement as HTMLElement,
        ),
      );
      await userEvent.keyboard('{Escape}');
      await vi.waitFor(() => expect(button('Details')).toHaveFocus());
      await userEvent.keyboard('{Escape}');

      await dialogGone();
      expect(selectAll()).toHaveFocus();
    });

    it('moves to Select all when the selection clears as the dialog opens', async () => {
      await openConfirm(<TwoDialogsTable width={width} />);
      await userEvent.keyboard('{Escape}');

      await dialogGone();
      expect(selectAll()).toHaveFocus();
    });

    it('moves to Select all when a field takes focus as the bar goes', async () => {
      await mount(<TwoDialogsTable hasField width={width} />);
      await pressKey(isFolded ? await focusFolded('Delete') : button('Delete'));
      await vi.waitFor(() =>
        expect(screen.getByLabelText('Reason')).toHaveFocus(),
      );
      await userEvent.keyboard('{Escape}');

      await dialogGone();
      expect(selectAll()).toHaveFocus();
    });

    it('waits for a dialog that takes over from that dialog', async () => {
      await openConfirm(<TwoDialogsTable width={width} />);
      await userEvent.keyboard('{Enter}');
      await dialogGone();
      expect(button('Undo')).toHaveFocus();
      await userEvent.keyboard('{Escape}');

      await vi.waitFor(() => expect(dialog('dialog')).toBeNull());
      await vi.waitFor(() => expect(selectAll()).toHaveFocus());
    });

    it('leaves focus where the page put it', async () => {
      await openConfirm(
        <ConfirmTable width={width} content={<FocusReasonOnClose />} />,
      );
      await userEvent.keyboard('{Enter}');

      await dialogGone();
      expect(screen.getByLabelText('Reason')).toHaveFocus();
    });

    it('changes nothing after a mouse press', async () => {
      await mount(<ConfirmTable width={width} />);

      if (isFolded) {
        await userEvent.click(actionsTrigger());
        await userEvent.click(
          await screen.findByRole('menuitem', { name: 'Delete' }),
        );
      } else {
        await userEvent.click(button('Delete'));
      }

      await vi.waitFor(() => expect(button('Confirm')).toHaveFocus());
      await userEvent.keyboard('{Escape}');

      await dialogGone();
      expect(document.body).toHaveFocus();
    });
  });
});
