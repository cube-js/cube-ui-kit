import '@testing-library/jest-dom/vitest';
import './tasty-vitest';
import './event-wrapper';

import { configure } from '@testing-library/react';

import { getI18n } from '../i18n';

import { teardown } from './teardown';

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
 * - **No console filters.** `console-guard.ts` runs first, as in jsdom, so
 *   any warning or error a test prints fails it.
 */
beforeEach(() => {
  const i18n = getI18n();

  if (i18n.language !== 'en-US') {
    i18n.changeLanguage('en-US');
  }
});

// Below the 15 s a browser test may take, so a wait that fails says what it
// waited for. At 15 s too, the test's own timeout came first and named nothing.
configure({ testIdAttribute: 'data-qa', asyncUtilTimeout: 10000 });

/**
 * The act environment is off outside `act()`.
 *
 * Testing Library turns `IS_REACT_ACT_ENVIRONMENT` on for every file in its
 * own `beforeAll`; this one, registered after it, turns it off again. React
 * reads the flag only to decide whether to warn, not to schedule work. Here,
 * React's work runs on the browser's real input, frames, observers and timers
 * rather than inside `act()`, so with the flag on every await other than a
 * Testing Library helper printed "not wrapped in act(...)" (CUB-5445).
 *
 * `act()` from `src/test` (`act.ts`) and the event wrapper
 * (`event-wrapper.ts`) turn it on for their own scope, so misusing `act()`
 * still warns and fails the test: a Testing Library helper awaited inside
 * `act()`, or React's own `act` imported from `react`, which leaves the flag
 * off.
 */
beforeAll(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = false;
});

// A test that ends with a dialog open takes the dialog down with its tree,
// which is not the conditional unmount DialogTrigger warns about (see
// `teardown.ts`). Registered after Testing Library's own cleanup hook (its
// import above), so it runs first and leaves that one nothing to unmount.
afterEach(teardown);
