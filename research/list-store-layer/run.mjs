/**
 * Builds `scenes.tsx` against each built variant of the library, drives it in
 * headless Chromium and prints what one key press costs.
 *
 *   node research/list-store-layer/run.mjs --variants main,store --scenes listbox:200,listbox:200:sections
 *
 * A variant is a folder in `.cache/list-bench/lib`, built with
 * `pnpm exec tsdown --no-dts --out-dir .cache/list-bench/lib/<name>`.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { chromium } from 'playwright';
import { build } from 'vite';

const { values: args } = parseArgs({
  options: {
    variants: { type: 'string', default: 'main' },
    scenes: { type: 'string', default: 'listbox:200' },
    runs: { type: 'string', default: '5' },
    throttle: { type: 'string', default: '1' },
    key: { type: 'string', default: 'ArrowDown' },
    // `turn`: ten presses down, ten back. `down`: twenty down, which scrolls.
    path: { type: 'string', default: 'turn' },
    // Any stable single key, such as `Space`, pressed twenty times in place.
    press: { type: 'string' },
    'skip-build': { type: 'boolean', default: false },
    json: { type: 'string' },
  },
});

const here = import.meta.dirname;
const root = resolve(here, '../..');
const cache = join(root, '.cache/list-bench');
const PRESSES = 20;

/** Counts the renders of the functions that render one item, or one list. */
const COUNTED =
  /function (ListBox|Option|MenuItem|TreeNodeInner|TabButton|TagRow|TableRow)\((.*)\) \{\n/g;

const countRenders = {
  name: 'count-renders',
  transform(code, id) {
    if (!id.includes('/list-bench/lib/')) return;

    return code.replace(
      COUNTED,
      (match, name) =>
        `${match}(globalThis.__renders ??= {}).${name} = (globalThis.__renders.${name} ?? 0) + 1;\n`,
    );
  },
};

const variants = args.variants.split(',');

if (!args['skip-build']) {
  await Promise.all(
    variants.map((variant) =>
      build({
        root: here,
        base: './',
        configFile: false,
        logLevel: 'error',
        plugins: [countRenders],
        resolve: {
          alias: { '@lib': join(cache, 'lib', variant, 'index.js') },
        },
        oxc: { jsx: { runtime: 'automatic' } },
        define: { 'process.env.NODE_ENV': '"production"' },
        build: { outDir: join(cache, 'site', variant), emptyOutDir: true },
      }),
    ),
  );
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript' };
const server = createServer((request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');

  try {
    const body = readFileSync(join(cache, 'site', pathname));
    response.setHeader(
      'content-type',
      TYPES[extname(pathname)] ?? 'application/octet-stream',
    );
    response.end(body);
  } catch {
    response.statusCode = 404;
    response.end();
  }
});

await new Promise((done) => server.listen(0, done));

const { port } = server.address();
const browser = await chromium.launch();
const median = (list) => list.toSorted((a, b) => a - b)[list.length >> 1];
const METRICS = {
  script: 'ScriptDuration',
  layout: 'LayoutDuration',
  style: 'RecalcStyleDuration',
  task: 'TaskDuration',
};

/** Puts focus where the arrow keys work, as a user would with the keyboard. */
async function enter(page, name) {
  await page.locator('#before').focus();
  await page.keyboard.press('Tab');

  if (name === 'select') {
    await page.keyboard.press('Enter');
    await page.getByRole('option').first().waitFor();
  }
  if (name === 'multiple') await page.keyboard.press('Tab');
  if (name === 'taginput') {
    // From the input, the tags are one step back.
    await page.keyboard.press('ArrowLeft');
  }
}

async function measure(variant, scene) {
  const [name, n, ...flags] = scene.split(':');
  const context = await browser.newContext({
    viewport: { width: 900, height: 700 },
  });
  const page = await context.newPage();
  const errors = [];

  page.on('pageerror', (error) => errors.push(error.message));

  const search = new URLSearchParams({ scene: name, n });

  if (flags.includes('sections')) search.set('sections', '1');

  await page.goto(`http://localhost:${port}/${variant}/index.html?${search}`);
  await page.locator('#before').waitFor();
  await enter(page, name);

  const forward = ['tabs', 'taginput'].includes(name)
    ? name === 'tabs'
      ? 'ArrowRight'
      : 'ArrowLeft'
    : 'ArrowDown';
  const back = {
    ArrowDown: 'ArrowUp',
    ArrowRight: 'ArrowLeft',
    ArrowLeft: 'ArrowRight',
  }[forward];
  const pause = 60 * Math.max(1, Number(args.throttle) / 2);

  for (let i = 0; i < 3; i++) {
    await page.keyboard.press(forward);
    await page.waitForTimeout(pause);
  }

  const cdp = await context.newCDPSession(page);

  await cdp.send('Performance.enable');
  await cdp.send('Emulation.setCPUThrottlingRate', {
    rate: Number(args.throttle),
  });
  await page.evaluate(() => {
    globalThis.__renders = {};
  });
  await page.waitForTimeout(100);

  const read = async () =>
    Object.fromEntries(
      (await cdp.send('Performance.getMetrics')).metrics.map((metric) => [
        metric.name,
        metric.value,
      ]),
    );
  const before = await read();

  for (let i = 0; i < PRESSES; i++) {
    const key =
      args.press ?? (args.path === 'down' || i < PRESSES / 2 ? forward : back);

    await page.keyboard.press(key);
    await page.waitForTimeout(pause);
  }

  const after = await read();
  const { renders, rows, active } = await page.evaluate(() => ({
    renders: globalThis.__renders,
    rows: document.querySelectorAll(
      '[role=option],[role=menuitem],[role=tab],[role=row]',
    ).length,
    active:
      document.activeElement?.getAttribute('aria-activedescendant') ??
      document.activeElement?.getAttribute('data-key') ??
      document.activeElement?.tagName,
  }));

  await context.close();

  return {
    ...Object.fromEntries(
      Object.entries(METRICS).map(([key, metric]) => [
        key,
        ((after[metric] - before[metric]) * 1000) / PRESSES,
      ]),
    ),
    renders: Object.fromEntries(
      Object.entries(renders).map(([key, value]) => [key, value / PRESSES]),
    ),
    rows,
    active,
    errors,
  };
}

const results = [];

for (const scene of args.scenes.split(',')) {
  const samples = Object.fromEntries(variants.map((variant) => [variant, []]));

  // Variants take turns, so a slower minute of the machine hits them all.
  for (let run = 0; run < Number(args.runs); run++) {
    for (const variant of variants) {
      samples[variant].push(await measure(variant, scene));
    }
  }

  for (const variant of variants) {
    const list = samples[variant];
    const last = list.at(-1);
    const row = {
      scene,
      variant,
      renders: JSON.stringify(last.renders).replaceAll('"', ''),
      rows: last.rows,
      ...Object.fromEntries(
        Object.keys(METRICS).map((key) => [
          key,
          Number(median(list.map((sample) => sample[key])).toFixed(1)),
        ]),
      ),
      active: last.active,
    };

    results.push(row);
    console.log(Object.values(row).join(' | '));
    if (last.errors.length) console.log('  errors:', last.errors);
  }
}

if (args.json) {
  mkdirSync(join(cache, 'results'), { recursive: true });
  writeFileSync(
    join(cache, 'results', `${args.json}.json`),
    JSON.stringify({ args, results }, null, 2),
  );
}

await browser.close();
server.close();
