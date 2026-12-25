import { ReactNode, useEffect } from 'react';
import { cdp } from 'vitest/browser';

import {
  act,
  renderWithRoot,
  screen,
  userEvent,
  wait,
  waitFor,
} from '../../test';
import {
  centerOf,
  expectMenuClearOfFinger,
  nativePosition,
  pointIn,
  touchHold,
  touchMove,
  useTouchEmulation,
} from '../../test/touch';
import { ItemButton } from '../ItemButton/ItemButton';
import { EXIT_DURATION } from '../Modal/Overlay';

import { Menu } from './Menu';
import { MenuTrigger } from './MenuTrigger';
import { useContextMenu, UseContextMenuReturn } from './use-context-menu';

import type { ComponentProps } from 'react';

// Moving a zero-size anchor does not notify ResizeObserver. Only a browser can
// verify that the visible popover follows it while the menu stays mounted.
const firstPoint = { x: 80, y: 80 };
const secondPoint = { x: 220, y: 220 };

function ContextMenu() {
  return (
    <Menu aria-label="Context actions">
      <Menu.Item key="edit">Edit</Menu.Item>
      <Menu.Item key="copy">Copy</Menu.Item>
    </Menu>
  );
}

function App({
  onReady,
  onOpenState,
}: {
  onReady: (open: UseContextMenuReturn['open']) => void;
  onOpenState: (isOpen: boolean) => void;
}) {
  const { targetRef, open, isOpen, rendered } =
    useContextMenu<HTMLDivElement>(ContextMenu);

  useEffect(() => onReady(open), [onReady, open]);
  useEffect(() => onOpenState(isOpen), [onOpenState, isOpen]);

  return (
    <div
      ref={targetRef}
      data-qa="ContextTarget"
      style={{ position: 'fixed', left: 20, top: 20, width: 620, height: 400 }}
    >
      Right-click for context actions
      {rendered}
    </div>
  );
}

async function expectPosition(point: { x: number; y: number }) {
  await waitFor(
    () => {
      const rect = screen.getByTestId('Popover').getBoundingClientRect();

      expect(Math.abs(rect.left - point.x)).toBeLessThan(2);
      expect(Math.abs(rect.top - point.y)).toBeLessThan(2);
    },
    { timeout: 2000 },
  );
}

describe('useContextMenu positioning', () => {
  it.each(['right-click', 'open'] as const)(
    'moves an open menu with %s without closing or remounting it',
    async (method) => {
      let open!: UseContextMenuReturn['open'];
      const onReady = (callback: UseContextMenuReturn['open']) => {
        open = callback;
      };
      const onOpenState = vi.fn();

      renderWithRoot(<App onReady={onReady} onOpenState={onOpenState} />);

      await act(async () => {
        open(
          undefined,
          undefined,
          new MouseEvent('contextmenu', {
            clientX: firstPoint.x,
            clientY: firstPoint.y,
          }),
        );
      });
      const menu = await screen.findByRole('menu');
      await expectPosition(firstPoint);

      // An already-open menu must retain its current selection/focus, rather
      // than opening a replacement that auto-focuses the first item again.
      const copyItem = screen.getByRole('menuitem', { name: 'Copy' });
      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() => expect(copyItem).toHaveFocus());

      if (method === 'right-click') {
        await userEvent.pointer({
          keys: '[MouseRight]',
          target: screen.getByTestId('ContextTarget'),
          coords: { clientX: secondPoint.x, clientY: secondPoint.y },
        });
      } else {
        await act(async () => {
          open(
            undefined,
            undefined,
            new MouseEvent('contextmenu', {
              clientX: secondPoint.x,
              clientY: secondPoint.y,
            }),
          );
        });
      }

      await expectPosition(secondPoint);
      expect(screen.getByRole('menu')).toBe(menu);
      expect(onOpenState.mock.calls.map(([value]) => value)).toEqual([
        false,
        true,
      ]);
      if (method === 'open') expect(copyItem).toHaveFocus();

      if (method === 'open') {
        await userEvent.keyboard('{Escape}');
      } else {
        await userEvent.click(copyItem);
      }
      await waitFor(() => expect(onOpenState).toHaveBeenLastCalledWith(false));
    },
  );
});

