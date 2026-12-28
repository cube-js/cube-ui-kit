import {
  ComponentProps,
  ReactElement,
  useEffect,
  useLayoutEffect,
  useState,
} from 'react';
import { isVirtualDragging } from 'react-aria/private/dnd/DragManager';
import { userEvent as browserUserEvent, cdp } from 'vitest/browser';

import {
  act,
  renderWithRoot,
  screen,
  userEvent,
  wait,
  waitFor,
} from '../../test';
import { dragDataTransfer, fireDragEvent } from '../../test/drag';
import { Button } from '../Button/Button';
import { ComboBox } from '../ComboBox/ComboBox';
import { FilterListBox } from '../FilterListBox/FilterListBox';
import { FilterPicker } from '../FilterPicker/FilterPicker';
import { Picker } from '../Picker/Picker';
import { SearchComboBox } from '../SearchComboBox/SearchComboBox';
import { Select } from '../Select/Select';
import { TagInput } from '../TagInput/TagInput';

import { ListBox } from './ListBox';

import type { CubeFilterListBoxProps } from '../FilterListBox/FilterListBox';
import type { CubeListBoxProps } from './ListBox';

/** Whether the option lies wholly inside its list's scroll viewport. */
function isInView(option: HTMLElement) {
  const scroller = option.closest('[role="listbox"]')!.parentElement!;
  const box = option.getBoundingClientRect();
  const viewport = scroller.getBoundingClientRect();

  return box.top >= viewport.top - 1 && box.bottom <= viewport.bottom + 1;
}

/**
 * What the list lets out, and what it keeps (CUB-4839).
 *
 * `Escape` has to leave so a surrounding overlay can close on it, and `Tab` so
 * a surrounding Dialog can keep focus inside (CUB-5603). Nothing else may
 * follow them out: ancestors run shortcuts off plain keys, and a list that
 * leaked `Enter` into a surrounding form would submit it.
 *
 * In a browser rather than jsdom because the bug this guards is a property of
 * React Aria's real handler. `createEventHandler` keeps its propagation
 * decision for the LIFE of the handler rather than per event, so an opt-out
 * taken for `Escape` silently released every later key until the next render —
 * which only shows up when real keys are dispatched in sequence against a list
 * that does not re-render between them.
 */
describe('ListBox key propagation', () => {
  const user = userEvent.setup();

  function setup() {
    const seen: string[] = [];

    renderWithRoot(
      <div onKeyDown={(event) => seen.push(event.key)}>
        <ListBox qa="LB" aria-label="Colours">
          <ListBox.Item key="blue">Blue</ListBox.Item>
          <ListBox.Item key="red">Red</ListBox.Item>
        </ListBox>
      </div>,
    );

    const host = screen.getByTestId('LB');

    (host.querySelector<HTMLElement>('[role="listbox"]') ?? host).focus();

    return seen;
  }

  it('lets Escape out', async () => {
    const seen = setup();

    await user.keyboard('{Escape}');

    expect(seen).toContain('Escape');
  });

  it('lets Tab out', async () => {
    const seen = setup();

    await user.keyboard('{Tab}');

    expect(seen).toContain('Tab');
  });

  it('still holds a key pressed AFTER Escape', async () => {
    const seen = setup();

    await user.keyboard('{Escape}');
    await user.keyboard('z');

    expect(seen).not.toContain('z');
  });

  it('holds an ordinary key', async () => {
    const seen = setup();

    await user.keyboard('z');

    expect(seen).not.toContain('z');
  });
});

/** The bounding boxes of every element with this role. */
function rects(role: string) {
  return screen
    .queryAllByRole(role)
    .map((element) => element.getBoundingClientRect());
}

/** The space between each pair of neighbouring options, rounded. */
function gaps() {
  const options = rects('option');

  return options
    .slice(1)
    .map((option, index) => Math.round(option.top - options[index].bottom));
}

/**
 * `listGap` spaces the options however the list lays them out. In a browser
 * because a flat list is the virtualizer's arithmetic, not CSS: it positions
 * its options absolutely, so their margins space nothing and the virtualizer
 * has to add the gap itself. The other layouts are margins jsdom cannot lay out.
 */
describe('ListBox listGap', () => {
  const COLORS = ['Red', 'Green', 'Blue'];

  /** The space between the last option and the bottom of the list. */
  function spaceBelow() {
    const options = rects('option');
    const [list] = rects('listbox');

    return Math.round(list.bottom - options[options.length - 1].bottom);
  }

  type Props = Partial<ComponentProps<typeof ListBox>>;

  const layouts = {
    flat: (props: Props) => (
      <ListBox aria-label="Colors" {...props}>
        {COLORS.map((color) => (
          <ListBox.Item key={color}>{color}</ListBox.Item>
        ))}
      </ListBox>
    ),
    sectioned: (props: Props) => (
      <ListBox aria-label="Colors" {...props}>
        <ListBox.Section>
          {COLORS.map((color) => (
            <ListBox.Item key={color}>{color}</ListBox.Item>
          ))}
        </ListBox.Section>
      </ListBox>
    ),
    reorderable: (props: Props) => (
      <ListBox isReorderable aria-label="Colors" {...props}>
        {COLORS.map((color) => (
          <ListBox.Item key={color}>{color}</ListBox.Item>
        ))}
      </ListBox>
    ),
  };

  const LAYOUTS = Object.keys(layouts) as (keyof typeof layouts)[];

  it.each(LAYOUTS)('spaces a %s list by listGap', async (layout) => {
    renderWithRoot(layouts[layout]({ listGap: 6 }));

    await vi.waitFor(() => expect(gaps()).toEqual([6, 6]));
  });

  it.each(LAYOUTS)(
    'keeps a hairline between the options of a %s list by default',
    async (layout) => {
      renderWithRoot(layouts[layout]({}));

      await vi.waitFor(() => expect(gaps()).toEqual([1, 1]));
    },
  );

  it('spaces a loose option from the section after it', async () => {
    renderWithRoot(
      <ListBox aria-label="Colors" listGap={6}>
        <ListBox.Item key="red">Red</ListBox.Item>
        <ListBox.Section>
          <ListBox.Item key="green">Green</ListBox.Item>
          <ListBox.Item key="blue">Blue</ListBox.Item>
        </ListBox.Section>
      </ListBox>,
    );

    await vi.waitFor(() => expect(gaps()).toEqual([6, 6]));
  });

  it.each(LAYOUTS)(
    'keeps .5x below the last option of a %s list, which listStyles can take away',
    async (layout) => {
      const { unmount } = renderWithRoot(layouts[layout]({ listGap: 6 }));

      await vi.waitFor(() => expect(spaceBelow()).toBe(4));
      unmount();

      renderWithRoot(
        layouts[layout]({ listGap: 6, listStyles: { padding: 0 } }),
      );

      await vi.waitFor(() => expect(spaceBelow()).toBe(0));
    },
  );

  it('draws the focus ring inside the option', async () => {
    renderWithRoot(
      <ListBox aria-label="Colors" shape="plain">
        {COLORS.map((color) => (
          <ListBox.Item key={color} type="outline">
            {color}
          </ListBox.Item>
        ))}
      </ListBox>,
    );

    await userEvent.tab();
    const option = document.activeElement as HTMLElement;

    expect(option).toHaveAttribute('data-focused');
    // The ring fades in with the theme transition.
    await vi.waitFor(() => {
      expect(getComputedStyle(option).outlineWidth).toBe('1px');
    });
    expect(getComputedStyle(option).outlineOffset).toBe('-1px');
  });

  // Select renders its own list; its sections and dividers keep a hairline.
  it('spaces the options in Select sections, not the sections', async () => {
    async function measure(gap?: number) {
      const { unmount } = renderWithRoot(
        <Select aria-label="Colors" listGap={gap}>
          <Select.Section title="Warm">
            <Select.Item key="red">Red</Select.Item>
            <Select.Item key="orange">Orange</Select.Item>
          </Select.Section>
          <Select.Section title="Cool">
            <Select.Item key="blue">Blue</Select.Item>
            <Select.Item key="green">Green</Select.Item>
          </Select.Section>
        </Select>,
      );

      await userEvent.click(screen.getByRole('button'));

      const result = await vi.waitFor(() => {
        const options = rects('option');
        // Presentational inside a listbox, so found by its qa, not a role.
        const divider = screen.getByTestId('Divider').getBoundingClientRect();

        const [list] = screen.getAllByRole('listbox');

        // The popover scales while it opens.
        expect(Math.round(list.getBoundingClientRect().height)).toBe(
          list.offsetHeight,
        );

        return {
          gaps: [
            options[1].top - options[0].bottom,
            options[3].top - options[2].bottom,
          ].map(Math.round),
          aroundDivider: Math.round(divider.top - options[1].bottom),
        };
      });

      unmount();

      return result;
    }

    const byDefault = await measure();
    const spaced = await measure(8);

    expect(byDefault.gaps).toEqual([1, 1]);
    expect(spaced.gaps).toEqual([8, 8]);
    expect(spaced.aroundDivider).toBe(byDefault.aroundDivider);
  });

  describe('while dragging', () => {
    async function hover(list: HTMLElement, data: DataTransfer, y: number) {
      await act(async () => {
        fireDragEvent(list, 'dragenter', data, y);
        fireDragEvent(list, 'dragover', data, y);
      });
    }

    function indicator() {
      return document
        .querySelector('[data-drop-target] > [data-element="Indicator"]')
        ?.getBoundingClientRect();
    }

    describe('by keyboard', () => {
      const option = (name: string) => screen.getByRole('option', { name });

      async function pickUpGreen() {
        renderWithRoot(
          <ListBox isReorderable aria-label="Colors" onReorder={() => {}}>
            <ListBox.Item key="red">Red</ListBox.Item>
            <ListBox.Item key="green">Green</ListBox.Item>
            <ListBox.Item key="blue">Blue</ListBox.Item>
          </ListBox>,
        );
        await act(() => option('Green').focus());
        await act(() => browserUserEvent.keyboard('{Enter}'));
        await vi.waitFor(() =>
          expect(option('Green')).toHaveAttribute('data-dragging'),
        );
        // The option's own transition.
        await vi.waitFor(() =>
          expect(option('Green').getAnimations()).toHaveLength(0),
        );
      }

      // A keyboard drag is global: one a failed test leaves running would take
      // the keys of every test after it.
      afterEach(async () => {
        if (isVirtualDragging())
          await act(() => browserUserEvent.keyboard('{Escape}'));
      });

      it('lifts the option picked up, in its place, until Escape', async () => {
        await pickUpGreen();

        const green = option('Green');
        const style = getComputedStyle(green);

        expect(style.opacity).toBe('1');
        expect(style.boxShadow).not.toBe('none');
        expect(style.borderTopColor).not.toBe(
          getComputedStyle(option('Blue')).borderTopColor,
        );
        expect(style.backgroundColor).not.toBe(
          getComputedStyle(option('Blue')).backgroundColor,
        );
        expect(Number(style.zIndex)).toBeGreaterThan(0);
        expect(getComputedStyle(option('Blue')).boxShadow).toBe('none');
        expect(green.offsetHeight).toBe(option('Blue').offsetHeight);

        // An option that skips a render keeps the look while the target moves.
        await act(() => browserUserEvent.keyboard('{ArrowDown}'));
        expect(getComputedStyle(green).boxShadow).not.toBe('none');

        await act(() => browserUserEvent.keyboard('{Escape}'));
        await vi.waitFor(() =>
          expect(getComputedStyle(green).boxShadow).toBe('none'),
        );
      });

      it('marks it in forced colors with an edge thicker than the other options’', async () => {
        await cdp().send('Emulation.setEmulatedMedia', {
          features: [{ name: 'forced-colors', value: 'active' }],
        });

        try {
          await pickUpGreen();

          const style = getComputedStyle(option('Green'));

          expect(style.outlineStyle).toBe('solid');
          expect(parseFloat(style.outlineWidth)).toBeGreaterThan(
            parseFloat(style.borderTopWidth),
          );
          // Inside the option, clear of its neighbours.
          expect(-parseFloat(style.outlineOffset)).toBe(
            parseFloat(style.outlineWidth),
          );
          expect(
            parseFloat(getComputedStyle(option('Blue')).outlineWidth),
          ).toBe(0);
        } finally {
          await cdp().send('Emulation.setEmulatedMedia', { features: [] });
        }
      });
    });

    // The list ends the drag here, not the option, which then has to hear of it.
    it('shows no option as dragged after Escape', async () => {
      renderWithRoot(
        <ListBox isReorderable aria-label="Colors" onReorder={() => {}}>
          <ListBox.Item key="red">Red</ListBox.Item>
          <ListBox.Item key="green">Green</ListBox.Item>
        </ListBox>,
      );

      const red = screen.getByRole('option', { name: 'Red' });

      // From here on, Escape changes no input modality, which would render
      // every option of a reorderable list by itself.
      await userEvent.tab();
      await act(async () => {
        fireDragEvent(
          red,
          'dragstart',
          dragDataTransfer(),
          red.getBoundingClientRect().top + 5,
        );
      });
      await vi.waitFor(() => expect(red).toHaveAttribute('data-dragging'));
      await act(async () => {
        document.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
        );
      });

      expect(red).not.toHaveAttribute('data-dragging');
    });

    it('centres the drop indicator in the gap, and keeps the list its height', async () => {
      renderWithRoot(
        <div style={{ width: 300 }}>
          <ListBox
            isReorderable
            aria-label="Colors"
            listGap={8}
            onReorder={() => {}}
          >
            {['Red', 'Green', 'Blue', 'Cyan'].map((color) => (
              <ListBox.Item key={color}>{color}</ListBox.Item>
            ))}
          </ListBox>
        </div>,
      );

      const list = screen.getByRole('listbox');
      const options = () =>
        Array.from(list.querySelectorAll('li[data-key]'), (option) =>
          option.getBoundingClientRect(),
        );
      const height = list.getBoundingClientRect().height;
      const data = dragDataTransfer();
      const red = list.querySelector('li[data-key]')!;

      await act(async () => {
        fireDragEvent(
          red,
          'dragstart',
          data,
          red.getBoundingClientRect().top + 5,
        );
      });

      // Between Green and Blue.
      const [, green, blue, cyan] = options();

      await hover(list, data, (green.bottom + blue.top) / 2);
      await vi.waitFor(() => {
        const line = indicator()!;

        expect((line.top + line.bottom) / 2).toBeCloseTo(
          (green.bottom + blue.top) / 2,
          0,
        );
      });

      // After the last option.
      await hover(list, data, cyan.bottom - 4);
      await vi.waitFor(() => {
        expect(indicator()!.top).toBeCloseTo(options()[3].bottom - 1, 0);
      });

      expect(list.getBoundingClientRect().height).toBe(height);
    });
  });
});

