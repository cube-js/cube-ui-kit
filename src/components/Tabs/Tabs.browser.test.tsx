import { useState } from 'react';
import { userEvent as browserUserEvent } from 'vitest/browser';

import {
  act,
  fireEvent,
  renderWithRoot,
  screen,
  userEvent,
  waitFor,
} from '../../test';
import { Item } from '../Item/Item';
import { Menu } from '../Menu';

import { Tab, Tabs } from './Tabs';

import type { CubeTabsProps } from './types';

/**
 * Renaming a tab from its own menu, in a real browser.
 *
 * This is the flow that had two focus workarounds bolted onto it — a refocus
 * pass in `TabButton` polling on rAF and at 50/200/400ms, and `InlineInput`'s
 * blur-side grace period — because the closing `Menu` used to restore focus to
 * its trigger and commit the rename session out from under the user.
 *
 * jsdom cannot referee that. It resolves `focus()` unconditionally, its blur /
 * focusin ordering around an unmounting element is an approximation, and its
 * timers do not interleave with a real 350ms popover exit or a real
 * `requestAnimationFrame`. The jsdom specs this replaces had to *simulate* the
 * theft with an explicit `menuTrigger.focus()` — which asserts that the grace
 * period works, not that the flow does. Here the race runs for real, so the
 * assertions can be the user's: the caret is in the input, the text is
 * selected, and typing commits.
 */

const EDIT_LABEL = 'Edit tab title';

const renameInput = () =>
  screen.queryByRole('textbox', {
    name: EDIT_LABEL,
  }) as HTMLInputElement | null;

function EditableTabs({
  contextMenu,
  onTitleChange,
}: {
  contextMenu?: 'context-only';
  onTitleChange: (key: unknown, title: string) => void;
}) {
  const [title, setTitle] = useState('Tab 1');

  return (
    <Tabs
      isEditable
      defaultActiveKey="tab1"
      contextMenu={contextMenu}
      menu={<Menu.Item key="rename">Rename</Menu.Item>}
      onTitleChange={(key, next) => {
        setTitle(next as string);
        onTitleChange(key, next as string);
      }}
    >
      <Tab key="tab1" title={title}>
        Content 1
      </Tab>
    </Tabs>
  );
}

/** The selection indicator: the one child of the tab list that holds no tab. */
const tabIndicator = () =>
  [...screen.getByRole('tablist').children].find(
    (child) => !child.querySelector('[role="tab"]'),
  );

/**
 * Waits for the indicator to lie under `tab` along the strip: `left` and
 * `width` for a horizontal one, `top` and `height` for a vertical one. Shorter
 * than the test timeout, so a miss reports the positions.
 */
const expectIndicatorUnder = (
  tab: HTMLElement,
  start: 'left' | 'top' = 'left',
  size: 'width' | 'height' = 'width',
) =>
  waitFor(
    () => {
      const tabRect = tab.getBoundingClientRect();
      const indicatorRect = tabIndicator()!.getBoundingClientRect();

      expect(indicatorRect[start]).toBeCloseTo(tabRect[start], 0);
      expect(indicatorRect[size]).toBeCloseTo(tabRect[size], 0);
    },
    { timeout: 2000 },
  );

/** The ⋮ button that opens a tab's menu. */
const menuTriggerFor = (tabName: string) => {
  const tab = screen.getByRole('tab', { name: tabName });
  return tab.parentElement?.querySelector(
    'button[aria-haspopup="true"]',
  ) as HTMLButtonElement;
};