describe('useContextMenu anchored to an element', () => {
  function Scroller() {
    const { targetRef, rendered } = useContextMenu<HTMLDivElement>(ContextMenu);

    return (
      <div
        data-qa="Scroller"
        style={{
          position: 'fixed',
          left: 20,
          top: 20,
          width: 300,
          height: 160,
          overflow: 'auto',
        }}
      >
        <div ref={targetRef} style={{ height: 600, paddingTop: 20 }}>
          <button
            data-qa="Row"
            style={{ display: 'block', width: 200, height: 30 }}
          >
            Row
          </button>
        </div>
        {rendered}
      </div>
    );
  }

  it('opens under the focused element on Shift+F10, and closes when its scroller scrolls', async () => {
    renderWithRoot(<Scroller />);

    const row = screen.getByTestId('Row');

    act(() => row.focus());
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');
    await screen.findByRole('menu');

    await waitFor(() => {
      const rowRect = row.getBoundingClientRect();
      const rect = screen.getByTestId('Popover').getBoundingClientRect();

      expect(Math.abs(rect.left - rowRect.left)).toBeLessThan(2);
      // MenuTrigger's own gap under its anchor.
      expect(rect.top).toBeGreaterThanOrEqual(rowRect.bottom);
      expect(rect.top - rowRect.bottom).toBeLessThan(12);
    });

    await act(async () => {
      screen.getByTestId('Scroller').scrollTop = 80;
    });

    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
  });

  it('opens at the pointer with a <button> target and `rendered` outside it', async () => {
    function ButtonTarget() {
      const { targetRef, rendered } =
        useContextMenu<HTMLButtonElement>(ContextMenu);

      return (
        <>
          <button
            ref={targetRef}
            data-qa="ButtonTarget"
            style={{
              position: 'fixed',
              left: 40,
              top: 60,
              width: 300,
              height: 40,
            }}
          >
            Row
          </button>
          {rendered}
        </>
      );
    }

    renderWithRoot(<ButtonTarget />);

    await userEvent.pointer({
      keys: '[MouseRight]',
      target: screen.getByTestId('ButtonTarget'),
      coords: { clientX: 120, clientY: 75 },
    });

    await screen.findByRole('menu');
    await expectPosition({ x: 120, y: 75 });
  });
});

