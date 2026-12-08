import { createCalendar } from '@internationalized/date';
import { createDOMRef } from '@react-spectrum/utils';
import { FocusableRef } from '@react-types/shared';
import { forwardRef, useImperativeHandle, useRef } from 'react';
import {
  AriaRangeCalendarProps,
  DateValue,
  useLocale,
  useRangeCalendar,
} from 'react-aria';
import { useRangeCalendarState } from 'react-stately';

import { useProviderProps } from '../../providers/Provider';

import { CalendarPanel } from './CalendarPanel';
import { CalendarCoreProps, RangeCalendarValueProps } from './types';
import { useAdjacentMonthDays } from './use-adjacent-month-days';

export interface CubeRangeCalendarProps<T extends DateValue = DateValue>
  extends
    Omit<
      AriaRangeCalendarProps<T>,
      keyof CalendarCoreProps | keyof RangeCalendarValueProps
    >,
    CalendarCoreProps,
    RangeCalendarValueProps {}

function RangeCalendar<T extends DateValue>(
  props: CubeRangeCalendarProps<T>,
  ref: FocusableRef<HTMLElement>,
) {
  props = useProviderProps(props);

  let { locale } = useLocale();
  let state = useAdjacentMonthDays(
    useRangeCalendarState({
      ...props,
      locale,
      createCalendar,
    }),
    // With unavailable dates, React Stately's range selection can't reach a
    // day before the visible month.
    { allowsPreviousMonth: !props.isDateUnavailable },
  );

  let domRef = useRef(null);
  useImperativeHandle(ref, () => ({
    ...createDOMRef(domRef),
    focus() {
      state.setFocused(true);
    },
  }));

  let { calendarProps, prevButtonProps, nextButtonProps, title } =
    useRangeCalendar(props, state, domRef);

  return (
    <CalendarPanel
      elementRef={domRef}
      state={state}
      title={title}
      calendarProps={calendarProps}
      prevButtonProps={prevButtonProps}
      nextButtonProps={nextButtonProps}
      hasMonthYearNavigation={props.hasMonthYearNavigation}
    />
  );
}

const _RangeCalendar = forwardRef(RangeCalendar);

_RangeCalendar.displayName = 'RangeCalendar';

export { _RangeCalendar as RangeCalendar };