describe('Tabs rename from the tab menu', () => {
  it('lands the caret in the input with the title selected', async () => {
    const user = userEvent.setup();
    const onTitleChange = vi.fn();

    renderWithRoot(<EditableTabs onTitleChange={onTitleChange} />);

    await user.click(menuTriggerFor('Tab 1'));
    await user.click(await screen.findByRole('menuitem', { name: 'Rename' }));

    const input = await waitFor(() => {
      const el = renameInput();
      expect(el).toBeInTheDocument();
      return el as HTMLInputElement;
    });

    // The hand-off itself: focus has to be in the input and stay there past
    // the popover's ~350ms exit, which is when the old restore fired.
    await waitFor(() => expect(input).toHaveFocus());
    await new Promise((resolve) => setTimeout(resolve, 600));

    expect(input).toHaveFocus();
    expect(renameInput()).toBeInTheDocument();
    expect(onTitleChange).not.toHaveBeenCalled();

    // Entering edit mode selects the existing title, so the user can just
    // type over it. jsdom's `select()` does not model a real selection.
    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe('Tab 1'.length);
  });

  it('commits a typed title with Enter and returns focus to the tab', async () => {
    const user = userEvent.setup();
    const onTitleChange = vi.fn();

    renderWithRoot(<EditableTabs onTitleChange={onTitleChange} />);

    await user.click(menuTriggerFor('Tab 1'));
    await user.click(await screen.findByRole('menuitem', { name: 'Rename' }));

    const input = await waitFor(() => {
      const el = renameInput();
      expect(el).toBeInTheDocument();
      return el as HTMLInputElement;
    });
    await waitFor(() => expect(input).toHaveFocus());

    // Real typing over the selection, then commit.
    await user.keyboard('Renamed{Enter}');

    await waitFor(() => expect(renameInput()).not.toBeInTheDocument());
    await waitFor(() =>
      expect(onTitleChange).toHaveBeenCalledWith('tab1', 'Renamed'),
    );

    // Editing ends by handing focus back to the tab button.
    await waitFor(() =>
      expect(screen.getByRole('tab', { name: 'Renamed' })).toHaveFocus(),
    );
  });

  it('cancels on Escape without committing', async () => {
    const user = userEvent.setup();
    const onTitleChange = vi.fn();

    renderWithRoot(<EditableTabs onTitleChange={onTitleChange} />);

    await user.click(menuTriggerFor('Tab 1'));
    await user.click(await screen.findByRole('menuitem', { name: 'Rename' }));

    const input = await waitFor(() => {
      const el = renameInput();
      expect(el).toBeInTheDocument();
      return el as HTMLInputElement;
    });
    await waitFor(() => expect(input).toHaveFocus());

    await user.keyboard('Discarded{Escape}');

    await waitFor(() => expect(renameInput()).not.toBeInTheDocument());
    expect(onTitleChange).not.toHaveBeenCalled();
    expect(screen.getByRole('tab', { name: 'Tab 1' })).toBeInTheDocument();
  });

  // The sparsest wiring: `contextMenu="context-only"` with no delete handler
  // and no custom actions leaves both `containerRef` and `actionsRef` null, so
  // nothing but the tab button ref is available to the flow.
  it('works from the right-click menu in context-only mode', async () => {
    const onTitleChange = vi.fn();

    renderWithRoot(
      <EditableTabs contextMenu="context-only" onTitleChange={onTitleChange} />,
    );

    fireEvent.contextMenu(screen.getByRole('tab', { name: 'Tab 1' }));

    const rename = await screen.findByRole('menuitem', { name: 'Rename' });
    fireEvent.click(rename);

    const input = await waitFor(() => {
      const el = renameInput();
      expect(el).toBeInTheDocument();
      return el as HTMLInputElement;
    });

    await waitFor(() => expect(input).toHaveFocus());
    await new Promise((resolve) => setTimeout(resolve, 600));

    expect(input).toHaveFocus();
    expect(onTitleChange).not.toHaveBeenCalled();
  });
});

/**
 * A rename that ends because focus moved away commits, and leaves focus where
 * the user put it. Only Enter and Escape hand focus back to the tab. jsdom
 * finishes the outer focus move after the tab's own `focus()`, so it cannot
 * show the tab pulling focus back.
 */
describe('Tabs rename that ends with focus moving away', () => {
  function ThreeTabs({
    onTitleChange,
  }: {
    onTitleChange: (key: unknown, title: string) => void;
  }) {
    return (
      <>
        <Tabs
          isEditable
          defaultActiveKey="b"
          menu={<Menu.Item key="rename">Rename</Menu.Item>}
          onTitleChange={onTitleChange}
        >
          <Tab key="a" title="One" />
          <Tab key="b" title="Two" />
          <Tab key="c" title="Three" />
        </Tabs>
        <button type="button">Outside</button>
      </>
    );
  }

  async function startRenaming(user: ReturnType<typeof userEvent.setup>) {
    await user.click(menuTriggerFor('Two'));
    await user.click(await screen.findByRole('menuitem', { name: 'Rename' }));

    const input = await waitFor(() => {
      const el = renameInput();
      expect(el).toBeInTheDocument();
      return el as HTMLInputElement;
    });
    await waitFor(() => expect(input).toHaveFocus());
    await user.keyboard('x');
  }

  it('commits and lets Tab move focus on', async () => {
    const user = userEvent.setup();
    const onTitleChange = vi.fn();

    renderWithRoot(<ThreeTabs onTitleChange={onTitleChange} />);
    await startRenaming(user);
    await user.keyboard('{Tab}');

    await waitFor(() => expect(renameInput()).not.toBeInTheDocument());
    // `Tabs` reports the title a frame later.
    await waitFor(() => expect(onTitleChange).toHaveBeenCalledWith('b', 'x'));
    // Give a late refocus the chance to show.
    await new Promise((resolve) => setTimeout(resolve, 100));

    const active = document.activeElement;

    expect(screen.getByRole('tab', { name: 'x' })).not.toHaveFocus();
    expect(active).not.toBe(document.body);
    expect(active?.getAttribute('role')).not.toBe('tab');
  });

  it('commits and leaves focus on a button clicked outside', async () => {
    const user = userEvent.setup();
    const onTitleChange = vi.fn();

    renderWithRoot(<ThreeTabs onTitleChange={onTitleChange} />);
    await startRenaming(user);

    const outside = screen.getByRole('button', { name: 'Outside' });

    await user.click(outside);

    await waitFor(() => expect(renameInput()).not.toBeInTheDocument());
    // `Tabs` reports the title a frame later.
    await waitFor(() => expect(onTitleChange).toHaveBeenCalledWith('b', 'x'));
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(outside).toHaveFocus();
  });
});

