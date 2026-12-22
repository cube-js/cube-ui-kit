import { CalendarDate, CalendarDateTime } from '@internationalized/date';

import {
  act,
  renderWithForm,
  renderWithRoot,
  userEvent,
  waitFor,
  within,
} from '../../test';
import { Button } from '../Button';
import { Dialog, DialogTrigger } from '../Dialog';

import { DatePicker } from './DatePicker';
import { DateRangePicker } from './DateRangePicker';
import { DateRangeSeparatedPicker } from './DateRangeSeparatedPicker';

vi.mock('../../hooks/use-warn');

describe('<DatePicker />', () => {
  const user = userEvent.setup({ delay: null });

  const isCalendarOpen = (baseElement: HTMLElement) =>
    !!baseElement.querySelector('[data-qa="Dialog"]');

  /**
   * The calendar heading is made of two buttons that open the month and year
   * pickers, so assert on those instead of the heading's raw text.
   */
  const expectVisibleMonth = (
    dialog: HTMLElement,
    month: string,
    year: string,
  ) => {
    const heading = within(dialog).getByRole('heading', { level: 6 });

    expect(within(heading).getByRole('button', { name: month })).toBeTruthy();
    expect(within(heading).getByRole('button', { name: year })).toBeTruthy();
  };

  it('clears the open time field when the controlled date is reset', async () => {
    const value = new CalendarDateTime(2025, 6, 15, 12, 34);
    const { baseElement, rerender } = renderWithRoot(
      <DatePicker label="Date" value={value} granularity="minute" />,
    );

    await user.click(
      baseElement.querySelector('[data-popover-trigger]') as HTMLElement,
    );
    const dialog = await waitFor(() => {
      const element = baseElement.querySelector('[data-qa="Dialog"]');
      expect(element).toBeTruthy();
      return element as HTMLElement;
    });
    const hour = within(dialog).getByRole('spinbutton', { name: /hour/i });
    const minute = within(dialog).getByRole('spinbutton', { name: /minute/i });

    expect(hour).toHaveAttribute('aria-valuenow', '12');
    expect(minute).toHaveAttribute('aria-valuenow', '34');

    rerender(<DatePicker label="Date" value={null} granularity="minute" />);

    expect(hour).toHaveAttribute('data-placeholder', 'true');
    expect(minute).toHaveAttribute('data-placeholder', 'true');
  });

  it('keeps the time in an open popover once disabled', async () => {
    const onChange = vi.fn();
    const props = {
      label: 'Date',
      granularity: 'minute',
      defaultValue: new CalendarDateTime(2025, 6, 15, 12, 34),
      onChange,
    } as const;
    const { baseElement, rerender } = renderWithRoot(<DatePicker {...props} />);

    await user.click(
      baseElement.querySelector('[data-popover-trigger]') as HTMLElement,
    );
    await waitFor(() => expect(isCalendarOpen(baseElement)).toBe(true));

    rerender(<DatePicker {...props} isDisabled />);

    const hour = within(
      baseElement.querySelector('[data-qa="Dialog"]') as HTMLElement,
    ).getByRole('spinbutton', { name: /hour/i });

    act(() => hour.focus());
    await user.keyboard('{ArrowUp}');

    expect(onChange).not.toHaveBeenCalled();
    expect(hour).toHaveAttribute('aria-valuenow', '12');
  });

  it('changes the time with isDisabled={false} in a disabled Form', async () => {
    const onChange = vi.fn();
    const { baseElement } = renderWithForm(
      <DatePicker
        label="Date"
        granularity="minute"
        isDisabled={false}
        defaultValue={new CalendarDateTime(2025, 6, 15, 12, 34)}
        onChange={onChange}
      />,
      { formProps: { isDisabled: true } },
    );

    await user.click(
      baseElement.querySelector('[data-popover-trigger]') as HTMLElement,
    );
    await waitFor(() => expect(isCalendarOpen(baseElement)).toBe(true));

    const hour = within(
      baseElement.querySelector('[data-qa="Dialog"]') as HTMLElement,
    ).getByRole('spinbutton', { name: /hour/i });

    act(() => hour.focus());
    await user.keyboard('{ArrowUp}');

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(hour).toHaveAttribute('aria-valuenow', '13');
  });

  describe('calendar popover month navigation', () => {
    it('clicking next-month inside a nested popover keeps the parent popover open', async () => {
      const { baseElement } = renderWithRoot(
        <DialogTrigger type="popover">
          <Button qa="Trigger">Open Parent</Button>
          <Dialog aria-label="Parent">
            <DatePicker
              label="Date"
              defaultValue={new CalendarDate(2025, 6, 15)}
            />
          </Dialog>
        </DialogTrigger>,
      );

      // Open parent popover
      await user.click(
        baseElement.querySelector('[data-qa="Trigger"]') as HTMLElement,
      );

      // Wait for parent popover to open
      let dialogs = await waitFor(() => {
        const d = baseElement.querySelectorAll('[data-qa="Dialog"]');
        expect(d.length).toBe(1);
        return d;
      });
      const parentDialog = dialogs[0] as HTMLElement;

      // Open the calendar popover via the calendar icon trigger
      await user.click(
        parentDialog.querySelector('[data-popover-trigger]') as HTMLElement,
      );

      // Wait for calendar to be open
      dialogs = await waitFor(() => {
        const d = baseElement.querySelectorAll('[data-qa="Dialog"]');
        expect(d.length).toBe(2);
        return d;
      });

      const calendarDialog = dialogs[1] as HTMLElement;

      // Click the "Next" month navigation button
      await user.click(
        within(calendarDialog).getByRole('button', { name: /next/i }),
      );

      // Wait a bit
      await new Promise((resolve) => setTimeout(resolve, 16));

      expect(baseElement.querySelectorAll('[data-qa="Dialog"]').length).toBe(2);
    });

    it('clicking next-month keeps the popover open (data-popover-keep regression)', async () => {
      const { baseElement } = renderWithRoot(
        <DatePicker
          label="Date"
          defaultValue={new CalendarDate(2025, 6, 15)}
        />,
      );

      // Open the calendar popover via the calendar icon trigger
      await user.click(
        baseElement.querySelector('[data-popover-trigger]') as HTMLElement,
      );

      await waitFor(() => expect(isCalendarOpen(baseElement)).toBe(true));

      const dialog = baseElement.querySelector(
        '[data-qa="Dialog"]',
      ) as HTMLElement;

      expectVisibleMonth(dialog, 'June', '2025');

      // Click the "Next" month navigation button
      await user.click(within(dialog).getByRole('button', { name: /next/i }));

      // Allow the deferred setTimeout(0) dismiss to settle
      await new Promise((resolve) => setTimeout(resolve, 16));

      expect(isCalendarOpen(baseElement)).toBe(true);
      expectVisibleMonth(dialog, 'July', '2025');
    });

    it('clicking prev-month keeps the popover open', async () => {
      const { baseElement } = renderWithRoot(
        <DatePicker
          label="Date"
          defaultValue={new CalendarDate(2025, 6, 15)}
        />,
      );

      await user.click(
        baseElement.querySelector('[data-popover-trigger]') as HTMLElement,
      );

      await waitFor(() => expect(isCalendarOpen(baseElement)).toBe(true));

      const dialog = baseElement.querySelector(
        '[data-qa="Dialog"]',
      ) as HTMLElement;

      await user.click(
        within(dialog).getByRole('button', { name: /previous/i }),
      );

      await new Promise((resolve) => setTimeout(resolve, 16));

      expect(isCalendarOpen(baseElement)).toBe(true);
      expectVisibleMonth(dialog, 'May', '2025');
    });

    it('selecting a date closes the popover', async () => {
      const { baseElement } = renderWithRoot(
        <DatePicker
          label="Date"
          defaultValue={new CalendarDate(2025, 6, 15)}
        />,
      );

      await user.click(
        baseElement.querySelector('[data-popover-trigger]') as HTMLElement,
      );

      await waitFor(() => expect(isCalendarOpen(baseElement)).toBe(true));

      const dialog = baseElement.querySelector(
        '[data-qa="Dialog"]',
      ) as HTMLElement;

      // Click a date cell that is not the currently selected one
      await user.click(
        within(dialog).getByRole('button', { name: /June 10/i }),
      );

      await waitFor(() => expect(isCalendarOpen(baseElement)).toBe(false), {
        timeout: 1500,
      });
    });

    it('Escape closes the popover from the day panel', async () => {
      const { baseElement } = renderWithRoot(
        <DatePicker
          label="Date"
          defaultValue={new CalendarDate(2025, 6, 15)}
        />,
      );

      await user.click(
        baseElement.querySelector('[data-popover-trigger]') as HTMLElement,
      );

      await waitFor(() => expect(isCalendarOpen(baseElement)).toBe(true));

      await user.keyboard('{Escape}');

      await waitFor(() => expect(isCalendarOpen(baseElement)).toBe(false));
    });

    it('Escape steps back from the month panel instead of closing', async () => {
      const { baseElement } = renderWithRoot(
        <DatePicker
          label="Date"
          defaultValue={new CalendarDate(2025, 6, 15)}
        />,
      );

      await user.click(
        baseElement.querySelector('[data-popover-trigger]') as HTMLElement,
      );

      await waitFor(() => expect(isCalendarOpen(baseElement)).toBe(true));

      const dialog = baseElement.querySelector(
        '[data-qa="Dialog"]',
      ) as HTMLElement;

      await user.click(within(dialog).getByRole('button', { name: 'June' }));
      await waitFor(() =>
        expect(
          within(dialog).getByRole('grid', { name: 'Months' }),
        ).toBeTruthy(),
      );

      await user.keyboard('{Escape}');

      await waitFor(() =>
        expect(
          within(dialog).queryByRole('grid', { name: 'Months' }),
        ).toBeNull(),
      );
      expect(isCalendarOpen(baseElement)).toBe(true);

      // A second Escape leaves the calendar entirely.
      await user.keyboard('{Escape}');

      await waitFor(() => expect(isCalendarOpen(baseElement)).toBe(false));
    });
  });

  // Right after `Escape`, `Enter` used to land in the closing calendar rather
  // than reopen it; and reopened while it still played its exit, the calendar
  // focused its month button instead of the selected date, so the arrow keys
  // did not move between dates (CUB-8552).
  it('reopens on the selected date with Enter right after Escape', async () => {
    const { baseElement } = renderWithRoot(
      <DatePicker label="Date" defaultValue={new CalendarDate(2026, 10, 9)} />,
    );
    const trigger = baseElement.querySelector(
      '[data-popover-trigger]',
    ) as HTMLElement;
    const selectedDate = () =>
      within(
        baseElement.querySelector('[data-qa="Dialog"]') as HTMLElement,
      ).getByRole('button', { name: /October 9, 2026 selected/ });

    await act(async () => trigger.focus());
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(selectedDate()).toHaveFocus());

    await userEvent.keyboard('{Escape}');
    await userEvent.keyboard('{Enter}');

    await waitFor(() =>
      expect(trigger).toHaveAttribute('aria-expanded', 'true'),
    );
    await waitFor(() => expect(selectedDate()).toHaveFocus());
  });
});