describe('ListBox loose options alongside sections', () => {
  it.each([
    ['default', undefined, 1, undefined],
    ['none', '0', 0, undefined],
    ['spaced', '2x', 16, undefined],
    ['listGap', undefined, 6, 6],
  ] as const)(
    'stacks full-width loose options with %s spacing',
    async (_name, gap, spacing, listGap) => {
      renderWithRoot(
        <ListBox
          aria-label="Mixed fruit"
          width="320px"
          listStyles={{ gap }}
          listGap={listGap}
        >
          <ListBox.Item key="loose-x">Loose x</ListBox.Item>
          <ListBox.Item key="loose-y">Loose y</ListBox.Item>
          <ListBox.Section key="section" title="More fruit">
            <ListBox.Item key="pear">Pear</ListBox.Item>
            <ListBox.Item key="peach">Peach</ListBox.Item>
          </ListBox.Section>
          <ListBox.Item key="loose-a">Loose a</ListBox.Item>
          <ListBox.Item key="loose-b">Loose b</ListBox.Item>
          <ListBox.Section key="other" title="Other fruit">
            <ListBox.Item key="apple">Apple</ListBox.Item>
          </ListBox.Section>
          <ListBox.Item key="loose-c">Loose c</ListBox.Item>
          <ListBox.Item key="loose-d">Loose d</ListBox.Item>
        </ListBox>,
      );

      const pairs = [
        ['Loose x', 'Loose y'],
        ['Loose a', 'Loose b'],
        ['Loose c', 'Loose d'],
      ];
      const list = screen.getByRole('listbox');

      await waitFor(
        () => {
          const parent = list.getBoundingClientRect();

          for (const [first, second] of pairs) {
            const a = screen
              .getByRole('option', { name: first })
              .getBoundingClientRect();
            const b = screen
              .getByRole('option', { name: second })
              .getBoundingClientRect();

            expect(a.width).toBeCloseTo(parent.width, 1);
            expect(b.width).toBeCloseTo(parent.width, 1);
            expect(b.left).toBe(a.left);
            expect(b.top - a.bottom).toBeCloseTo(spacing, 1);
          }
        },
        { timeout: 1000 },
      );
    },
  );

  it('lets consumers override the loose option display and width', () => {
    renderWithRoot(
      <ListBox
        aria-label="Custom fruit"
        width="320px"
        optionStyles={{ display: 'flex', width: '140px' }}
      >
        <ListBox.Item
          key="loose"
          styles={{ display: 'inline-grid', width: '120px' }}
        >
          Loose
        </ListBox.Item>
        <ListBox.Section key="section" title="More fruit">
          <ListBox.Item key="pear">Pear</ListBox.Item>
        </ListBox.Section>
      </ListBox>,
    );

    const option = screen.getByRole('option', { name: 'Loose' });

    expect(getComputedStyle(option).display).toBe('inline-grid');
    expect(option.getBoundingClientRect().width).toBe(120);
    const inherited = screen.getByRole('option', { name: 'Pear' });
    expect(getComputedStyle(inherited).display).toBe('flex');
    expect(inherited.getBoundingClientRect().width).toBe(140);
  });
});

/**
 * A virtualized list positions its options from measured heights, and starts
 * from an estimate (32px for a medium option) for one it hasn't measured. A
 * task that ends with options at their estimates can be painted, and an option
 * taller than its estimate then overlaps the next one for a frame.
 *
 * The updates come from a timer with act() off, as a streaming parent's do:
 * act() flushes effects at once, which hides a measurement made after commit.
 * A MutationObserver reads the geometry at the end of every task that moved
 * an option, which is what the browser may paint.
 */
