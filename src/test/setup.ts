import '@testing-library/jest-dom/vitest';
import './tasty-vitest';

import { configure } from '@testing-library/react';

import { getI18n } from '../i18n';

import { isTeardownWarning, teardown } from './teardown';

// The UI Kit's shared i18next instance is initialized synchronously at import
// (all locale bundles are bundled), so components resolve translated defaults
// without an `<I18nextProvider>`. Reset the active language to `en-US` before
// each test so a spec that exercises `changeLanguage` can't leak its locale
// into the tests after it, which share the file's module graph.
beforeEach(() => {
  const i18n = getI18n();
  if (i18n.language !== 'en-US') {
    i18n.changeLanguage('en-US');
  }
});

// Mock ResizeObserver for test environment
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

configure({ testIdAttribute: 'data-qa', asyncUtilTimeout: 15000 });

// Configure the React testing environment to support act()
// This tells React that we're in a testing environment and should use act() for updates
global.IS_REACT_ACT_ENVIRONMENT = true;

// Mock @tanstack/react-virtual for test environment
vi.mock('@tanstack/react-virtual', () => ({
  useVirtualizer: vi
    .fn()
    .mockImplementation(({ count = 0, getItemKey }: any) => ({
      getVirtualItems: () =>
        Array.from({ length: count }, (_, index) => ({
          index,
          key: typeof getItemKey === 'function' ? getItemKey(index) : index,
          start: index * 40,
          size: 40,
          // A real virtual item always has one. Without it, a table's bottom
          // spacer (`getTotalSize() - last.end`) renders with `height: NaN`.
          end: (index + 1) * 40,
        })),
      getTotalSize: () => count * 40,

      scrollToIndex: vi.fn(),

      measure: vi.fn(),

      measureElement: vi.fn(),
    })),
}));

/*
 * What the suite drops from the console. `console-guard.ts` fails a test on
 * anything else a test prints, so each filter here is narrow and says why.
 */

// The act() family stays hidden until CUB-5445 audits it: about 3,100
// messages a run, nine in ten of them "not configured to support act(...)".
const ACT_WARNINGS = [
  'not configured to support act(',
  'was not wrapped in act(',
  'suspended inside an `act` scope',
];

const originalError = console.error;

console.error = (...args: unknown[]) => {
  const [message] = args;

  if (
    typeof message === 'string' &&
    ACT_WARNINGS.some((warning) => message.includes(warning))
  ) {
    return;
  }

  return originalError.call(console, ...args);
};

// A test that ends with a dialog open takes the dialog down with its tree,
// which is not the conditional unmount DialogTrigger warns about (see
// `teardown.ts`). Registered after Testing Library's own cleanup hook (its
// import above), so it runs first and leaves that one nothing to unmount.
afterEach(teardown);

const originalWarn = console.warn;

console.warn = (...args: unknown[]) => {
  const [message, rule] = args;

  if (typeof message !== 'string') {
    return originalWarn.call(console, ...args);
  }

  if (isTeardownWarning(message)) return;

  // jsdom's CSS parser rejects `@container` style queries, which tasty emits.
  if (
    message.startsWith('[Tasty] Browser rejected CSS rule:') &&
    typeof rule === 'string' &&
    rule.includes('@container')
  ) {
    return;
  }

  return originalWarn.call(console, ...args);
};

// jsdom reports what it cannot do ("Not implemented: …") on its virtual
// console, which writes straight to the terminal, past the test's console and
// its guard. Its errors go through the test's `console.error` instead, except
// one: jsdom implements no pseudo-elements, so `getComputedStyle(element,
// '::before')` returns the element's own style and reports it, and Testing
// Library asks for `::before` and `::after` on every query by accessible name.
// Vitest exposes the JSDOM instance as the `jsdom` global; specs that run in
// Node (`@vitest-environment node`) have none.
type JsdomError = Error & { type?: string; cause?: unknown };
type JsdomErrorListener = (error: JsdomError) => void;

const virtualConsole = (
  globalThis as {
    jsdom?: {
      virtualConsole: {
        removeAllListeners(event: 'jsdomError'): void;
        on(event: 'jsdomError', listener: JsdomErrorListener): void;
      };
    };
  }
).jsdom?.virtualConsole;

if (virtualConsole) {
  virtualConsole.removeAllListeners('jsdomError');
  virtualConsole.on('jsdomError', (error) => {
    if (
      error.message.endsWith('getComputedStyle() method: with pseudo-elements')
    ) {
      return;
    }

    console.error(
      error.type === 'unhandled-exception' && error.cause instanceof Error
        ? error.cause.stack
        : error.message,
    );
  });
}