/**
 * A radio-type tab is sized by its content, but its label column used to be
 * `max-content` like every other column, so a tab given less room than its
 * title spilled the title out of the tab instead of truncating it — and the
 * auto tooltip, which only fires on a truncated label, never did.
 */
describe('Radio-type tab with a title too long for it', () => {
  const TITLE = 'A title far too long for the tab it names';

  it('truncates the title and shows it in a tooltip', async () => {
    renderWithRoot(
      <Tabs type="radio" defaultActiveKey="a" width="200px">
        <Tab key="a" title={TITLE} />
        <Tab key="b" title="Beta" />
      </Tabs>,
    );

    const [tab] = screen.getAllByRole('tab');
    const label = tab.querySelector('[data-element="Label"]') as HTMLElement;

    expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);

    // React Aria ignores a hover until a pointer move sets the modality.
    await browserUserEvent.hover(document.body);
    await browserUserEvent.hover(tab);

    await waitFor(() =>
      expect(screen.getByRole('tooltip')).toHaveTextContent(TITLE),
    );
  });
});

/**
 * The radio pill is the Bar, `100%` of the Tabs root with `.5x` padding. It
 * used to be a content box, so in an app with no global border-box reset
 * (`<Root>` sets none) the padding landed on top of the 100%: the pill painted
 * `1x` past the root and into the gap before its sibling. jsdom has no layout.
 */
describe('Radio-type strip next to a sibling', () => {
  const GAP = 10;

  it('keeps the pill inside the Tabs box and clear of the sibling', () => {
    renderWithRoot(
      <div style={{ display: 'flex', gap: GAP }}>
        <Tabs qa="RadioTabs" type="radio" defaultActiveKey="all">
          <Tab key="all" title="All" />
          <Tab key="dashboards" title="Dashboards" />
        </Tabs>
        <div data-qa="Sibling" style={{ width: 80 }} />
      </div>,
    );

    const root = screen.getByTestId('RadioTabs');
    const bar = root.querySelector(':scope > [data-element="Bar"]')!;
    const rootRect = root.getBoundingClientRect();
    const barRect = bar.getBoundingClientRect();
    const siblingRect = screen.getByTestId('Sibling').getBoundingClientRect();

    expect(barRect.left).toBe(rootRect.left);
    expect(barRect.right).toBe(rootRect.right);
    expect(siblingRect.left - barRect.right).toBe(GAP);
  });
});

/**
 * A strip mounted with its LAST tab active, in a bar too narrow for every tab.
 * The active tab is scrolled into view on mount, but that commit lays the tabs
 * out before their actions runs are measured, so every tab is still narrower
 * than it is a frame later. The strip then grows past the edge and the tab that
 * was "in view" ends up clipped or under the add button. jsdom has no layout.
 */
