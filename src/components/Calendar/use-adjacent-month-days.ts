import { CalendarDate, isSameDay } from '@internationalized/date';
import { useRef } from 'react';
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
export function useAdjacentMonthDays<
  T extends CalendarState | RangeCalendarState,
>(state: T, { allowsPreviousMonth = true }: AdjacentMonthDaysOptions = {}): T {
  // The adjacent day a press started a range on, until the range ends.
  let adjacentAnchor = useRef<CalendarDate | null>(null);
  let { start, end } = state.visibleRange;
  let isAdjacent = (date: CalendarDate) =>
    date.compare(start) < 0 || date.compare(end) > 0;

  let calendar = {
    ...state,
    isCellDisabled: (date: CalendarDate) =>
      state.isDisabled ||
      state.isInvalid(date) ||
      (!allowsPreviousMonth && date.compare(start) < 0),
    // Delegate: a calendar's `isSelected` calls `this.isCellDisabled`, and the
    // original still disables adjacent days, so a value on one isn't marked
    // selected, matching how the cell looks.
    isSelected: (date: CalendarDate) => state.isSelected(date),
  };

  if (!('anchorDate' in state)) {
    return calendar as T;
  }

  let range: RangeCalendarState = state;

  return {
    ...calendar,
    selectDate(date: CalendarDate) {
      // With no anchor, the day starts a range; otherwise it ends one.
      adjacentAnchor.current =
        !range.anchorDate && isAdjacent(date) ? date : null;
      range.selectDate(date);
    },
    // A press on an adjacent day starts a range and pages the grid to its
    // month while the button is still down. When that month has a row less,
    // the pointer lifts over no day, and React Aria ends the range right
    // there. Skip that, unless the pointer has moved on to another day, so the
    // next press ends the range.
    commitSelection() {
      let anchor = adjacentAnchor.current;

      if (
        anchor &&
        range.isDragging &&
        range.anchorDate &&
        isSameDay(range.anchorDate, anchor) &&
        isSameDay(range.focusedDate, anchor)
      ) {
        return;
      }

      adjacentAnchor.current = null;
      range.commitSelection();
    },
    // Hovering a day mid-range highlights it by focusing it, and focusing an
    // adjacent day would page the grid under the pointer. Highlight up to the
    // visible month's edge instead.
    highlightDate: (date: CalendarDate) =>
      range.highlightDate(
        date.compare(start) < 0 ? start : date.compare(end) > 0 ? end : date,
      ),
  } as T;
}
