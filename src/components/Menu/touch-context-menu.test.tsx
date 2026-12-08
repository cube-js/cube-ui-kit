import { act, fireEvent, renderWithRoot, screen, userEvent } from '../../test';
import { ItemButton } from '../ItemButton/ItemButton';

import {
  CONTEXT_MENU_TARGET_ATTRIBUTE,
  NO_LONG_PRESS,
} from './context-menu-target';
import { Menu } from './Menu';
import { isTouchContextMenu } from './touch-context-menu';
import { useContextMenu } from './use-context-menu';

import type { ReactNode } from 'react';

function ContextMenu() {
  return (
    <Menu aria-label="Row actions">
      <Menu.Item key="edit">Edit</Menu.Item>
    </Menu>
  );
}

function Row({
  onPress,
  onPressEnd,
}: {
  onPress: () => void;
  onPressEnd?: () => void;
}) {
  const { targetRef, rendered } = useContextMenu<HTMLDivElement>(ContextMenu);

  return (
    <div ref={targetRef}>
      {rendered}
      <ItemButton qa="Row" onPress={onPress} onPressEnd={onPressEnd}>
        Row title
      </ItemButton>
    </div>
  );
}

/**
 * `GlobalStyles` writes the marker literally, so `Root`'s import graph stays
 * free of the helper. This keeps the two spellings from drifting: Chromium
 * can't observe `-webkit-touch-callout`, so nothing else would notice.
 */
it('turns iOS’s callout off on the elements a long press opens a menu on', () => {
  renderWithRoot(<div />);

  const rules = Array.from(document.styleSheets).flatMap((sheet) =>
    Array.from(sheet.cssRules),
  );
  const rule = rules.find(
    (candidate) =>
      candidate instanceof CSSStyleRule &&
      candidate.selectorText === `[${CONTEXT_MENU_TARGET_ATTRIBUTE}]`,
  );

  // jsdom's CSSOM drops `-webkit-touch-callout` as unknown and keeps the rule,
  // so the selector is what this can check.
  expect(rule).toBeDefined();
});

it('gives a link inside a target its callout back, unless it is a target itself', () => {
  renderWithRoot(<div />);

  const selectors = Array.from(document.styleSheets)
    .flatMap((sheet) => Array.from(sheet.cssRules))
    .filter((rule) => rule instanceof CSSStyleRule)
    .map((rule) => (rule as CSSStyleRule).selectorText);

  expect(selectors).toContain(
    `[${CONTEXT_MENU_TARGET_ATTRIBUTE}] a[href]:not([${CONTEXT_MENU_TARGET_ATTRIBUTE}])`,
  );
});

