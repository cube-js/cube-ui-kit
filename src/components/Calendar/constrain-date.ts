import {
  CalendarDate,
  toCalendar,
  toCalendarDate,
} from '@internationalized/date';
import { DateValue } from 'react-aria';

/**
 * `date`, moved into `minValue`–`maxValue` in its own calendar system. A
 * period panel's focused date stays in that range, as React Aria's calendar
 * keeps its own, so paging or an arrow key past the first or last allowed
 * period lands on it instead of on a period that can't be picked.
 */
export function constrainDate(
  date: CalendarDate,
  minValue?: DateValue | null,
  maxValue?: DateValue | null,
): CalendarDate {
  let bound =
    minValue && date.compare(minValue) < 0
      ? minValue
      : maxValue && date.compare(maxValue) > 0
        ? maxValue
        : null;

  return bound ? toCalendar(toCalendarDate(bound), date.calendar) : date;
}
