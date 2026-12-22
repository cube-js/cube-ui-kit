import { renderWithRoot, screen, waitFor } from '../../test';
import { centerOf, tapAt, useTouchEmulation } from '../../test/touch';
import { ItemButton } from '../ItemButton/ItemButton';

import { Item } from './Item';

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

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it.each(['collapse', 'preserve'] as const)(
    'shows an ItemButton’s actions at rest with `%s`, and a tap runs the action, not the row',
    async (hiddenActionsSpace) => {
      const onRowPress = vi.fn();
      const onPress = vi.fn();

      renderWithRoot(
        <ItemButton
          qa="Row"
          width="240px"
          autoHideActions
          hiddenActionsSpace={hiddenActionsSpace}
          actions={
            <ItemButton.Action qa="Action" aria-label="Pin" onPress={onPress} />
          }
          onPress={onRowPress}
        >
          A row label long enough to run under its actions
        </ItemButton>,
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

      expect(onPress).toHaveBeenCalledTimes(1);
      expect(onRowPress).not.toHaveBeenCalled();
      expect(labelRight()).toBe(labelAtRest);

      await tapAt(centerOf(slot(row, 'Label')));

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
