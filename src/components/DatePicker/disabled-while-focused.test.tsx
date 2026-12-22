import { CalendarDate, Time } from '@internationalized/date';
import { useState } from 'react';

import { act, renderWithRoot, userEvent } from '../../test';

import { DateInput } from './DateInput';
import { DatePicker } from './DatePicker';
import { DateRangePicker } from './DateRangePicker';
import { DateRangeSeparatedPicker } from './DateRangeSeparatedPicker';
import { TimeInput } from './TimeInput';

const date = new CalendarDate(2025, 6, 10);
const range = { start: date, end: new CalendarDate(2025, 6, 20) };

describe('a date or time field disabled while focused', () => {
  it.each([
    ['DateInput', DateInput, date, /day/, '11'],
    ['TimeInput', TimeInput, new Time(9, 0), /hour/, '10'],
    ['DatePicker', DatePicker, date, /day/, '11'],
    ['DateRangePicker', DateRangePicker, range, /day/, '11'],
    ['DateRangeSeparatedPicker', DateRangeSeparatedPicker, range, /day/, '11'],
  ] as [string, any, unknown, RegExp, string][])(
    'keeps the edited value in %s',
    async (_name, Field, initialValue, segmentName, edited) => {
      const user = userEvent.setup({ delay: null });
      const onChange = vi.fn();

      function Fixture({ isDisabled }: { isDisabled?: boolean }) {
        const [value, setValue] = useState(initialValue);

        return (
          <>
            <Field
              aria-label="Field"
              value={value}
              isDisabled={isDisabled}
              onChange={(newValue: unknown) => {
                onChange(newValue);
                setValue(newValue);
              }}
            />
            <button>Next</button>
          </>
        );
      }

      const { getAllByRole, getByText, rerender } = renderWithRoot(<Fixture />);
      const [segment] = getAllByRole('spinbutton', { name: segmentName });

      act(() => segment.focus());
      await user.keyboard('{ArrowUp}');
      expect(segment).toHaveTextContent(edited);

      rerender(<Fixture isDisabled />);
      act(() => getByText('Next').focus());
      expect(segment).toHaveTextContent(edited);

      rerender(<Fixture />);
      expect(segment).toHaveTextContent(edited);

      act(() => segment.focus());
      act(() => getByText('Next').focus());
      expect(segment).toHaveTextContent(edited);
      expect(onChange).toHaveBeenCalledTimes(1);
    },
  );
});
