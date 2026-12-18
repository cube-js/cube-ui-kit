import { CalendarDate } from '@internationalized/date';
import { userEvent } from 'vitest/browser';

import {
  act,
  cleanup,
  renderWithRoot,
  screen,
  waitFor,
  within,
} from '../../test';

import { DatePicker } from './DatePicker';
import { DateRangePicker } from './DateRangePicker';
import { DateRangeSeparatedPicker } from './DateRangeSeparatedPicker';
import { PeriodPicker } from './PeriodPicker';

/**
 * All three date pickers declare `ContainerStyleProps` and `styles` on their
 * public types, computed `extractStyles(props, CONTAINER_STYLES)` — and then
 * dropped the result on the floor, forwarding only `wrapperStyles` to the root.
 * So `<DateRangeSeparatedPicker width="100%" />` type-checked, reviewed clean
 * and did nothing; the only way to find out was to read the dist.
 *
 * The assertion is a width, so it needs real layout.
 */
describe.each([
  ['DatePicker', DatePicker],
  ['DateRangePicker', DateRangePicker],
  ['DateRangeSeparatedPicker', DateRangeSeparatedPicker],
] as const)('<%s /> container styles', (name, Component) => {
  const Field = Component as any;

  it.each([false, true])(
    'applies the width style prop with isBare=%s',
    async (isBare) => {
      renderWithRoot(
        <div style={{ width: 400 }}>
          <Field
            isBare={isBare}
            aria-label={name}
            qa="DateControl"
            width="100%"
          />
        </div>,
      );

      const root = await screen.findByTestId('DateControl');

      expect(root.getBoundingClientRect().width).toBeCloseTo(400, 0);
    },
  );

  it.each([false, true])(
    'applies the styles prop with isBare=%s',
    async (isBare) => {
      renderWithRoot(
        <div style={{ width: 400 }}>
          <Field
            isBare={isBare}
            aria-label={name}
            qa="DateControl"
            styles={{ width: '100%' }}
          />
        </div>,
      );

      const root = await screen.findByTestId('DateControl');

      expect(root.getBoundingClientRect().width).toBeCloseTo(400, 0);
    },
  );

  it('lets a style prop override the styles prop on a bare picker', async () => {
    // `extractStyles` folds `styles` in first and lets the individual style
    // props override it. Re-applying `styles` on top of the extracted object
    // inverts that and makes these three disagree with every other component.
    renderWithRoot(
      <div style={{ width: 400 }}>
        <Field
          isBare
          aria-label={name}
          qa="DateControl"
          width="100%"
          styles={{ width: '50%' }}
        />
      </div>,
    );

    const root = await screen.findByTestId('DateControl');

    expect(root.getBoundingClientRect().width).toBeCloseTo(400, 0);
  });

  it('keeps wrapperStyles winning over both on a bare picker', async () => {
    renderWithRoot(
      <div style={{ width: 400 }}>
        <Field
          isBare
          aria-label={name}
          qa="DateControl"
          width="25%"
          wrapperStyles={{ width: '50%' }}
        />
      </div>,
    );

    const root = await screen.findByTestId('DateControl');

    expect(root.getBoundingClientRect().width).toBeCloseTo(200, 0);
  });

  it.each([
    ['styles', { styles: { width: '50%' } }],
    ['wrapperStyles', { wrapperStyles: { width: '50%' } }],
  ])(
    'sizes the field with a style prop and the picker with %s',
    async (_, inputStyles) => {
      // In a field the style prop sizes the field; `styles` and
      // `wrapperStyles` still size the picker, now inside that field.
      renderWithRoot(
        <div style={{ width: 400 }}>
          <Field
            isBare={false}
            aria-label={name}
            qa="DateControl"
            width="100%"
            {...inputStyles}
          />
        </div>,
      );

      const root = await screen.findByTestId('DateControl');
      const field = root.closest('[data-qa="Field"]') as HTMLElement;

      expect(field.getBoundingClientRect().width).toBeCloseTo(400, 0);
      expect(root.getBoundingClientRect().width).toBeCloseTo(200, 0);
    },
  );
});

const RANGE = {
  start: new CalendarDate(2020, 9, 10),
  end: new CalendarDate(2021, 4, 1),
};

function rect(element: Element) {
  return element.getBoundingClientRect();
}

