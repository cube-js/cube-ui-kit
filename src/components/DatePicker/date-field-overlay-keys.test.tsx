import { CalendarDate, Time } from '@internationalized/date';

import { act, renderWithRoot, screen, userEvent, waitFor } from '../../test';
import { Button } from '../Button/Button';
import { Dialog } from '../Dialog/Dialog';
import { DialogTrigger } from '../Dialog/DialogTrigger';

import { DateInput } from './DateInput';
import { DatePicker } from './DatePicker';
import { DateRangePicker } from './DateRangePicker';
import { DateRangeSeparatedPicker } from './DateRangeSeparatedPicker';
import { MonthPicker } from './MonthPicker';
import { TimeInput } from './TimeInput';

import type { KeyboardEvent, ReactElement } from 'react';

const date = new CalendarDate(2024, 1, 15);
const range = { start: date, end: date };

// Since React Aria 3.54 the date hooks run a caller's `onKeyDown` through
// `useKeyboard`, which stops each key after it unless the handler releases it.
// `Escape` still belongs to the Dialog around the field, as from a text field.
describe.each<[string, (props: object) => ReactElement]>([
  [
    'DateInput',
    (props) => <DateInput aria-label="Date" defaultValue={date} {...props} />,
  ],
  [
    'TimeInput',
    (props) => (
      <TimeInput aria-label="Time" defaultValue={new Time(9, 30)} {...props} />
    ),
  ],
  [
    'DatePicker',
    (props) => <DatePicker aria-label="Date" defaultValue={date} {...props} />,
  ],
  [
    'DateRangePicker',
    (props) => (
      <DateRangePicker aria-label="Dates" defaultValue={range} {...props} />
    ),
  ],
  [
    'DateRangeSeparatedPicker',
    (props) => (
      <DateRangeSeparatedPicker
        aria-label="Dates"
        defaultValue={range}
        {...props}
      />
    ),
  ],
  [
    'MonthPicker',
    (props) => (
      <MonthPicker aria-label="Month" defaultValue={date} {...props} />
    ),
  ],
])('%s with an onKeyDown inside a Dialog', (_, renderField) => {
  async function focusFieldInDialog(onKeyDown: (event: KeyboardEvent) => void) {
    const user = userEvent.setup({ delay: null });

    renderWithRoot(
      <DialogTrigger>
        <Button>Open</Button>
        <Dialog aria-label="Settings">
          {renderField({ qa: 'Field', onKeyDown })}
        </Dialog>
      </DialogTrigger>,
    );
    await user.click(screen.getByRole('button', { name: 'Open' }));

    const field = await screen.findByTestId('Field');
    const control = field.querySelector<HTMLElement>(
      '[role="spinbutton"], button',
    );

    await act(() => control?.focus());
    expect(control).toHaveFocus();

    return user;
  }

  it('lets Escape close the Dialog', async () => {
    const onKeyDown = vi.fn();
    const user = await focusFieldInDialog(onKeyDown);

    await user.keyboard('{Escape}');

    expect(onKeyDown).toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('keeps the Dialog open on an Escape the handler prevents', async () => {
    const user = await focusFieldInDialog((event) => {
      if (event.key === 'Escape') event.preventDefault();
    });

    await user.keyboard('{Escape}');

    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
