import { readFileSync } from 'node:fs';

import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import { BaseSequencer } from 'vitest/node';

import { reactCompilerPlugin } from './scripts/compiler/transform.mjs';

import type { BrowserContext } from 'playwright';
import type { BrowserCommand, TestSpecification } from 'vitest/node';

const TOUCH_EMULATION = /\buseTouchEmulation\(/;

/**
 * Runs the specs that turn on touch emulation (`useTouchEmulation()` from
 * `src/test/touch.ts`) after every other spec.
 *
 * Chromium keeps `hover: none` on a page after touch emulation is turned off,
 * until the page reloads, and Vitest runs file after file on the same page. So
 * a spec that ran on that page later would see a touch screen. Each page takes
 * the next file from one queue, so with these last, a page that has run one
 * takes only touch specs after it.
 */
class TouchSpecsLast extends BaseSequencer {
  async sort(files: TestSpecification[]) {
    const sorted = await super.sort(files);
    const touch = sorted.filter((spec) =>
      TOUCH_EMULATION.test(readFileSync(spec.moduleId, 'utf-8')),
    );

    return [...sorted.filter((spec) => !touch.includes(spec)), ...touch];
  }
}

const pkg = JSON.parse(readFileSync('./package.json', 'utf-8'));
const tastyPkg = JSON.parse(
  readFileSync('./node_modules/@tenphi/tasty/package.json', 'utf-8'),
);
const menuLinkRequests: { url: string; method?: string; referrer?: string }[] =
  [];
const openedTabCounts = new WeakMap<BrowserContext, number>();

/**
 * How many tabs the page's links have opened since a spec first asked: a spec
 * reads it before and after a gesture. Each read closes the tabs opened so far.
 */
const openedTabs: BrowserCommand<[]> = async ({ context, page }) => {
  if (!openedTabCounts.has(context)) {
    openedTabCounts.set(context, 0);
    context.on('page', () => {
      openedTabCounts.set(context, (openedTabCounts.get(context) ?? 0) + 1);
    });
  }
  for (const tab of context.pages()) if (tab !== page) await tab.close();

  return openedTabCounts.get(context);
};

/**
 * The browser project, run separately from the jsdom suite.
 *
 * A second project rather than a migration: the ~1400 jsdom tests cover logic,
 * ARIA and wiring, none of which needs a browser, and they run an order of
 * magnitude faster without one. This project takes only what jsdom cannot see —
 * real layout, real pointer and keyboard input, and real observers.
 *
 * Files opt in by name (`*.browser.test.tsx`), so the two suites cannot pick up
 * each other's specs. Every spec runs in Chromium; one named
 * `*.webkit.browser.test.tsx` runs in WebKit too, for behavior that differs
 * there, such as which events a link reads its modifier keys from.
 */
export default defineConfig({
  resolve: { dedupe: ['react', 'react-dom'] },
  // Compiler injects this import after Vite's dependency scan. Prebundle it
  // up front so discovering it cannot reload a running browser test.
  optimizeDeps: { include: ['react/compiler-runtime'] },
  plugins: [
    // The release compiler transform, as the package ships and as CI runs
    // this suite. `UIKIT_REACT_COMPILER=off` runs it uncompiled, to compare.
    ...(process.env.UIKIT_REACT_COMPILER === 'off'
      ? []
      : [reactCompilerPlugin()]),
    {
      name: 'menu-native-link-destinations',
      configureServer(server) {
        server.middlewares.use((request, response, next) => {
          if (!request.url?.startsWith('/__menu-link-test/')) return next();
          if (request.url === '/__menu-link-test/requests') {
            response.setHeader('content-type', 'application/json');
            response.end(JSON.stringify(menuLinkRequests));
            return;
          }
          menuLinkRequests.push({
            url: request.url,
            method: request.method,
            referrer: request.headers.referer,
          });
          // A tab opened at `new-tab/` gets a page: Chromium drops a tab
          // whose load answers 204, so `openedTabs` would never see it.
          if (
            request.url.startsWith('/__menu-link-test/new-tab/') &&
            request.headers['sec-fetch-dest'] === 'document'
          ) {
            response.setHeader('content-type', 'text/html');
            response.end();
            return;
          }
          // Native navigation to 204 preserves the test iframe and its client.
          response.writeHead(204).end();
        });
      },
    },
  ],
  define: {
    __UIKIT_VERSION__: JSON.stringify(pkg.version),
    __TASTY_VERSION__: JSON.stringify(tastyPkg.version),
  },
  oxc: {
    jsx: { runtime: 'automatic' },
  },
  test: {
    globals: true,
    include: ['src/**/*.browser.test.{ts,tsx}'],
    setupFiles: ['./src/test/console-guard.ts', './src/test/setup.browser.ts'],
    sequence: { sequencer: TouchSpecsLast },
    browser: {
      enabled: true,
      // Vitest 4 takes a provider factory rather than a name.
      provider: playwright(),
      // Headless so it behaves identically in CI and locally; pass
      // `--browser.headless=false` to watch a failure happen.
      headless: true,
      instances: [
        { browser: 'chromium' },
        { browser: 'webkit', include: ['src/**/*.webkit.browser.test.tsx'] },
      ],
      commands: { openedTabs },
    },
  },
});