function expectInside(inner: Element, outer: Element) {
  const box = rect(outer);
  const { left, top, right, bottom } = rect(inner);

  expect(left).toBeGreaterThanOrEqual(box.left - 0.5);
  expect(top).toBeGreaterThanOrEqual(box.top - 0.5);
  expect(right).toBeLessThanOrEqual(box.right + 0.5);
  expect(bottom).toBeLessThanOrEqual(box.bottom + 0.5);
}

/**
 * A range laid out on one row ran out of any container narrower than that
 * row: the inputs keep their width, and nothing else gave. Too narrow for one
 * row, the end date now wraps under the start date, and the dash stays at the
 * end of the first row.
 */
describe('<DateRangeSeparatedPicker /> in a narrow container', () => {
  function renderPicker(width: number, props: Record<string, unknown> = {}) {
    renderWithRoot(
      <div style={{ width }}>
        <DateRangeSeparatedPicker
          isBare
          aria-label="Range"
          qa="Range"
          defaultValue={RANGE}
          {...props}
        />
      </div>,
    );

    const picker = screen.getByTestId('Range');
    const [start, end] = screen.getAllByTestId('DateTimeInput');

    return { picker, start, end, dash: screen.getByTestId('DateRangeDash') };
  }

  it('keeps one row when there is room for it', () => {
    const { picker, start, end, dash } = renderPicker(400);

    expect(rect(end).top).toBeCloseTo(rect(start).top, 0);
    expect(rect(dash).left).toBeCloseTo(rect(start).right, 0);
    expect(rect(end).left).toBeCloseTo(rect(dash).right, 0);
    expect(rect(picker).height).toBeCloseTo(rect(start).height, 0);
  });

  it('wraps the end box under the start box', () => {
    const { picker, start, end, dash } = renderPicker(200);

    expect(rect(picker).width).toBeCloseTo(200, 0);
    expect(rect(end).top).toBeGreaterThan(rect(start).bottom);
    expect(rect(end).left).toBeCloseTo(rect(start).left, 0);
    expect(rect(end).width).toBeCloseTo(rect(start).width, 0);
    // The dash ends the first row.
    expect(rect(dash).left).toBeCloseTo(rect(start).right, 0);
    expect(rect(dash).bottom).toBeLessThanOrEqual(rect(start).bottom);

    for (const element of [
      start,
      end,
      dash,
      ...screen.getAllByRole('button'),
    ]) {
      expectInside(element, picker);
    }
  });

  it.each([
    ['its own width', {}],
    ['a consumer width', { wrapperStyles: { width: '100%' } }],
  ])('is never narrower than its widest row with %s', (_, props) => {
    const { picker, start, end, dash } = renderPicker(100, props);

    expect(rect(picker).width).toBeCloseTo(
      rect(dash).right - rect(start).left,
      0,
    );

    for (const element of [start, end, dash]) expectInside(element, picker);
  });

  // Cloud's dashboard filter stretches the picker and spreads its boxes.
  it('spreads a stretched picker on one row', () => {
    const { picker, start, end, dash } = renderPicker(320, {
      wrapperStyles: { width: '100%', placeContent: 'space-between' },
    });

    expect(rect(end).top).toBeCloseTo(rect(start).top, 0);
    expect(rect(start).left).toBeCloseTo(rect(picker).left, 0);
    expect(rect(dash).left).toBeCloseTo(rect(start).right, 0);
    expect(rect(end).right).toBeCloseTo(rect(picker).right, 0);
  });

  it('starts both rows of a stretched picker at its start', () => {
    const { picker, start, end, dash } = renderPicker(250, {
      wrapperStyles: { width: '100%', placeContent: 'space-between' },
    });

    expect(rect(end).top).toBeGreaterThan(rect(start).bottom);
    expect(rect(start).left).toBeCloseTo(rect(picker).left, 0);
    expect(rect(end).left).toBeCloseTo(rect(picker).left, 0);
    // Not pushed to the far edge of the first row.
    expect(rect(dash).left).toBeCloseTo(rect(start).right, 0);
  });
});

