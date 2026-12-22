import { act, renderWithRoot, screen, waitFor } from '../../test';
import { centerOf, tapAt, useTouchEmulation } from '../../test/touch';
import { ItemButton } from '../ItemButton/ItemButton';
import { Menu } from '../Menu/Menu';
import { MenuTrigger } from '../Menu/MenuTrigger';

import { Item } from './Item';

/** Past the click React Aria synthesizes 80 ms after a lift with no click. */
function settle() {
  return act(() => new Promise((resolve) => setTimeout(resolve, 300)));
}

describe('Item actions on a touch screen', () => {
  useTouchEmulation();

  /**
   * React Aria ends a touch press from a `pointerup` listener on the
   * document, which also marks the finger as off the action before the
   * `pointerleave` that follows the lift. The actions slot stopped
   * `pointerup` on its way there, so that leave ended the press as a miss.
   */
  it('runs an action on a tap', async () => {
    const onPress = vi.fn();

    renderWithRoot(
      <Item
        actions={
          <Item.Action qa="RowAction" onPress={onPress}>
            Settings
          </Item.Action>
        }
      >
        Name
      </Item>,
    );

    await tapAt(centerOf(screen.getByTestId('RowAction')));

    await waitFor(() => expect(onPress).toHaveBeenCalledTimes(1), {
      timeout: 2000,
    });
  });

  it('opens an action’s menu on a tap', async () => {
    renderWithRoot(
      <Item
        actions={
          <MenuTrigger>
            <Item.Action qa="RowAction">More</Item.Action>
            <Menu>
              <Menu.Item key="rename">Rename</Menu.Item>
            </Menu>
          </MenuTrigger>
        }
      >
        Name
      </Item>,
    );

    await tapAt(centerOf(screen.getByTestId('RowAction')));

    // Bounded below the test timeout, so a menu that never opens reports
    // the missing menu rather than a timeout.
    expect(
      await screen.findByRole('menu', {}, { timeout: 2000 }),
    ).toBeInTheDocument();
  });

  it('runs a menu item’s action on a tap, not the item', async () => {
    const onPress = vi.fn();
    const onAction = vi.fn();

    renderWithRoot(
      <Menu aria-label="Rows" onAction={onAction}>
        <Menu.Item
          key="row"
          actions={
            <Menu.Item.Action qa="RowAction" onPress={onPress}>
              Settings
            </Menu.Item.Action>
          }
        >
          Row
        </Menu.Item>
      </Menu>,
    );

    await tapAt(centerOf(screen.getByTestId('RowAction')));

    await waitFor(() => expect(onPress).toHaveBeenCalled(), {
      timeout: 2000,
    });
    await settle();
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onAction).not.toHaveBeenCalled();
  });
});

/**
 * `autoHideActions` hides a row's actions until it is hovered or focused. A
 * touch screen has no hover and a tap runs the row, so there they show at rest.
 */
describe('Auto-hidden actions on a touch screen', () => {
  useTouchEmulation();

  const slot = (row: HTMLElement, name: string) =>
    row.querySelector<HTMLElement>(`[data-element="${name}"]`)!;

  /** The action is visible, and a finger at its centre lands on it. */
  async function expectShown(action: HTMLElement) {
    expect(matchMedia('(hover: none)').matches).toBe(true);

    await waitFor(() => {
      const { x, y } = centerOf(action);

      expect(action.contains(document.elementFromPoint(x, y))).toBe(true);
      expect(
        getComputedStyle(action.closest('[data-element="Actions"]')!).opacity,
      ).toBe('1');
    });
  }

  it('shows an Item’s actions at rest, and a tap runs the action, not the row', async () => {
    const onRowClick = vi.fn();
    const onPress = vi.fn();

    renderWithRoot(
      <div onClick={onRowClick}>
        <Item
          qa="Row"
          width="240px"
          autoHideActions
          actions={
            <Item.Action qa="Action" aria-label="Pin" onPress={onPress} />
          }
        >
          A row label long enough to run under its actions
        </Item>
      </div>,
    );

    const action = screen.getByTestId('Action');

    await expectShown(action);

    const label = slot(screen.getByTestId('Row'), 'Label');

    expect(label.getBoundingClientRect().right).toBeLessThanOrEqual(
      action.getBoundingClientRect().left,
    );

    await tapAt(centerOf(action));
    await settle();

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it.each(['collapse', 'preserve'] as const)(
    'shows an ItemButton’s actions at rest with `%s`, and a tap runs the action, not the row',
    async (hiddenActionsSpace) => {
      const onRowPress = vi.fn();
      const onPress = vi.fn();

      renderWithRoot(
        <div style={{ width: 240 }}>
          <ItemButton
            qa="Row"
            autoHideActions
            hiddenActionsSpace={hiddenActionsSpace}
            actions={
              <ItemButton.Action
                qa="Action"
                aria-label="Pin"
                onPress={onPress}
              />
            }
            onPress={onRowPress}
          >
            A row label long enough to run under its actions
          </ItemButton>
        </div>,
      );

      const row = screen.getByTestId('Row');
      const action = screen.getByTestId('Action');
      const labelRight = () => slot(row, 'Label').getBoundingClientRect().right;

      await expectShown(action);
      await waitFor(() =>
        expect(labelRight()).toBeLessThanOrEqual(
          action.getBoundingClientRect().left,
        ),
      );

      const labelAtRest = labelRight();

      await tapAt(centerOf(action));
      await settle();

      expect(onPress).toHaveBeenCalledTimes(1);
      expect(onRowPress).not.toHaveBeenCalled();
      expect(labelRight()).toBe(labelAtRest);

      await tapAt(centerOf(slot(row, 'Label')));
      await settle();

      expect(onRowPress).toHaveBeenCalledTimes(1);
      expect(onPress).toHaveBeenCalledTimes(1);
    },
  );

  it('keeps the suffix beside the actions that take its place on hover', async () => {
    renderWithRoot(
      <Item
        qa="Row"
        width="240px"
        autoHideActions
        hiddenActionsSpace="suffix"
        suffix={<span>TIMESTAMPTZ</span>}
        actions={<Item.Action qa="Action" aria-label="Copy name" />}
      >
        created_at
      </Item>,
    );

    const action = screen.getByTestId('Action');
    const suffix = slot(screen.getByTestId('Row'), 'Suffix');

    await expectShown(action);

    expect(getComputedStyle(suffix).opacity).toBe('1');
    expect(suffix.getBoundingClientRect().right).toBeLessThanOrEqual(
      action.getBoundingClientRect().left,
    );
  });
});
