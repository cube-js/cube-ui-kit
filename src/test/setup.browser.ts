import '@testing-library/jest-dom/vitest';
import './tasty-vitest';

import { act, configure } from '@testing-library/react';

import { getI18n } from '../i18n';

/**
 * Setup for the browser project.
 *
 * Deliberately much shorter than the jsdom one, and the omissions are the
 * point:
 *
 * - **No `ResizeObserver` stub.** The real one is what makes column widths
 *   resolve, which everything about the table's layout depends on.
 * - **No `@tanstack/react-virtual` mock.** The jsdom mock hands back a fixed
 *   40px-per-row window; here the virtualizer measures real rows, which is the
 *   only way variable-height rows can be exercised at all.
 * - **No `console.error` suppression.** Those filters exist for act() warnings
 *   that jsdom provokes; swallowing errors in a real browser would hide the
 *   very failures this project is here to catch.
 */
beforeEach(() => {
  const i18n = getI18n();

  if (i18n.language !== 'en-US') {
    i18n.changeLanguage('en-US');
  }
});

/**
 * Whether the browser is dispatching a `blur` right now.
 *
 * `@testing-library/user-event` answers a blur with a `change` event of its own
 * when the field's value changed since it was focused, and sends it, like every
 * event it dispatches, through Testing Library's `eventWrapper`, which wraps it
 * in React's `act`. A real browser blurs a field on its own, too: a closing
 * dialog's field loses focus when the dialog stops being focusable, inside
 * React's commit. `act` there re-enters React's work loop ("Should not already
 * be working"), and every later render on the page fails. That `change` needs
 * no `act`: React already saw the value through `input` events, so it updates
 * nothing.
 *
 * Set from a capture listener on `document`, registered here before
 * user-event's own, and cleared at the target, after user-event's has run.
 */
let isBlurring = false;

document.addEventListener(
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
  testIdAttribute: 'data-qa',
  asyncUtilTimeout: 15000,
  eventWrapper: (dispatch) => {
    if (isBlurring) return dispatch();

    let result: unknown;

    act(() => {
      result = dispatch();
    });

    return result;
  },
});