describe('Active tab at the end of a crowded strip', () => {
  const nextFrame = () =>
    new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  // Inside `act`: the actions runs publish their widths through state.
  const settle = () =>
    act(async () => {
      for (let i = 0; i < 5; i++) await nextFrame();
    });

  function CrowdedTabs({ activeTitle = 'Preset 2' }: { activeTitle?: string }) {
    return (
      <div style={{ width: 300 }}>
        <Tabs
          autoHideActions
          defaultActiveKey="preset2"
          menu={
            <>
              <Menu.Item key="rename">Rename</Menu.Item>
              <Menu.Item key="delete">Delete</Menu.Item>
            </>
          }
          suffix={<Tabs.Action qa="AddTab" aria-label="Add tab" />}
          onDelete={() => {}}
        >
          <Tab key="default" title="Default" />
          <Tab key="quarterly" title="Quarterly" />
          <Tab key="preset" title="Preset" />
          <Tab key="preset2" title={activeTitle} />
        </Tabs>
      </div>
    );
  }

  // At 0.5 the strip sits on a zoomed-out canvas: the tab's overflow is
  // measured in screen pixels, while the strip scrolls in its own.
  it.each([1, 0.5])(
    'keeps the active tab fully in view once the tabs reach their final size, at scale %s',
    async (scale) => {
      renderWithRoot(
        <div style={{ transform: `scale(${scale})`, transformOrigin: '0 0' }}>
          <CrowdedTabs />
        </div>,
      );

      const tab = screen.getByTestId('Tab-preset2');
      const scroller = tab.closest('[data-element="Scroll"]') as HTMLElement;
      const addButton = screen.getByTestId('AddTab');

      // Let the actions runs publish their widths and the strip settle.
      await settle();

      // Guard the guard: the strip must overflow, or nothing needs scrolling and
      // the assertions below pass trivially.
      expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth);

      const tabRect = tab.parentElement!.getBoundingClientRect();
      const scrollRect = scroller.getBoundingClientRect();
      const addRect = addButton.getBoundingClientRect();

      expect(tabRect.left).toBeGreaterThanOrEqual(scrollRect.left - 0.5);
      expect(tabRect.right).toBeLessThanOrEqual(scrollRect.right + 0.5);
      expect(tabRect.right).toBeLessThanOrEqual(addRect.left + 0.5);
    },
  );

  // A strip below the fold: bringing the active tab into view must scroll the
  // strip alone. Moving the page would open it scrolled down, past whatever
  // sits above the tabs, without the user asking for it.
  it('scrolls only the strip, not the page, when the strip sits below the fold', async () => {
    renderWithRoot(
      <div data-qa="Page" style={{ height: 300, overflow: 'auto' }}>
        <div style={{ height: 1500 }} />
        <CrowdedTabs />
      </div>,
    );

    const page = screen.getByTestId('Page');
    const tab = screen.getByTestId('Tab-preset2');
    const scroller = tab.closest('[data-element="Scroll"]') as HTMLElement;

    await settle();

    expect(page.scrollTop).toBe(0);
    // The strip still scrolls to the active tab: a fix that stopped all
    // scrolling would pass the check above.
    expect(scroller.scrollLeft).toBeGreaterThan(0);
  });

  /** Grow the active tab after the strip has settled, as a counter in its title would. */
  async function growActiveTab(
    rerender: (ui: React.ReactElement) => void,
    scroller: HTMLElement,
  ) {
    const before = scroller.scrollLeft;

    await act(async () => {
      rerender(<CrowdedTabs activeTitle="Preset 2 (999)" />);
    });

    await settle();

    return { before, after: scroller.scrollLeft };
  }

  it('re-scrolls when the active tab grows and the user has not touched the strip', async () => {
    const { rerender } = renderWithRoot(<CrowdedTabs />);
    const tab = screen.getByTestId('Tab-preset2');
    const scroller = tab.closest('[data-element="Scroll"]') as HTMLElement;

    await settle();

    // Put the tab out of view programmatically: no user interaction, so the
    // strip still follows the active tab.
    scroller.scrollLeft = 0;

    const { after } = await growActiveTab(rerender, scroller);

    expect(after).toBeGreaterThan(0);
  });

  it.each(['wheel', 'pointerdown'] as const)(
    'leaves a strip the user scrolled away (%s) alone when the active tab grows',
    async (type) => {
      const { rerender } = renderWithRoot(<CrowdedTabs />);
      const tab = screen.getByTestId('Tab-preset2');
      const scroller = tab.closest('[data-element="Scroll"]') as HTMLElement;

      await settle();

      expect(scroller.scrollLeft).toBeGreaterThan(0);

      // The user scrolls the strip back to its start. A synthetic event does
      // not scroll anything, so the scroll itself is set by hand.
      scroller.dispatchEvent(
        type === 'wheel'
          ? new WheelEvent('wheel', { bubbles: true, deltaX: -1000 })
          : new PointerEvent('pointerdown', { bubbles: true }),
      );
      scroller.scrollLeft = 0;

      const { before, after } = await growActiveTab(rerender, scroller);

      expect(before).toBe(0);
      expect(after).toBe(0);
    },
  );
});

describe('Mouse wheel over the tab strip', () => {
  function ManyTabs({ count }: { count: number }) {
    return (
      <div style={{ width: 300 }}>
        <Tabs hideTabListScroll defaultActiveKey="tab0">
          {Array.from({ length: count }, (_, i) => (
            <Tab key={`tab${i}`} title={`Report ${i}`} />
          ))}
        </Tabs>
      </div>
    );
  }

  const strip = () =>
    screen
      .getByRole('tab', { name: 'Report 0' })
      .closest('[data-element="Scroll"]') as HTMLElement;

  const wheel = (init: WheelEventInit) => {
    const event = new WheelEvent('wheel', {
      bubbles: true,
      cancelable: true,
      ...init,
    });

    strip().dispatchEvent(event);

    return event;
  };

  it('scrolls an overflowing strip sideways and keeps the page still', () => {
    renderWithRoot(<ManyTabs count={30} />);

    const event = wheel({ deltaY: 100 });

    expect(event.defaultPrevented).toBe(true);
    expect(strip().scrollLeft).toBe(100);

    wheel({ deltaY: -40 });

    expect(strip().scrollLeft).toBe(60);
  });

  it('scrolls by lines when the wheel reports lines', () => {
    renderWithRoot(<ManyTabs count={30} />);

    wheel({ deltaY: 3, deltaMode: WheelEvent.DOM_DELTA_LINE });

    expect(strip().scrollLeft).toBe(120);
  });

  it('scrolls towards the end of a right-to-left strip', () => {
    renderWithRoot(
      <div dir="rtl">
        <ManyTabs count={30} />
      </div>,
    );

    const event = wheel({ deltaY: 100 });

    expect(event.defaultPrevented).toBe(true);
    expect(strip().scrollLeft).toBe(-100);

    // Back to the start, which a right-to-left strip may put a pixel past 0.
    strip().scrollLeft = strip().scrollWidth;

    expect(wheel({ deltaY: -100 }).defaultPrevented).toBe(false);
  });

  it('leaves the wheel to the page when the strip does not overflow', () => {
    renderWithRoot(<ManyTabs count={2} />);

    const event = wheel({ deltaY: 100 });

    expect(event.defaultPrevented).toBe(false);
    expect(strip().scrollLeft).toBe(0);
  });

  it('leaves the wheel to the page at the end the wheel points to', () => {
    renderWithRoot(<ManyTabs count={30} />);

    expect(wheel({ deltaY: -100 }).defaultPrevented).toBe(false);

    strip().scrollLeft = strip().scrollWidth;

    expect(wheel({ deltaY: 100 }).defaultPrevented).toBe(false);
  });

  it.each([
    ['a sideways swipe', { deltaX: 100, deltaY: 10 }],
    ['Shift+wheel', { deltaY: 100, shiftKey: true }],
    ['a pinch zoom', { deltaY: 100, ctrlKey: true }],
  ] as const)('leaves %s to the browser', (_, init) => {
    renderWithRoot(<ManyTabs count={30} />);

    expect(wheel(init).defaultPrevented).toBe(false);
    expect(strip().scrollLeft).toBe(0);
  });
});