describe('<DateRangePicker /> in a narrow container', () => {
  function renderPicker(width: number, props: Record<string, unknown> = {}) {
    renderWithRoot(
      <div style={{ width }}>
        <DateRangePicker
          isBare
          aria-label="Range"
          qa="Range"
          defaultValue={RANGE}
          {...props}
        />
      </div>,
    );

    const box = screen.getByTestId('Range');
    // The date fields themselves, without the dash beside the start date.
    const start = screen.getByTestId('DateRangeStart').firstElementChild!;
    const end = screen.getByTestId('DateRangeEnd').firstElementChild!;

    return {
      box,
      start,
      end,
      dash: screen.getByTestId('DateRangeDash'),
      button: within(box).getByRole('button'),
    };
  }

  it.each(['small', 'medium', 'large'])(
    'grows a %s box by one row for the end date',
    (size) => {
      const oneRow = renderPicker(400, { size });
      const oneRowHeight = rect(oneRow.box).height;

      expect(rect(oneRow.end).top).toBeCloseTo(rect(oneRow.start).top, 0);

      cleanup();

      const { box, start, end, dash, button } = renderPicker(180, { size });
      const rowHeight = oneRowHeight - 2;

      expect(rect(box).width).toBeCloseTo(180, 0);
      expect(rect(box).height).toBeCloseTo(oneRowHeight + rowHeight, 0);
      expect(rect(end).top).toBeGreaterThanOrEqual(rect(start).bottom);
      expect(rect(end).left).toBeCloseTo(rect(start).left, 0);
      // The dash ends the first row, and the button stays on it.
      expect(rect(dash).left).toBeCloseTo(rect(start).right, 0);
      expect(rect(button).bottom).toBeLessThanOrEqual(
        rect(box).top + oneRowHeight,
      );

      for (const element of [start, end, dash, button]) {
        expectInside(element, box);
      }
    },
  );

  it('keeps the validation indicator on the first row', () => {
    const { box, button } = renderPicker(180, { isInvalid: true });
    const firstRow = screen.getByTestId('DateRangeStart');
    const indicator = box.querySelector('[data-element="State"]')!;

    expectInside(indicator, box);
    expect(rect(indicator).right).toBeLessThanOrEqual(rect(button).left + 0.5);
    expect(rect(indicator).bottom).toBeLessThanOrEqual(
      rect(firstRow).bottom + 0.5,
    );
  });

  it.each([
    ['its own width', {}],
    ['a consumer width', { styles: { width: '100%' } }],
  ])('is never narrower than its widest row with %s', (_, props) => {
    const { box, start, end, dash, button } = renderPicker(100, props);

    expect(rect(box).width).toBeGreaterThan(100);

    for (const element of [start, end, dash, button]) {
      expectInside(element, box);
    }
  });
});

/**
 * All three pickers declare `inputStyles`, and none passed it on, so a preset
 * meant for the dates did nothing.
 */
describe.each([
  ['DatePicker', DatePicker],
  ['DateRangePicker', DateRangePicker],
  ['DateRangeSeparatedPicker', DateRangeSeparatedPicker],
] as const)('<%s /> inputStyles', (name, Component) => {
  const Field = Component as any;

  it('applies a preset to the dates', () => {
    renderWithRoot(
      <Field
        aria-label={name}
        qa="DateControl"
        inputStyles={{ preset: 't4n' }}
      />,
    );

    for (const segment of screen.getAllByRole('spinbutton')) {
      expect(getComputedStyle(segment).fontSize).toBe('12px');
    }
  });

  it("passes a reset on to the dates' row, over the picker's own styles", () => {
    renderWithRoot(
      <Field
        aria-label={name}
        qa="DateControl"
        inputStyles={{ padding: null }}
      />,
    );

    for (const segment of screen.getAllByRole('spinbutton')) {
      const row = segment.closest('[data-element="Contents"] > *')!;

      expect(getComputedStyle(row).paddingLeft).toBe('0px');
    }
  });
});