describe('a touch long press on what the browser owns', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const TOUCH = {
    pointerType: 'touch',
    pointerId: 2,
    isPrimary: true,
    button: 0,
    width: 10,
    height: 10,
    pressure: 0.5,
    clientX: 10,
    clientY: 10,
  };

  function Target({ isLinkMarked = false }: { isLinkMarked?: boolean }) {
    const { targetRef, rendered } = useContextMenu<HTMLDivElement>(ContextMenu);

    return (
      <div ref={targetRef} data-qa="Target">
        <span data-qa="Text">Row title</span>
        <a
          href="#docs"
          data-qa="Link"
          {...(isLinkMarked ? { [CONTEXT_MENU_TARGET_ATTRIBUTE]: '' } : {})}
        >
          Docs
        </a>
        {rendered}
      </div>
    );
  }

  /** Holds a touch on `element` for the long-press delay; whether a selection could start. */
  function hold(element: Element) {
    fireEvent.pointerDown(element, TOUCH);

    const isSelectionAllowed = element.dispatchEvent(
      new Event('selectstart', { bubbles: true, cancelable: true }),
    );

    act(() => vi.advanceTimersByTime(600));
    fireEvent.pointerUp(element, TOUCH);

    return isSelectionAllowed;
  }

  it('leaves a link inside the target to its own long press', () => {
    vi.useFakeTimers();
    renderWithRoot(<Target />);

    expect(hold(screen.getByTestId('Link'))).toBe(true);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('opens the menu on a link marked as a menu target', () => {
    vi.useFakeTimers();
    renderWithRoot(<Target isLinkMarked />);

    expect(hold(screen.getByTestId('Link'))).toBe(false);
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('leaves selected text to its own long press', () => {
    vi.useFakeTimers();
    renderWithRoot(<Target />);

    const text = screen.getByTestId('Text');

    document.getSelection()!.selectAllChildren(text);

    expect(hold(text)).toBe(true);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    document.getSelection()!.removeAllRanges();
  });
});

describe('a touch long press', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  // A finger has a contact size: React Aria reads a zero-size pointer as a
  // screen reader's virtual press and ignores it.
  const TOUCH = {
    pointerType: 'touch',
    pointerId: 2,
    isPrimary: true,
    button: 0,
    width: 10,
    height: 10,
    pressure: 0.5,
    clientX: 10,
    clientY: 10,
  };

  it('still lets a tap with no click press the row', () => {
    vi.useFakeTimers();
    const onPress = vi.fn();

    renderWithRoot(<Row onPress={onPress} />);
    const row = screen.getByTestId('Row');

    fireEvent.pointerDown(row, TOUCH);
    act(() => vi.advanceTimersByTime(100));
    fireEvent.pointerUp(row, TOUCH);
    act(() => vi.advanceTimersByTime(200));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  /**
   * iOS fires no click after a long press, so React Aria's `usePress` clicks
   * the row itself 80 ms after the lift; Chromium's emulation sends a real
   * click instead, so only jsdom shows this path.
   */
  it('ends the row’s press when the menu opens, and the lift does not press it', () => {
    vi.useFakeTimers();
    const onPress = vi.fn();
    const onPressEnd = vi.fn();

    renderWithRoot(<Row onPress={onPress} onPressEnd={onPressEnd} />);
    const row = screen.getByTestId('Row');

    fireEvent.pointerDown(row, TOUCH);
    act(() => vi.advanceTimersByTime(500));

    expect(screen.getByRole('menu')).toBeInTheDocument();
    // The finger is still down, but the row no longer looks pressed under the
    // menu: the long press's `pointercancel` ended its press.
    expect(onPressEnd).toHaveBeenCalledTimes(1);

    fireEvent.pointerUp(row, TOUCH);
    act(() => vi.advanceTimersByTime(200));

    expect(onPress).not.toHaveBeenCalled();
  });

  /** The menu reads the mark to open clear of the finger. */
  it('marks its `contextmenu` and the platform’s, and not a right-click’s', () => {
    vi.useFakeTimers();
    const events: Event[] = [];

    renderWithRoot(<Row onPress={() => {}} />);
    const row = screen.getByTestId('Row');

    row.addEventListener('contextmenu', (event) => events.push(event));

    // A right-click.
    fireEvent.contextMenu(row);
    // Ours, at 500 ms.
    fireEvent.pointerDown(row, TOUCH);
    act(() => vi.advanceTimersByTime(500));
    fireEvent.pointerUp(row, TOUCH);
    act(() => vi.advanceTimersByTime(200));
    // The platform's, earlier, as Android fires it.
    fireEvent.pointerDown(row, TOUCH);
    act(() => vi.advanceTimersByTime(400));
    fireEvent.contextMenu(row);
    fireEvent.pointerUp(row, TOUCH);

    expect(events.map(isTouchContextMenu)).toEqual([false, true, true]);
  });

  /**
   * Older jsdom (Cloud runs 26) has no `PointerEvent`, but user-event still
   * dispatches touch pointer events there with a class of its own. A helper
   * that reached for the global threw a `ReferenceError` from its listeners,
   * which fails this spec as an uncaught error.
   */
  it('is off where there is no PointerEvent, as in jsdom 26', async () => {
    const { PointerEvent } = globalThis;
    const onPress = vi.fn();

    // @ts-expect-error -- simulating an environment without the global
    delete globalThis.PointerEvent;

    try {
      const { unmount } = renderWithRoot(<Row onPress={onPress} />);

      await userEvent.pointer([
        { keys: '[TouchA>]', target: screen.getByTestId('Row') },
        { keys: '[/TouchA]' },
      ]);

      // The tap still reaches the row, and no menu opened in its place.
      expect(onPress).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      unmount();
    } finally {
      globalThis.PointerEvent = PointerEvent;
    }
  });
});

describe('a touch long press with longPress: false', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const TOUCH = {
    pointerType: 'touch',
    pointerId: 2,
    isPrimary: true,
    button: 0,
    width: 10,
    height: 10,
    pressure: 0.5,
    clientX: 10,
    clientY: 10,
  };

  function menuNamed(label: string) {
    return function NamedMenu() {
      return (
        <Menu aria-label={label}>
          <Menu.Item key="edit">Edit</Menu.Item>
        </Menu>
      );
    };
  }

  const OuterMenu = menuNamed('Outer actions');
  const RowMenu = menuNamed('Row actions');
  const InnerMenu = menuNamed('Inner actions');

  function Inner() {
    const { targetRef, rendered } = useContextMenu<HTMLDivElement>(InnerMenu);

    return (
      <div ref={targetRef} data-qa="Inner">
        Inner
        {rendered}
      </div>
    );
  }

  function OptedOut({
    onPress = () => {},
    hasInner = false,
  }: {
    onPress?: () => void;
    hasInner?: boolean;
  }) {
    const { targetRef, rendered } = useContextMenu<HTMLDivElement>(
      RowMenu,
      undefined,
      undefined,
      { longPress: false },
    );

    return (
      <div ref={targetRef} data-qa="OptedOut">
        <ItemButton qa="Cell" onPress={onPress}>
          Cell text
        </ItemButton>
        {hasInner ? <Inner /> : null}
        {rendered}
      </div>
    );
  }

  function Outer({ children }: { children: ReactNode }) {
    const { targetRef, rendered } = useContextMenu<HTMLDivElement>(OuterMenu);

    return (
      <div ref={targetRef} data-qa="Outer">
        {children}
        {rendered}
      </div>
    );
  }

  /** Holds a touch on `element` for the long-press delay; whether a selection could start. */
  function hold(element: Element) {
    fireEvent.pointerDown(element, TOUCH);

    const isSelectionAllowed = element.dispatchEvent(
      new Event('selectstart', { bubbles: true, cancelable: true }),
    );

    act(() => vi.advanceTimersByTime(600));
    fireEvent.pointerUp(element, TOUCH);

    return isSelectionAllowed;
  }

  it('gives the target iOS’s callout back', () => {
    renderWithRoot(<OptedOut />);

    const selectors = Array.from(document.styleSheets)
      .flatMap((sheet) => Array.from(sheet.cssRules))
      .filter((rule) => rule instanceof CSSStyleRule)
      .map((rule) => (rule as CSSStyleRule).selectorText);

    expect(
      screen
        .getByTestId('OptedOut')
        .getAttribute(CONTEXT_MENU_TARGET_ATTRIBUTE),
    ).toBe(NO_LONG_PRESS);
    expect(selectors).toContain(
      `[${CONTEXT_MENU_TARGET_ATTRIBUTE}='${NO_LONG_PRESS}']`,
    );
  });

  it('opens no menu, and lets a text selection start', () => {
    vi.useFakeTimers();
    renderWithRoot(<OptedOut />);

    expect(hold(screen.getByTestId('Cell'))).toBe(true);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('leaves Android’s own long-press `contextmenu` to the browser', () => {
    vi.useFakeTimers();
    renderWithRoot(<OptedOut />);

    const cell = screen.getByTestId('Cell');

    fireEvent.pointerDown(cell, TOUCH);
    act(() => vi.advanceTimersByTime(400));

    // `true`: nothing prevented it, so the browser shows its own menu.
    expect(fireEvent.contextMenu(cell)).toBe(true);
    fireEvent.pointerUp(cell, TOUCH);

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('still lets a tap press the row', () => {
    vi.useFakeTimers();
    const onPress = vi.fn();

    renderWithRoot(<OptedOut onPress={onPress} />);
    const cell = screen.getByTestId('Cell');

    fireEvent.pointerDown(cell, TOUCH);
    act(() => vi.advanceTimersByTime(100));
    fireEvent.pointerUp(cell, TOUCH);
    act(() => vi.advanceTimersByTime(200));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('still opens the menu on a right-click and on Shift+F10', async () => {
    renderWithRoot(<OptedOut />);

    const cell = screen.getByTestId('Cell');

    act(() => {
      fireEvent.pointerDown(cell, { button: 2, pointerType: 'mouse' });
    });
    expect(fireEvent.contextMenu(cell, { button: 2 })).toBe(false);
    expect(
      await screen.findByRole('menu', { name: 'Row actions' }),
    ).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    act(() => cell.focus());
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');

    expect(
      await screen.findByRole('menu', { name: 'Row actions' }),
    ).toBeInTheDocument();
  });

  it('opens neither menu inside an outer target with a long press, and keeps a nested target’s own', () => {
    vi.useFakeTimers();
    renderWithRoot(
      <Outer>
        <OptedOut hasInner />
      </Outer>,
    );

    expect(hold(screen.getByTestId('Cell'))).toBe(true);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    // Android's own, which the outer target's listener sees too.
    fireEvent.pointerDown(screen.getByTestId('Cell'), TOUCH);
    act(() => vi.advanceTimersByTime(400));
    expect(fireEvent.contextMenu(screen.getByTestId('Cell'))).toBe(true);
    fireEvent.pointerUp(screen.getByTestId('Cell'), TOUCH);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    expect(hold(screen.getByTestId('Inner'))).toBe(false);
    expect(
      screen.getByRole('menu', { name: 'Inner actions' }),
    ).toBeInTheDocument();
  });
});