describe('Scroll arrows of an overflowing strip', () => {
  it('names an arrow that can scroll in a tooltip', async () => {
    renderWithRoot(
      <div style={{ width: 300 }}>
        <Tabs hideTabListScroll showScrollArrows defaultActiveKey="tab0">
          {Array.from({ length: 30 }, (_, i) => (
            <Tab key={`tab${i}`} title={`Report ${i}`} />
          ))}
        </Tabs>
      </div>,
    );

    const arrow = screen.getByRole('button', { name: 'Scroll tabs right' });

    await waitFor(() => expect(arrow).toBeEnabled());
    // React Aria ignores a hover until a pointer move sets the modality.
    await browserUserEvent.hover(document.body);
    await browserUserEvent.hover(arrow);

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Scroll tabs right',
    );
  });
});

/**
 * Tabs on a zoomable canvas: an ancestor's `transform: scale()` shrinks the
 * tabs on screen, while the indicator is positioned in the tab list's own,
 * unscaled pixels. Nothing re-measures when the scale changes, so the indicator
 * stays under its tab only if what it measured does not depend on the scale.
 * jsdom has no layout.
 */
describe('Tabs inside a scaled ancestor', () => {
  function ScaledTabs({
    scale,
    placement,
  }: {
    scale: number;
    placement: 'top' | 'left';
  }) {
    return (
      <div style={{ transform: `scale(${scale})`, transformOrigin: '0 0' }}>
        <Tabs defaultActiveKey="charlie" placement={placement}>
          <Tab key="alpha" title="Alpha" />
          <Tab key="bravo" title="Bravo tab" />
          <Tab key="charlie" title="Charlie" />
        </Tabs>
      </div>
    );
  }

  it.each([
    ['top', 'left', 'width'],
    ['left', 'top', 'height'],
  ] as const)(
    'keeps the indicator under the selected tab with placement="%s", across a zoom',
    async (placement, start, size) => {
      const { rerender } = renderWithRoot(
        <ScaledTabs scale={0.57} placement={placement} />,
      );
      const tab = screen.getByRole('tab', { name: 'Charlie' });

      await expectIndicatorUnder(tab, start, size);

      // Zoom in with the same tab selected: nothing re-measures.
      rerender(<ScaledTabs scale={1.5} placement={placement} />);

      await expectIndicatorUnder(tab, start, size);
    },
  );
});

/**
 * A tab that changes size with no selection change: a title that loads after
 * the tab is selected (a fallback "Dashboard" becomes the dashboard's own
 * name), or a tab before the selected one that grows and pushes it along.
 * Nothing but the selection, the tab order and a window resize used to
 * re-measure, so the indicator kept the size and place it measured first.
 * jsdom has no layout.
 */