describe('ListBox virtualized option heights', () => {
  type Metric = { key: string; label: string };

  // Each wraps in the 180px list, so the options are taller than the estimate.
  const METRICS: Metric[] = [
    { key: 'revenue', label: 'Revenue recognised net of refunds and credits' },
    { key: 'bookings', label: 'Gross bookings before any discount is applied' },
    { key: 'arr', label: 'Annual recurring revenue across every plan' },
    { key: 'users', label: 'Monthly users who sent at least one message' },
  ];
  const PIPELINE = {
    key: 'pipeline',
    label: 'Pipeline value weighted by each stage probability',
  };
  const OTHER_METRICS: Metric[] = [
    { key: 'churn', label: 'Churn' },
    {
      key: 'expansion',
      label: 'Expansion revenue from upgrades and seat growth',
    },
    { key: 'signups', label: 'Signups' },
    {
      key: 'trials',
      label: 'Trial accounts that converted within thirty days',
    },
  ];

  const OPTIONS = METRICS.map((metric) => (
    <ListBox.Item key={metric.key}>{metric.label}</ListBox.Item>
  ));

  // Labels wrap rather than truncate, as in Cube Cloud's question card.
  const WRAPPING = { Label: { whiteSpace: 'normal' } };

  let update: (next: (metrics: Metric[]) => Metric[]) => void = () => {};
  let commits = 0;

  function Metrics() {
    const [metrics, setMetrics] = useState(METRICS);

    useEffect(() => {
      update = setMetrics;
    });

    // Commit as slowly as a busy page does. React's scheduler then yields to
    // the browser before the passive effects, where a fast commit runs both
    // in one task.
    useLayoutEffect(() => {
      const start = performance.now();

      commits++;

      while (performance.now() - start < 8);
    });

    return (
      <div style={{ width: 180 }}>
        <ListBox aria-label="Metrics" optionStyles={WRAPPING}>
          {metrics.map((metric) => (
            <ListBox.Item key={metric.key}>{metric.label}</ListBox.Item>
          ))}
        </ListBox>
      </div>
    );
  }

  /** Resolves once three frames pass with no option moving. */
  function settled(list: Element) {
    return new Promise<void>((resolve) => {
      let quiet = 0;
      const observer = new MutationObserver(() => (quiet = 0));
      const tick = () => {
        if (++quiet === 3) {
          observer.disconnect();
          resolve();
        } else {
          requestAnimationFrame(tick);
        }
      };

      observer.observe(list, {
        attributes: true,
        childList: true,
        subtree: true,
      });
      requestAnimationFrame(tick);
    });
  }

  it('moves no option for a new array of the same options', async () => {
    renderWithRoot(<Metrics />);

    const list = screen.getByRole('listbox');

    await vi.waitFor(() => expect(gaps()).toEqual([1, 1, 1]));
    await settled(list);

    // Every write is recorded, including one undone later in the same task,
    // as dropping the measured heights would be.
    const moves: string[] = [];
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        moves.push((record.target as HTMLElement).style.transform);
      }
    });

    for (const option of screen.getAllByRole('option')) {
      observer.observe(option, { attributeFilter: ['style'] });
    }

    const before = commits;

    setTimeout(() => update((metrics) => [...metrics]));
    await vi.waitFor(() => expect(commits).toBeGreaterThan(before));
    await settled(list);
    observer.disconnect();

    expect(moves).toEqual([]);
  });

  it.each([
    [
      'a new option before the others',
      (metrics: Metric[]) => [PIPELINE, ...metrics],
    ],
    ['as many different options', () => OTHER_METRICS],
    [
      'an option growing in place',
      ([first, ...rest]: Metric[]) => [
        {
          ...first,
          label: `${first.label}, before taxes and the fees we pass on`,
        },
        ...rest,
      ],
    ],
  ])('keeps the options apart through %s', async (_, next) => {
    renderWithRoot(<Metrics />);

    const list = screen.getByRole('listbox');

    await vi.waitFor(() => expect(gaps()).toEqual([1, 1, 1]));
    await settled(list);

    // Taller than the 32px estimate plus the 1px gap, or no overlap could show.
    for (const option of screen.getAllByRole('option')) {
      expect(option.getBoundingClientRect().height).toBeGreaterThan(33);
    }

    const overlapping: number[][] = [];
    const observer = new MutationObserver(() => {
      const current = gaps();

      if (current.some((gap) => gap < 0)) overlapping.push(current);
    });

    observer.observe(list, {
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    });
    setTimeout(() => update(next));

    await vi.waitFor(() =>
      expect(
        screen.getAllByRole('option').map((option) => option.textContent),
      ).toEqual(next(METRICS).map(({ label }) => label)),
    );
    await settled(list);
    observer.disconnect();

    expect(overlapping).toEqual([]);
    expect(gaps()).toEqual(Array(next(METRICS).length - 1).fill(1));
  });

  // The options are the same elements, so none of them renders.
  it('paints no overlap when the list narrows', async () => {
    let setWidth: (width: number) => void = () => {};

    function Resizable() {
      const [width, updateWidth] = useState(500);

      useEffect(() => {
        setWidth = updateWidth;
      });

      return (
        <div style={{ width }}>
          <ListBox aria-label="Metrics" optionStyles={WRAPPING}>
            {OPTIONS}
          </ListBox>
        </div>
      );
    }

    renderWithRoot(<Resizable />);

    const list = screen.getByRole('listbox');

    await vi.waitFor(() => expect(gaps()).toEqual([1, 1, 1]));
    await settled(list);

    // A mutation observer runs right after the commit, before any
    // ResizeObserver could correct it.
    const seen: number[][] = [];
    const observer = new MutationObserver(() => seen.push(gaps()));

    observer.observe(document.body, {
      attributes: true,
      subtree: true,
    });
    setTimeout(() => setWidth(180));
    await vi.waitFor(() => expect(seen).not.toEqual([]));
    await settled(list);
    observer.disconnect();

    expect(seen.filter((current) => current.some((gap) => gap < 0))).toEqual(
      [],
    );
    expect(gaps()).toEqual([1, 1, 1]);
  });

  // An option out of view isn't measured again, so its height has to outlive
  // the change.
  it('keeps the measured heights when listGap changes', async () => {
    const options = Array.from({ length: 40 }, (_, index) => (
      <ListBox.Item key={index}>
        {`${METRICS[index % 4].label}, number ${index}`}
      </ListBox.Item>
    ));
    const list = (listGap: number) => (
      <div style={{ width: 180 }}>
        <ListBox
          aria-label="Metrics"
          height="200px"
          optionStyles={WRAPPING}
          listGap={listGap}
        >
          {options}
        </ListBox>
      </div>
    );
    const { rerender } = renderWithRoot(list(1));
    const listElement = screen.getByRole('listbox');
    const scroller = listElement.parentElement!;

    // Measures every option on the way down.
    await vi.waitFor(async () => {
      scroller.scrollTop += 150;
      await settled(listElement);
      expect(screen.getByText(/number 39$/)).toBeInTheDocument();
      expect(
        scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight,
      ).toBeLessThan(2);
    }, 10000);

    const { height } = listElement.getBoundingClientRect();

    rerender(list(9));
    await settled(listElement);

    expect(gaps().at(-1)).toBe(9);
    expect(listElement.getBoundingClientRect().height).toBeCloseTo(
      height + 8 * (options.length - 1),
    );
  });

  // Cube Cloud saw a height that never settled (CUB-10898): each measure
  // re-rendered the list, which measured again, until React gave up with
  // "Maximum update depth exceeded" and the page went with it. Here one option
  // reads a different height on every measure.
  it('stays up when an option measures a different height each time', async () => {
    renderWithRoot(<Metrics />);

    const list = screen.getByRole('listbox');

    await vi.waitFor(() => expect(gaps()).toEqual([1, 1, 1]));
    await settled(list);

    const [first] = screen.getAllByRole('option');
    const height = first.offsetHeight;
    let isTaller = false;

    Object.defineProperty(first, 'offsetHeight', {
      configurable: true,
      get: () => {
        isTaller = !isTaller;

        return isTaller ? height + 8 : height;
      },
    });

    const before = commits;

    setTimeout(() => update((metrics) => [...metrics]));
    await vi.waitFor(() => expect(commits).toBeGreaterThan(before));
    await settled(list);

    expect(list.isConnected).toBe(true);
    expect(screen.getAllByRole('option')).toHaveLength(METRICS.length);
  });
});

/**
 * A flat list moves every option with a transform, which takes no space, so
 * the list takes its height from a spacer the virtualizer sizes, and the
 * scroll element reaches the end only while that spacer has a width: a
 * zero-width one adds no scroll height. A `listStyles` height has to cap that
 * height, not replace it: Cube Cloud caps a value list with `height: 'max 30x'`.
 * In a browser because jsdom has no layout.
 */
describe('ListBox virtualized list height', () => {
  const VALUES = Array.from({ length: 40 }, (_, index) => ({
    key: `value-${index}`,
    label: `Value ${index}`,
  }));

  it('keeps its virtual spacer and scrolls to the last option with caller overrides', async () => {
    renderWithRoot(
      <ListBox
        aria-label="Values"
        items={VALUES}
        listStyles={{ height: 'max 30x' }}
        mods={{ virtualized: false }}
        tokens={{ '$list-virtual-height': '0' }}
      >
        {(value: (typeof VALUES)[number]) => (
          <ListBox.Item key={value.key}>{value.label}</ListBox.Item>
        )}
      </ListBox>,
    );

    const list = screen.getByRole('listbox');
    const scroller = list.parentElement!;
    const cap = parseFloat(getComputedStyle(list).maxHeight);

    // Capped, not collapsed to its padding, and scrolling past the cap.
    expect(list.getBoundingClientRect().height).toBeGreaterThanOrEqual(cap);
    expect(scroller.clientHeight).toBeGreaterThanOrEqual(cap);
    expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight);

    scroller.scrollTop = scroller.scrollHeight;

    await waitFor(() => expect(screen.getByText('Value 39')).toBeVisible());
  });
});

/**
 * A flat list renders only the options near its scroll position, so focus can
 * move to an option that is not in the document. The list has to scroll the
 * virtualizer to it, which then renders it. In a browser because jsdom has no
 * layout to scroll and its virtualizer is a mock.
 */
