import { CalendarDate } from '@internationalized/date';
import { CalendarState, RangeCalendarState } from 'react-stately';

export interface AdjacentMonthDaysOptions {
  /**
   * Whether the previous month's days can be picked.
   * @default true
   */
  allowsPreviousMonth?: boolean;
}

/**
 * React Stately disables the days of the adjacent months that fill the grid's
 * first and last weeks. UI Kit lets a user pick one whenever the calendar would
 * accept it: enabled, and within `minValue` / `maxValue`. Focus then moves to
 * it, so the grid shows its month, as the arrow keys do at a month's edge.
 *
 * Wrap the state before `useCalendar` / `useRangeCalendar`: React Aria keys the
 * data its cells share by the state object those hooks receive.
 */
export function withAdjacentMonthDays<
  T extends CalendarState | RangeCalendarState,
>(state: T, { allowsPreviousMonth = true }: AdjacentMonthDaysOptions = {}): T {
  let { start, end } = state.visibleRange;

  return {
    ...state,
    isCellDisabled: (date: CalendarDate) =>
      state.isDisabled ||
      state.isInvalid(date) ||
      (!allowsPreviousMonth && date.compare(start) < 0),
    // An adjacent day never looks selected, so it isn't announced as selected.
    isSelected: (date: CalendarDate) => state.isSelected(date),
    // Hovering a day mid-range focuses it, and focusing an adjacent day would
    // page the grid under the pointer.
    ...('highlightDate' in state && {
      highlightDate: (date: CalendarDate) => {
        if (date.compare(start) >= 0 && date.compare(end) <= 0) {
          state.highlightDate(date);
        }
      },
    }),
  };
}