describe('Indicator of a tab that resizes or moves while selected', () => {
  function LoadingTabs({
    firstTitle = 'Model',
    selectedTitle = 'Dashboard',
    keyOrder,
    isReorderable,
    type,
    tabListPadding,
  }: {
    firstTitle?: string;
    selectedTitle?: string;
    keyOrder?: string[];
    isReorderable?: boolean;
    type?: 'default' | 'file';
    tabListPadding?: string;
  }) {
    return (
      <Tabs
        defaultActiveKey="dashboard"
        keyOrder={keyOrder}
        isReorderable={isReorderable}
        type={type}
        tabListPadding={tabListPadding}
      >
        <Tab key="model" title={firstTitle} />
        <Tab key="dashboard" title={selectedTitle} />
      </Tabs>
    );
  }

  // Selecting a tab changes its colour, not its size, so no resize moves the
  // indicator here: only the new selection does.
  it('moves to a newly selected tab', async () => {
    renderWithRoot(<LoadingTabs />);

    await expectIndicatorUnder(screen.getByRole('tab', { name: 'Dashboard' }));

    const tab = screen.getByRole('tab', { name: 'Model' });

    await userEvent.click(tab);

    await expectIndicatorUnder(tab);
  });

  it('follows the selected tab when its title loads and widens it', async () => {
    const { rerender } = renderWithRoot(<LoadingTabs />);
    const tab = screen.getByRole('tab', { name: 'Dashboard' });

    await expectIndicatorUnder(tab);

    const { width: before } = tab.getBoundingClientRect();

    rerender(<LoadingTabs selectedTitle="2026 Sales Performance Story" />);

    // Guard the guard: the tab must actually widen.
    await waitFor(() =>
      expect(tab.getBoundingClientRect().width).toBeGreaterThan(before + 50),
    );
    await expectIndicatorUnder(tab);
  });

  it('follows the selected tab when a tab before it widens', async () => {
    const { rerender } = renderWithRoot(<LoadingTabs />);
    const tab = screen.getByRole('tab', { name: 'Dashboard' });

    await expectIndicatorUnder(tab);

    const { left: before } = tab.getBoundingClientRect();

    rerender(<LoadingTabs firstTitle="Semantic model of the sales data" />);

    await waitFor(() =>
      expect(tab.getBoundingClientRect().left).toBeGreaterThan(before + 50),
    );
    await expectIndicatorUnder(tab);
  });

  it('measures a list that mounts hidden once it is shown', async () => {
    const HiddenTabs = ({ hidden }: { hidden: boolean }) => (
      <div style={{ display: hidden ? 'none' : 'block' }}>
        <LoadingTabs />
      </div>
    );
    const { rerender } = renderWithRoot(<HiddenTabs hidden />);
    const tab = screen.getByRole('tab', { name: 'Dashboard', hidden: true });

    rerender(<HiddenTabs hidden={false} />);

    await expectIndicatorUnder(tab);
  });

  // The list's own padding moves every tab without resizing any of them.
  it('follows the selected tab when the list padding changes', async () => {
    const { rerender } = renderWithRoot(<LoadingTabs />);
    const tab = screen.getByRole('tab', { name: 'Dashboard' });

    await expectIndicatorUnder(tab);

    const { left: before } = tab.getBoundingClientRect();

    rerender(<LoadingTabs tabListPadding="8x" />);

    await waitFor(() =>
      expect(tab.getBoundingClientRect().left).toBeGreaterThan(before + 20),
    );
    await expectIndicatorUnder(tab);
  });

  // A type without the indicator turns it off; the selection can change
  // meanwhile, and the indicator must not come back where it was.
  it('shows no stale indicator when it is turned back on', async () => {
    const { rerender } = renderWithRoot(<LoadingTabs />);

    await expectIndicatorUnder(screen.getByRole('tab', { name: 'Dashboard' }));

    rerender(<LoadingTabs type="file" />);

    const tab = screen.getByRole('tab', { name: 'Model' });

    await userEvent.click(tab);

    rerender(<LoadingTabs type="default" />);

    // Not drawn until it is measured, rather than under the old selection.
    expect(tabIndicator()).toBeUndefined();

    await expectIndicatorUnder(tab);
  });

  // Turning reordering on or off replaces the tab list element, as a builder
  // does when it enters edit mode.
  it('keeps following the selected tab after reordering is turned on', async () => {
    const { rerender } = renderWithRoot(<LoadingTabs />);

    await expectIndicatorUnder(screen.getByRole('tab', { name: 'Dashboard' }));

    rerender(<LoadingTabs isReorderable />);

    // A new list holds new tabs.
    const tab = screen.getByRole('tab', { name: 'Dashboard' });

    await expectIndicatorUnder(tab);

    const { width: before } = tab.getBoundingClientRect();

    rerender(
      <LoadingTabs
        isReorderable
        selectedTitle="2026 Sales Performance Story"
      />,
    );

    await waitFor(() =>
      expect(tab.getBoundingClientRect().width).toBeGreaterThan(before + 50),
    );
    await expectIndicatorUnder(tab);
  });

  // No tab changes size here, so only the order itself can re-measure. The
  // compiled build used to drop it.
  it('follows the selected tab when the tabs are reordered', async () => {
    const { rerender } = renderWithRoot(<LoadingTabs />);
    const tab = screen.getByRole('tab', { name: 'Dashboard' });

    await expectIndicatorUnder(tab);

    const { left: before } = tab.getBoundingClientRect();

    rerender(<LoadingTabs keyOrder={['dashboard', 'model']} />);

    await waitFor(() =>
      expect(tab.getBoundingClientRect().left).toBeLessThan(before - 20),
    );
    await expectIndicatorUnder(tab);
  });
});

/**
 * A caller themes the tabs by re-declaring current tokens on `Tabs`. Root
 * resolves the legacy colour aliases once, on the root, so a tab reading one
 * would ignore that override. jsdom does not resolve custom properties, so only
 * a browser shows which value a tab ends up with.
 */
