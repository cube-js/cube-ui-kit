/**
 * Trusted touch input for the browser suite (`*.browser.test.tsx` only: it
 * drives Chromium through CDP, which jsdom has no equivalent of), and where a
 * long press's menu lands.
 *
 * Chromium's touch emulation turns these into real pointer events, but its
 * gesture recognizer reads every touch as a tap: a long hold fires neither the
 * `contextmenu` Android would nor a long-press gesture, and still ends in a
 * `click`. So a held touch here behaves like iOS plus a late click.
 */
import { act, screen, waitFor } from '@testing-library/react';
import { cdp } from 'vitest/browser';

export interface Point {
  x: number;
  y: number;
}

/**
 * A point inside `element`, `inset` px from its leading edge and halfway down:
 * on the label rather than on actions at the trailing end.
 */
export function pointIn(element: Element, inset = 40): Point {
  const rect = element.getBoundingClientRect();

  return { x: rect.left + inset, y: rect.top + rect.height / 2 };
}

/** Chromium's coordinates for a point in the test iframe, which Vitest can scale. */
export function nativePosition(x: number, y: number): Point {
  const frame = window.frameElement as HTMLElement | null;
  const bounds = frame?.getBoundingClientRect();
  const scaleX = bounds && frame ? bounds.width / frame.offsetWidth : 1;
  const scaleY = bounds && frame ? bounds.height / frame.offsetHeight : 1;

  return {
    x: (bounds?.left ?? 0) + (x + (frame?.clientLeft ?? 0)) * scaleX,
    y: (bounds?.top ?? 0) + (y + (frame?.clientTop ?? 0)) * scaleY,
  };
}

/**
 * Turns touch emulation on for each test of the calling `describe`.
 *
 * Turning it off leaves `hover: none` on the page, so `vitest.browser.config.ts`
 * runs every spec that calls this after the others. Turn touch emulation on
 * only through this helper.
 */
export function useTouchEmulation() {
  beforeEach(async () => {
    await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: true });
  });

  afterEach(async () => {
    await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: false });
  });
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Puts a finger down at `point`, holds it for `ms`, and lifts it. `during`
 * runs while the finger is still down, after the hold.
 */
export async function touchHold(
  point: Point,
  ms: number,
  during?: () => void | Promise<void>,
) {
  await act(async () => {
    await cdp().send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [nativePosition(point.x, point.y)],
    });
    await wait(ms);
    await during?.();
    await cdp().send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
    // Let the click that Chromium sends after the lift arrive.
    await wait(50);
  });
}

/** Moves the finger `touchHold` holds down to `point`: call it in `during`. */
export async function touchMove(point: Point) {
  await cdp().send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [nativePosition(point.x, point.y)],
  });
}

/** The centre of `element`, in the test iframe's coordinates. */
export function centerOf(element: Element): Point {
  const rect = element.getBoundingClientRect();

  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

/** A tap at `point`: a touch that lifts at once, and the click Chromium sends after. */
export function tapAt(point: Point) {
  return touchHold(point, 0);
}

/** How far a long press's menu keeps from the touch point: a fingertip. */
const FINGER_GAP = 24;

/**
 * Waits for the open menu to sit where a long press at `point` puts it:
 * centred on the finger and clear of it, above it, or below it where there is
 * no room above.
 */
export async function expectMenuClearOfFinger(
  point: Point,
  side: 'above' | 'below' = 'above',
) {
  await waitFor(
    () => {
      const rect = screen.getByTestId('Popover').getBoundingClientRect();

      expect(Math.abs(rect.left + rect.width / 2 - point.x)).toBeLessThan(2);
      if (side === 'above') {
        expect(Math.abs(rect.bottom - (point.y - FINGER_GAP))).toBeLessThan(2);
      } else {
        expect(Math.abs(rect.top - (point.y + FINGER_GAP))).toBeLessThan(2);
      }
    },
    { timeout: 2000 },
  );
}
