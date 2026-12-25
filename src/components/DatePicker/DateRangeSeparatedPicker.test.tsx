import { CalendarDate, CalendarDateTime } from '@internationalized/date';

import {
  act,
  renderWithForm,
  renderWithRoot,
  userEvent,
  waitFor,
  within,
} from '../../test';

import {
  CubeDateRangeSeparatedPickerProps,
  DateRangeSeparatedPicker,
} from './DateRangeSeparatedPicker';

vi.mock('../../hooks/use-warn');

describe('<DateRangeSeparatedPicker />', () => {
  const user = userEvent.setup({ delay: null });

  const openCalendar = async (baseElement: HTMLElement, index: number) => {
    await user.click(
      baseElement.querySelectorAll('[data-popover-trigger]')[
        index
      ] as HTMLElement,
    );
    return waitFor(() => {
      const dialog = baseElement.querySelector('[data-qa="Dialog"]');
      expect(dialog).toBeTruthy();
      return dialog as HTMLElement;
    });
  };

  it('names each calendar button for its endpoint', () => {
    const { getByRole } = renderWithRoot(
      <DateRangeSeparatedPicker aria-label="Range" />,
    );

    // React Aria names both "Calendar", which tells a screen reader user
    // nothing about which date the button opens.
    expect(
      getByRole('button', {
        name: /^Show calendar for the start date/,
      }),
    ).toBeInTheDocument();
    expect(
      getByRole('button', {
        name: /^Show calendar for the end date/,
      }),
    ).toBeInTheDocument();
  });

  // Both buttons sit inside the picker the calendars anchor to, so a press on
  // the open calendar's own button closes it rather than reopening it.
  it.each([
    ['start', 0],
    ['end', 1],
  ] as const)(
    'closes the %s calendar from its own button',
    async (_, index) => {
      const { baseElement } = renderWithRoot(
        <DateRangeSeparatedPicker aria-label="Range" />,
      );

      await openCalendar(baseElement, index);
      await user.click(
        baseElement.querySelectorAll('[data-popover-trigger]')[
          index
        ] as HTMLElement,
      );

      await waitFor(() =>
        expect(baseElement.querySelector('[data-qa="Dialog"]')).toBeNull(),
      );
    },
  );

  it('renders both endpoints from an uncontrolled default range', async () => {
    const { baseElement, getAllByRole } = renderWithRoot(
      <DateRangeSeparatedPicker
        aria-label="Range"
        defaultValue={{
          start: new CalendarDate(2025, 6, 10),
          end: new CalendarDate(2025, 7, 20),
        }}
      />,
    );

    const months = getAllByRole('spinbutton', { name: /month/i });
    const days = getAllByRole('spinbutton', { name: /day/i });
    expect(months[0]).toHaveAttribute('aria-valuenow', '6');
    expect(months[1]).toHaveAttribute('aria-valuenow', '7');
    expect(days[0]).toHaveAttribute('aria-valuenow', '10');
    expect(days[1]).toHaveAttribute('aria-valuenow', '20');

    let dialog = await openCalendar(baseElement, 0);
    expect(
      within(dialog).getByRole('gridcell', { selected: true }),
    ).toHaveTextContent('10');
    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(baseElement.querySelector('[data-qa="Dialog"]')).toBeNull(),
    );
    dialog = await openCalendar(baseElement, 1);
    expect(
      within(dialog).getByRole('gridcell', { selected: true }),
    ).toHaveTextContent('20');
  });

  it.each([
    ['start', 0, '12', '34'],
    ['end', 1, '18', '45'],
  ] as const)(
    'clears the open %s time field when the controlled range is reset',
    async (_part, index, hourValue, minuteValue) => {
      const value = {
        start: new CalendarDateTime(2025, 6, 10, 12, 34),
        end: new CalendarDateTime(2025, 6, 20, 18, 45),
      };
      const { baseElement, rerender } = renderWithRoot(
        <DateRangeSeparatedPicker
          aria-label="Range"
          value={value}
          granularity="minute"
        />,
      );
      const dialog = await openCalendar(baseElement, index);
      const hour = within(dialog).getByRole('spinbutton', { name: /hour/i });
      const minute = within(dialog).getByRole('spinbutton', {
        name: /minute/i,
      });
      expect(hour).toHaveAttribute('aria-valuenow', hourValue);
      expect(minute).toHaveAttribute('aria-valuenow', minuteValue);

      rerender(
        <DateRangeSeparatedPicker
          aria-label="Range"
          value={null}
          granularity="minute"
        />,
      );

      expect(hour).toHaveAttribute('data-placeholder', 'true');
      expect(minute).toHaveAttribute('data-placeholder', 'true');
    },
  );

  it.each([
    ['start', 0, 1, 'June 10', 'June 20'],
    ['end', 1, 0, 'June 20', 'June 10'],
  ] as const)(
    'completes an empty range when the %s date is selected first',
    async (_part, firstIndex, secondIndex, firstDate, secondDate) => {
      const onChange = vi.fn();
      const { baseElement, getAllByRole } = renderWithRoot(
        <DateRangeSeparatedPicker
          aria-label="Range"
          placeholderValue={new CalendarDate(2025, 6, 1)}
          minValue={new CalendarDate(2025, 6, 1)}
          maxValue={new CalendarDate(2025, 6, 30)}
          onChange={onChange}
        />,
      );
      let dialog = await openCalendar(baseElement, firstIndex);
      await user.click(
        within(dialog).getByRole('button', { name: new RegExp(firstDate) }),
      );
      await waitFor(() =>
        expect(baseElement.querySelector('[data-qa="Dialog"]')).toBeNull(),
      );
      expect(onChange).not.toHaveBeenCalled();

      dialog = await openCalendar(baseElement, secondIndex);
      await user.click(
        within(dialog).getByRole('button', { name: new RegExp(secondDate) }),
      );

      expect(onChange).toHaveBeenCalledTimes(1);
      const value = onChange.mock.calls[0][0];
      expect(value.start.toString()).toBe('2025-06-10');
      expect(value.end.toString()).toBe('2025-06-20');
      const days = getAllByRole('spinbutton', { name: /day/i });
      expect(days[0]).toHaveAttribute('aria-valuenow', '10');
      expect(days[1]).toHaveAttribute('aria-valuenow', '20');
    },
  );

  it("opens the calendar on the placeholder's month", async () => {
    const { baseElement } = renderWithRoot(
      <DateRangeSeparatedPicker
        aria-label="Range"
        placeholderValue={new CalendarDate(2025, 6, 1)}
      />,
    );
    const dialog = await openCalendar(baseElement, 0);

    expect(
      within(dialog).getByRole('application', { name: 'June 2025' }),
    ).toBeInTheDocument();
  });

  // Clearing an end and picking it again leaves it a plain date beside one with
  // a time. Compared from the start, that time would put it past the end.
  it('leaves a plain end date alone when the start moves to its day', async () => {
    const onChange = vi.fn();
    const start = new CalendarDateTime(2025, 6, 10, 18, 0);
    const end = new CalendarDate(2025, 6, 20);
    const { baseElement } = renderWithRoot(
      <DateRangeSeparatedPicker<CalendarDate | CalendarDateTime>
        aria-label="Range"
        defaultValue={{ start, end }}
        onChange={onChange}
      />,
    );
    const dialog = await openCalendar(baseElement, 0);

    await user.click(within(dialog).getByRole('button', { name: /June 20/ }));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({
      start: start.set({ day: 20 }),
      end,
    });
  });

  describe('with a time', () => {
    const RANGE = {
      start: new CalendarDateTime(2025, 6, 10, 9, 0),
      end: new CalendarDateTime(2025, 6, 20, 18, 0),
    };
    const ENDS = [
      ['start', 0, { ...RANGE, start: RANGE.start.set({ hour: 10 }) }],
      ['end', 1, { ...RANGE, end: RANGE.end.set({ hour: 19 }) }],
    ] as const;

    const renderPicker = (
      props: Partial<CubeDateRangeSeparatedPickerProps<CalendarDateTime>>,
    ) =>
      renderWithRoot(
        <DateRangeSeparatedPicker
          aria-label="Range"
          granularity="minute"
          {...props}
        />,
      );

    const getHour = (container: HTMLElement) =>
      within(container).getByRole('spinbutton', { name: /hour/i });

    const typeInHour = async (dialog: HTMLElement, keys: string) => {
      act(() => getHour(dialog).focus());
      await user.keyboard(keys);
    };

    /** What the field shows for an end, as `10 09:00`. */
    const getShownEnd = (baseElement: HTMLElement, index: number) => {
      const field = baseElement.querySelector<HTMLElement>(
        '[data-qa="DateRangeSeparatedPicker"]',
      )!;
      const [day, hour, minute] = [/day/i, /hour/i, /minute/i].map(
        (name) =>
          within(field).getAllByRole('spinbutton', { name })[index].textContent,
      );

      return `${day} ${hour}:${minute}`;
    };

    // Finds the day by its label: a role query computes the role and name of
    // every element of the calendar, about 30 times slower.
    const pickDay = async (dialog: HTMLElement, name: RegExp) => {
      await user.click(
        within(dialog).getByLabelText(name, { selector: '[role="button"]' }),
      );
      await waitFor(() => expect(dialog).not.toBeInTheDocument());
    };

    it.each(ENDS)(
      'changes the %s time from its popover',
      async (part, index, expected) => {
        const onChange = vi.fn();
        const { baseElement } = renderPicker({ defaultValue: RANGE, onChange });
        const dialog = await openCalendar(baseElement, index);

        await typeInHour(dialog, '{ArrowUp}');

        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith(expected);
        expect(getHour(dialog)).toHaveAttribute(
          'aria-valuenow',
          String(expected[part].hour),
        );
        expect(getShownEnd(baseElement, index)).toBe(
          part === 'start' ? '10 10:00' : '20 19:00',
        );
      },
    );

    it.each(ENDS)(
      'reports a new %s time and keeps showing the controlled one',
      async (part, index, expected) => {
        const onChange = vi.fn();
        const { baseElement, rerender } = renderPicker({
          value: RANGE,
          onChange,
        });
        const dialog = await openCalendar(baseElement, index);

        await typeInHour(dialog, '{ArrowUp}');

        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith(expected);
        expect(getHour(dialog)).toHaveAttribute(
          'aria-valuenow',
          String(RANGE[part].hour),
        );

        rerender(
          <DateRangeSeparatedPicker
            aria-label="Range"
            granularity="minute"
            value={expected}
          />,
        );

        expect(getHour(dialog)).toHaveAttribute(
          'aria-valuenow',
          String(expected[part].hour),
        );
      },
    );

    it.each(ENDS)(
      "changes the %s time in a form's value",
      async (_, index, expected) => {
        const { baseElement, formInstance } = renderWithForm(
          <DateRangeSeparatedPicker
            name="range"
            label="Range"
            granularity="minute"
          />,
          { formProps: { defaultValues: { range: RANGE } } },
        );
        const dialog = await openCalendar(baseElement, index);

        await typeInHour(dialog, '{ArrowUp}');

        expect(formInstance.getValue('range')).toEqual(expected);
      },
    );

    // "1" comes before "12", and 01:00 is before the start.
    it('keeps the start while an end time on the same day is typed', async () => {
      const onChange = vi.fn();
      const { baseElement } = renderPicker({
        defaultValue: { ...RANGE, end: RANGE.start.set({ hour: 18 }) },
        onChange,
      });
      const dialog = await openCalendar(baseElement, 1);

      await typeInHour(dialog, '12');

      expect(onChange).toHaveBeenLastCalledWith({
        ...RANGE,
        end: RANGE.start.set({ hour: 12 }),
      });
    });

    // The calendar gives a day with no time, which used to throw here.
    //
    // 15 s: it opens the calendar three times, types and picks two days. That is
    // about 2 s alone, much of it waiting for popovers to close, and went past
    // the 5 s default under the full suite's load.
    it('joins the picked days with the times set before them', async () => {
      const onChange = vi.fn();
      const { baseElement } = renderPicker({
        placeholderValue: new CalendarDateTime(2025, 6, 1),
        onChange,
      });
      let dialog = await openCalendar(baseElement, 0);

      await typeInHour(dialog, '0930');
      await pickDay(dialog, /June 10/);
      expect(getShownEnd(baseElement, 0)).toBe('10 09:30');

      // With no end yet, the field alone shows a new time.
      dialog = await openCalendar(baseElement, 0);
      await typeInHour(dialog, '{ArrowUp}');
      expect(getShownEnd(baseElement, 0)).toBe('10 10:30');
      expect(onChange).not.toHaveBeenCalled();
      await user.keyboard('{Escape}');
      await waitFor(() => expect(dialog).not.toBeInTheDocument());

      dialog = await openCalendar(baseElement, 1);
      await pickDay(dialog, /June 20/);

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith({
        start: new CalendarDateTime(2025, 6, 10, 10, 30),
        end: new CalendarDateTime(2025, 6, 20),
      });
    }, 15_000);

    it.each([
      [
        'start',
        0,
        /June 15/,
        { ...RANGE, start: RANGE.start.set({ day: 15 }) },
      ],
      ['end', 1, /June 15/, { ...RANGE, end: RANGE.end.set({ day: 15 }) }],
    ] as const)(
      'keeps the %s time when its day is picked',
      async (_, index, day, expected) => {
        const onChange = vi.fn();
        const { baseElement } = renderPicker({ defaultValue: RANGE, onChange });

        await pickDay(await openCalendar(baseElement, index), day);

        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith(expected);
      },
    );

    it.each([
      ['start', 0, /June 25/, RANGE.start.set({ day: 25 })],
      ['end', 1, /June 5,/, RANGE.end.set({ day: 5 })],
    ] as const)(
      'takes the other end along with a %s day picked past it',
      async (_, index, day, both) => {
        const onChange = vi.fn();
        const { baseElement } = renderPicker({ defaultValue: RANGE, onChange });

        await pickDay(await openCalendar(baseElement, index), day);

        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith({ start: both, end: both });
      },
    );

    // An end with no time gets midnight, which is before the start's 09:30.
    it('keeps the start time when the end is picked on the same day', async () => {
      const onChange = vi.fn();
      const { baseElement } = renderPicker({
        placeholderValue: new CalendarDateTime(2025, 6, 1),
        onChange,
      });
      const dialog = await openCalendar(baseElement, 0);

      await typeInHour(dialog, '0930');
      await pickDay(dialog, /June 10/);
      await pickDay(await openCalendar(baseElement, 1), /June 10/);

      const start = new CalendarDateTime(2025, 6, 10, 9, 30);

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith({ start, end: start });
    });

    // The end's midnight comes from a day picked with no time.
    it('keeps the start time set before its day is picked on the end day', async () => {
      const onChange = vi.fn();
      const { baseElement } = renderPicker({
        placeholderValue: new CalendarDateTime(2025, 6, 1),
        onChange,
      });

      await pickDay(await openCalendar(baseElement, 1), /June 10/);

      const dialog = await openCalendar(baseElement, 0);

      await typeInHour(dialog, '0930');
      await pickDay(dialog, /June 10/);

      const start = new CalendarDateTime(2025, 6, 10, 9, 30);

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith({ start, end: start });
    });

    it.each([
      ['start', 0, /June 20/, RANGE.end.set({ hour: 18 })],
      ['end', 1, /June 10/, RANGE.start.set({ hour: 9 })],
    ] as const)(
      'keeps the %s time when its day is picked on the other end day',
      async (_, index, day, both) => {
        const onChange = vi.fn();
        const { baseElement } = renderPicker({
          defaultValue: {
            start: RANGE.start.set({ hour: 18 }),
            end: RANGE.end.set({ hour: 9 }),
          },
          onChange,
        });

        await pickDay(await openCalendar(baseElement, index), day);

        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith({ start: both, end: both });
      },
    );

    it.each([
      ['start', 'isReadOnly', 0],
      ['end', 'isReadOnly', 1],
      ['start', 'isDisabled', 0],
      ['end', 'isDisabled', 1],
    ] as const)('keeps the open %s time with %s', async (part, prop, index) => {
      const onChange = vi.fn();
      const { baseElement, rerender } = renderPicker({
        defaultValue: RANGE,
        onChange,
      });
      const dialog = await openCalendar(baseElement, index);

      rerender(
        <DateRangeSeparatedPicker
          aria-label="Range"
          granularity="minute"
          defaultValue={RANGE}
          onChange={onChange}
          {...{ [prop]: true }}
        />,
      );
      await typeInHour(dialog, '{ArrowUp}');

      expect(onChange).not.toHaveBeenCalled();
      expect(getHour(dialog)).toHaveAttribute(
        'aria-valuenow',
        String(RANGE[part].hour),
      );
    });
  });
});