describe('Tabs themed through the caller’s tokens', () => {
  const THEME = {
    '#surface-text-soft': 'rgb(0, 128, 0)',
    '#primary-accent-text': 'rgb(255, 0, 0)',
    '#primary-accent-surface': 'rgb(0, 0, 255)',
  } as const;
  const SECONDARY = THEME['#surface-text-soft'];
  const TITLE = THEME['#primary-accent-text'];
  const ACCENT = THEME['#primary-accent-surface'];

  const tabStyle = (name: string) =>
    getComputedStyle(screen.getByRole('tab', { name }));

  it('colours the titles and the indicator from `tabListStyles`', async () => {
    renderWithRoot(
      <Tabs defaultActiveKey="active" tabListStyles={THEME}>
        <Tab key="active" title="Active" />
        <Tab key="inactive" title="Inactive" />
      </Tabs>,
    );

    expect(tabStyle('Active').color).toBe(TITLE);
    expect(tabStyle('Inactive').color).toBe(SECONDARY);

    await waitFor(() => {
      expect(getComputedStyle(tabIndicator()!).backgroundColor).toBe(ACCENT);
    });
  });

  it('colours the file-type selection edge from `tokens`', () => {
    renderWithRoot(
      <Tabs type="file" defaultActiveKey="active" tokens={THEME}>
        <Tab key="active" title="Active" />
        <Tab key="inactive" title="Inactive" />
      </Tabs>,
    );

    expect(tabStyle('Active').boxShadow).toContain(ACCENT);
  });

  it('sets the title font from `$font-sans` in `styles`, or from a tab’s own `styles`', () => {
    renderWithRoot(
      <Tabs
        size="xsmall"
        defaultActiveKey="themed"
        styles={{ '$font-sans': 'Georgia, serif' }}
      >
        <Tab key="themed" title="Themed" />
        <Tab key="own" title="Own" styles={{ font: 'Courier' }} />
      </Tabs>,
    );

    expect(tabStyle('Themed').fontFamily).toMatch(/^georgia,/i);
    expect(tabStyle('Own').fontFamily).toMatch(/^courier,/i);
  });
});

/**
 * The chip type is the default look without the accent highlight: no
 * indicator, and the selected tab takes `Item`'s own `item` colours rather
 * than styles of Tabs' own. jsdom resolves neither the custom properties
 * behind those colours nor the layout the geometry needs.
 */
describe('Chip-type tabs', () => {
  const tabStyle = (name: string) =>
    getComputedStyle(screen.getByRole('tab', { name }));

  it('drops the indicator a default strip draws', async () => {
    const strip = (type: 'default' | 'chip') => (
      <Tabs type={type} defaultActiveKey="a">
        <Tab key="a" title="Alpha" />
        <Tab key="b" title="Beta" />
      </Tabs>
    );
    const { rerender } = renderWithRoot(strip('default'));

    await expectIndicatorUnder(screen.getByRole('tab', { name: 'Alpha' }));

    rerender(strip('chip'));

    await waitFor(() => expect(tabIndicator()).toBeUndefined());
  });

  it('colours the selected tab as a selected `item` Item, without the accent', () => {
    renderWithRoot(
      <>
        <Tabs type="chip" defaultActiveKey="a">
          <Tab key="a" title="Alpha" />
          <Tab key="b" title="Beta" />
        </Tabs>
        <Item qa="SelectedItem" type="item" isSelected>
          Reference
        </Item>
        <Item qa="RestingItem" type="item">
          Reference
        </Item>
      </>,
    );

    const selectedItem = getComputedStyle(screen.getByTestId('SelectedItem'));
    const restingItem = getComputedStyle(screen.getByTestId('RestingItem'));

    expect(tabStyle('Alpha').backgroundColor).toBe(
      selectedItem.backgroundColor,
    );
    expect(tabStyle('Alpha').color).toBe(selectedItem.color);
    expect(tabStyle('Beta').backgroundColor).toBe(restingItem.backgroundColor);
    expect(tabStyle('Beta').color).toBe(restingItem.color);
  });

  it('lays tabs out as the default type does', () => {
    renderWithRoot(
      <>
        <Tabs type="default" defaultActiveKey="a">
          <Tab key="a" title="Alpha" />
        </Tabs>
        <Tabs type="chip" defaultActiveKey="a">
          <Tab key="a" title="Alpha" />
        </Tabs>
      </>,
    );

    const [defaultTab, chipTab] = screen
      .getAllByRole('tab', { name: 'Alpha' })
      .map((tab) => tab.getBoundingClientRect());

    expect(chipTab.width).toBe(defaultTab.width);
    expect(chipTab.height).toBe(defaultTab.height);
    expect(chipTab.left).toBe(defaultTab.left);
  });

  it('colours the selected title from `#surface-text`', () => {
    renderWithRoot(
      <Tabs
        type="chip"
        defaultActiveKey="a"
        tabListStyles={{ '#surface-text': 'rgb(0, 128, 0)' }}
      >
        <Tab key="a" title="Alpha" />
        <Tab key="b" title="Beta" />
      </Tabs>,
    );

    expect(tabStyle('Alpha').color).toBe('rgb(0, 128, 0)');
  });
});

/**
 * `tabListPadding` pads the whole strip: the tab list and, in a horizontal
 * `default` or `chip` strip, the outer edge of the slots beside it, so the
 * strip lines up with the page at both ends. The token is set on the Bar, so
 * a `Tabs` inside a slot or a panel must keep its own default.
 */