describe('<DateRangePicker hideTrigger />', () => {
  afterEach(() => userEvent.keyboard('{Escape}'));

  it('opens the calendar under the field from a press, and keeps focus there', async () => {
    renderWithRoot(
      <DateRangePicker
        hideTrigger
        aria-label="Range"
        qa="Range"
        defaultValue={RANGE}
      />,
    );

    const box = screen.getByTestId('Range');
    const [, segment] = screen.getAllByRole('spinbutton');

    await userEvent.click(segment);

    const calendar = await screen.findByTestId('CalendarPopover');

    expect(document.activeElement).toBe(segment);
    expect(rect(calendar).top).toBeGreaterThanOrEqual(rect(box).bottom);
  });

  it('focuses the last date on a press beside the dates', async () => {
    renderWithRoot(
      <>
        <button>Before</button>
        <div style={{ width: 400 }}>
          <DateRangePicker
            hideTrigger
            aria-label="Range"
            qa="Range"
            defaultValue={RANGE}
          />
        </div>
      </>,
    );

    const box = screen.getByTestId('Range');
    const last = screen.getAllByRole('spinbutton').at(-1)!;
    const { width, height } = rect(box);

    // The field fills its container, so there is room right of the dates.
    expect(rect(box).right - rect(last).right).toBeGreaterThan(20);

    await userEvent.click(box, { position: { x: width - 8, y: height / 2 } });
    await screen.findByTestId('CalendarPopover');

    expect(document.activeElement).toBe(last);

    await userEvent.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByTestId('CalendarPopover')).toBeNull(),
    );
  });

  // Cloud's band row gives a range about 190px: a small range takes about
  // 230px with the button, and 181px without it in a 12px preset.
  it('takes the button off the row, and a smaller preset shortens it more', () => {
    const measure = (props: Record<string, unknown>) => {
      renderWithRoot(
        <DateRangePicker
          isBare
          aria-label="Range"
          qa="Range"
          size="small"
          styles={{ width: 'max-content' }}
          defaultValue={RANGE}
          {...props}
        />,
      );

      const box = screen.getByTestId('Range');
      const button = within(box).queryByRole('button');
      const start = screen.getByTestId('DateRangeStart');
      const end = screen.getByTestId('DateRangeEnd');

      expect(rect(end).top).toBeCloseTo(rect(start).top, 0);

      const widths = {
        box: rect(box).width,
        button: button ? rect(button).width : 0,
      };

      cleanup();

      return widths;
    };

    const withButton = measure({});
    const withoutButton = measure({ hideTrigger: true });
    const smaller = measure({
      hideTrigger: true,
      inputStyles: { preset: 't4n' },
    });

    expect(withButton.button).toBeGreaterThan(0);
    expect(withoutButton.button).toBe(0);
    expect(withoutButton.box).toBeLessThanOrEqual(
      withButton.box - withButton.button,
    );
    expect(smaller.box).toBeLessThan(withoutButton.box);
  });
});

/**
 * The input wrapper is a grid (`INPUT_WRAPPER_STYLES`: segments `1sf`, suffix
 * `max-content`). A `display: flex` override once turned the grid off, so the
 * calendar button followed the segments into the middle of a wide field.
 */
describe.each([
  ['DatePicker', DatePicker],
  ['DateRangePicker', DateRangePicker],
  ['PeriodPicker', PeriodPicker],
] as const)('<%s /> suffix', (name, Component) => {
  const Field = Component as any;

  it('pins the calendar button to the right edge of a wide field', async () => {
    renderWithRoot(
      <div style={{ width: 400 }}>
        <Field aria-label={name} qa="DateControl" width="100%" size="small" />
      </div>,
    );

    const root = await screen.findByTestId('DateControl');
    const button = within(root).getByRole('button', { name: /calendar/i });
    const gap =
      root.getBoundingClientRect().right - button.getBoundingClientRect().right;

    // Only the wrapper's border and padding separate the two.
    expect(gap).toBeGreaterThanOrEqual(0);
    expect(gap).toBeLessThan(12);
  });
});

describe('<PeriodPicker /> press target', () => {
  afterEach(() => userEvent.keyboard('{Escape}'));

  it.each(['start', 'end'] as const)(
    'opens the calendar from a press in the padding at the %s of the text',
    async (edge) => {
      renderWithRoot(
        <div style={{ width: 176 }}>
          <PeriodPicker
            aria-label="Year"
            picker="year"
            qa="Period"
            defaultValue={new CalendarDate(2025, 1, 1)}
          />
        </div>,
      );

      const value = await screen.findByTestId('PeriodPickerValue');
      const input = value.parentElement!;
      const inputBox = input.getBoundingClientRect();
      const valueBox = value.getBoundingClientRect();
      const x =
        edge === 'start'
          ? (inputBox.left + valueBox.left) / 2
          : (valueBox.right + inputBox.right) / 2;

      // The point is on the input but off the text.
      expect(x).toBeGreaterThan(inputBox.left);
      expect(x < valueBox.left || x > valueBox.right).toBe(true);

      const y = inputBox.top + inputBox.height / 2;
      // What the pointer lands on there, pressed as the browser would.
      const target = document.elementFromPoint(x, y)!;

      expect(input.contains(target)).toBe(true);
      await act(async () => {
        target.dispatchEvent(
          new MouseEvent('click', {
            bubbles: true,
            cancelable: true,
            clientX: x,
            clientY: y,
          }),
        );
      });

      await waitFor(() =>
        expect(document.querySelector('[data-qa="Dialog"]')).not.toBeNull(),
      );
    },
  );
});