describe('ListBox focus outside the rendered window', () => {
  const ITEMS = Array.from({ length: 1000 }, (_, index) => ({
    key: `item-${index}`,
    label: `Item ${index}`,
  }));

  type Props = Partial<CubeListBoxProps<(typeof ITEMS)[number]>>;

  function renderList(props: Props = {}) {
    renderWithRoot(
      <ListBox aria-label="Items" height="30x" items={ITEMS} {...props}>
        {(item: (typeof ITEMS)[number]) => (
          <ListBox.Item key={item.key}>{item.label}</ListBox.Item>
        )}
      </ListBox>,
    );
  }

  async function expectFocusedInView(name: string) {
    await waitFor(
      () => {
        const option = screen.getByRole('option', { name });

        expect(option).toHaveFocus();
        expect(isInView(option)).toBe(true);
      },
      { timeout: 3000 },
    );
  }

  it.each([
    ['{End}', 'Item 999'],
    ['{End}{Home}', 'Item 0'],
  ])('scrolls to the option %s moves focus to', async (keys, name) => {
    renderList();

    await userEvent.click(screen.getByRole('option', { name: 'Item 0' }));

    expect(screen.queryByRole('option', { name: 'Item 999' })).toBeNull();

    await userEvent.keyboard(keys);

    await expectFocusedInView(name);
  });

  // As quick keys do, or the ones a busy page has queued. Wrapped labels are
  // taller than estimated, so the scroll to the end takes a few frames.
  it.each([
    ['one frame', 0, 'one-line', {}],
    ['one frame', 0, 'wrapped', { Label: { whiteSpace: 'normal' } }],
    ['two frames', 1, 'wrapped', { Label: { whiteSpace: 'normal' } }],
    ['three frames', 2, 'wrapped', { Label: { whiteSpace: 'normal' } }],
  ])(
    'scrolls to where the last of two keys within %s moves focus',
    async (_name, frames, _labels, optionStyles) => {
      renderWithRoot(
        <div style={{ width: 180 }}>
          <ListBox
            aria-label="Items"
            height="30x"
            items={ITEMS}
            optionStyles={optionStyles}
          >
            {(item: (typeof ITEMS)[number]) => (
              <ListBox.Item key={item.key} textValue={item.label}>
                {`${item.label} with a label longer than the list is wide`}
              </ListBox.Item>
            )}
          </ListBox>
        </div>,
      );

      const press = async (key: string) => {
        document.activeElement!.dispatchEvent(
          new KeyboardEvent('keydown', {
            key,
            bubbles: true,
            cancelable: true,
          }),
        );
        // React commits in a microtask, well within the frame.
        await Promise.resolve();
      };

      await userEvent.click(screen.getAllByRole('option')[0]);
      await press('End');
      for (let frame = 0; frame < frames; frame++) {
        await new Promise(requestAnimationFrame);
      }
      await press('Home');
      // Long enough for every repeat of the scroll to the end.
      await wait(500);

      const [first] = screen.getAllByRole('option');

      expect(first).toHaveFocus();
      expect(first).toHaveAttribute('data-key', ITEMS[0].key);
      expect(isInView(first)).toBe(true);
    },
  );

  it.each([
    ['{End}', 'Item 999'],
    ['{End}{Home}', 'Item 0'],
  ])(
    'scrolls the option %s moves to wholly into view from a search input',
    async (keys, name) => {
      // DOM focus stays in the input, so only the scroll brings it into view.
      const warn = vi.spyOn(console, 'warn');

      renderWithRoot(
        <FilterListBox aria-label="Items" height="30x" items={ITEMS}>
          {(item: (typeof ITEMS)[number]) => (
            <FilterListBox.Item key={item.key}>{item.label}</FilterListBox.Item>
          )}
        </FilterListBox>,
      );

      await userEvent.click(screen.getByRole('combobox'));
      await userEvent.keyboard(keys);

      await waitFor(
        () => {
          const option = screen.getByRole('option', { name });

          expect(screen.getByRole('combobox')).toHaveAttribute(
            'aria-activedescendant',
            option.id,
          );
          expect(isInView(option)).toBe(true);
        },
        { timeout: 3000 },
      );

      if (name === 'Item 0') {
        // The list's top margin shows above the first option.
        expect(screen.getByRole('listbox').parentElement!.scrollTop).toBe(0);
      }

      // react-virtual re-checks where it scrolled for a few frames, and warns
      // when the offset it reads never matches the one it scrolled to.
      await new Promise((resolve) => setTimeout(resolve, 300));

      expect(warn).not.toHaveBeenCalledWith(
        expect.stringContaining('Failed to scroll to index'),
      );

      warn.mockRestore();
    },
  );

  it('renders the options in view under a scaled ancestor', async () => {
    // A popover opening with a scale animation, or an app zooming its page:
    // client rects scale, the scroll offset doesn't.
    renderWithRoot(
      <div style={{ transform: 'scale(0.5)', transformOrigin: '0 0' }}>
        <ListBox aria-label="Items" height="30x" items={ITEMS}>
          {(item: (typeof ITEMS)[number]) => (
            <ListBox.Item key={item.key}>{item.label}</ListBox.Item>
          )}
        </ListBox>
      </div>,
    );

    const scroller = screen.getByRole('listbox').parentElement!;

    act(() => {
      scroller.scrollTop = 8000;
      scroller.dispatchEvent(new Event('scroll'));
    });

    await waitFor(() => {
      const inView = screen
        .getAllByRole('option')
        .filter((option) => isInView(option));

      expect(inView.length).toBeGreaterThan(0);
    });
  });

  it('keeps paging down past the rendered window', async () => {
    renderList();

    await userEvent.click(screen.getByRole('option', { name: 'Item 0' }));

    for (let page = 0; page < 5; page++) {
      await userEvent.keyboard('{PageDown}');
    }

    await waitFor(
      () => {
        const focused = document.activeElement as HTMLElement;

        expect(focused).toHaveAttribute('role', 'option');
        // Five pages of a list showing about seven options.
        expect(Number(focused.dataset.index)).toBeGreaterThan(20);
        expect(isInView(focused)).toBe(true);
      },
      { timeout: 3000 },
    );
  });

  /**
   * Scrolling the focused option out of range used to unmount it: DOM focus
   * fell to the page in a ListBox, and in a FilterListBox the input's
   * `aria-activedescendant` named a missing id. React Aria's virtualizer keeps
   * the focused item rendered for this.
   */
  it('keeps the focused option rendered and focused when scrolled away', async () => {
    renderList();

    await userEvent.click(screen.getByRole('option', { name: 'Item 0' }));
    await userEvent.keyboard('{End}');
    await expectFocusedInView('Item 999');

    const scroller = screen.getByRole('listbox').parentElement!;

    act(() => {
      scroller.scrollTop = 0;
      scroller.dispatchEvent(new Event('scroll'));
    });
    await waitFor(() =>
      expect(
        screen.getByRole('option', { name: 'Item 0' }),
      ).toBeInTheDocument(),
    );

    expect(screen.getByRole('option', { name: 'Item 999' })).toHaveFocus();

    await userEvent.keyboard('{ArrowUp}');

    await expectFocusedInView('Item 998');
  });

  it('keeps the active option rendered when scrolled away, from a search input', async () => {
    renderWithRoot(
      <FilterListBox aria-label="Items" height="30x" items={ITEMS}>
        {(item: (typeof ITEMS)[number]) => (
          <FilterListBox.Item key={item.key}>{item.label}</FilterListBox.Item>
        )}
      </FilterListBox>,
    );

    await userEvent.click(screen.getByRole('combobox'));
    await userEvent.keyboard('{End}');

    const scroller = screen.getByRole('listbox').parentElement!;

    await waitFor(() =>
      expect(isInView(screen.getByRole('option', { name: 'Item 999' }))).toBe(
        true,
      ),
    );
    act(() => {
      scroller.scrollTop = 0;
      scroller.dispatchEvent(new Event('scroll'));
    });
    await waitFor(() =>
      expect(
        screen.getByRole('option', { name: 'Item 0' }),
      ).toBeInTheDocument(),
    );

    const active = screen
      .getByRole('combobox')
      .getAttribute('aria-activedescendant');

    expect(document.getElementById(active!)).toBe(
      screen.getByRole('option', { name: 'Item 999' }),
    );
  });

  it('scrolls to the selected option it focuses when it mounts', async () => {
    renderList({ autoFocus: true, defaultSelectedKey: 'item-500' });

    await expectFocusedInView('Item 500');
  });

  it('scrolls to the selected option it focuses when tabbed into', async () => {
    renderWithRoot(
      <>
        <button>Before</button>
        <ListBox
          aria-label="Items"
          height="30x"
          items={ITEMS}
          defaultSelectedKey="item-700"
        >
          {(item: (typeof ITEMS)[number]) => (
            <ListBox.Item key={item.key}>{item.label}</ListBox.Item>
          )}
        </ListBox>
      </>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Before' }));
    await userEvent.tab();

    await expectFocusedInView('Item 700');
  });

  it('stays where the user scrolled when the items are replaced', async () => {
    let replaceItems = () => {};

    function Items() {
      const [items, setItems] = useState(ITEMS);

      replaceItems = () =>
        setItems((current) => current.map((i) => ({ ...i })));

      return (
        <ListBox aria-label="Items" height="30x" items={items}>
          {(item: (typeof ITEMS)[number]) => (
            <ListBox.Item key={item.key}>{item.label}</ListBox.Item>
          )}
        </ListBox>
      );
    }

    renderWithRoot(<Items />);

    await userEvent.click(screen.getByRole('option', { name: 'Item 0' }));
    await userEvent.keyboard('{End}');
    await expectFocusedInView('Item 999');

    const scroller = screen.getByRole('listbox').parentElement!;

    // The user scrolls back to the top, out of the focused option's range.
    // It stays rendered, to keep focus.
    act(() => {
      scroller.scrollTop = 0;
      scroller.dispatchEvent(new Event('scroll'));
    });
    await waitFor(() => {
      expect(
        screen.getByRole('option', { name: 'Item 0' }),
      ).toBeInTheDocument();
    });
    expect(isInView(screen.getByRole('option', { name: 'Item 999' }))).toBe(
      false,
    );

    // The same options as new objects, focus where it was.
    act(() => replaceItems());
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(scroller.scrollTop).toBe(0);
    expect(screen.getByRole('option', { name: 'Item 0' })).toBeInTheDocument();
  });
});

/**
 * A navigation key shows the option it focuses, also when that option already
 * had focus (CUB-9407). Its focused key doesn't change then, so after the
 * viewer scrolled away, `Home` on the focused first option, or `End` on the
 * focused last one, left the list where it was.
 *
 * The client labels are all as long, so the list keeps its first rows rendered
 * wherever it is scrolled, and scrolls a rendered option into view. The value
 * labels grow, so the first option is out of range once scrolled away, kept
 * rendered only because it is focused, and the list scrolls to it by index.
 */
describe('ListBox navigation key on the option that has focus', () => {
  interface Value {
    key: string;
    label: string;
  }

  const clients: Value[] = Array.from({ length: 100 }, (_, index) => ({
    key: `c${index + 1}`,
    label: `Client ${String(index + 1).padStart(4, '0')}`,
  }));

  const values: Value[] = Array.from({ length: 100 }, (_, index) => ({
    key: `v${index}`,
    label: `Value ${index}`,
  }));

  const scroller = () => screen.getByRole('listbox').parentElement!;

  /**
   * Scrolls the list as a user would. A key's `scrollToIndex` checks a frame
   * later where it landed and scrolls back when the list is elsewhere, so the
   * list first has to hold still for two frames.
   */
  async function scrollTo(top: number) {
    for (let still = 0, last = scroller().scrollTop; still < 2;) {
      await new Promise((resolve) => requestAnimationFrame(resolve));

      const current = scroller().scrollTop;

      still = current === last ? still + 1 : 0;
      last = current;
    }

    act(() => {
      scroller().scrollTop = top;
      scroller().dispatchEvent(new Event('scroll'));
    });
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }

  /** Scrolled to `distance` above the end. */
  const scrollToEnd = (distance: number) =>
    scrollTo(scroller().scrollHeight - scroller().clientHeight - distance);

  async function expectInView(name: string) {
    await waitFor(
      () => expect(isInView(screen.getByRole('option', { name }))).toBe(true),
      { timeout: 3000 },
    );
  }

  function renderFilterList(items: Value[]) {
    renderWithRoot(
      <FilterListBox aria-label="Values" height="25x" items={items}>
        {(item: Value) => (
          <FilterListBox.Item key={item.key}>{item.label}</FilterListBox.Item>
        )}
      </FilterListBox>,
    );
  }

  async function expectActive(name: string) {
    await waitFor(
      () =>
        expect(screen.getByRole('combobox')).toHaveAttribute(
          'aria-activedescendant',
          screen.getByRole('option', { name }).id,
        ),
      { timeout: 3000 },
    );
  }

  it.each(['{Home}', '{PageUp}'])(
    'scrolls to the focused first option on %s, from a search input',
    async (key) => {
      renderFilterList(clients);

      await userEvent.click(screen.getByRole('combobox'));
      await expectActive('Client 0001');
      await scrollTo(2000);

      expect(
        isInView(screen.getByRole('option', { name: 'Client 0001' })),
      ).toBe(false);

      await userEvent.keyboard(key);

      await expectInView('Client 0001');
      await expectActive('Client 0001');
    },
  );

  it.each(['{End}', '{PageDown}'])(
    'scrolls to the focused last option scrolled out of range on %s, from a search input',
    async (key) => {
      renderFilterList(clients);

      await userEvent.click(screen.getByRole('combobox'));
      await userEvent.keyboard('{End}');
      await expectInView('Client 0100');
      await scrollTo(0);

      expect(
        isInView(screen.getByRole('option', { name: 'Client 0100' })),
      ).toBe(false);

      await userEvent.keyboard(key);

      await expectInView('Client 0100');
      await expectActive('Client 0100');
    },
  );

  it('scrolls to the focused first option scrolled out of range, from a search input', async () => {
    renderFilterList(values);

    await userEvent.click(screen.getByRole('combobox'));
    await expectActive('Value 0');
    await scrollTo(2000);

    expect(isInView(screen.getByRole('option', { name: 'Value 0' }))).toBe(
      false,
    );

    await userEvent.keyboard('{Home}');

    await expectInView('Value 0');
  });

  // Their keys move focus as FilterListBox's search input does.
  it.each([
    [
      'ComboBox',
      () => (
        <ComboBox aria-label="Clients" items={clients}>
          {(item: Value) => (
            <ComboBox.Item key={item.key}>{item.label}</ComboBox.Item>
          )}
        </ComboBox>
      ),
    ],
    [
      'SearchComboBox',
      () => (
        <SearchComboBox aria-label="Clients" items={clients}>
          {(item: Value) => (
            <SearchComboBox.Item key={item.key}>
              {item.label}
            </SearchComboBox.Item>
          )}
        </SearchComboBox>
      ),
    ],
    [
      'TagInput',
      () => (
        <TagInput aria-label="Clients" items={clients}>
          {(item: Value) => (
            <TagInput.Item key={item.key}>{item.label}</TagInput.Item>
          )}
        </TagInput>
      ),
    ],
  ])(
    'scrolls to the focused option on Home and End, in %s',
    async (_, renderField) => {
      renderWithRoot(renderField());

      await userEvent.click(screen.getByRole('combobox'));
      await userEvent.keyboard('{ArrowDown}');
      await screen.findByRole('listbox');

      // The last option, out of range once the list is back at the top.
      await userEvent.keyboard('{End}');
      await expectActive('Client 0100');
      await scrollTo(0);

      expect(
        isInView(screen.getByRole('option', { name: 'Client 0100' })),
      ).toBe(false);

      await userEvent.keyboard('{End}');

      await expectInView('Client 0100');
      // The option is rendered, so it is in view a frame before react-virtual
      // re-checks where `scrollToIndex` landed. A key inside that frame would
      // be scrolled back.
      await new Promise((resolve) => requestAnimationFrame(resolve));
      await new Promise((resolve) => requestAnimationFrame(resolve));

      // The first option, which the list keeps rendered.
      await userEvent.keyboard('{Home}');
      await expectInView('Client 0001');
      await scrollTo(2000);

      expect(
        isInView(screen.getByRole('option', { name: 'Client 0001' })),
      ).toBe(false);

      await userEvent.keyboard('{Home}');

      await expectInView('Client 0001');
      await expectActive('Client 0001');
    },
  );

  // An arrow key at the first or last option keeps focus there too.
  it.each<[string, string, () => Promise<void>]>([
    ['{Home}', 'Client 0001', () => scrollTo(2000)],
    ['{PageUp}', 'Client 0001', () => scrollTo(2000)],
    ['{ArrowUp}', 'Client 0001', () => scrollTo(2000)],
    ['{End}', 'Client 0100', () => scrollToEnd(300)],
    ['{PageDown}', 'Client 0100', () => scrollToEnd(300)],
    ['{ArrowDown}', 'Client 0100', () => scrollToEnd(300)],
  ])(
    'scrolls to the focused option on %s, in a plain list',
    async (key, name, scrollAway) => {
      renderWithRoot(
        <ListBox aria-label="Clients" height="25x" items={clients}>
          {(item: Value) => (
            <ListBox.Item key={item.key}>{item.label}</ListBox.Item>
          )}
        </ListBox>,
      );

      await userEvent.click(
        screen.getByRole('option', { name: 'Client 0001' }),
      );

      if (name !== 'Client 0001') {
        await userEvent.keyboard('{End}');
        await expectInView(name);
      }

      await scrollAway();

      const option = screen.getByRole('option', { name });

      expect(option).toHaveFocus();
      expect(isInView(option)).toBe(false);

      await userEvent.keyboard(key);

      await expectInView(name);
      expect(screen.getByRole('option', { name })).toHaveFocus();
    },
  );
});

/**
 * A mouse press picks the option it started on (CUB-5598).
 *
 * The list selects on press up, and React Aria then picks whatever option the
 * pointer comes up over, or none. When the list moves between press and
 * release, as it does while a popover is still animating in, that is a
 * neighbour. In a browser because it depends on real option boxes.
 */
describe('ListBox press on a list that moves', () => {
  function mouse(type: string, target: Element, x: number, y: number) {
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        composed: true,
        pointerId: 1,
        pointerType: 'mouse',
        isPrimary: true,
        button: 0,
        buttons: type === 'pointerdown' ? 1 : 0,
        clientX: x,
        clientY: y,
      }),
    );
  }

  function renderFruits(focusOnHover: boolean) {
    const onSelectionChange = vi.fn();
    const onOptionClick = vi.fn();

    renderWithRoot(
      <ListBox
        aria-label="Fruits"
        selectionMode="single"
        focusOnHover={focusOnHover}
        onSelectionChange={onSelectionChange}
        onOptionClick={onOptionClick}
      >
        <ListBox.Item key="apple">Apple</ListBox.Item>
        <ListBox.Item key="banana">Banana</ListBox.Item>
        <ListBox.Item key="cherry">Cherry</ListBox.Item>
      </ListBox>,
    );

    const apple = screen.getByRole('option', { name: 'Apple' });
    const box = apple.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;

    // Moves the list up by one option, so Banana sits where Apple was.
    const shiftList = () => {
      screen.getByRole('listbox').style.transform =
        `translateY(-${box.height}px)`;
    };

    return { apple, box, x, y, shiftList, onSelectionChange, onOptionClick };
  }

  describe.each([
    ['with focusOnHover', true],
    ['without focusOnHover', false],
  ])('%s', (_name, focusOnHover) => {
    it('selects the option the press started on when the list moved', async () => {
      const { apple, x, y, shiftList, onSelectionChange } =
        renderFruits(focusOnHover);

      mouse('pointerdown', apple, x, y);
      shiftList();

      const under = document.elementFromPoint(x, y);

      expect(under?.closest('[role="option"]')).toBe(
        screen.getByRole('option', { name: 'Banana' }),
      );

      mouse('pointerup', under!, x, y);

      await waitFor(() => {
        expect(apple).toHaveAttribute('aria-selected', 'true');
      });
      expect(onSelectionChange).toHaveBeenCalledTimes(1);
      expect(
        screen.getByRole('option', { name: 'Banana' }),
      ).not.toHaveAttribute('aria-selected', 'true');
    });

    // The click that follows goes to a common ancestor of both options, so
    // the option's own click handling never runs: pickers close from
    // `onOptionClick`.
    it('reports a click on the option the press started on when the list moved', async () => {
      const { apple, x, y, shiftList, onOptionClick } =
        renderFruits(focusOnHover);

      mouse('pointerdown', apple, x, y);
      shiftList();
      mouse('pointerup', document.elementFromPoint(x, y)!, x, y);

      await waitFor(() => {
        expect(onOptionClick).toHaveBeenCalledTimes(1);
      });
      expect(onOptionClick).toHaveBeenCalledWith('apple');
    });

    it('selects nothing when released outside the pressed option', async () => {
      const { apple, box, x, y, onSelectionChange } =
        renderFruits(focusOnHover);
      const cherry = screen.getByRole('option', { name: 'Cherry' });

      mouse('pointerdown', apple, x, y);
      mouse('pointerup', cherry, x, y + box.height * 2);

      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
      });
      expect(onSelectionChange).not.toHaveBeenCalled();
    });

    it('selects nothing after Escape during the press', async () => {
      const { apple, x, y, shiftList, onSelectionChange } =
        renderFruits(focusOnHover);

      mouse('pointerdown', apple, x, y);
      shiftList();
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
      );
      mouse('pointerup', document.elementFromPoint(x, y)!, x, y);

      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
      });
      expect(onSelectionChange).not.toHaveBeenCalled();
    });

    it('selects a still option once', async () => {
      const { apple, x, y, onSelectionChange } = renderFruits(focusOnHover);

      mouse('pointerdown', apple, x, y);
      mouse('pointerup', apple, x, y);

      await waitFor(() => {
        expect(apple).toHaveAttribute('aria-selected', 'true');
      });
      expect(onSelectionChange).toHaveBeenCalledTimes(1);
    });
  });
});

