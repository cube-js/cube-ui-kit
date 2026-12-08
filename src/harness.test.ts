/**
 * UI Kit's harness for coding agents (`harness/`, shared through harnesspm).
 * `pnpm check:harness` (`harnesspm check`, in CI) validates the harness. These
 * specs guard what it cannot see: the packages the manifest extends, the Glaze
 * and Tasty rule sections UI Kit patches, which must match the pinned
 * releases, and the `uikit:colors` tool, which builds on Glaze's measuring
 * module.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import * as glazeModule from '@tenphi/glaze';
import * as measureModule from '@tenphi/glaze/harness/measure';

import {
  listTokens,
  measureOn,
  render,
  sourceFrom,
} from '../harness/dev.harnesspm/scripts/colors.mjs';

import { getColorTokens } from './tokens/colors';
import { getCodeTheme, getPalette, getPaletteTokens } from './tokens/palette';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const HARNESS = join(ROOT, 'harness');
const manifest = JSON.parse(readFileSync(join(HARNESS, 'plugin.json'), 'utf8'))
  .extensions['dev.harnesspm'];

// The same reading the tool does on `dist/`, done on `src/`.
const source = () =>
  sourceFrom({ getPalette, getCodeTheme, getPaletteTokens, getColorTokens });

const headingsOf = (text: string) =>
  text.split('\n').filter((line) => line.startsWith('## '));

describe('harness', () => {
  it('extends only packages that a consumer gets with UI Kit', () => {
    // harnesspm resolves `extends` from UI Kit's own dependencies, and skips
    // an optional peer quietly when the project does not install it. Any other
    // missing package would warn in every consumer.
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));

    expect(manifest.extends).toEqual([
      '@tenphi/glaze',
      '@tenphi/tasty',
      '@tenphi/eslint-plugin-tasty',
    ]);

    for (const name of manifest.extends) {
      const optionalPeer =
        pkg.peerDependencies?.[name] !== undefined &&
        pkg.peerDependenciesMeta?.[name]?.optional === true;

      expect(pkg.dependencies?.[name] !== undefined || optionalPeer, name).toBe(
        true,
      );
    }
  });

  it('names files that exist', () => {
    for (const script of Object.values<{ file: string }>(manifest.scripts)) {
      expect(existsSync(join(HARNESS, script.file))).toBe(true);
    }

    for (const file of Object.values<string>(manifest.patch)) {
      expect(existsSync(join(HARNESS, file))).toBe(true);
    }
  });

  it('gives every tool a usage, the line its --help prints', () => {
    // `harnesspm help <tool>` prints the manifest's usage without running the
    // script, so it must say what the script's own --help says.
    const { name } = JSON.parse(
      readFileSync(join(HARNESS, 'plugin.json'), 'utf8'),
    );
    const scripts = Object.entries<{
      file: string;
      description?: string;
      usage?: string;
    }>(manifest.scripts);

    for (const [script, { file, description, usage }] of scripts) {
      if (description === undefined) continue;

      const help = execFileSync(
        process.execPath,
        [join(HARNESS, file), '--help'],
        { encoding: 'utf8' },
      );

      expect(help.split('\n')[0]).toBe(
        `Usage: npx -y @harnesspm/cli run ${name}:${script} ${usage}`,
      );
    }
  });

  it('patches sections that the pinned upstream rules have', () => {
    // harnesspm replaces each `##` section of a patch by heading. A section
    // Glaze or Tasty renames stops applying, so pin the names here.
    const packageOf: Record<string, string> = {
      glaze: '@tenphi/glaze',
      tasty: '@tenphi/tasty',
    };

    expect(Object.keys(manifest.patch).sort()).toEqual([
      'glaze:rules/colors',
      'tasty:rules/usage',
    ]);

    for (const [id, file] of Object.entries<string>(manifest.patch)) {
      const [plugin, unit] = id.split(':');
      const rule = readFileSync(
        join(
          ROOT,
          'node_modules',
          packageOf[plugin],
          'harness/dev.harnesspm',
          `${unit}.md`,
        ),
        'utf8',
      );
      const patch = readFileSync(join(HARNESS, file), 'utf8');

      expect(headingsOf(patch).length, id).toBeGreaterThan(0);

      for (const heading of headingsOf(patch)) {
        expect(headingsOf(rule), id).toContain(heading);
      }
    }
  });
});

describe('uikit:colors', () => {
  it("builds on Glaze's public measuring module", () => {
    const measure = measureModule;

    expect(typeof measure.inspectTheme).toBe('function');
    expect(measure.SCHEMES.map((s: { key: string }) => s.key)).toEqual([
      'light',
      'dark',
      'lightContrast',
      'darkContrast',
    ]);
  });

  it('lists every emitted token once, by its Tasty name', async () => {
    const measure = measureModule;
    const { tokenNames, ...rest } = source();
    const tokens = listTokens(glazeModule, measure, { tokenNames, ...rest });
    const names = tokens
      .filter((t: { aliasOf?: string }) => !t.aliasOf)
      .map((t: { token: string }) => t.token);

    expect(new Set(names).size).toBe(names.length);
    expect(new Set(names)).toEqual(tokenNames);
    // The default theme is unprefixed, the others carry their name, and the
    // code theme adds only its `code-*` colors.
    expect(names).toContain('#surface');
    expect(names).toContain('#danger-accent-text');
    expect(names).toContain('#code-keyword');
  });

  it('shows what an alias resolves to, with its values', async () => {
    const measure = measureModule;
    const byName = new Map<string, { aliasOf?: string; values: object }>(
      listTokens(glazeModule, measure, source()).map(
        (t: { token: string; aliasOf?: string; values: object }) => [
          t.token,
          t,
        ],
      ),
    );
    const soft = byName.get('#surface-text-soft')!.values;

    expect(byName.get('#dark-02')).toMatchObject({
      aliasOf: '#surface-text-soft',
      values: soft,
    });
    // An alias at an opacity shows its token's values; a value Glaze cannot
    // parse, such as `transparent`, shows itself.
    expect(byName.get('#minor')).toMatchObject({
      aliasOf: '#surface-text-soft.65',
      values: soft,
    });
    expect(byName.get('#clear')!.values).toMatchObject({ dark: 'transparent' });
    // A literal color follows the format: `#pink` is `okhsl(5 100% 67%)`.
    expect(byName.get('#pink')!.values).toMatchObject({
      light: expect.stringMatching(/^#[0-9a-f]{6}$/),
    });
    // A context hook shows its default.
    expect(byName.get('#current-fill')).toMatchObject({ aliasOf: '#surface' });
  });

  it('keeps tokens whose name has every part, with or without #', async () => {
    const measure = measureModule;
    const tokens = listTokens(glazeModule, measure, source(), {
      filters: ['#Danger', 'accent-text'],
    });

    expect(tokens.map((t: { token: string }) => t.token)).toEqual([
      '#danger-accent-text',
      '#danger-accent-text-soft',
    ]);
  });

  it("measures each token against its base the way Glaze's solver does", async () => {
    const measure = measureModule;
    const [text] = listTokens(glazeModule, measure, source(), {
      filters: ['danger-accent-text'],
    });

    // The base is named as a token of the same theme.
    expect(text.contrast).toMatchObject({
      base: '#danger-accent-selected-fill',
      metric: 'wcag',
    });
    expect(text.contrast.schemes.light).toMatchObject({
      target: 6,
      pass: true,
    });
    expect(text.contrast.schemes.darkContrast).toMatchObject({
      target: 11,
      pass: true,
    });
  });

  describe('--on', () => {
    const byName = async (...names: string[]) => {
      const tokens = listTokens(glazeModule, measureModule, source());

      return names.map((name) => tokens.find((t) => t.token === name)!);
    };

    it("holds a token to its own floor on another surface, measured with Glaze's measurePair", async () => {
      const measure = measureModule;
      const [text, surface] = await byName('#danger-accent-text', '#surface');
      const [{ on }] = measureOn(glazeModule, measure, [text], surface);

      expect(on).toMatchObject({ surface: '#surface', metric: 'wcag' });

      for (const { key } of measure.SCHEMES) {
        const pair = measure.measurePair(
          glazeModule,
          text.values[key],
          surface.values[key],
        );

        expect(on.schemes[key]).toMatchObject({
          value: pair.wcag,
          target: text.contrast.schemes[key].target,
          pass: pair.wcag >= text.contrast.schemes[key].target,
        });
      }
    });

    it('gives a token without a floor its WCAG ratio and the best level it reaches', async () => {
      const measure = measureModule;
      const [border, surface] = await byName('#border', '#surface');
      const [{ on }] = measureOn(glazeModule, measure, [border], surface);

      expect(on.schemes.light.target).toBeUndefined();
      expect(on.schemes.light.level).toBe(
        on.schemes.light.value >= 3 ? expect.any(String) : '—',
      );
    });

    it('does not measure a translucent alias', async () => {
      const measure = measureModule;
      const [minor, surface] = await byName('#minor', '#surface');
      const [{ on }] = measureOn(glazeModule, measure, [minor], surface);

      expect(minor.aliasOf).toMatch(/\.\d+$/);
      expect(on.schemes.light).toEqual({ translucent: true });
    });

    it('prints an "on" row, except on the base the row above already measures', async () => {
      const measure = measureModule;
      const [text, surface, base] = await byName(
        '#danger-accent-text',
        '#surface',
        '#danger-accent-selected-fill',
      );
      const onSurface = render(
        measureOn(glazeModule, measure, [text], surface),
        measure.SCHEMES,
        1,
      );
      const onBase = render(
        measureOn(glazeModule, measure, [text], base),
        measure.SCHEMES,
        1,
      );

      expect(onSurface).toMatch(/\n {2}on #surface +WCAG ≥ 6\/11 +✓/);
      expect(onBase).not.toMatch(/\bon #/);
    });
  });
});
