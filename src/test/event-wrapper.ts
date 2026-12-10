import { act, configure } from '@testing-library/react';

/**
 * Testing Library's `eventWrapper`, for the jsdom and the browser setup: every
 * event goes through `act`, except the `change` that user-event sends on a
 * blur.
 *
 * `@testing-library/user-event` answers a blur with a `change` event of its own
 * when the field's value changed since it was focused, and sends it, like every
 * event it dispatches, through this wrapper. A field often blurs inside React's
 * own work: an effect moves focus away (an `autoFocus`, a dialog restoring
 * focus), or a closing dialog stops being focusable during a commit.
 *
 * - **In a browser**, `act` there re-enters React's work loop ("Should not
 *   already be working"), and every later render on the page fails.
 * - **In both**, when it happens while React flushes an outer `act`, React has
 *   already closed that scope, so the inner `act` counts as the outermost one
 *   and drops React's act queue on exit. Every update left in the outer flush
 *   then warns that it was "not wrapped in act(...)", and the inner one that
 *   it "suspended inside an `act` scope" without being awaited.
 *
 * That `change` needs no `act`: React already saw the value through `input`
 * events, so it updates nothing.
 */
let isBlurring = false;

// Registered here, before user-event's own capture listener, and cleared at
// the target, after user-event's has run. A spec under
// `@vitest-environment node` has no document.
globalThis.document?.addEventListener(
  'blur',
  (event) => {
    isBlurring = true;
    event.target?.addEventListener('blur', () => (isBlurring = false), {
      once: true,
    });
    queueMicrotask(() => (isBlurring = false));
  },
  { capture: true },
);

configure({
  eventWrapper: (dispatch) => {
    if (isBlurring) return dispatch();

    let result: unknown;

    act(() => {
      result = dispatch();
    });

    return result;
  },
});
