import { FocusableRef } from '@react-types/shared';
import { Styles } from '@tenphi/tasty';
import { createContext, useContext } from 'react';

import { mergeStyleLayers } from '../../utils/styles';
import { CubeItemActionProps, ItemAction } from '../ItemAction/ItemAction';

/** What a `RowAction` takes from the body row it sits in. */
interface RowActionContextValue {
  /**
   * `0` on the row holding the table's row tab stop and `-1` on another row
   * the arrow keys reach, so Tab from a focused row reaches its own actions.
   * Unset on any other row: the natural tab order of a button in a cell.
   */
  tabIndex: number | undefined;
  isDisabled: boolean;
}

/** Provided by `TableRowCells` around each body row's cells. */
export const RowActionContext = createContext<RowActionContextValue | null>(
  null,
);

const ROW_ACTION_STYLES: Styles = {
  // `theme` is `ItemAction`'s own (`item-themes.ts`).
  transition: 'theme, opacity',
  // `autoHideRowActions`: the row's `$row-actions-shown` says whether its
  // actions show (`styled.ts`, `Row`), since a state key here would ask about
  // this button, not its row. Outside a table it is unset, so the action
  // shows. A pressed action stays, and an open menu presses its trigger, so
  // the `⋮` stays while focus is in its menu. Opacity alone, so a hidden
  // action keeps its place, its tab stop and its accessible name.
  opacity: {
    '': '($row-actions-shown, 1)',
    'pressed | !auto-hide': 1,
  },
};

export interface CubeTableRowActionProps extends CubeItemActionProps {
  ref?: FocusableRef<HTMLElement>;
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
 * In a row the arrow keys reach, it is in the tab order only while the row
 * holds the table's tab stop, as the `⋮` is, so Tab from a row reaches that
 * row's actions rather than every row's. Elsewhere it keeps the natural tab
 * order. A disabled row disables it. Its own `tabIndex` and `isDisabled` win.
 */
export function RowAction(props: CubeTableRowActionProps) {
  const {
    ref,
    autoHide = true,
    mods,
    styles,
    tabIndex,
    isDisabled,
    ...rest
  } = props;
  const row = useContext(RowActionContext);

  return (
    <ItemAction
      ref={ref}
      {...rest}
      // Layers keep a consumer's `null` resets (coding.md, Tasty lint rules).
      styles={mergeStyleLayers(ROW_ACTION_STYLES, styles)}
      tabIndex={tabIndex ?? row?.tabIndex}
      // `undefined` rather than `false` on an enabled row, so an
      // `ItemActionProvider` around a custom cell still disables it.
      isDisabled={isDisabled ?? (row?.isDisabled || undefined)}
      mods={{ 'auto-hide': autoHide, ...mods }}
    />
  );
}