describe("the time in a date picker's popover", () => {
  const START = new CalendarDateTime(2025, 6, 10, 9, 0);
  const RANGE = { start: START, end: START.add({ days: 10 }) };
  const DATE_PICKER = (props: object) => (
    <DatePicker label="Date" granularity="minute" value={START} {...props} />
  );
  const RANGE_PICKER = (props: object) => (
    <DateRangePicker
      label="Date"
      granularity="minute"
      value={RANGE}
      {...props}
    />
  );
  const SEPARATED_PICKER = (props: object) => (
    <DateRangeSeparatedPicker
      label="Date"
      granularity="minute"
      value={RANGE}
      {...props}
    />
  );

  /** Opens the popover and presses the up arrow on its first hour. */
  const pressHourUp = async (baseElement: HTMLElement) => {
    await userEvent.click(baseElement.querySelector('[data-popover-trigger]')!);

    const dialog = await waitFor(() => {
      const element =
        baseElement.querySelector<HTMLElement>('[data-qa="Dialog"]');
      expect(element).toBeTruthy();
      return element!;
    });
    const [hour] = within(dialog).getAllByRole('spinbutton', { name: /hour/i });

    act(() => hour.focus());
    await userEvent.keyboard('{ArrowUp}');

    return hour;
  };

  it.each([
    ['DatePicker', DATE_PICKER],
    ['DateRangePicker', RANGE_PICKER],
    ['DateRangeSeparatedPicker', SEPARATED_PICKER],
  ])("follows a %s's own isReadOnly", async (_, picker) => {
    const onChange = vi.fn();
    const { baseElement } = renderWithRoot(
      picker({ isReadOnly: true, onChange }),
    );
    const hour = await pressHourUp(baseElement);

    expect(hour).toHaveAttribute('aria-readonly', 'true');
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each([
    ['DatePicker', DATE_PICKER],
    ['DateRangePicker', RANGE_PICKER],
  ])('changes a %s that opts out of a read-only Form', async (_, picker) => {
    const onChange = vi.fn();
    const { baseElement } = renderWithForm(
      picker({ isReadOnly: false, onChange }),
      { formProps: { isReadOnly: true } },
    );

    await pressHourUp(baseElement);
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
