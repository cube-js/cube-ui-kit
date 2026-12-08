import { CalendarDate } from '@internationalized/date';
import { useEffect, useEffectEvent, useRef } from 'react';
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
  let isRange = 'anchorDate' in state;
  // A range calendar focuses the pressed day as the press starts, and
  // focusing an adjacent day pages the grid under the pointer: React Aria
  // would then end the press on whatever day took its place, or on none. So
  // while a press lasts, focus stops at the visible month's edge, and the day
  // it was headed for waits here until the press ends.
  let isPressing = useRef(false);
  let pendingFocus = useRef<CalendarDate | null>(null);

  let showPendingFocus = useEffectEvent(() => {
    let date = pendingFocus.current;

    isPressing.current = false;
    pendingFocus.current = null;

    if (date) {
      state.setFocusedDate(date);
    }
  });

  useEffect(() => {
    if (!isRange) {
      return;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;

    let stopListening = () => {
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('click', click, true);
    };
    let endPress = () => {
      stopListening();
      showPendingFocus();
    };
    // React Aria ends a press on the click that follows the release: wait
    // until its handlers have run.
    let click = () => {
      clearTimeout(timer);
      timer = setTimeout(endPress);
    };
    // A press can also end with no click (a touch that scrolls, a pointer
    // released off the day), and React Aria clicks a long touch press itself
    // after 80ms, so the release waits a little longer than that.
    let release = () => {
      clearTimeout(timer);
      timer = setTimeout(endPress, 100);
    };
    let press = () => {
      clearTimeout(timer);
      stopListening();
      isPressing.current = true;
      pendingFocus.current = null;
      window.addEventListener('pointerup', release);
      window.addEventListener('pointercancel', release);
      // Capture phase: React Aria stops the click from bubbling.
      window.addEventListener('click', click, true);
    };

    // Capture phase: before the calendar handles the press.
    window.addEventListener('pointerdown', press, true);

    return () => {
      clearTimeout(timer);
      stopListening();
      window.removeEventListener('pointerdown', press, true);
    };
  }, [isRange]);

  let { start, end } = state.visibleRange;
  let isAdjacent = (date: CalendarDate) =>
    date.compare(start) < 0 || date.compare(end) > 0;
  let toVisibleMonth = (date: CalendarDate) =>
    date.compare(start) < 0 ? start : date.compare(end) > 0 ? end : date;

  let calendar = {
    ...state,
    isCellDisabled: (date: CalendarDate) =>
      state.isDisabled ||
      state.isInvalid(date) ||
      (!allowsPreviousMonth && date.compare(start) < 0),
    // Delegate: the single-date state's `isSelected` calls
    // `this.isCellDisabled`, and the original still disables adjacent days, so
    // a value on one isn't marked selected, matching how the cell looks.
    isSelected: (date: CalendarDate) => state.isSelected(date),
  };

  if (!isRange) {
    return calendar as T;
  }

  let range = state as RangeCalendarState;

  return {
    ...calendar,
    setFocusedDate(date: CalendarDate) {
      if (isPressing.current && isAdjacent(date)) {
        pendingFocus.current = date;
      }

      range.setFocusedDate(toVisibleMonth(date));
    },
    // Hovering a day mid-range highlights it by focusing it, so an adjacent
    // day highlights up to the visible month's edge.
    highlightDate(date: CalendarDate) {
      if (range.anchorDate) {
        pendingFocus.current =
          isPressing.current && isAdjacent(date) ? date : null;
      }

      range.highlightDate(toVisibleMonth(date));
    },
    // A press released off the calendar ends the range on the focused day:
    // the day the press was headed for, when it waits.
    commitSelection() {
      if (range.isDragging && pendingFocus.current) {
        range.selectDate(pendingFocus.current);
      } else {
        range.commitSelection();
      }
    },
  } as T;
}
