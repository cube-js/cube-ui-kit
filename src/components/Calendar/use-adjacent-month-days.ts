import { CalendarDate } from '@internationalized/date';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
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
 * it, so the grid shows its month, as the arrow keys do at a month's edge. One
 * in the selection, or in the range being picked, is marked selected.
 *
 * Wrap the state before `useCalendar` / `useRangeCalendar`: React Aria keys the
 * data its cells share by the state object those hooks receive.
 */
export function useAdjacentMonthDays<
  T extends CalendarState | RangeCalendarState,
>(state: T, { allowsPreviousMonth = true }: AdjacentMonthDaysOptions = {}): T {
  let isRange = 'anchorDate' in state;
  // A mouse or touch press that starts a range on a day, or grabs the
  // range's start or end, focuses that day at once, and focusing an adjacent
  // day pages the grid under the pointer. React Aria's `usePress` ends the
  // press on the click that follows (`onClick`, not `onPointerUp`), and the
  // cell reads its date then; cells are keyed by position, so after paging the
  // press would end on whatever day took its place, or on none. So from such a
  // press's start until it ends, focus stops at the visible month's edge, and
  // the day it was headed for waits here.
  let holdsFocus = useRef(false);
  let pendingFocus = useRef<CalendarDate | null>(null);
  // React Stately draws the range being picked from its anchor to the focused
  // day. While focus stops at the month's edge for an adjacent day (hovered,
  // or under a press), the range reaches that day instead.
  let [adjacentEnd, setAdjacentEnd] = useState<CalendarDate | null>(null);

  let showPendingFocus = useEffectEvent(() => {
    let date = pendingFocus.current;

    holdsFocus.current = false;
    pendingFocus.current = null;
    setAdjacentEnd(null);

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
    // A touch press can also end with no click: cancelled (the page scrolls),
    // or dragged to another day. And iOS and Android fire no click after a
    // long press: `usePress` clicks the day itself 80ms after the release, so
    // the release waits a little longer than that.
    let release = () => {
      clearTimeout(timer);
      timer = setTimeout(endPress, 100);
    };
    let press = () => {
      clearTimeout(timer);
      stopListening();
      holdsFocus.current = false;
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
  let isOutsideMonth = (date: CalendarDate) =>
    date.compare(start) < 0 || date.compare(end) > 0;
  let toVisibleMonth = (date: CalendarDate) =>
    date.compare(start) < 0 ? start : date.compare(end) > 0 ? end : date;

  // The single-date state's `isSelected` calls `this.isCellDisabled`, so a value
  // on an adjacent day is selected through this override.
  let calendar = {
    ...state,
    isCellDisabled: (date: CalendarDate) =>
      state.isDisabled ||
      state.isInvalid(date) ||
      (!allowsPreviousMonth && date.compare(start) < 0),
  };

  if (!isRange) {
    return calendar as T;
  }

  let range = state as RangeCalendarState;
  let { anchorDate, focusedDate } = range;

  // A range that ends or is dropped (Escape, a blur) takes the day with it.
  if (!anchorDate && adjacentEnd) {
    setAdjacentEnd(null);
  }

  // Only while focus is still on the edge day `adjacentEnd` stands for: a
  // change of month or a move by key hands the range back to focus.
  let reachedEnd =
    anchorDate &&
    adjacentEnd &&
    focusedDate.compare(toVisibleMonth(adjacentEnd)) === 0
      ? adjacentEnd
      : null;
  let highlightedRange =
    anchorDate && reachedEnd
      ? anchorDate.compare(reachedEnd) < 0
        ? { start: anchorDate, end: reachedEnd }
        : { start: reachedEnd, end: anchorDate }
      : range.highlightedRange;

  return {
    ...calendar,
    highlightedRange,
    // The range state's own `isSelected` reads its own `highlightedRange` and
    // the original `isCellDisabled`, which disables adjacent days.
    isSelected: (date: CalendarDate) =>
      !!highlightedRange &&
      date.compare(highlightedRange.start) >= 0 &&
      date.compare(highlightedRange.end) <= 0 &&
      !calendar.isCellDisabled(date) &&
      !range.isCellUnavailable(date),
    // Such a press calls one of these before it focuses the day:
    // `setAnchorDate` when it grabs the range's start or end, `setDragging(true)`
    // when it starts a range (on touch, once held for 200ms). Any other press
    // on a day focuses it on the click, after reading its date (or, read-only,
    // selects nothing), and a press elsewhere (the month list) moves focus at
    // once: none of them needs the hold.
    setAnchorDate(date: CalendarDate | null) {
      if (date) {
        holdsFocus.current = true;
      }

      range.setAnchorDate(date);
    },
    setDragging(isDragging: boolean) {
      if (isDragging) {
        holdsFocus.current = true;
      }

      range.setDragging(isDragging);
    },
    setFocusedDate(date: CalendarDate) {
      if (holdsFocus.current && isOutsideMonth(date)) {
        pendingFocus.current = date;
        setAdjacentEnd(date);
        range.setFocusedDate(toVisibleMonth(date));

        return;
      }

      // Every day calls this once it takes DOM focus, as when an arrow key
      // moves to it: focus moving off the month's edge hands the range back to
      // the focused day. The edge day's own call keeps it on the adjacent day.
      if (adjacentEnd && date.compare(toVisibleMonth(adjacentEnd)) !== 0) {
        setAdjacentEnd(null);
      }

      range.setFocusedDate(date);
    },
    // Hovering a day mid-range highlights it by focusing it, so an adjacent
    // day is focused at the visible month's edge, and the range reaches it
    // through `adjacentEnd`. During a held drag, the adjacent day under the
    // pointer waits to be shown when the press ends; back in the month,
    // nothing waits.
    highlightDate(date: CalendarDate) {
      if (range.anchorDate) {
        let isAdjacent = isOutsideMonth(date);

        setAdjacentEnd(isAdjacent ? date : null);
        pendingFocus.current = holdsFocus.current && isAdjacent ? date : null;
      }

      range.highlightDate(toVisibleMonth(date));
    },
    // A press released off the calendar, or a click or Tab away from it, ends
    // the range on the focused day: on the range drawn to an adjacent day
    // instead, or on the day a press was headed for, when it waits.
    commitSelection() {
      let date =
        range.isDragging && pendingFocus.current
          ? pendingFocus.current
          : reachedEnd;

      if (date) {
        range.selectDate(date);
      } else {
        range.commitSelection();
      }
    },
  } as T;
}
