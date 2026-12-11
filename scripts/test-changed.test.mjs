// @vitest-environment node
import { parseArgs, vitestArgs } from './test-changed.mjs';

it('passes the compiled job’s options to Vitest unchanged', () => {
  expect(
    parseArgs(
      [
        '--base',
        'HEAD^1',
        '--',
        '--config',
        'vitest.compiled.config.ts',
        '--maxWorkers=2',
        '--shard=1/3',
      ],
      {},
    ),
  ).toEqual({
    base: 'HEAD^1',
    options: [
      '--config',
      'vitest.compiled.config.ts',
      '--maxWorkers=2',
      '--shard=1/3',
    ],
  });
});

it('compares with the PR’s base branch when CI names one', () => {
  expect(parseArgs([], { GITHUB_BASE_REF: 'main' })).toEqual({
    base: 'origin/main',
    options: [],
  });
});

it('skips changes that the source suite does not read', () => {
  expect(vitestArgs(['docs/rules/ci.md'])).toEqual([]);
});

it.each(['scripts/a11y-diagnostics.mjs', 'src/removed-module.ts'])(
  'runs the full suite for %s',
  (path) => {
    expect(vitestArgs([path])).toEqual(['run']);
  },
);

it('traces a CI script to its specs instead of running the full suite', () => {
  expect(
    vitestArgs([
      'scripts/ci/check-required-jobs.cjs',
      'scripts/ci/plan-jobs.mjs',
    ]),
  ).toEqual([
    'related',
    '--run',
    'scripts/ci/check-required-jobs.cjs',
    'scripts/ci/plan-jobs.mjs',
    'scripts/ci/plan-jobs.test.mjs',
  ]);
});

it('includes the specs that read source directly for a package subpath change', () => {
  expect(vitestArgs(['src/probe/index.ts'])).toEqual([
    'related',
    '--run',
    'src/probe/index.ts',
    'src/public-api.test.ts',
    'src/tokens/tasty-config.test.ts',
    'scripts/ci/plan-jobs.test.mjs',
  ]);
});

it('selects the public API spec when its file snapshot changes', () => {
  expect(vitestArgs(['src/__snapshots__/public-api.md'])).toEqual([
    'related',
    '--run',
    'src/__snapshots__/public-api.md',
    'src/public-api.test.ts',
  ]);
});