describe('useContextMenu on scroll', () => {
  function LongMenu() {
    return (
      <Menu aria-label="Context actions">
        {Array.from({ length: 40 }, (_, index) => (
          <Menu.Item key={`item-${index}`}>{`Item ${index + 1}`}</Menu.Item>
        ))}
      </Menu>
    );
  }

  // The target sits in a scroller, holds a scroller of its own, scrolls itself,
  // and the page under it scrolls too.
  function Page({ mobileType }: { mobileType?: 'tray' }) {
    const { targetRef, rendered } = useContextMenu<HTMLDivElement>(LongMenu, {
      mobileType,
    });

    return (
      <div data-qa="Page" style={{ height: 3000 }}>
        <div data-qa="Outer" style={{ height: 300, overflow: 'auto' }}>
          <div
            ref={targetRef}
            data-qa="ContextTarget"
            style={{ height: 200, overflow: 'auto' }}
          >
            {rendered}
            <div data-qa="Inner" style={{ height: 60, overflow: 'auto' }}>
              <div style={{ height: 300 }} />
            </div>
            <div style={{ height: 600 }}>Right-click for context actions</div>
          </div>
          <div style={{ height: 1000 }} />
        </div>
        <div data-qa="Unrelated" style={{ height: 100, overflow: 'auto' }}>
          <div style={{ height: 500 }} />
        </div>
      </div>
    );
  }

  afterEach(() => window.scrollTo(0, 0));

  async function openMenu() {
    const target = screen.getByTestId('ContextTarget');
    const rect = target.getBoundingClientRect();

    await userEvent.pointer({
      keys: '[MouseRight]',
      target,
      coords: { clientX: rect.left + 40, clientY: rect.top + 100 },
    });

    const menu = await screen.findByRole('menu');

    // The menu starts listening for scrolls a frame after it opens.
    await nextFrame();
    await nextFrame();

    return menu;
  }

  function nextFrame() {
    return act(() => new Promise((resolve) => requestAnimationFrame(resolve)));
  }

  /** Scrolls an element, or the page, and waits until the scroll is reported. */
  async function scroll(element: Element | null, top: number) {
    const reported = new Promise<void>((resolve) => {
      (element ?? window).addEventListener('scroll', () => resolve(), {
        once: true,
      });
    });

    await act(async () => {
      (element ?? window).scrollTo({ top });
      await reported;
    });
    await nextFrame();
  }

  it.each([
    ['an ancestor of the target', 'Outer'],
    ['the target itself', 'ContextTarget'],
    ['an element inside the target', 'Inner'],
  ])('closes the menu when %s scrolls', async (_, qa) => {
    renderWithRoot(<Page />);
    await openMenu();

    await scroll(screen.getByTestId(qa), 40);

    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
  });

  it('closes the menu when the page scrolls', async () => {
    renderWithRoot(<Page />);
    await openMenu();

    await scroll(null, 200);

    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
  });

  // As when a list behind the tray reloads with fewer rows. A tray stands at the
  // bottom of the screen, not beside the target.
  it('keeps a tray open when the page behind it gets shorter and scrolls', async () => {
    renderWithRoot(<Page mobileType="tray" />);
    await scroll(null, 100);
    const menu = await openMenu();

    expect(screen.getByTestId('Tray')).toContainElement(menu);
    screen.getByTestId('Page').style.height = '0';
    await waitFor(() => expect(window.scrollY).toBe(0));
    // Past the exit: a closing tray stays on the page until then.
    await act(() => wait(EXIT_DURATION + 100));

    expect(screen.getByRole('menu')).toBe(menu);
  });

  it('keeps the menu open when the menu itself scrolls', async () => {
    renderWithRoot(<Page />);
    const menu = await openMenu();
    const popover = screen.getByTestId('Popover');
    const scroller = [popover, ...popover.querySelectorAll('*')].find(
      (element) => element.scrollHeight > element.clientHeight + 1,
    );

    expect(scroller).toBeDefined();
    await scroll(scroller!, 100);

    expect(screen.getByRole('menu')).toBe(menu);
  });

  it('keeps the menu open when an unrelated element scrolls', async () => {
    renderWithRoot(<Page />);
    const menu = await openMenu();

    await scroll(screen.getByTestId('Unrelated'), 100);

    expect(screen.getByRole('menu')).toBe(menu);
  });

  it('keeps the menu open when a text field inside the target scrolls', async () => {
    function FieldPage() {
      const { targetRef, rendered } = useContextMenu<HTMLDivElement>(LongMenu);

      return (
        <div ref={targetRef} data-qa="ContextTarget" style={{ height: 200 }}>
          {rendered}
          <textarea
            data-qa="Field"
            rows={2}
            defaultValue={'A line\n'.repeat(20)}
          />
        </div>
      );
    }

    renderWithRoot(<FieldPage />);
    const menu = await openMenu();

    // As a text field does to keep its caret in view.
    await scroll(screen.getByTestId('Field'), 40);

    expect(screen.getByRole('menu')).toBe(menu);
  });

  it('opens on a row that is only partly in view and keeps it open', async () => {
    const onOpenState = vi.fn();

    function Rows() {
      const { targetRef, isOpen, rendered } =
        useContextMenu<HTMLDivElement>(LongMenu);

      useEffect(() => onOpenState(isOpen), [isOpen]);

      return (
        <div data-qa="List" style={{ height: 100, overflow: 'auto' }}>
          <div style={{ height: 80 }} />
          <div
            ref={targetRef}
            data-qa="Row"
            tabIndex={0}
            style={{ height: 40 }}
          >
            {rendered}
            Half-visible row
          </div>
          <div style={{ height: 400 }} />
        </div>
      );
    }

    renderWithRoot(<Rows />);
    const list = screen.getByTestId('List');
    const row = screen.getByTestId('Row');
    const rect = row.getBoundingClientRect();
    const reported = new Promise<void>((resolve) => {
      list.addEventListener('scroll', () => resolve(), { once: true });
    });

    // `userEvent` focuses the row with `focus()`, which scrolls it into view as
    // the menu opens, the way a list scrolls the row it focused.
    await userEvent.pointer({
      keys: '[MouseRight]',
      target: row,
      coords: { clientX: rect.left + 20, clientY: rect.top + 10 },
    });
    const menu = await screen.findByRole('menu');

    await act(() => reported);
    await nextFrame();

    expect(list.scrollTop).toBeGreaterThan(0);
    expect(screen.getByRole('menu')).toBe(menu);
    expect(onOpenState.mock.calls.map(([value]) => value)).toEqual([
      false,
      true,
    ]);
  });
});

