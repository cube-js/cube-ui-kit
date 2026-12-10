import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { mergeConfig } from 'vite';
import { defineConfig } from 'vitest/config';

import browserConfig from './vitest.browser.config.ts';

/**
 * The probe's browser project, run by `pnpm probe:browser`.
 *
 * It shares everything with the `*.browser.test.tsx` project — same Chromium,
 * same `src/test/setup.browser.ts`, same deliberate absence of the jsdom stubs —
 * and swaps in the harness as the only file.
 *
 * `mergeConfig` CONCATENATES arrays, so the base project's own `include` cannot
 * be overridden by merging: it would survive alongside ours and every browser
 * spec in the repo would run on each probe. It has to be dropped from the base
 * first, on a copy so the imported config object is left intact.
 */
const base = { ...browserConfig, test: { ...browserConfig.test } };

delete base.test.include;

// The suite's setup files without its console guard: a probe shows what a
// snippet warns about, and failing the run on it would hide the answer.
base.test.setupFiles = [base.test.setupFiles ?? []]
  .flat()
  .filter((file) => !file.endsWith('console-guard.ts'));

// Uncompiled, as the jsdom tier is. The suite runs the release compiler
// transform, which would cost every probe a Babel pass over the library and
// fail it on a compiler-baseline diagnostic mid-edit; a probe asks what
// renders, and `pnpm test:browser` covers compiled behaviour.
base.plugins = base.plugins?.filter(
  (plugin) =>
    !(plugin && 'name' in plugin && plugin.name === 'uikit-react-compiler'),
);

export default defineConfig(
  mergeConfig(base, {
    // The harness runs inside Chromium, so `process.env.PROBE_INPUT` — how the
    // jsdom tier receives its input — does not exist. Bake the input in at
    // config time instead; the config is re-evaluated on every invocation, so it
    // is always this run's.
    define: {
      __PROBE_INPUT__: JSON.stringify(
        readFileSync(process.env.PROBE_INPUT ?? '', 'utf-8'),
      ),
    },
    // The harness imports the snippet at run time, so Vite's dependency scan
    // never sees what the snippet reaches through `@cube-dev/ui-kit`. Without
    // the library as an entry, a cold cache found those dependencies mid-run:
    // Vite optimized them again and reloaded the page, and the first run
    // failed, with a module that would not load or a second copy of React.
    optimizeDeps: { entries: ['src/index.ts', 'src/probe/index.ts'] },
    resolve: {
      alias: {
        // `/probe` first — see the note in `vitest.probe.config.ts`.
        '@cube-dev/ui-kit/probe': resolve(import.meta.dirname, 'src/probe'),
        '@cube-dev/ui-kit': resolve(import.meta.dirname, 'src/index.ts'),
      },
    },
    test: {
      include: ['src/test/probe/harness.browser.probe.tsx'],
      // Room for a `play` that waits — see `vitest.probe.config.ts`.
      testTimeout: 60_000,
      browser: {
        // `commands.writeFile` is gated on `allowWrite`, which silently flips to
        // false when `api.host` is set to anything but localhost. Left unset on
        // purpose.
        screenshotFailures: false,
      },
    },
  }),
);
