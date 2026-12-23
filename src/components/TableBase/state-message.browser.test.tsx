import { page } from 'vitest/browser';

import { act, renderWithRoot, screen } from '../../test';
import { DataTable } from '../DataTable/DataTable';
import { ItemTable } from '../ItemTable/ItemTable';

import type { ReactNode } from 'react';

/**
 * Where a table's empty, no-results and error message sits. A table wider than
 * its box keeps it in the middle of the part on screen; jsdom has no layout to
 * show that.
 */

interface Row {
  id: string;
}

interface Column {
  key: string;
  title: string;
  width: number;
  pin?: 'start' | 'end';
}

interface CaseProps {
  data?: Row[];
  columns?: Column[];
  emptyLabel?: ReactNode;
  noResultsLabel?: ReactNode;
  isFiltered?: boolean;
  error?: ReactNode;
}

const columns = (count: number, width = 180): Column[] =>
  Array.from({ length: count }, (_, index) => ({
    key: `c${index}`,
    title: `Column ${index}`,
    width,
  }));

const TABLES = [
  [
    'ItemTable',
    (props: CaseProps) => <ItemTable<Row> data={[]} {...withDefaults(props)} />,
  ],
  [
    'DataTable',
    (props: CaseProps) => <DataTable<Row> data={[]} {...withDefaults(props)} />,
  ],
] as const;

function withDefaults(props: CaseProps) {
  return { columns: columns(6), emptyLabel: <Message />, ...props };
}

function Message({ children = 'No refreshes yet' }: { children?: ReactNode }) {
  return <span data-qa="message">{children}</span>;
}

const scroller = () =>
  document.querySelector<HTMLElement>('[data-element="Scroller"]')!;

/** How far the message's middle is from the middle of `box`. */
function offCenter(box: { left: number; width: number }) {
  const message = screen.getByTestId('message').getBoundingClientRect();

  return Math.abs(
    message.left + message.width / 2 - (box.left + box.width / 2),
  );
}

/** The part of the table on screen, without its scrollbar. */
const visibleBox = () => ({
  left: scroller().getBoundingClientRect().left,
  width: scroller().clientWidth,
});

/** The cell's own 1px of padding, which a browser adds, and rounding. */
const TOLERANCE = 1.5;

const nextFrames = () =>
  new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  );

async function scrollSideways(left: number) {
  await act(async () => {
    scroller().scrollLeft = left;
    await nextFrames();
  });
}

async function expectCenteredAtBothEnds() {
  await vi.waitFor(() =>
    expect(offCenter(visibleBox())).toBeLessThan(TOLERANCE),
  );

  await scrollSideways(scroller().scrollWidth);
  expect(scroller().scrollLeft).toBeGreaterThan(100);
  expect(offCenter(visibleBox())).toBeLessThan(TOLERANCE);
}

describe.each(TABLES)(
  '%s message in a table wider than its box',
  (_, table) => {
    beforeEach(() => page.viewport(390, 700));

    it.each<[string, CaseProps]>([
      ['the empty message', {}],
      [
        'the no-results message',
        { isFiltered: true, noResultsLabel: <Message /> },
      ],
      ['the error', { data: [{ id: 'r0' }], error: <Message /> }],
      [
        'the empty message beside pinned columns',
        {
          columns: columns(6).map((column, index) => ({
            ...column,
            pin: index === 0 ? ('start' as const) : undefined,
          })),
        },
      ],
    ])('centers %s in the visible part, at both ends', async (_name, props) => {
      renderWithRoot(table(props));
      await expectCenteredAtBothEnds();
    });

    it('wraps a message wider than the visible part', async () => {
      renderWithRoot(
        table({
          emptyLabel: (
            <Message>
              {'Refreshes appear here once a dashboard has a schedule. '.repeat(
                3,
              )}
            </Message>
          ),
        }),
      );
      await expectCenteredAtBothEnds();

      const message = screen.getByTestId('message').getBoundingClientRect();

      expect(message.width).toBeLessThan(scroller().clientWidth);
    });
  },
);

describe.each(TABLES)('%s message in a table that fits its box', (_, table) => {
  beforeEach(() => page.viewport(1000, 700));

  it('centers it over the columns, also when they end short of the box', async () => {
    renderWithRoot(table({ columns: columns(3) }));

    const grid = screen.getByRole('grid');

    await vi.waitFor(() =>
      expect(grid.getBoundingClientRect().width).toBeCloseTo(540, 0),
    );
    expect(scroller().clientWidth).toBeGreaterThan(700);
    expect(offCenter(grid.getBoundingClientRect())).toBeLessThan(TOLERANCE);
  });
});