/**
 * Loading more as the list nears its end (CUB-8550), against real layout. The
 * jsdom spec decides by hand when the end is in range; here the browser's
 * `IntersectionObserver` does, from real row heights and scroll offsets.
 */
describe('ListBox load more', () => {
  interface Value {
    key: string;
    label: string;
  }

  const values = (count: number): Value[] =>
    Array.from({ length: count }, (_, index) => ({
      key: `v${index}`,
      label: `Value ${index}`,
    }));

  /** Labels all as long, so the list keeps its first rows rendered. */
  const clients = (count: number): Value[] =>
    Array.from({ length: count }, (_, index) => ({
      key: `c${index + 1}`,
      label: `Client ${String(index + 1).padStart(4, '0')}`,
    }));

  type ClientsProps = Partial<CubeFilterListBoxProps<Value>>;

  /** A list with a search input, which focuses its first option on open. */
  function Clients({ count, ...props }: { count: number } & ClientsProps) {
    return (
      <FilterListBox
        aria-label="Clients"
        height="25x"
        items={clients(count)}
        hasMore
        onLoadMore={() => {}}
        {...props}
      >
        {(item: Value) => (
          <FilterListBox.Item key={item.key}>{item.label}</FilterListBox.Item>
        )}
      </FilterListBox>
    );
  }

  /** A list about six rows tall that can load more. */
  function List(props: Partial<CubeListBoxProps<Value>>) {
    return (
      <ListBox
        aria-label="Values"
        height="25x"
        items={values(40)}
        hasMore
        {...props}
      >
        {(item: Value) => (
          <ListBox.Item key={item.key}>{item.label}</ListBox.Item>
        )}
      </ListBox>
    );
  }

  const scroller = () => screen.getByRole('listbox').parentElement!;

  /** One frame to lay the scroll out, one for the observer to report it. */
  async function settle() {
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }

  async function scrollToEnd(distance = 0) {
    const element = scroller();

    act(() => {
      element.scrollTop =
        element.scrollHeight - element.clientHeight - distance;
      element.dispatchEvent(new Event('scroll'));
    });
    await settle();
  }

  it('loads more once the end comes within loadMoreMargin', async () => {
    const onLoadMore = vi.fn();

    renderWithRoot(<List loadMoreMargin={100} onLoadMore={onLoadMore} />);
    await settle();

    expect(onLoadMore).not.toHaveBeenCalled();

    await scrollToEnd(150);

    expect(onLoadMore).not.toHaveBeenCalled();

    await scrollToEnd(50);

    await waitFor(() => expect(onLoadMore).toHaveBeenCalledTimes(1));
  });

  it('loads more at once when the options are too few to fill the list', async () => {
    const onLoadMore = vi.fn();

    renderWithRoot(<List items={values(3)} onLoadMore={onLoadMore} />);

    await waitFor(() => expect(onLoadMore).toHaveBeenCalledTimes(1));
  });

  it.each([
    ['End', '{End}'],
    ['ArrowDown', '{ArrowDown>7/}'],
  ])(
    'loads more when %s reaches the last loaded option, with no margin',
    async (_, keys) => {
      const onLoadMore = vi.fn();

      renderWithRoot(
        <List items={values(8)} loadMoreMargin={0} onLoadMore={onLoadMore} />,
      );

      await userEvent.click(screen.getByRole('option', { name: 'Value 0' }));
      await settle();

      expect(onLoadMore).not.toHaveBeenCalled();

      await userEvent.keyboard(keys);

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'Value 7' })).toHaveFocus();
        expect(onLoadMore).toHaveBeenCalledTimes(1);
      });
    },
  );

  it('loads more when End from a search input reaches the last loaded option, with no margin', async () => {
    const onLoadMore = vi.fn();

    renderWithRoot(
      <FilterListBox
        aria-label="Values"
        height="25x"
        items={values(40)}
        hasMore
        loadMoreMargin={0}
        onLoadMore={onLoadMore}
      >
        {(item: Value) => (
          <FilterListBox.Item key={item.key}>{item.label}</FilterListBox.Item>
        )}
      </FilterListBox>,
    );

    await userEvent.click(screen.getByRole('combobox'));
    await settle();

    expect(onLoadMore).not.toHaveBeenCalled();

    await userEvent.keyboard('{End}');

    await waitFor(() => expect(onLoadMore).toHaveBeenCalledTimes(1));
  });

  it('shows the loading row to a viewer already at the end', async () => {
    const { rerender } = renderWithRoot(<List onLoadMore={() => {}} />);

    await scrollToEnd();
    rerender(<List isLoadingMore onLoadMore={() => {}} />);
    await settle();

    const row = screen
      .getByTestId('ListBoxLoadingMore')
      .getBoundingClientRect();
    const viewport = scroller().getBoundingClientRect();

    expect(row.top).toBeGreaterThanOrEqual(viewport.top);
    expect(row.bottom).toBeLessThanOrEqual(viewport.bottom + 1);
  });

  it('measures the loading row apart from an option with a numeric key', async () => {
    // Numeric ids 1…N give the last option the key N, the loading row's index.
    // Sharing a size, the two rows re-measured each other without end.
    const items = Array.from({ length: 30 }, (_, index) => ({
      id: index + 1,
      label: `Value ${index + 1}`,
    }));

    renderWithRoot(
      <ListBox
        aria-label="Values"
        height="25x"
        items={items}
        hasMore
        isLoadingMore
        onLoadMore={() => {}}
      >
        {(item: (typeof items)[number]) => (
          <ListBox.Item size="6x">{item.label}</ListBox.Item>
        )}
      </ListBox>,
    );

    await scrollToEnd();

    const last = screen.getByRole('option', { name: 'Value 30' });
    const row = screen.getByTestId('ListBoxLoadingMore');

    expect(row.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      last.getBoundingClientRect().bottom,
    );
  });

  it('keeps the height of a list in flow', async () => {
    // Reorderable, the options are in flow, and the last one keeps no gap.
    const { rerender } = renderWithRoot(
      <List isReorderable items={values(3)} listGap={8} height="auto" />,
    );
    const height = () => screen.getByRole('listbox').offsetHeight;
    const before = height();

    rerender(
      <List
        isReorderable
        items={values(3)}
        listGap={8}
        height="auto"
        onLoadMore={() => {}}
      />,
    );
    await settle();

    expect(height()).toBe(before);
  });

  it('keeps the scroll position and the focused option when a page arrives', async () => {
    const { rerender } = renderWithRoot(
      <List isLoadingMore onLoadMore={() => {}} />,
    );

    await scrollToEnd(300);
    await userEvent.click(screen.getByRole('option', { name: 'Value 33' }));

    const scrollTop = scroller().scrollTop;

    rerender(<List items={values(80)} onLoadMore={() => {}} />);
    await settle();

    expect(scroller().scrollTop).toBe(scrollTop);
    expect(screen.getByRole('option', { name: 'Value 33' })).toHaveFocus();
  });

  /**
   * A page arriving leaves a focused option the viewer scrolled away from
   * where it is, even one the list keeps rendered (CUB-9403).
   *
   * FilterListBox, as in FilterPicker, focuses the first option when it opens,
   * as keyboard focus. Its labels are all as long, so the list keeps the first
   * rows rendered, for its width, wherever it is scrolled. The list scrolled
   * that option into view on every new page, back to the top. Cloud's search
   * adds a custom value, in a section of its own after the options, so there
   * the page lands in the options' section; and Cloud drops `onLoadMore` with
   * `hasMore` as the last page arrives.
   */
  it.each<[string, ClientsProps, ClientsProps?]>([
    ['single selection', { selectionMode: 'single' }],
    ['multiple selection', { selectionMode: 'multiple' }],
    [
      'a server search with a custom value, as the last page',
      {
        selectionMode: 'multiple',
        filter: false,
        allowsCustomValue: true,
        searchValue: 'Client',
        onSearchChange: () => {},
      },
      { hasMore: false, onLoadMore: undefined },
    ],
  ])(
    'stays where the viewer scrolled when a page arrives, in %s',
    async (_, props, lastPage = {}) => {
      const { rerender } = renderWithRoot(<Clients count={100} {...props} />);

      await scrollToEnd(300);

      const scrollTop = scroller().scrollTop;
      const first = screen.getByRole('option', { name: 'Client 0001' });

      // Scrolled away from the focused option, which is still rendered.
      expect(scrollTop).toBeGreaterThan(1000);
      expect(screen.getByRole('combobox')).toHaveAttribute(
        'aria-activedescendant',
        first.id,
      );

      rerender(<Clients count={200} {...props} {...lastPage} />);
      await settle();

      expect(scroller().scrollTop).toBe(scrollTop);
    },
  );

  // Only a page appended leaves the list where it is. A narrower search that
  // keeps the focused option still shows it, as `Enter` picks it: first again,
  // or further up. With a custom value the options are in a section, and the
  // search changes what is in it.
  it.each<[string, ClientsProps]>([
    ['a flat list', {}],
    ['a list with a custom value', { allowsCustomValue: true }],
  ])(
    'scrolls back to the focused option a search keeps first, in %s',
    async (_, props) => {
      renderWithRoot(<Clients count={100} {...props} />);

      const input = screen.getByRole('combobox');

      // Every option matches "00", so focus stays on the first.
      await userEvent.click(input);
      await userEvent.keyboard('00');
      await scrollToEnd(300);

      expect(
        isInView(screen.getByRole('option', { name: 'Client 0001' })),
      ).toBe(false);

      // "000" keeps the first nine, the focused one first.
      await userEvent.keyboard('0');
      await settle();

      const first = screen.getByRole('option', { name: 'Client 0001' });

      expect(input).toHaveAttribute('aria-activedescendant', first.id);
      expect(isInView(first)).toBe(true);
    },
  );

  // A list that loads no pages gets none, so any search that keeps the
  // focused option shows it, even one every option matches.
  it('scrolls back to the focused option any search keeps, in a list that loads no pages', async () => {
    renderWithRoot(
      <Clients count={100} hasMore={false} onLoadMore={undefined} />,
    );

    const input = screen.getByRole('combobox');

    await userEvent.click(input);
    await scrollToEnd(300);
    await userEvent.keyboard('c');
    await settle();

    const first = screen.getByRole('option', { name: 'Client 0001' });

    expect(input).toHaveAttribute('aria-activedescendant', first.id);
    expect(isInView(first)).toBe(true);
  });

  it('keeps the focused option in view when a search moves it', async () => {
    renderWithRoot(
      <FilterListBox aria-label="Values" height="25x" items={values(100)}>
        {(item: Value) => (
          <FilterListBox.Item key={item.key}>{item.label}</FilterListBox.Item>
        )}
      </FilterListBox>,
    );

    await userEvent.click(screen.getByRole('combobox'));
    await userEvent.keyboard('{ArrowDown>35/}');
    await settle();
    await userEvent.keyboard('3');
    await settle();

    const option = screen.getByRole('option', { name: 'Value 35' });

    expect(screen.getByRole('combobox')).toHaveAttribute(
      'aria-activedescendant',
      option.id,
    );
    expect(isInView(option)).toBe(true);
  });

  /**
   * How often a list asks for a page (CUB-12964). A page that fails ends its
   * load with no new options, and the end still in range.
   */
  describe('requests', () => {
    let renderParent: () => void;
    let setItems: (items: Value[]) => void;

    /**
     * A list whose pages take 50ms and bring `pageSize` options: with 0, every
     * page fails. `onLoadMore` is inline, so new on each render.
     */
    function Pages({
      initial,
      pageSize = 0,
      onRequest,
      ...props
    }: {
      initial: Value[];
      pageSize?: number;
      onRequest: () => void;
    } & Partial<CubeListBoxProps<Value>>) {
      const [items, setState] = useState(initial);
      const [isLoadingMore, setLoadingMore] = useState(false);
      const [, setCount] = useState(0);

      setItems = setState;
      renderParent = () => setCount((count) => count + 1);

      return (
        <List
          items={items}
          isLoadingMore={isLoadingMore}
          onLoadMore={() => {
            onRequest();
            setLoadingMore(true);
            setTimeout(() => {
              setLoadingMore(false);
              if (pageSize) setState((last) => values(last.length + pageSize));
            }, 50);
          }}
          {...props}
        />
      );
    }

    it('asks for a failed page once, and again on a scroll towards the end', async () => {
      const onRequest = vi.fn();

      // Under two screens: its end is in range wherever it is scrolled.
      renderWithRoot(<Pages initial={values(9)} onRequest={onRequest} />);
      await wait(400);
      expect(onRequest).toHaveBeenCalledTimes(1);

      await act(() => renderParent());
      await wait(400);
      expect(onRequest).toHaveBeenCalledTimes(1);

      scroller().scrollTop = scroller().scrollHeight;
      await wait(400);
      expect(onRequest).toHaveBeenCalledTimes(2);

      scroller().scrollTop -= 20;
      await wait(400);
      expect(onRequest).toHaveBeenCalledTimes(2);

      scroller().scrollTop += 20;
      await wait(400);
      expect(onRequest).toHaveBeenCalledTimes(3);
    });

    it.each([
      ['of one height', (index: number) => `Value ${index}`],
      // Taller than estimated: the options that come in from above as the
      // loading row goes are measured, and that moves the list too.
      [
        'taller than estimated',
        (index: number) => `Value ${index} ${'and some more '.repeat(20)}`,
      ],
    ])(
      'does not take a loading row that goes for a scroll, with options %s',
      async (_, label) => {
        const onRequest = vi.fn();
        const initial = values(80).map((item, index) => ({
          ...item,
          label: label(index),
        }));

        renderWithRoot(
          <Pages initial={initial} width="40x" onRequest={onRequest} />,
        );
        await wait(200);
        expect(onRequest).not.toHaveBeenCalled();

        scroller().scrollTop = scroller().scrollHeight;
        await waitFor(() =>
          expect(screen.getByTestId('ListBoxLoadingMore')).toBeInTheDocument(),
        );
        scroller().scrollTop = scroller().scrollHeight;
        await wait(1000);

        expect(onRequest).toHaveBeenCalledTimes(1);
      },
    );

    it('asks for page after page until they fill the list', async () => {
      const onRequest = vi.fn();

      renderWithRoot(
        <Pages initial={values(2)} pageSize={5} onRequest={onRequest} />,
      );
      await wait(1000);

      // 200px and as much more take 12 options or so, 5 at a time.
      expect(onRequest).toHaveBeenCalledTimes(3);
    });

    it('asks again when as many other options come in', async () => {
      const onRequest = vi.fn();

      renderWithRoot(<Pages initial={values(9)} onRequest={onRequest} />);
      await wait(400);
      expect(onRequest).toHaveBeenCalledTimes(1);

      await act(() => setItems(clients(9)));
      await wait(400);
      expect(onRequest).toHaveBeenCalledTimes(2);
    });

    it.each([
      ['Picker', Picker, 'PickerTrigger'],
      ['FilterPicker', FilterPicker, 'FilterPicker'],
      ['ComboBox', ComboBox, 'ComboBoxTrigger'],
    ] as [string, any, string][])(
      'asks for a failed page once each time %s opens',
      async (_, Field, trigger) => {
        const onRequest = vi.fn();

        function FieldPages() {
          const [isLoadingMore, setLoadingMore] = useState(false);

          return (
            <Field
              hasMore
              aria-label="Values"
              items={values(9)}
              isLoadingMore={isLoadingMore}
              onLoadMore={() => {
                onRequest();
                setLoadingMore(true);
                setTimeout(() => setLoadingMore(false), 50);
              }}
            >
              {(item: Value) => (
                <Field.Item key={item.key}>{item.label}</Field.Item>
              )}
            </Field>
          );
        }

        renderWithRoot(<FieldPages />);

        for (const times of [1, 2]) {
          await userEvent.click(screen.getByTestId(trigger));
          await screen.findByRole('listbox');
          await wait(600);
          expect(onRequest).toHaveBeenCalledTimes(times);

          await userEvent.keyboard('{Escape}');
          await waitFor(() =>
            expect(screen.queryByRole('listbox')).not.toBeInTheDocument(),
          );
        }
      },
    );
  });
});