describe('useContextMenu on a touch screen', () => {
  useTouchEmulation();

  function Row({
    onPress,
    onOpenState,
    isAtTop = false,
    triggerProps,
  }: {
    onPress: () => void;
    onOpenState?: (isOpen: boolean) => void;
    /** At the top of the page, with no room for a menu above it. */
    isAtTop?: boolean;
    triggerProps?: Partial<ComponentProps<typeof MenuTrigger>>;
  }) {
    const { targetRef, isOpen, rendered } = useContextMenu<HTMLDivElement>(
      ContextMenu,
      triggerProps,
    );

    useEffect(() => onOpenState?.(isOpen), [onOpenState, isOpen]);

    return (
      <div
        ref={targetRef}
        style={{
          position: 'fixed',
          left: 20,
          top: isAtTop ? 20 : 300,
          width: 300,
        }}
      >
        {rendered}
        <ItemButton qa="Row" onPress={onPress}>
          Row title
        </ItemButton>
      </div>
    );
  }

  /** A trusted `contextmenu`, as Android fires on its own long press. */
  async function nativeContextMenu(point: { x: number; y: number }) {
    const position = nativePosition(point.x, point.y);

    for (const type of ['mousePressed', 'mouseReleased'] as const) {
      await cdp().send('Input.dispatchMouseEvent', {
        type,
        button: 'right',
        buttons: type === 'mousePressed' ? 2 : 0,
        clickCount: 1,
        ...position,
      });
    }
  }

  it('opens the menu above the finger on a long press, without pressing the row', async () => {
    const onPress = vi.fn();

    renderWithRoot(<Row onPress={onPress} />);
    const point = centerOf(screen.getByTestId('Row'));

    await touchHold(point, 700);

    expect(
      await screen.findByRole('menu', {}, { timeout: 2000 }),
    ).toBeInTheDocument();
    await expectMenuClearOfFinger(point);
    // Chromium still sends a click after the lift; the long press swallows it.
    expect(onPress).not.toHaveBeenCalled();
  });

  it('opens the menu below the finger when there is no room above', async () => {
    renderWithRoot(<Row isAtTop onPress={() => {}} />);
    const point = centerOf(screen.getByTestId('Row'));

    await touchHold(point, 700);

    await screen.findByRole('menu', {}, { timeout: 2000 });
    await expectMenuClearOfFinger(point, 'below');
  });

  it('opens above the finger through `open()` with the React event of a long press', async () => {
    // A consumer that picks the items for the point pressed opens the menu
    // itself, with the event its own handler got.
    function Consumer() {
      const { targetRef, open, rendered } =
        useContextMenu<HTMLDivElement>(ContextMenu);

      return (
        <div
          ref={targetRef}
          data-qa="Consumer"
          style={{ position: 'fixed', left: 20, top: 300, width: 300 }}
          onContextMenu={(event) => open(undefined, undefined, event)}
        >
          {rendered}
          Row title
        </div>
      );
    }

    renderWithRoot(<Consumer />);
    const point = centerOf(screen.getByTestId('Consumer'));

    await touchHold(point, 700);

    await screen.findByRole('menu', {}, { timeout: 2000 });
    await expectMenuClearOfFinger(point);
  });

  it('keeps the touch default for a placement and offset forwarded as undefined', async () => {
    renderWithRoot(
      <Row
        triggerProps={{ placement: undefined, offset: undefined }}
        onPress={() => {}}
      />,
    );
    const point = centerOf(screen.getByTestId('Row'));

    await touchHold(point, 700);

    await screen.findByRole('menu', {}, { timeout: 2000 });
    await expectMenuClearOfFinger(point);
  });

  it('keeps the placement and offset the consumer set', async () => {
    renderWithRoot(
      <Row
        triggerProps={{ placement: 'bottom start', offset: 0 }}
        onPress={() => {}}
      />,
    );
    const point = pointIn(screen.getByTestId('Row'));

    await touchHold(point, 700);

    await screen.findByRole('menu', {}, { timeout: 2000 });
    await expectPosition(point);
  });

  it('leaves a tap to the row', async () => {
    const onPress = vi.fn();

    renderWithRoot(<Row onPress={onPress} />);

    await touchHold(pointIn(screen.getByTestId('Row')), 100);

    await waitFor(() => expect(onPress).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('opens nothing when the touch turns into a scroll', async () => {
    const onPress = vi.fn();

    renderWithRoot(<Row onPress={onPress} />);
    const point = pointIn(screen.getByTestId('Row'));

    await touchHold(point, 100, async () => {
      await touchMove({ x: point.x, y: point.y + 80 });
      await new Promise((resolve) => setTimeout(resolve, 600));
    });

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(onPress).not.toHaveBeenCalled();
  });

  it('opens once when the platform fires its own contextmenu first', async () => {
    const onPress = vi.fn();
    const onOpenState = vi.fn();

    renderWithRoot(<Row onPress={onPress} onOpenState={onOpenState} />);
    const point = centerOf(screen.getByTestId('Row'));

    await touchHold(point, 300, async () => {
      await nativeContextMenu(point);
      // Past the 500 ms the long press would have fired at.
      await new Promise((resolve) => setTimeout(resolve, 500));
    });

    await screen.findByRole('menu', {}, { timeout: 2000 });
    // Android's own `contextmenu` is a long press's too.
    await expectMenuClearOfFinger(point);
    expect(onOpenState.mock.calls.map(([value]) => value)).toEqual([
      false,
      true,
    ]);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('keeps a text selection from starting while the finger is down', async () => {
    renderWithRoot(<Row onPress={() => {}} />);
    const title = screen.getByText('Row title');
    const selectStart = () =>
      title.dispatchEvent(
        new Event('selectstart', { bubbles: true, cancelable: true }),
      );
    let isAllowedDuringPress = true;

    await touchHold(pointIn(screen.getByTestId('Row')), 200, () => {
      isAllowedDuringPress = selectStart();
    });

    expect(isAllowedDuringPress).toBe(false);
    expect(selectStart()).toBe(true);
  });

  it('ignores a mouse long press', async () => {
    renderWithRoot(<Row onPress={() => {}} />);
    const { x, y } = pointIn(screen.getByTestId('Row'));
    const position = nativePosition(x, y);

    await act(async () => {
      await cdp().send('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        button: 'left',
        buttons: 1,
        clickCount: 1,
        ...position,
      });
      await new Promise((resolve) => setTimeout(resolve, 700));
      await cdp().send('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        button: 'left',
        buttons: 0,
        clickCount: 1,
        ...position,
      });
    });

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  function Target({ children }: { children: ReactNode }) {
    const { targetRef, rendered } = useContextMenu<HTMLDivElement>(ContextMenu);

    return (
      <div
        ref={targetRef}
        style={{ position: 'fixed', left: 20, top: 20, width: 300 }}
      >
        {rendered}
        {children}
      </div>
    );
  }

  it('opens nothing when the finger drags where the page cannot scroll', async () => {
    renderWithRoot(
      <Target>
        <div data-qa="Handle" style={{ height: 40, touchAction: 'none' }} />
      </Target>,
    );
    const point = pointIn(screen.getByTestId('Handle'));

    // `touch-action: none` sends no `pointercancel`; the movement itself ends
    // the long press.
    await touchHold(point, 100, async () => {
      await touchMove({ x: point.x + 30, y: point.y });
      await new Promise((resolve) => setTimeout(resolve, 600));
    });

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('leaves a long press in a text field to the field', async () => {
    renderWithRoot(
      <Target>
        <input aria-label="Name" style={{ width: 200 }} />
      </Target>,
    );

    await touchHold(
      pointIn(screen.getByRole('textbox', { name: 'Name' })),
      700,
    );

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});

describe('useContextMenu across targets on a touch screen', () => {
  useTouchEmulation();

  function Row({
    id,
    offset,
    onPress,
  }: {
    id: string;
    offset: number;
    onPress: (id: string) => void;
  }) {
    const { targetRef, rendered } = useContextMenu<HTMLDivElement>(ContextMenu);

    return (
      <div
        ref={targetRef}
        style={{ position: 'fixed', left: 20, top: offset, width: 300 }}
      >
        {rendered}
        <ItemButton qa={`Row${id}`} onPress={() => onPress(id)}>
          Row {id}
        </ItemButton>
      </div>
    );
  }

  function Inbox({ onPress }: { onPress: (id: string) => void }) {
    return (
      <>
        <Row id="1" offset={20} onPress={onPress} />
        <Row id="2" offset={300} onPress={onPress} />
      </>
    );
  }

  async function longPressRow(id: string) {
    const point = centerOf(screen.getByTestId(`Row${id}`));

    await touchHold(point, 700);
    await screen.findByRole('menu', {}, { timeout: 2000 });

    return point;
  }

  it('closes the open menu on a tap on another row, and taps that row', async () => {
    const onPress = vi.fn();

    renderWithRoot(<Inbox onPress={onPress} />);
    await longPressRow('1');

    await touchHold(pointIn(screen.getByTestId('Row2')), 100);

    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onPress).toHaveBeenCalledWith('2');
  });

  it('moves the menu to another row on a long press there', async () => {
    const onPress = vi.fn();

    renderWithRoot(<Inbox onPress={onPress} />);
    await longPressRow('1');
    const point = await longPressRow('2');

    await expectMenuClearOfFinger(point);
    expect(screen.getAllByRole('menu')).toHaveLength(1);
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe('useContextMenu with closeOnTargetPress on a touch screen', () => {
  useTouchEmulation();

  /**
   * A list that is one target. `Toggle` opens or closes the menu, and shows
   * whether it is open.
   */
  function List({ onPress }: { onPress: (id: string) => void }) {
    const { targetRef, rendered, isOpen, open, close } =
      useContextMenu<HTMLDivElement>(ContextMenu, undefined, undefined, {
        closeOnTargetPress: true,
      });

    return (
      <div
        ref={targetRef}
        style={{
          position: 'fixed',
          left: 20,
          top: 20,
          width: 300,
          display: 'grid',
          gap: 240,
        }}
      >
        <ItemButton qa="Row1" onPress={() => onPress('1')}>
          Row 1
        </ItemButton>
        <ItemButton qa="Row2" onPress={() => onPress('2')}>
          Row 2
        </ItemButton>
        <ItemButton
          qa="Toggle"
          aria-expanded={isOpen}
          onPress={() => (isOpen ? close() : open())}
        >
          Toggle
        </ItemButton>
        {rendered}
      </div>
    );
  }

  async function longPress(qa: string) {
    const point = centerOf(screen.getByTestId(qa));

    await touchHold(point, 700);
    await screen.findByRole('menu', {}, { timeout: 2000 });

    return point;
  }

  /** Whether the menu is open once a close a press scheduled has landed. */
  async function expectOpen(isOpen: boolean) {
    await act(() => new Promise((resolve) => setTimeout(resolve, 100)));

    expect(screen.getByTestId('Toggle')).toHaveAttribute(
      'aria-expanded',
      String(isOpen),
    );
  }

  it('closes the open menu on a tap on another row, and taps that row', async () => {
    const onPress = vi.fn();

    renderWithRoot(<List onPress={onPress} />);
    await longPress('Row1');

    await touchHold(pointIn(screen.getByTestId('Row2')), 100);

    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onPress).toHaveBeenCalledWith('2');
  });

  it('moves the menu on a long press on another row, and keeps it open', async () => {
    const onPress = vi.fn();

    renderWithRoot(<List onPress={onPress} />);
    await longPress('Row1');
    const point = await longPress('Row2');

    await expectMenuClearOfFinger(point);
    await expectOpen(true);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('lets a control that toggles the menu close it on a tap', async () => {
    renderWithRoot(<List onPress={() => {}} />);
    await longPress('Row1');

    await touchHold(pointIn(screen.getByTestId('Toggle')), 100);

    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
    await expectOpen(false);
  });
});
