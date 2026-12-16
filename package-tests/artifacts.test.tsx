import { execFileSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';

import { checkReactPackage } from '../scripts/compiler/check-package.mjs';

const packageRoot = resolve('.cache/compiler-package/package');

it('ships React 19 peers and the intended native compiler output in the npm tarball', () => {
  const uncompiled = process.env.UIKIT_TEST_UNCOMPILED === '1';
  checkReactPackage(packageRoot, {
    compiled: !uncompiled,
    dist: uncompiled
      ? resolve('dist-uncompiled')
      : resolve(packageRoot, 'dist'),
  });
});

/** Runs the packed `uikit:colors` and returns its JSON. */
const tokens = (...args: string[]) =>
  JSON.parse(
    execFileSync(
      process.execPath,
      [
        join(packageRoot, 'harness/dev.harnesspm/scripts/colors.mjs'),
        ...args,
        '--json',
      ],
      { encoding: 'utf8' },
    ),
  );

it('ships the harness: uikit:colors runs from the tarball', () => {
  expect(
    tokens('danger-accent-text').map((t: { token: string }) => t.token),
  ).toContain('#danger-accent-text');
  // The bundle the tool loads carries the aliases too.
  expect(tokens('dark-02')[0]).toMatchObject({
    token: '#dark-02',
    aliasOf: '#surface-text-soft',
  });
  // --on measures a token on another surface, held to its own floor.
  expect(tokens('danger-accent-text', '--on', 'surface')[0].on).toMatchObject({
    surface: '#surface',
    metric: 'wcag',
    schemes: { light: { target: 6, pass: true } },
  });
});

it('uikit:colors runs without an install, as from a package that harnesspm fetched', () => {
  // `harnesspm fetch` downloads harness packages without their dependencies,
  // so the tool and the one file it loads import nothing outside the package.
  const dir = mkdtempSync(join(tmpdir(), 'uikit-fetched-'));

  try {
    for (const part of ['harness', 'dist/harness']) {
      cpSync(join(packageRoot, part), join(dir, part), { recursive: true });
    }

    const found = JSON.parse(
      execFileSync(
        process.execPath,
        [
          join(dir, 'harness/dev.harnesspm/scripts/colors.mjs'),
          'danger-accent-text',
          '--json',
        ],
        { cwd: dir, encoding: 'utf8' },
      ),
    );

    expect(found.map((t: { token: string }) => t.token)).toContain(
      '#danger-accent-text',
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('ships the docs as plain Markdown in docs/, which llms.txt indexes for the harness', () => {
  const manifest = JSON.parse(
    readFileSync(join(packageRoot, 'harness/plugin.json'), 'utf8'),
  );
  const docs = resolve(
    packageRoot,
    'harness',
    manifest.extensions['dev.harnesspm'].docs,
  );
  const pages = readdirSync(docs, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(docs, join(entry.parentPath, entry.name)))
    .filter((page) => page !== 'llms.txt');
  const index = readFileSync(join(docs, 'llms.txt'), 'utf8');
  const linked = [...index.matchAll(/^- \[.*?\]\(([^)]+)\)/gm)].map(
    ([, link]) => link,
  );

  expect(docs).toBe(join(packageRoot, 'docs'));
  expect(pages.length).toBeGreaterThan(100);
  expect(pages).toEqual(
    expect.arrayContaining([
      'Usage.md',
      'components/Button.md',
      'components/FormGuide.md',
      'components/form-migration.md',
    ]),
  );
  // harnesspm uses llms.txt as the index: it lists every page, once.
  expect(linked.sort()).toEqual(pages.sort());
  // Nothing contributor-only ships: no docs/rules, and no Storybook sources.
  expect(existsSync(join(packageRoot, 'src'))).toBe(false);
});

it('passes harnesspm check as packed: every docs link leads to a shipped file', () => {
  // `prepack` runs the same check in the repository. This one reads exactly
  // what ships.
  const output = execFileSync(
    resolve('node_modules/.bin/harnesspm'),
    ['check', packageRoot],
    { encoding: 'utf8' },
  );

  expect(output).toContain('harness is valid');
});

/** Runs the `tasty` command that Tasty's harness tools run, and returns its JSON. */
const tastyCommand = (...args: string[]) =>
  JSON.parse(
    execFileSync(
      process.execPath,
      [resolve('node_modules/@tenphi/tasty/bin/tasty.mjs'), ...args, '--json'],
      { encoding: 'utf8' },
    ),
  );

/** The tarball's file that the Tasty patch names in `--setup`. */
function patchSetup() {
  const patch = readFileSync(
    join(packageRoot, 'harness/dev.harnesspm/patches/tasty-usage.patch.md'),
    'utf8',
  );
  const setup = patch.match(/--setup @cube-dev\/ui-kit\/(\S+?)`/)?.[1];

  expect(setup).toBeDefined();

  return join(packageRoot, setup!);
}

it("ships the setup the Tasty patch names: tasty:styles loads UI Kit's config from the tarball", () => {
  const result = tastyCommand(
    'styles',
    '{"padding":"2x","fill":"#surface"}',
    '--setup',
    patchSetup(),
  );

  expect(result.config.units.x).toBe('var(--gap)');
  expect(result.css).toContain('padding: calc(2 * var(--gap))');
  expect(result.warnings).toEqual([]);
});

it("tasty:config lists UI Kit's states and recipes, and none of its tokens or presets, as the Tasty patch says", () => {
  const result = tastyCommand('config', '--setup', patchSetup());

  expect(result.states).toEqual(
    expect.arrayContaining(['@dark', '@hc', '@reduced-motion']),
  );
  expect(result.recipes).toEqual(expect.arrayContaining(['reset', 'button']));
  // `<Root>` sets them, not `configure()`. When this fails, the patch's
  // "lists only its states and recipes" is stale: change the two together.
  expect(result.colorTokens).toEqual([]);
  expect(result.valueTokens).toEqual([]);
  expect(result.presets).toEqual([]);
});