/**
 * Picker and ComboBox pass the paging props to their ListBox, so a popover list
 * loads more as ListBox does: near its end, at once while too short to fill
 * the popover, and from the keyboard, with a loading row while a page loads
 * and the scroll kept when it arrives.
 */
describe('Picker and ComboBox load more', () => {
  interface Value {
    key: string;
    label: string;
  }

  /** Labels all as long, so the list keeps its first rows rendered. */
  const values = (count: number): Value[] =>
    Array.from({ length: count }, (_, index) => ({
      key: `v${index}`,
      label: `Value ${String(index).padStart(3, '0')}`,
    }));

  type FieldProps = Pick<
    CubeListBoxProps<Value>,
    'onLoadMore' | 'hasMore' | 'isLoadingMore' | 'loadMoreMargin'
  > & { count?: number };

  const fields: [
    string,
    (props: FieldProps) => ReactElement,
    () => Promise<void>,
  ][] = [
    [
      'Picker',
      ({ count = 40, ...props }) => (
        <Picker aria-label="Values" items={values(count)} hasMore {...props}>
          {(item: Value) => (
            <Picker.Item key={item.key}>{item.label}</Picker.Item>
          )}
        </Picker>
      ),
      // With nothing selected, the list itself takes focus as it opens; the
      // arrow focuses the first option from the keyboard, as in ComboBox.
      async () => {
        await userEvent.click(screen.getByTestId('PickerTrigger'));
        await waitFor(() => expect(screen.getByRole('listbox')).toHaveFocus());
        await userEvent.keyboard('{ArrowDown}');
        await waitFor(() =>
          expect(
            screen.getByRole('option', { name: 'Value 000' }),
          ).toHaveFocus(),
        );
      },
    ],
    [
      'ComboBox',
      ({ count = 40, ...props }) => (
        <ComboBox aria-label="Values" items={values(count)} hasMore {...props}>
          {(item: Value) => (
            <ComboBox.Item key={item.key}>{item.label}</ComboBox.Item>
          )}
        </ComboBox>
      ),
      // A press in the input opens the list, which highlights its first option.
      async () => {
        await userEvent.click(screen.getByRole('combobox'));
        await waitFor(() =>
          expect(screen.getByRole('combobox')).toHaveAttribute(
            'aria-activedescendant',
            screen.getByRole('option', { name: 'Value 000' }).id,
          ),
        );
      },
    ],
  ];

  const scroller = () => screen.getByRole('listbox').parentElement!;

  /** One frame to lay the scroll out, one for the observer to report it. */
  async function settle() {
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }

  async function scrollToEnd(distance = 0) {
    const element = scroller();

    act(() => {
      element.scrollTop =
        element.scrollHeight - element.clientHeight - distance;
      element.dispatchEvent(new Event('scroll'));
    });
    await settle();
  }

  it.each(fields)(
    'loads more at once when the options are too few to fill the list, in %s',
    async (_, Field, open) => {
      const onLoadMore = vi.fn();

      renderWithRoot(<Field count={3} onLoadMore={onLoadMore} />);
      await open();

      await waitFor(() => expect(onLoadMore).toHaveBeenCalledTimes(1));
    },
  );

  it.each(fields)(
    'loads more once the end comes within loadMoreMargin, in %s',
    async (_, Field, open) => {
      const onLoadMore = vi.fn();

      renderWithRoot(<Field loadMoreMargin={100} onLoadMore={onLoadMore} />);
      await open();
      await settle();

      expect(onLoadMore).not.toHaveBeenCalled();

      await scrollToEnd(150);

      expect(onLoadMore).not.toHaveBeenCalled();

      await scrollToEnd(50);

      await waitFor(() => expect(onLoadMore).toHaveBeenCalledTimes(1));
    },
  );

  it.each(fields)(
    'loads more when End reaches the last loaded option, with no margin, in %s',
    async (_, Field, open) => {
      const onLoadMore = vi.fn();

      renderWithRoot(<Field loadMoreMargin={0} onLoadMore={onLoadMore} />);
      await open();
      await settle();

      expect(onLoadMore).not.toHaveBeenCalled();

      await userEvent.keyboard('{End}');

      await waitFor(() => expect(onLoadMore).toHaveBeenCalledTimes(1));
    },
  );

  it.each(fields)(
    'shows a loading row while a page loads, in %s',
    async (_, Field, open) => {
      renderWithRoot(<Field isLoadingMore onLoadMore={() => {}} />);
      await open();
      // It is the row after the last option.
      await scrollToEnd();

      expect(
        screen
          .getByRole('listbox')
          .contains(screen.getByTestId('ListBoxLoadingMore')),
      ).toBe(true);
    },
  );

  it.each(fields)(
    'keeps the scroll position when a page arrives, in %s',
    async (_, Field, open) => {
      const { rerender } = renderWithRoot(
        <Field isLoadingMore onLoadMore={() => {}} />,
      );

      await open();
      await scrollToEnd(300);

      const scrollTop = scroller().scrollTop;

      // Scrolled away from the first option, which is still rendered.
      expect(isInView(screen.getByRole('option', { name: 'Value 000' }))).toBe(
        false,
      );

      rerender(<Field count={80} onLoadMore={() => {}} />);
      await settle();

      expect(scroller().scrollTop).toBe(scrollTop);
    },
  );
});

