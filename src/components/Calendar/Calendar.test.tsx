import { CalendarDate } from '@internationalized/date';

import { renderWithRoot, userEvent, waitFor, within } from '../../test';

import { Calendar } from './Calendar';
import { PeriodCalendar } from './PeriodCalendar';
import { RangeCalendar } from './RangeCalendar';

vi.mock('../../hooks/use-warn');

describe('<Calendar />', () => {
  const user = userEvent.setup({ delay: null });

  const heading = (container: HTMLElement) =>
    within(container).getByRole('heading', { level: 6 });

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

    expect(within(months).getByRole('button', { name: 'Jan' })).toBeDisabled();
    expect(
      within(months).getByRole('button', { name: 'May' }),
    ).not.toBeDisabled();
    expect(within(months).getByRole('button', { name: 'Oct' })).toBeDisabled();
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

  it('does not mark a value on an adjacent-month day as selected', () => {
    const { getByRole } = renderWithRoot(
      <Calendar
        aria-label="Date"
        defaultValue={new CalendarDate(2026, 7, 30)}
        defaultFocusedValue={new CalendarDate(2026, 8, 12)}
      />,
    );

    // It looks like any other adjacent day, so it isn't announced as selected.
    expect(
      getByRole('button', { name: /^Thursday, July 30, 2026/ }).closest(
        '[role="gridcell"]',
      ),
    ).not.toHaveAttribute('aria-selected', 'true');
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
});

describe('<RangeCalendar />', () => {
  const user = userEvent.setup({ delay: null });

  it('ends a range on a day of the next month without paging on hover', async () => {
    const onChange = vi.fn();
    const { getByRole, container } = renderWithRoot(
      <RangeCalendar
        aria-label="Dates"
        defaultFocusedValue={new CalendarDate(2026, 8, 12)}
        onChange={onChange}
      />,
    );
    const month = () =>
      within(container).getByRole('heading', { level: 6 }).textContent;

    await user.click(
      getByRole('button', { name: /^Thursday, August 20, 2026/ }),
    );
    await user.hover(
      getByRole('button', { name: /^Wednesday, September 2, 2026/ }),
    );

    // Hovering highlights a range by moving focus, which would page the grid,
    // so the highlight stops at the month's edge.
    expect(month()).toContain('August');
    expect(
      getByRole('button', { name: /^Monday, August 31, 2026/ }).closest(
        '[role="gridcell"]',
      ),
    ).toHaveAttribute('aria-selected', 'true');

    await user.click(
      getByRole('button', { name: /^Wednesday, September 2, 2026/ }),
    );

    expect(onChange).toHaveBeenCalledTimes(1);
    const { start, end } = onChange.mock.calls[0][0];
    expect(`${start} – ${end}`).toBe('2026-08-20 – 2026-09-02');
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

    // The press shows September, which has a row less than August, so the
    // pointer lifts over no day.
    await user.pointer([
      {
        keys: '[MouseLeft>]',
        target: getByRole('button', { name: /^Wednesday, September 2, 2026/ }),
      },
      { keys: '[/MouseLeft]', target: document.body },
    ]);

    expect(onChange).not.toHaveBeenCalled();
    expect(
      within(container).getByRole('heading', { level: 6 }).textContent,
    ).toContain('September');

    await user.click(
      getByRole('button', { name: /^Thursday, September 10, 2026/ }),
    );

    expect(onChange).toHaveBeenCalledTimes(1);
    const { start, end } = onChange.mock.calls[0][0];
    expect(`${start} – ${end}`).toBe('2026-09-02 – 2026-09-10');
  });

  it('starts a range on a day of the previous month', async () => {
    const onChange = vi.fn();
    const { getByRole } = renderWithRoot(
      <RangeCalendar
        aria-label="Dates"
        defaultFocusedValue={new CalendarDate(2026, 9, 12)}
        onChange={onChange}
      />,
    );

    await user.pointer({
      keys: '[MouseLeft>]',
      target: getByRole('button', { name: /^Monday, August 31, 2026/ }),
    });
    // The press shows August, and July 27 is now where August 31 was.
    await user.pointer({
      keys: '[/MouseLeft]',
      target: getByRole('button', { name: /^Monday, July 27, 2026/ }),
    });

    expect(onChange).not.toHaveBeenCalled();

    await user.click(getByRole('button', { name: /^Monday, August 10, 2026/ }));

    expect(onChange).toHaveBeenCalledTimes(1);
    const { start, end } = onChange.mock.calls[0][0];
    expect(`${start} – ${end}`).toBe('2026-08-10 – 2026-08-31');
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
});
