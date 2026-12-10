import { FocusableRef } from '@react-types/shared';
import { tasty } from '@tenphi/tasty';
import { createContext, forwardRef, useContext } from 'react';

import { CubeItemActionProps, ItemAction } from '../ItemAction/ItemAction';

/** What a `RowAction` takes from the body row it sits in. */
interface RowActionContextValue {
  /** `0` in the table's resting row, `-1` elsewhere, as the row's `⋮`. */
  tabIndex: number;
  isDisabled: boolean;
}

/** Provided by `TableView` around each body row's cells. */
export const RowActionContext = createContext<RowActionContextValue | null>(
  null,
);

const RowActionElement = tasty(ItemAction, {
  styles: {
    // `theme` is `ItemAction`'s own (`item-themes.ts`).
    transition: 'theme, opacity',
    // `autoHideRowActions`: the row's `$row-actions-shown` says whether its
    // actions show (`styled.ts`, `Row`), since a state key here would ask about
    // this button, not its row. Outside a table it is unset, so the action
    // shows. A pressed action stays, and an open menu presses its trigger, so
    // the `⋮` stays while focus is in its menu. Opacity alone, so a hidden
    // action keeps its place, its tab stop and its accessible name.
    opacity: {
      // oxlint-disable-next-line tasty/valid-custom-property -- declared by the table's `Row` (`styled.ts`) and inherited; the fallback covers an action outside a table
      '': '($row-actions-shown, 1)',
      'pressed | !auto-hide': 1,
    },
  },
});

export interface CubeTableRowActionProps extends CubeItemActionProps {
  /**
   * Whether the action hides with the row's `⋮` while the table's
   * `autoHideRowActions` is on. `false` keeps this one shown, for a state the
   * row should always show, such as a starred row's star. Every action shows in
   * a table without `autoHideRowActions`.
   * @default true
   */
  autoHide?: boolean;
}

/**
 * An icon action on a table row, as `ItemTable.RowAction`: an `ItemAction`
 * that hides and shows with the row's `⋮` under `autoHideRowActions`, in a
 * cell's `render` or in `primaryRowAction`, beside the `⋮`.
 *
 * Like the `⋮`, it is in the tab order only in the table's resting row, so Tab
 * from a row reaches that row's actions rather than every row's, and a disabled
 * row disables it. Its own `tabIndex` and `isDisabled` win over both.
 */
export const RowAction = forwardRef(function RowAction(
  props: CubeTableRowActionProps,
  ref: FocusableRef<HTMLElement>,
) {
  const { autoHide = true, mods, tabIndex, isDisabled, ...rest } = props;
  const row = useContext(RowActionContext);

  return (
    <RowActionElement
      ref={ref}
      {...rest}
      tabIndex={tabIndex ?? row?.tabIndex}
      // `undefined` rather than `false` on an enabled row, so an
      // `ItemActionProvider` around a custom cell still disables it.
      isDisabled={isDisabled ?? (row?.isDisabled || undefined)}
      mods={{ 'auto-hide': autoHide, ...mods }}
    />
  );
});