/**
 * A consumer may fill the header and footer (`headerStyles`, `footerStyles`),
 * so their outer corners must meet the box's border: a rounder corner leaves
 * a gap of the box's background, a sharper one pokes out of it. They share
 * Menu's element, which rounds to `$list-inner-radius`, and each box sets it
 * to the inner radius of the box a user sees: its own radius less its border,
 * or, in a popover, the dialog's. In a browser because only it resolves the
 * `calc()` behind the radius.
 */
describe('ListBox header and footer corners', () => {
  const fill = { fill: '#surface-3' };

  function innerRadius(box: HTMLElement) {
    const style = getComputedStyle(box);

    return (
      parseFloat(style.borderTopLeftRadius) - parseFloat(style.borderTopWidth)
    );
  }

  function corners() {
    return {
      header: parseFloat(
        getComputedStyle(screen.getByTestId('Header')).borderTopLeftRadius,
      ),
      footer: parseFloat(
        getComputedStyle(screen.getByTestId('Footer')).borderBottomLeftRadius,
      ),
    };
  }

  it.each(['card', 'popover', 'plain'] as const)(
    'meet the border of a %s list',
    (shape) => {
      renderWithRoot(
        <ListBox
          aria-label="Fruits"
          shape={shape}
          header="Fruits"
          footer="2 fruits"
          headerStyles={fill}
          footerStyles={fill}
        >
          <ListBox.Item key="apple">Apple</ListBox.Item>
          <ListBox.Item key="pear">Pear</ListBox.Item>
        </ListBox>,
      );

      const radius = innerRadius(screen.getByTestId('ListBoxWrapper'));

      expect(corners()).toEqual({ header: radius, footer: radius });
    },
  );

  // Its footer sits in the inner list, and both close FilterListBox's box,
  // whose radius is `1r`, not a list's `1cr`.
  it('meet the border of a FilterListBox', () => {
    renderWithRoot(
      <FilterListBox
        aria-label="Fruits"
        header="Fruits"
        footer="2 fruits"
        headerStyles={fill}
        footerStyles={fill}
      >
        <FilterListBox.Item key="apple">Apple</FilterListBox.Item>
        <FilterListBox.Item key="pear">Pear</FilterListBox.Item>
      </FilterListBox>,
    );

    const radius = innerRadius(screen.getByTestId('FilterListBoxWrapper'));

    expect(corners()).toEqual({ header: radius, footer: radius });
  });

  // In FilterPicker's popover, FilterListBox's box has no border, and the
  // corners a fill has to meet are the dialog's around it.
  it('meet the border of FilterPicker’s popover', async () => {
    renderWithRoot(
      <FilterPicker
        aria-label="Fruits"
        placeholder="Fruits"
        selectionMode="single"
        header="Fruits"
        footer="2 fruits"
        headerStyles={fill}
        footerStyles={fill}
      >
        <FilterPicker.Item key="apple">Apple</FilterPicker.Item>
        <FilterPicker.Item key="pear">Pear</FilterPicker.Item>
      </FilterPicker>,
    );

    await userEvent.click(screen.getByRole('button', { name: /Fruits/ }));

    const radius = innerRadius(
      await screen.findByTestId('FilterPickerOverlay'),
    );

    expect(corners()).toEqual({ header: radius, footer: radius });
  });
});

