import { CalendarDate } from '@internationalized/date';
import { screen } from '@testing-library/react';

import {
  act,
  fireEvent,
  renderWithRoot,
  userEvent,
  waitFor,
  within,
} from '../../test';

import { Calendar } from './Calendar';
import { PeriodCalendar } from './PeriodCalendar';
import { RangeCalendar } from './RangeCalendar';

vi.mock('../../hooks/use-warn');

const heading = (container: HTMLElement) =>
  within(container).getByRole('heading', { level: 6 });

// Which of these days are marked selected, checking that a screen reader hears
// the same. A range end's name starts with the range, and a selected day's ends
// with "selected".
const selectedOf = (container: HTMLElement, days: string[]) =>
  days.filter((name) => {
    const day = within(container).getByRole('button', {
      name: new RegExp(`${name}( selected)?$`),
    });
    const isMarked = day.hasAttribute('data-selected');

    expect(
      day.closest('[role="gridcell"]')?.hasAttribute('aria-selected'),
    ).toBe(isMarked);

    return isMarked;
  });

describe('<Calendar />', () => {
  const user = userEvent.setup({ delay: null });

  it('jumps to a month picked from the month panel', async () => {
    const { getByRole, container } = renderWithRoot(
      <Calendar
        aria-label="Date"
        defaultValue={new CalendarDate(2026, 8, 12)}
      />,
    );

    await user.click(getByRole('button', { name: 'August' }));

    const months = await waitFor(() => getByRole('grid', { name: 'Months' }));

    await user.click(within(months).getByRole('button', { name: 'Nov' }));

    await waitFor(() => {
      expect(
        within(heading(container)).getByRole('button', { name: 'November' }),
      ).toBeTruthy();
    });

    // Navigating must not select anything — August 12 is still the only
    // selected day, and November has none.
    expect(container.querySelectorAll('[aria-selected="true"]')).toHaveLength(
      0,
    );
  });

  it('drills year → month → day', async () => {
    const { getByRole, container } = renderWithRoot(
      <Calendar
        aria-label="Date"
        defaultValue={new CalendarDate(2026, 8, 12)}
      />,
    );

    await user.click(getByRole('button', { name: '2026' }));

    const years = await waitFor(() => getByRole('grid', { name: 'Years' }));

    expect(within(years).getByRole('button', { name: '2020' })).toBeTruthy();

    await user.click(within(years).getByRole('button', { name: '2028' }));

    const months = await waitFor(() => getByRole('grid', { name: 'Months' }));

    await user.click(within(months).getByRole('button', { name: 'Mar' }));

    await waitFor(() => {
      const title = heading(container);
      expect(within(title).getByRole('button', { name: 'March' })).toBeTruthy();
      expect(within(title).getByRole('button', { name: '2028' })).toBeTruthy();
    });
  });

  it('returns to the day panel on Escape', async () => {
    const { getByRole, queryByRole } = renderWithRoot(
      <Calendar
        aria-label="Date"
        defaultValue={new CalendarDate(2026, 8, 12)}
      />,
    );

    await user.click(getByRole('button', { name: 'August' }));
    await waitFor(() =>
      expect(getByRole('grid', { name: 'Months' })).toBeTruthy(),
    );

    await user.keyboard('{Escape}');

    await waitFor(() =>
      expect(queryByRole('grid', { name: 'Months' })).toBeNull(),
    );
  });

  it('disables months and years outside the allowed range', async () => {
    const { getByRole } = renderWithRoot(
      <Calendar
        aria-label="Date"
        defaultValue={new CalendarDate(2026, 8, 12)}
        minValue={new CalendarDate(2026, 5, 1)}
        maxValue={new CalendarDate(2026, 9, 30)}
      />,
    );

    await user.click(getByRole('button', { name: 'August' }));

    const months = await waitFor(() => getByRole('grid', { name: 'Months' }));

    expect(within(months).getByRole('button', { name: 'Jan' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(
      within(months).getByRole('button', { name: 'May' }),
    ).not.toHaveAttribute('aria-disabled');
    expect(within(months).getByRole('button', { name: 'Oct' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('hands focus to the month list when the year arrow pressed disables itself', async () => {
    const { getByRole } = renderWithRoot(
      <Calendar
        aria-label="Date"
        defaultValue={new CalendarDate(2017, 5, 10)}
        minValue={new CalendarDate(2016, 2, 1)}
      />,
    );

    await user.click(getByRole('button', { name: 'May' }));

    const months = await waitFor(() => getByRole('grid', { name: 'Months' }));
    const prev = getByRole('button', { name: 'Previous year' });

    act(() => prev.focus());
    await user.keyboard('{Enter}');

    expect(prev).toBeDisabled();
    await waitFor(() =>
      expect(within(months).getByRole('button', { name: 'May' })).toHaveFocus(),
    );
  });

  it('hands focus to the year list when the decade arrow pressed disables itself', async () => {
    const { getByRole } = renderWithRoot(
      <Calendar
        aria-label="Date"
        defaultValue={new CalendarDate(2023, 5, 10)}
        minValue={new CalendarDate(2015, 2, 1)}
      />,
    );

    await user.click(getByRole('button', { name: '2023' }));

    const years = await waitFor(() => getByRole('grid', { name: 'Years' }));
    const prev = getByRole('button', { name: 'Previous years' });

    act(() => prev.focus());
    await user.keyboard('{Enter}');

    expect(prev).toBeDisabled();
    await waitFor(() =>
      expect(within(years).getByRole('button', { name: '2015' })).toHaveFocus(),
    );
  });

  it('omits the month/year navigation when disabled', () => {
    const { queryByRole, getByRole } = renderWithRoot(
      <Calendar
        hasMonthYearNavigation={false}
        aria-label="Date"
        defaultValue={new CalendarDate(2026, 8, 12)}
      />,
    );

    expect(queryByRole('button', { name: 'August' })).toBeNull();
    expect(getByRole('heading', { level: 6 })).toHaveTextContent('August 2026');
  });

  it('selects a day of an adjacent month and shows that month', async () => {
    const onChange = vi.fn();
    const { getByRole, container } = renderWithRoot(
      <Calendar
        aria-label="Date"
        defaultValue={new CalendarDate(2026, 8, 12)}
        onChange={onChange}
      />,
    );

    await user.click(getByRole('button', { name: 'Thursday, July 30, 2026' }));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(String(onChange.mock.calls[0][0])).toBe('2026-07-30');

    await waitFor(() => {
      expect(
        within(heading(container)).getByRole('button', { name: 'July' }),
      ).toBeTruthy();
    });
  });

  it('marks a value on an adjacent-month day as selected', () => {
    const { container } = renderWithRoot(
      <Calendar
        aria-label="Date"
        defaultValue={new CalendarDate(2026, 7, 30)}
        defaultFocusedValue={new CalendarDate(2026, 8, 12)}
      />,
    );

    expect(selectedOf(container, ['Thursday, July 30, 2026'])).toEqual([
      'Thursday, July 30, 2026',
    ]);
  });

  it('keeps adjacent-month days outside minValue / maxValue disabled', () => {
    const { getByRole } = renderWithRoot(
      <Calendar
        aria-label="Date"
        defaultValue={new CalendarDate(2026, 8, 12)}
        minValue={new CalendarDate(2026, 7, 31)}
        maxValue={new CalendarDate(2026, 9, 1)}
      />,
    );

    // React Aria appends "First / Last available date" to the edge days.
    const day = (date: string) =>
      getByRole('button', { name: new RegExp(`^${date}`) });

    expect(day('Thursday, July 30, 2026')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(day('Friday, July 31, 2026')).not.toHaveAttribute('aria-disabled');
    expect(day('Tuesday, September 1, 2026')).not.toHaveAttribute(
      'aria-disabled',
    );
    expect(day('Wednesday, September 2, 2026')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('moves focus across the year boundary with arrow keys', async () => {
    const { getByRole } = renderWithRoot(
      <Calendar
        aria-label="Date"
        defaultValue={new CalendarDate(2026, 8, 12)}
      />,
    );

    await user.click(getByRole('button', { name: 'August' }));
    await waitFor(() =>
      expect(document.activeElement).toBe(getByRole('button', { name: 'Aug' })),
    );

    // Aug → Nov → Feb of the next year.
    await user.keyboard('{ArrowDown}{ArrowDown}');

    await waitFor(() =>
      expect(document.activeElement).toBe(getByRole('button', { name: 'Feb' })),
    );
    expect(getByRole('grid', { name: 'Months' })).toBeTruthy();
    expect(getByRole('button', { name: '2027' })).toBeTruthy();
  });

  it('shows the focus ring on a day focused from the keyboard, not on one pressed', async () => {
    const { getByRole, container } = renderWithRoot(
      <Calendar
        aria-label="Date"
        defaultValue={new CalendarDate(2026, 8, 12)}
      />,
    );

    const day = (date: number) =>
      getByRole('button', { name: new RegExp(`August ${date}, 2026`) });

    await user.click(day(15));

    expect(day(15)).toHaveFocus();
    expect(day(15)).not.toHaveAttribute('data-focused');

    await user.keyboard('{ArrowRight}');

    await waitFor(() => expect(day(16)).toHaveFocus());
    expect(day(16)).toHaveAttribute('data-focused');
    expect(day(15)).not.toHaveAttribute('data-focused');

    await user.click(day(20));

    expect(day(20)).toHaveFocus();
    expect(container.querySelector('[data-focused]')).toBeNull();
  });
});

describe('<RangeCalendar />', () => {
  const user = userEvent.setup({ delay: null });

  const rangeOf = (onChange: ReturnType<typeof vi.fn>) =>
    onChange.mock.calls.map(([{ start, end }]) => `${start} – ${end}`);

  it('ends a range on a day of the next month without paging on hover', async () => {
    const onChange = vi.fn();
    const { getByRole, container } = renderWithRoot(
      <RangeCalendar
        aria-label="Dates"
        defaultFocusedValue={new CalendarDate(2026, 8, 12)}
        onChange={onChange}
      />,
    );

    await user.click(
      getByRole('button', { name: /^Thursday, August 20, 2026/ }),
    );
    await user.hover(
      getByRole('button', { name: /^Wednesday, September 2, 2026/ }),
    );

    // Hovering highlights a range by moving focus, which would page the grid:
    // focus stops at the month's edge, and the range still reaches the day.
    expect(heading(container)).toHaveTextContent('August');
    expect(
      selectedOf(container, [
        'Monday, August 31, 2026',
        'Tuesday, September 1, 2026',
        'Wednesday, September 2, 2026',
        'Thursday, September 3, 2026',
      ]),
    ).toEqual([
      'Monday, August 31, 2026',
      'Tuesday, September 1, 2026',
      'Wednesday, September 2, 2026',
    ]);

    await user.click(
      getByRole('button', { name: /^Wednesday, September 2, 2026/ }),
    );

    expect(rangeOf(onChange)).toEqual(['2026-08-20 – 2026-09-02']);
  });

  it('marks the days of a range shown in an adjacent month', async () => {
    const { container } = renderWithRoot(
      <RangeCalendar
        aria-label="Dates"
        defaultValue={{
          start: new CalendarDate(2026, 8, 20),
          end: new CalendarDate(2026, 9, 2),
        }}
        defaultFocusedValue={new CalendarDate(2026, 9, 10)}
      />,
    );

    expect(
      selectedOf(container, [
        'Sunday, August 30, 2026',
        'Monday, August 31, 2026',
        'Wednesday, September 2, 2026',
        'Thursday, September 3, 2026',
      ]),
    ).toEqual([
      'Sunday, August 30, 2026',
      'Monday, August 31, 2026',
      'Wednesday, September 2, 2026',
    ]);
  });

  it('hands a range reaching a day of the next month back to focus on a key press', async () => {
    const { getByRole, container } = renderWithRoot(
      <RangeCalendar
        aria-label="Dates"
        defaultFocusedValue={new CalendarDate(2026, 8, 12)}
      />,
    );

    await user.click(
      getByRole('button', { name: /^Thursday, August 20, 2026/ }),
    );
    await user.hover(
      getByRole('button', { name: /^Wednesday, September 2, 2026/ }),
    );
    // Focus leaves the month's edge and comes back to it.
    await user.keyboard('{ArrowLeft}{ArrowRight}');

    expect(heading(container)).toHaveTextContent('August');
    expect(
      selectedOf(container, [
        'Monday, August 31, 2026',
        'Tuesday, September 1, 2026',
      ]),
    ).toEqual(['Monday, August 31, 2026']);
  });

  it('hands a range reaching a day of the next month back to focus on a page change', async () => {
    const { getByRole, container } = renderWithRoot(
      <RangeCalendar
        aria-label="Dates"
        defaultFocusedValue={new CalendarDate(2026, 8, 12)}
      />,
    );

    await user.click(
      getByRole('button', { name: /^Thursday, August 20, 2026/ }),
    );
    await user.hover(
      getByRole('button', { name: /^Wednesday, September 2, 2026/ }),
    );
    // The arrow button pages without focusing a day: focus moves from August
    // 31 to September 30.
    act(() => getByRole('button', { name: 'Next' }).focus());
    await user.keyboard('{Enter}');

    expect(heading(container)).toHaveTextContent('September');
    expect(
      selectedOf(container, [
        'Wednesday, September 2, 2026',
        'Thursday, September 3, 2026',
      ]),
    ).toEqual(['Wednesday, September 2, 2026', 'Thursday, September 3, 2026']);
  });

  it('ends a range drawn to a day of the next month there on a click away', async () => {
    const onChange = vi.fn();
    const { getByRole } = renderWithRoot(
      <RangeCalendar
        aria-label="Dates"
        defaultFocusedValue={new CalendarDate(2026, 8, 12)}
        onChange={onChange}
      />,
    );

    await user.click(
      getByRole('button', { name: /^Thursday, August 20, 2026/ }),
    );
    await user.hover(
      getByRole('button', { name: /^Wednesday, September 2, 2026/ }),
    );
    // React Aria ends the range on the focused day, at the month's edge.
    await user.click(document.body);

    expect(rangeOf(onChange)).toEqual(['2026-08-20 – 2026-09-02']);
  });

  it('forgets a day of the next month a range was drawn to once it is dropped', async () => {
    const { getByRole, container } = renderWithRoot(
      <RangeCalendar
        aria-label="Dates"
        defaultFocusedValue={new CalendarDate(2026, 8, 12)}
      />,
    );

    await user.click(
      getByRole('button', { name: /^Thursday, August 20, 2026/ }),
    );
    await user.hover(
      getByRole('button', { name: /^Wednesday, September 2, 2026/ }),
    );
    await user.keyboard('{Escape}');
    // A screen reader starts a new range on the focused edge day.
    fireEvent.click(getByRole('button', { name: /^Monday, August 31, 2026/ }));

    expect(
      selectedOf(container, [
        'Monday, August 31, 2026',
        'Tuesday, September 1, 2026',
        'Wednesday, September 2, 2026',
      ]),
    ).toEqual(['Monday, August 31, 2026']);
  });

  it('starts a range on a day of the next month', async () => {
    const onChange = vi.fn();
    const { getByRole, container } = renderWithRoot(
      <RangeCalendar
        aria-label="Dates"
        defaultFocusedValue={new CalendarDate(2026, 8, 12)}
        onChange={onChange}
      />,
    );

    await user.click(
      getByRole('button', { name: /^Wednesday, September 2, 2026/ }),
    );

    expect(onChange).not.toHaveBeenCalled();
    // The grid pages once the press is over.
    await waitFor(() =>
      expect(heading(container)).toHaveTextContent('September'),
    );

    await user.click(
      getByRole('button', { name: /^Thursday, September 10, 2026/ }),
    );

    expect(rangeOf(onChange)).toEqual(['2026-09-02 – 2026-09-10']);
  });

  it('holds the grid while a press on a day of the next month lasts', async () => {
    const onChange = vi.fn();
    const { getByRole, container } = renderWithRoot(
      <RangeCalendar
        aria-label="Dates"
        defaultFocusedValue={new CalendarDate(2026, 8, 12)}
        onChange={onChange}
      />,
    );
    const day = getByRole('button', { name: /^Wednesday, September 2, 2026/ });
    // Its own pointer: a failure while the button is down can't leave it
    // down for the specs after this one.
    const mouse = userEvent.setup({ delay: null });

    await mouse.pointer({ keys: '[MouseLeft>]', target: day });

    // September has a row less: paging now would leave the pointer over no day.
    expect(heading(container)).toHaveTextContent('August');
    expect(
      selectedOf(container, [
        'Monday, August 31, 2026',
        'Wednesday, September 2, 2026',
      ]),
    ).toEqual(['Wednesday, September 2, 2026']);

    await mouse.pointer({ keys: '[/MouseLeft]', target: day });

    await waitFor(() =>
      expect(heading(container)).toHaveTextContent('September'),
    );

    await mouse.click(
      getByRole('button', { name: /^Thursday, September 10, 2026/ }),
    );

    expect(rangeOf(onChange)).toEqual(['2026-09-02 – 2026-09-10']);
  });

  it('ends a drag from a day of the next month on the day it is released on', async () => {
    const onChange = vi.fn();
    const { getByRole, container } = renderWithRoot(
      <RangeCalendar
        aria-label="Dates"
        defaultFocusedValue={new CalendarDate(2026, 8, 12)}
        onChange={onChange}
      />,
    );
    const sep2 = getByRole('button', {
      name: /^Wednesday, September 2, 2026/,
    });
    const aug25 = getByRole('button', { name: /^Tuesday, August 25, 2026/ });
    // Its own pointer, as in the spec above.
    const mouse = userEvent.setup({ delay: null });

    await mouse.pointer([
      { keys: '[MouseLeft>]', target: sep2 },
      { target: aug25 },
      { keys: '[/MouseLeft]', target: aug25 },
    ]);

    expect(rangeOf(onChange)).toEqual(['2026-08-25 – 2026-09-02']);

    // The press is over 100ms after the release at most: the grid stays on the
    // month the drag ended in.
    await act(() => new Promise((resolve) => setTimeout(resolve, 150)));

    expect(heading(container)).toHaveTextContent('August');
  });

  it('starts a range on a day of the next month a screen reader clicks', async () => {
    const onChange = vi.fn();
    const { getByRole, container } = renderWithRoot(
      <RangeCalendar
        aria-label="Dates"
        defaultFocusedValue={new CalendarDate(2026, 8, 12)}
        onChange={onChange}
      />,
    );

    // A screen reader activates a day with a click and no pointer events.
    fireEvent.click(
      getByRole('button', { name: /^Wednesday, September 2, 2026/ }),
    );

    await waitFor(() =>
      expect(heading(container)).toHaveTextContent('September'),
    );

    fireEvent.click(
      getByRole('button', { name: /^Thursday, September 10, 2026/ }),
    );

    expect(rangeOf(onChange)).toEqual(['2026-09-02 – 2026-09-10']);
  });

  // Pressing a range's start or end starts a new range from that day. The
  // press must not page the grid before it ends, or it ends on whatever day
  // took the pressed one's place.
  it('starts a new range from a range end shown in the next month', async () => {
    const onChange = vi.fn();
    const { getByRole, container } = renderWithRoot(
      <RangeCalendar
        aria-label="Dates"
        defaultValue={{
          start: new CalendarDate(2026, 7, 20),
          end: new CalendarDate(2026, 8, 1),
        }}
        onChange={onChange}
      />,
    );

    await user.click(
      getByRole('button', { name: /, Saturday, August 1, 2026 selected$/ }),
    );

    expect(onChange).not.toHaveBeenCalled();
    await waitFor(() => expect(heading(container)).toHaveTextContent('August'));

    await user.click(getByRole('button', { name: /^Monday, August 10, 2026/ }));

    expect(rangeOf(onChange)).toEqual(['2026-08-01 – 2026-08-10']);
  });

  it('starts a new range from a range start shown in the previous month', async () => {
    const onChange = vi.fn();
    const { getByRole, container } = renderWithRoot(
      <RangeCalendar
        aria-label="Dates"
        defaultValue={{
          start: new CalendarDate(2026, 7, 30),
          end: new CalendarDate(2026, 8, 10),
        }}
        defaultFocusedValue={new CalendarDate(2026, 8, 10)}
        onChange={onChange}
      />,
    );

    await user.click(
      getByRole('button', { name: /, Thursday, July 30, 2026 selected$/ }),
    );

    expect(onChange).not.toHaveBeenCalled();
    await waitFor(() => expect(heading(container)).toHaveTextContent('July'));

    await user.click(
      getByRole('button', { name: /^Wednesday, July 15, 2026/ }),
    );

    expect(rangeOf(onChange)).toEqual(['2026-07-15 – 2026-07-30']);
  });

  // iOS and Android fire no click after a long press: React Aria clicks the
  // day itself 80ms after the release, and the grid must wait for that click.
  it('starts a new range from a range end after a touch press with no click', async () => {
    const onChange = vi.fn();
    const { getByRole, container } = renderWithRoot(
      <RangeCalendar
        aria-label="Dates"
        defaultValue={{
          start: new CalendarDate(2026, 7, 20),
          end: new CalendarDate(2026, 8, 1),
        }}
        onChange={onChange}
      />,
    );
    const day = getByRole('button', {
      name: /, Saturday, August 1, 2026 selected$/,
    });
    const touch = {
      pointerType: 'touch',
      pointerId: 1,
      button: 0,
      width: 10,
      height: 10,
    };

    fireEvent.pointerDown(day, touch);
    fireEvent.pointerUp(day, touch);

    await waitFor(() => expect(heading(container)).toHaveTextContent('August'));

    await user.click(getByRole('button', { name: /^Monday, August 10, 2026/ }));

    expect(rangeOf(onChange)).toEqual(['2026-08-01 – 2026-08-10']);
  });

  it('shows the month of a range end after a touch press on it is cancelled', async () => {
    const { getByRole, container } = renderWithRoot(
      <RangeCalendar
        aria-label="Dates"
        defaultValue={{
          start: new CalendarDate(2026, 7, 20),
          end: new CalendarDate(2026, 8, 1),
        }}
      />,
    );
    const day = getByRole('button', {
      name: /, Saturday, August 1, 2026 selected$/,
    });
    const touch = {
      pointerType: 'touch',
      pointerId: 1,
      button: 0,
      width: 10,
      height: 10,
    };

    // A cancelled press ends with no click at all.
    fireEvent.pointerDown(day, touch);
    fireEvent.pointerCancel(day, touch);

    await waitFor(() => expect(heading(container)).toHaveTextContent('August'));
  });

  it('keeps the range when a press on its end is released off the calendar', async () => {
    const onChange = vi.fn();
    const { getByRole } = renderWithRoot(
      <RangeCalendar
        aria-label="Dates"
        defaultValue={{
          start: new CalendarDate(2026, 8, 20),
          end: new CalendarDate(2026, 9, 2),
        }}
        onChange={onChange}
      />,
    );

    // React Aria ends a range released off the calendar on the pressed day.
    await user.pointer([
      {
        keys: '[MouseLeft>]',
        target: getByRole('button', {
          name: /, Wednesday, September 2, 2026 selected$/,
        }),
      },
      { keys: '[/MouseLeft]', target: document.body },
    ]);

    expect(rangeOf(onChange)).toEqual(['2026-08-20 – 2026-09-02']);
  });

  it('jumps to a month picked from the month panel with the keyboard', async () => {
    const { getByRole, container } = renderWithRoot(
      <RangeCalendar
        aria-label="Dates"
        defaultFocusedValue={new CalendarDate(2026, 8, 12)}
      />,
    );

    await user.click(getByRole('button', { name: 'August' }));
    await waitFor(() =>
      expect(document.activeElement).toBe(getByRole('button', { name: 'Aug' })),
    );
    await user.keyboard('{ArrowRight}{Enter}');

    await waitFor(() =>
      expect(heading(container)).toHaveTextContent('September'),
    );
  });

  it('keeps the previous month disabled when some dates are unavailable', () => {
    // React Stately's range selection can't reach before the visible month then.
    const { getByRole } = renderWithRoot(
      <RangeCalendar
        aria-label="Dates"
        defaultFocusedValue={new CalendarDate(2026, 8, 12)}
        isDateUnavailable={(date) => date.day === 15}
      />,
    );

    expect(
      getByRole('button', { name: /^Thursday, July 30, 2026/ }),
    ).toHaveAttribute('aria-disabled', 'true');
    expect(
      getByRole('button', { name: /^Wednesday, September 2, 2026/ }),
    ).not.toHaveAttribute('aria-disabled');
  });
});

describe('<PeriodCalendar />', () => {
  const user = userEvent.setup({ delay: null });

  it('picks a year from the list and returns to the month list', async () => {
    const onChange = vi.fn();
    const { getByRole } = renderWithRoot(
      <PeriodCalendar
        picker="month"
        value={new CalendarDate(2026, 8, 1)}
        onChange={onChange}
      />,
    );

    await user.click(getByRole('button', { name: '2026' }));

    const years = await waitFor(() => getByRole('grid', { name: 'Years' }));

    await user.click(within(years).getByRole('button', { name: '2023' }));

    const months = await waitFor(() => getByRole('grid', { name: 'Months' }));

    // Choosing a year only navigates.
    expect(onChange).not.toHaveBeenCalled();

    await user.click(within(months).getByRole('button', { name: 'Mar' }));

    expect(onChange).toHaveBeenCalledTimes(1);
    const value = onChange.mock.calls[0][0] as CalendarDate;
    expect(value.year).toBe(2023);
    expect(value.month).toBe(3);
    expect(value.day).toBe(1);
  });

  it('reaches a year whose first month is unavailable but later months are not', async () => {
    const { getByRole } = renderWithRoot(
      <PeriodCalendar
        picker="month"
        value={new CalendarDate(2017, 5, 1)}
        isDateUnavailable={(date) => date.year === 2016 && date.month === 1}
      />,
    );

    const prev = getByRole('button', { name: 'Previous year' });

    expect(prev).not.toBeDisabled();

    await user.click(prev);

    const months = await waitFor(() => getByRole('grid', { name: 'Months' }));

    expect(within(months).getByRole('button', { name: 'Jan' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(
      within(months).getByRole('button', { name: 'Feb' }),
    ).not.toHaveAttribute('aria-disabled');

    // The year list judges 2016 by all of its months too.
    await user.click(getByRole('button', { name: '2016' }));

    const years = await waitFor(() => getByRole('grid', { name: 'Years' }));

    expect(
      within(years).getByRole('button', { name: '2016' }),
    ).not.toHaveAttribute('aria-disabled');
  });

  it('reaches a year whose first quarter is unavailable but later quarters are not', () => {
    const { getByRole } = renderWithRoot(
      <PeriodCalendar
        picker="quarter"
        value={new CalendarDate(2019, 4, 1)}
        isDateUnavailable={(date) => date.year === 2018 && date.month === 1}
      />,
    );

    expect(getByRole('button', { name: 'Previous year' })).not.toBeDisabled();
  });

  it('disables a year arrow when every month of that year is unavailable', () => {
    const { getByRole } = renderWithRoot(
      <PeriodCalendar
        picker="month"
        value={new CalendarDate(2017, 5, 1)}
        isDateUnavailable={(date) => date.year === 2016}
      />,
    );

    expect(getByRole('button', { name: 'Previous year' })).toBeDisabled();
    expect(getByRole('button', { name: 'Next year' })).not.toBeDisabled();
  });

  it('shows the focus ring on a period focused from the keyboard, not on one pressed', async () => {
    const { getByRole } = renderWithRoot(
      <PeriodCalendar picker="month" value={new CalendarDate(2017, 5, 1)} />,
    );

    const months = getByRole('grid', { name: 'Months' });
    const month = (name: string) =>
      within(months).getByRole('button', { name });

    await user.click(month('Mar'));

    expect(month('Mar')).toHaveFocus();
    expect(month('Mar')).not.toHaveAttribute('data-focused');

    await user.keyboard('{ArrowRight}');

    await waitFor(() => expect(month('Apr')).toHaveFocus());
    expect(month('Apr')).toHaveAttribute('data-focused');
    expect(month('Mar')).not.toHaveAttribute('data-focused');

    await user.click(month('Jul'));

    expect(month('Jul')).toHaveFocus();
    expect(months.querySelector('[data-focused]')).toBeNull();
  });

  it('judges the decade arrows by every year in the decade', () => {
    const { getByRole } = renderWithRoot(
      <PeriodCalendar
        picker="year"
        value={new CalendarDate(2025, 1, 1)}
        isDateUnavailable={(date) => date.year === 2030}
      />,
    );

    expect(getByRole('button', { name: 'Next years' })).not.toBeDisabled();
  });

  describe('keeps keyboard focus in the panel', () => {
    const period = (name: string) =>
      within(screen.getByRole('grid')).getByRole('button', { name });

    it.each([
      ['month', 'keyboard', 'Previous year', 'May'],
      ['month', 'pointer', 'Previous year', 'May'],
      ['year', 'keyboard', 'Previous years', '2007'],
    ] as const)(
      'when the %s panel arrow pressed disables itself (%s)',
      async (picker, input, arrow, cell) => {
        const { getByRole } = renderWithRoot(
          <PeriodCalendar
            picker={picker}
            value={new CalendarDate(2017, 5, 1)}
            minValue={new CalendarDate(2005, 2, 1)}
            isDateUnavailable={(date) =>
              picker === 'month' ? date.year < 2016 : false
            }
          />,
        );

        const prev = getByRole('button', { name: arrow });

        if (input === 'pointer') {
          await user.click(prev);
        } else {
          act(() => prev.focus());
          await user.keyboard('{Enter}');
        }

        expect(prev).toBeDisabled();
        await waitFor(() => expect(period(cell)).toHaveFocus());
      },
    );

    it('when the focused arrow turns disabled without a press', async () => {
      const props = {
        picker: 'month' as const,
        value: new CalendarDate(2017, 5, 1),
      };
      const { getByRole, rerender } = renderWithRoot(
        <PeriodCalendar {...props} />,
      );

      const prev = getByRole('button', { name: 'Previous year' });

      act(() => prev.focus());
      rerender(
        <PeriodCalendar {...props} minValue={new CalendarDate(2017, 1, 1)} />,
      );

      expect(prev).toBeDisabled();
      await waitFor(() => expect(period('May')).toHaveFocus());
    });

    it.each([
      [
        'month',
        new CalendarDate(2020, 6, 1),
        'Jun',
        new CalendarDate(2018, 3, 1),
        'Mar',
        '2018',
      ],
      [
        'year',
        new CalendarDate(2025, 1, 1),
        '2025',
        new CalendarDate(2012, 6, 1),
        '2012',
        '2010 – 2019',
      ],
    ] as const)(
      'when the range moves away from the focused %s, until a key moves it back in range',
      async (picker, value, cell, maxValue, next, title) => {
        const { getByRole, rerender } = renderWithRoot(
          <PeriodCalendar picker={picker} value={value} />,
        );

        act(() => period(cell).focus());
        rerender(
          <PeriodCalendar picker={picker} value={value} maxValue={maxValue} />,
        );

        expect(period(cell)).toHaveFocus();
        expect(period(cell)).toHaveAttribute('aria-disabled', 'true');

        await user.keyboard('{ArrowLeft}');

        await waitFor(() => expect(period(next)).toHaveFocus());
        expect(getByRole('heading', { level: 6 })).toHaveTextContent(title);
      },
    );

    it('when focus comes back to a period the range left behind', async () => {
      const props = {
        picker: 'year' as const,
        value: new CalendarDate(2025, 1, 1),
      };
      const { getByRole, rerender } = renderWithRoot(
        <PeriodCalendar {...props} />,
      );

      const next = getByRole('button', { name: 'Next years' });

      act(() => next.focus());
      rerender(
        <PeriodCalendar {...props} maxValue={new CalendarDate(2012, 6, 1)} />,
      );

      expect(next).toBeDisabled();
      await waitFor(() => expect(period('2025')).toHaveFocus());

      act(() => period('2025').blur());
      act(() => period('2025').focus());

      expect(period('2025')).toHaveFocus();
      expect(getByRole('heading', { level: 6 })).toHaveTextContent(
        '2020 – 2029',
      );
    });

    it('when the focused period becomes unavailable, which then ignores a press', async () => {
      const onChange = vi.fn();
      const props = {
        picker: 'month' as const,
        value: new CalendarDate(2015, 5, 1),
        onChange,
      };
      const { rerender } = renderWithRoot(<PeriodCalendar {...props} />);

      act(() => period('Jun').focus());
      rerender(
        <PeriodCalendar
          {...props}
          isDateUnavailable={(date) => date.month < 7}
        />,
      );

      expect(period('Jun')).toHaveFocus();
      expect(period('Jun')).not.toBeDisabled();
      expect(period('Jun')).toHaveAttribute('aria-disabled', 'true');

      await user.keyboard('{Enter}');
      await user.click(period('Jun'));

      expect(onChange).not.toHaveBeenCalled();
    });

    it('when paging lands before the first allowed period', async () => {
      renderWithRoot(
        <PeriodCalendar
          picker="month"
          value={new CalendarDate(2017, 1, 1)}
          minValue={new CalendarDate(2016, 2, 1)}
        />,
      );

      act(() => period('Jan').focus());
      await user.keyboard('{PageUp}');

      await waitFor(() => expect(period('Feb')).toHaveFocus());
      expect(period('Feb')).toHaveAttribute('tabindex', '0');
    });

    it.each([
      ['month', new CalendarDate(2016, 1, 1), 'Jan', '2016'],
      ['year', new CalendarDate(2020, 1, 1), '2020', '2020 – 2029'],
    ] as const)(
      'when an arrow key in the %s panel passes the first allowed period',
      async (picker, minValue, cell, title) => {
        const { getByRole } = renderWithRoot(
          <PeriodCalendar
            picker={picker}
            value={minValue}
            minValue={minValue}
          />,
        );

        act(() => period(cell).focus());
        await user.keyboard('{ArrowLeft}');

        expect(period(cell)).toHaveFocus();
        expect(getByRole('heading', { level: 6 })).toHaveTextContent(title);
      },
    );

    it('when it opens on a period after the last allowed one', async () => {
      const { getByRole } = renderWithRoot(
        <PeriodCalendar
          autoFocus
          picker="month"
          maxValue={new CalendarDate(2020, 6, 1)}
        />,
      );

      await waitFor(() => expect(period('Jun')).toHaveFocus());
      expect(getByRole('button', { name: '2020' })).toBeInTheDocument();
    });

    it('stepping over unavailable periods onto the next page', async () => {
      const { getByRole } = renderWithRoot(
        <PeriodCalendar
          picker="month"
          value={new CalendarDate(2016, 2, 1)}
          isDateUnavailable={(date) => date.year === 2016 && date.month === 1}
        />,
      );

      act(() => period('Feb').focus());
      await user.keyboard('{ArrowLeft}');

      await waitFor(() => expect(period('Dec')).toHaveFocus());
      expect(getByRole('button', { name: '2015' })).toBeInTheDocument();
    });
  });
});