describe('Strip padding', () => {
  const SIZES = ['xsmall', 'small', 'medium', 'large'] as const;
  const HORIZONTAL = ['top', 'bottom'] as const;
  const VERTICAL = ['left', 'right'] as const;

  // Computed `padding` of the strip's own parts, not of a nested strip's.
  function stripPadding(qa = 'Tabs') {
    const bar = screen
      .getByTestId(qa)
      .querySelector(':scope > [data-element="Bar"]')!;
    const padding = (path: string) =>
      getComputedStyle(bar.querySelector(`:scope > ${path}`)!).padding;

    return {
      prefix: padding('[data-element="Prefix"]'),
      list: padding(
        '[data-element="ScrollWrapper"] > [data-element="Scroll"] > [data-element="TabList"]',
      ),
      suffix: padding('[data-element="Suffix"]'),
    };
  }

  function strip(props: Partial<CubeTabsProps> = {}) {
    return (
      <Tabs label="Strip" prefix="Before" suffix="After" {...props}>
        <Tab key="one" title="One" />
      </Tabs>
    );
  }

  const slots = (outer: string) => ({
    prefix: `4px 0px 4px ${outer}`,
    suffix: `4px ${outer} 4px 0px`,
  });
  const NO_SLOTS = { prefix: '0px', suffix: '0px' };
  const VERTICAL_SLOTS = { prefix: '8px 4px 0px', suffix: '0px 4px 8px' };

  // `list` is the list's padding without the prop, `padded` with `2x`.
  it.each([
    {
      type: 'default',
      placements: HORIZONTAL,
      list: '0px 8px',
      padded: '0px 16px',
      before: slots('8px'),
      after: slots('16px'),
    },
    {
      type: 'chip',
      placements: HORIZONTAL,
      list: '0px 8px',
      padded: '0px 16px',
      before: slots('8px'),
      after: slots('16px'),
    },
    {
      type: 'narrow',
      placements: HORIZONTAL,
      list: '0px 8px',
      padded: '0px 16px',
      before: NO_SLOTS,
      after: NO_SLOTS,
    },
    {
      type: 'file',
      placements: HORIZONTAL,
      list: '0px',
      padded: '0px 16px',
      before: NO_SLOTS,
      after: NO_SLOTS,
    },
    {
      type: 'radio',
      placements: HORIZONTAL,
      list: '0px',
      padded: '0px 16px',
      before: NO_SLOTS,
      after: NO_SLOTS,
    },
    {
      type: 'default',
      placements: VERTICAL,
      list: '4px',
      padded: '16px',
      before: VERTICAL_SLOTS,
      after: VERTICAL_SLOTS,
    },
    {
      type: 'chip',
      placements: VERTICAL,
      list: '4px',
      padded: '16px',
      before: VERTICAL_SLOTS,
      after: VERTICAL_SLOTS,
    },
    {
      type: 'narrow',
      placements: VERTICAL,
      list: '4px',
      padded: '16px',
      before: VERTICAL_SLOTS,
      after: VERTICAL_SLOTS,
    },
    {
      type: 'file',
      placements: VERTICAL,
      list: '0px',
      padded: '16px 0px',
      before: NO_SLOTS,
      after: NO_SLOTS,
    },
    {
      type: 'radio',
      placements: VERTICAL,
      list: '0px',
      padded: '16px 0px',
      before: NO_SLOTS,
      after: NO_SLOTS,
    },
  ] as const)(
    'pads the list and the slots of a $type strip ($placements)',
    ({ type, placements, list, padded, before, after }) => {
      const { rerender } = renderWithRoot(strip());

      for (const placement of placements) {
        for (const size of SIZES) {
          const props = { type, placement, size };

          rerender(strip(props));
          expect(stripPadding(), `${placement} ${size}`).toEqual({
            list,
            ...before,
          });

          rerender(strip({ ...props, tabListPadding: '2x' }));
          expect(stripPadding(), `${placement} ${size} 2x`).toEqual({
            list: padded,
            ...after,
          });
        }
      }
    },
  );

  it.each(['default', 'chip'] as const)(
    'follows a padding below the default in a %s strip',
    (type) => {
      renderWithRoot(strip({ type, tabListPadding: '.5x' }));

      expect(stripPadding()).toEqual({ list: '0px 4px', ...slots('4px') });
    },
  );

  it('lets `prefixStyles` and `suffixStyles` win', () => {
    renderWithRoot(
      strip({
        tabListPadding: '2x',
        prefixStyles: { padding: '3x' },
        suffixStyles: { padding: '4x' },
      }),
    );

    expect(stripPadding()).toEqual({
      prefix: '24px',
      list: '0px 16px',
      suffix: '32px',
    });
  });

  it('keeps the default of a strip nested in a slot or a panel', () => {
    renderWithRoot(
      <Tabs
        label="Outer"
        qa="Outer"
        tabListPadding="2x"
        prefix="Before"
        suffix={strip({ qa: 'InSlot' })}
      >
        <Tab key="one" title="One">
          {strip({ qa: 'InPanel' })}
        </Tab>
      </Tabs>,
    );

    expect(stripPadding('Outer')).toEqual({
      list: '0px 16px',
      ...slots('16px'),
    });
    expect(stripPadding('InSlot')).toEqual({
      list: '0px 8px',
      ...slots('8px'),
    });
    expect(stripPadding('InPanel')).toEqual({
      list: '0px 8px',
      ...slots('8px'),
    });
  });
});