/**
 * React Aria's autofocus runs after every render until the list has an option,
 * so an empty list took focus back on each Tab
 * (https://github.com/adobe/react-spectrum/issues/9803).
 *
 * With the browser's own Tab, as jsdom's can hide a focus trap.
 */
describe('ListBox focus with no options', () => {
  type Fruit = { key: string };

  const FRUITS: Fruit[] = [{ key: 'Apple' }, { key: 'Banana' }];

  function EmptyList(props: Partial<CubeListBoxProps<Fruit>>) {
    return (
      <>
        <Button>Before</Button>
        <ListBox
          autoFocus
          aria-label="Fruits"
          items={[]}
          header={<Button>Header</Button>}
          footer={<Button>Footer</Button>}
          {...props}
        >
          {(item: Fruit) => (
            <ListBox.Item key={item.key}>{item.key}</ListBox.Item>
          )}
        </ListBox>
        <Button>After</Button>
      </>
    );
  }

  const button = (name: string) => screen.getByRole('button', { name });
  const option = (name: string) => screen.getByRole('option', { name });

  it('takes focus once, and lets Tab and Shift+Tab leave', async () => {
    renderWithRoot(<EmptyList />);

    const list = screen.getByRole('listbox');

    await waitFor(() => expect(list).toHaveFocus());

    for (const name of ['Footer', 'After']) {
      await browserUserEvent.tab();
      expect(button(name)).toHaveFocus();
    }

    await browserUserEvent.tab({ shift: true });
    expect(button('Footer')).toHaveFocus();
    await browserUserEvent.tab({ shift: true });
    expect(list).toHaveFocus();

    for (const name of ['Header', 'Before']) {
      await browserUserEvent.tab({ shift: true });
      expect(button(name)).toHaveFocus();
    }
  });

  it('reaches a control in emptyLabel after the list and before the footer', async () => {
    renderWithRoot(
      <EmptyList
        emptyLabel={
          <>
            None yet <Button>Create</Button>
          </>
        }
      />,
    );

    const list = screen.getByRole('listbox');

    await waitFor(() => expect(list).toHaveFocus());
    await browserUserEvent.tab();
    expect(button('Create')).toHaveFocus();
    await browserUserEvent.tab();
    expect(button('Footer')).toHaveFocus();
    await browserUserEvent.tab({ shift: true });
    expect(button('Create')).toHaveFocus();
    await browserUserEvent.tab({ shift: true });
    expect(list).toHaveFocus();
  });

  // The label follows the list in the document, and shows where the options
  // would.
  it('centers the label in a list taller than it', () => {
    renderWithRoot(<EmptyList height="40x" emptyLabel="Nothing here" />);

    const label = screen.getByText('Nothing here').getBoundingClientRect();
    const area = screen
      .getByRole('listbox')
      .parentElement!.getBoundingClientRect();

    expect(area.height).toBeGreaterThan(label.height * 3);
    expect(label.top + label.height / 2).toBeCloseTo(
      area.top + area.height / 2,
      0,
    );
  });

  describe.each([
    ['', {}],
    [' in a reorderable list', { isReorderable: true, onReorder: () => {} }],
  ])('when options arrive%s', (_, props) => {
    it('focuses the selected option while the list has focus', async () => {
      const { rerender } = renderWithRoot(
        <EmptyList {...props} selectedKey="Banana" />,
      );

      await waitFor(() => expect(screen.getByRole('listbox')).toHaveFocus());
      rerender(<EmptyList {...props} selectedKey="Banana" items={FRUITS} />);

      await waitFor(() => expect(option('Banana')).toHaveFocus());
    });

    it('keeps focus on the list with no option selected', async () => {
      const { rerender } = renderWithRoot(<EmptyList {...props} />);

      await waitFor(() => expect(screen.getByRole('listbox')).toHaveFocus());
      rerender(<EmptyList {...props} items={FRUITS} />);

      await waitFor(() => expect(option('Apple')).toBeInTheDocument());
      await waitFor(() => expect(screen.getByRole('listbox')).toHaveFocus());

      await browserUserEvent.keyboard('{ArrowDown}');
      await waitFor(() => expect(option('Apple')).toHaveFocus());
    });

    it('hands the list the focus of a control in emptyLabel that loads them', async () => {
      function LoadingList() {
        const [stage, setStage] = useState<'empty' | 'loading' | 'loaded'>(
          'empty',
        );

        return (
          <>
            <EmptyList
              {...props}
              emptyLabel={
                <Button onPress={() => setStage('loading')}>Load</Button>
              }
              isLoadingMore={stage === 'loading'}
              items={stage === 'loaded' ? FRUITS : []}
              selectedKey="Banana"
            />
            <Button onPress={() => setStage('loaded')}>Finish</Button>
          </>
        );
      }

      renderWithRoot(<LoadingList />);

      await waitFor(() => expect(screen.getByRole('listbox')).toHaveFocus());
      await browserUserEvent.tab();
      expect(button('Load')).toHaveFocus();
      await browserUserEvent.keyboard('{Enter}');
      await waitFor(() => expect(screen.getByRole('listbox')).toHaveFocus());

      // Pressed without moving focus, as a load ends by itself.
      act(() => button('Finish').click());
      await waitFor(() => expect(option('Banana')).toHaveFocus());
    });

    // The label drops its focused button while the row stays.
    it.each([
      ['leaves focus where the user moved it from', true],
      ['takes the focus nobody moved from', false],
    ])('%s a control the label dropped', async (_, isMoved) => {
      const label = <Button>Load</Button>;
      const { rerender } = renderWithRoot(
        <EmptyList {...props} selectedKey="Banana" emptyLabel={label} />,
      );

      await waitFor(() => expect(screen.getByRole('listbox')).toHaveFocus());
      await browserUserEvent.tab();
      expect(button('Load')).toHaveFocus();

      rerender(
        <EmptyList {...props} selectedKey="Banana" emptyLabel="Loading" />,
      );
      await waitFor(() => expect(document.body).toHaveFocus());
      if (isMoved) await browserUserEvent.click(button('After'));

      rerender(<EmptyList {...props} selectedKey="Banana" items={FRUITS} />);
      await waitFor(() => expect(option('Banana')).toBeInTheDocument());
      await act(() => wait(50));

      expect(isMoved ? button('After') : option('Banana')).toHaveFocus();
    });

    it('leaves focus where the user moved it', async () => {
      const { rerender } = renderWithRoot(
        <EmptyList {...props} selectedKey="Banana" />,
      );

      await waitFor(() => expect(screen.getByRole('listbox')).toHaveFocus());

      rerender(<EmptyList {...props} selectedKey="Banana" isLoadingMore />);
      await act(() => wait(50));
      expect(screen.getByRole('listbox')).toHaveFocus();

      await browserUserEvent.tab();
      expect(button('Footer')).toHaveFocus();

      rerender(<EmptyList {...props} selectedKey="Banana" items={FRUITS} />);
      await waitFor(() => expect(option('Banana')).toBeInTheDocument());
      await act(() => wait(50));

      expect(button('Footer')).toHaveFocus();
    });
  });
});
