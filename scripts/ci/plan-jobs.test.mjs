// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  inputHash,
  isVersionBump,
  JOBS,
  kindOf,
  markerKey,
  plan,
  VERSION_BUMP,
} from './plan-jobs.mjs';

const SCRIPT = fileURLToPath(new URL('./plan-jobs.mjs', import.meta.url));
const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const jobs = Object.keys(JOBS);
const running = (decisions) =>
  Object.keys(decisions).filter((job) => decisions[job].run);

describe('kindOf', () => {
  it.each([
    ['.changeset/brave-owls.md', 'repo-notes'],
    ['.claude/skills/ui-review/SKILL.md', 'repo-notes'],
    ['docs/rules/coding.md', 'repo-notes'],
    ['harnesspm.json', 'repo-notes'],
    ['harnesspm.lock.json', 'repo-notes'],
    ['harnesspm/patches/glaze-colors.patch.md', 'repo-notes'],
    ['src/components/Form/modern-form-guide.md', 'docs-guide'],
    ['README.md', 'package-readme'],
    ['AGENTS.md', 'notes'],
    ['CLAUDE.md', 'notes'],
    ['src/components/TableBase/CLAUDE.md', 'notes'],
    ['harness/plugin.json', 'harness'],
    ['harness/dev.harnesspm/patches/glaze-colors.patch.md', 'harness'],
    ['src/components/Form/modern/README.md', 'notes'],
    ['src/components/Form/form-types.test-d.tsx', 'type-fixture'],
    ['src/components/Dialog/Dialog.browser.test.tsx', 'browser-spec'],
    ['src/components/Dialog/DialogTrigger.test.tsx', 'spec'],
    ['src/components/Form/modern/dialog.test.tsx', 'form-spec'],
    [
      'src/components/Form/modern/__snapshots__/root.test.tsx.snap',
      'form-spec',
    ],
    ['src/components/Form/modern/store.test.ts', 'spec'],
    ['src/components/Form/modern/dialog.browser.test.tsx', 'browser-spec'],
    ['src/components/Form/modern/react.test-d.tsx', 'type-fixture'],
    ['src/tokens/tasty-config.test.ts', 'spec'],
    ['src/components/Foo/__snapshots__/Foo.test.tsx.snap', 'spec'],
    ['src/__snapshots__/public-api.md', 'spec'],
    ['src/test/setup.ts', 'full'],
    ['src/components/Form/modern/field.fixture.tsx', 'fixture'],
    ['src/components/Button/Button.docs.mdx', 'docs-page'],
    ['src/stories/Usage.docs.mdx', 'docs-page'],
    ['src/components/Button/Button.stories.tsx', 'story'],
    ['src/stories/chromatic.ts', 'story'],
    ['.size-limit.cjs', 'size-config'],
    ['scripts/bundle-deps-baseline.json', 'size-baseline'],
    ['scripts/a11y-baseline.json', 'a11y-baseline'],
    ['src/components/Button/Button.tsx', 'full'],
    ['src/probe/index.ts', 'full'],
    ['scripts/compiler/baseline.json', 'full'],
    ['scripts/ci/plan-jobs.mjs', 'ci-script'],
    ['scripts/ci/plan-jobs.test.mjs', 'ci-script'],
    ['scripts/ci/check-required-jobs.cjs', 'ci-script'],
    ['scripts/ci/check-required-jobs.test.mjs', 'ci-script'],
    ['scripts/test-changed.mjs', 'ci-script'],
    ['scripts/test-changed.test.mjs', 'ci-script'],
    ['scripts/test-once.mjs', 'full'],
    ['scripts/ci/set-message.cjs', 'full'],
    ['.github/workflows/publish.yml', 'canary-workflow'],
    ['.github/workflows/chromatic.yml', 'unplanned-workflow'],
    ['.github/workflows/codeql-analysis.yml', 'unplanned-workflow'],
    ['.github/workflows/warm-chromium-cache.yml', 'unplanned-workflow'],
    ['.github/workflows/size-limit.yml', 'size-config'],
    ['.github/actions/install-chromium/action.yml', 'chromium-action'],
    ['.github/PUBLISHING.md', 'notes'],
    ['.github/workflows/pull-request.yml', 'full'],
    ['.storybook/preview.jsx', 'full'],
    ['package.json', 'full'],
    [VERSION_BUMP, 'version-bump'],
    ['pnpm-lock.yaml', 'full'],
    ['some/unforeseen/path.txt', 'full'],
  ])('%s is %s', (path, kind) => {
    expect(kindOf(path).kind).toBe(kind);
  });
});

describe('plan by the PR’s files', () => {
  const runs = (files) => running(plan({ jobs, files }));

  it('runs nothing for repository notes and changesets', () => {
    expect(runs(['.changeset/a.md', 'AGENTS.md', 'docs/rules/ci.md'])).toEqual(
      [],
    );
  });

  it('runs only the jsdom suites for a spec', () => {
    expect(runs(['src/components/Dialog/DialogTrigger.test.tsx'])).toEqual([
      'tests',
      'compiled-tests',
    ]);
  });

  it('adds the Form & package checks for a modern Form spec', () => {
    expect(runs(['src/components/Form/modern/dialog.test.tsx'])).toEqual([
      'tests',
      'compiled-tests',
      'form-react',
    ]);
  });

  it('runs the size check and the jsdom suites for the size baseline', () => {
    expect(runs(['scripts/bundle-deps-baseline.json'])).toEqual([
      'tests',
      'compiled-tests',
      'size',
    ]);
  });

  it('runs the Form & package checks for the harness the package ships', () => {
    expect(runs(['harness/plugin.json'])).toEqual([
      'tests',
      'compiled-tests',
      'form-react',
      'canary',
    ]);
  });

  it('runs only the browser suite for a browser spec', () => {
    expect(runs(['src/components/Board/Board.browser.test.tsx'])).toEqual([
      'browser-tests',
    ]);
  });

  it('runs Storybook checks and the canary for a story', () => {
    expect(runs(['src/components/Form/Form.stories.tsx'])).toEqual([
      'a11y',
      'chromatic',
      'canary',
    ]);
  });

  it('keeps Chromatic for a docs page, for its preview', () => {
    expect(runs(['src/components/Board/Board.docs.mdx'])).toEqual([
      'chromatic',
      'canary',
    ]);
  });

  it('runs only the jsdom suites for the planner and its checks', () => {
    expect(
      runs(['scripts/ci/plan-jobs.mjs', 'scripts/ci/check-required-jobs.cjs']),
    ).toEqual(['tests', 'compiled-tests']);
  });

  it('runs only the canary for the publish workflow', () => {
    expect(runs(['.github/workflows/publish.yml'])).toEqual(['canary']);
  });

  it('runs nothing for a workflow with no planned PR job', () => {
    expect(
      runs([
        '.github/workflows/chromatic.yml',
        '.github/workflows/codeql-analysis.yml',
        '.github/workflows/warm-chromium-cache.yml',
      ]),
    ).toEqual([]);
  });

  it('runs the browser suite and a11y for the Chromium action', () => {
    expect(runs(['.github/actions/install-chromium/action.yml'])).toEqual([
      'browser-tests',
      'a11y',
    ]);
  });

  it('runs every job for the PR workflow', () => {
    expect(runs(['.github/workflows/pull-request.yml'])).toEqual(jobs);
  });

  it('skips Storybook checks for a Version Packages merge', () => {
    expect(
      runs([VERSION_BUMP, 'CHANGELOG.md', '.changeset/brave-owls.md']),
    ).toEqual([
      'tests',
      'compiled-tests',
      'form-react',
      'browser-tests',
      'size',
      'canary',
    ]);
  });

  it('runs every job for runtime source or an unknown file', () => {
    expect(runs(['src/components/Button/Button.tsx'])).toEqual(jobs);
    expect(runs(['unforeseen.txt'])).toEqual(jobs);
  });

  it('runs every job when the files are unknown', () => {
    const decisions = plan({ jobs, files: null });
    expect(running(decisions)).toEqual(jobs);
    expect(decisions.tests.reason).toBe('unknown');
  });

  it('runs the union of what mixed files need', () => {
    expect(
      runs([
        'src/components/Form/modern/field.fixture.tsx',
        'src/components/Button/Button.stories.tsx',
      ]),
    ).toEqual([
      'tests',
      'compiled-tests',
      'form-react',
      'browser-tests',
      'a11y',
      'chromatic',
      'canary',
    ]);
  });
});

describe('isVersionBump', () => {
  const pkg = (fields) =>
    JSON.stringify({ name: 'ui', version: '1.0.0', ...fields }, null, 2);

  it('is true when only the version changes', () => {
    expect(isVersionBump(pkg(), pkg({ version: '1.1.0' }))).toBe(true);
  });

  it('is false when anything else changes', () => {
    expect(
      isVersionBump(
        pkg(),
        pkg({ version: '1.1.0', dependencies: { react: '19' } }),
      ),
    ).toBe(false);
  });
});

describe('plan by pass markers', () => {
  const tree = [
    '100644 blob aaaa\tsrc/components/Button/Button.tsx',
    '100644 blob bbbb\tsrc/components/Button/Button.test.tsx',
    '100644 blob cccc\tsrc/components/Button/Button.stories.tsx',
    '100644 blob dddd\tAGENTS.md',
  ];
  const edit = (path, blob) =>
    tree.map((line) =>
      line.endsWith(`\t${path}`)
        ? line.replace(/blob \w+/, `blob ${blob}`)
        : line,
    );
  const source = 'src/components/Button/Button.tsx';
  const spec = 'src/components/Button/Button.test.tsx';
  const passed = (job, onTree, files) =>
    markerKey(job, inputHash(onTree, JOBS[job].reads, files));

  it('hashes only the files a group reads', () => {
    expect(inputHash(edit('AGENTS.md', 'eeee'), 'tests')).toBe(
      inputHash(tree, 'tests'),
    );
    const story = 'src/components/Button/Button.stories.tsx';
    expect(inputHash(edit(story, 'eeee'), 'tests')).toBe(
      inputHash(tree, 'tests'),
    );
    expect(inputHash(edit(story, 'eeee'), 'a11y')).not.toBe(
      inputHash(tree, 'a11y'),
    );
    expect(inputHash(edit(source, 'eeee'), 'tests')).not.toBe(
      inputHash(tree, 'tests'),
    );
  });

  it('skips a job that passed on identical inputs', () => {
    const marker = passed('tests', tree, [source]);
    const markers = new Set([marker]);
    const files = [source, 'AGENTS.md'];
    const decisions = plan({ jobs, files, tree, markers });
    expect(decisions.tests).toEqual({
      run: false,
      reason: 'passed',
      marker,
    });
    expect(decisions['compiled-tests'].run).toBe(true);
  });

  it('runs it again once one of its inputs changes', () => {
    const files = [source];
    const markers = new Set([passed('tests', tree, files)]);
    const changed = edit(spec, 'ffff');
    const decisions = plan({ jobs, files, tree: changed, markers });
    expect(decisions.tests.run).toBe(true);
    expect(decisions.tests.marker).toBe(passed('tests', changed, files));
  });

  it('runs a job again when the changed paths it reads change on an identical tree', () => {
    const markers = new Set(
      ['tests', 'compiled-tests', 'form-react'].map((job) =>
        passed(job, tree, [source]),
      ),
    );
    const decisions = plan({ jobs, files: [source, spec], tree, markers });
    // The spec selects more of the jsdom suites, which ran only for `source`.
    expect(decisions.tests.run).toBe(true);
    expect(decisions['compiled-tests'].run).toBe(true);
    // The Form & package checks don't read that spec.
    expect(decisions['form-react'].reason).toBe('passed');
  });

  it('never skips Chromatic, the size check or the canary by marker', () => {
    const decisions = plan({ jobs, files: ['x.ts'], tree, markers: new Set() });
    for (const job of ['chromatic', 'size', 'canary'])
      expect(decisions[job]).toEqual({
        run: true,
        reason: 'affected',
        marker: '',
      });
  });

  it('leaves the marker empty when markers are off', () => {
    expect(plan({ jobs: ['tests'], files: ['x.ts'] }).tests.marker).toBe('');
  });
});

/**
 * The routing table is only sound if no file of a narrow kind is read through
 * an import by a job its kind does not name. So for every relative import in
 * `src`, the imported file's kind must be read by every group that reads the
 * importer. A spec importing a story, or runtime source importing a test
 * helper, fails here, naming the table entry to revisit.
 */
it('routes every import in src to the jobs of its importers', () => {
  const tracked = new Set(
    execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' })
      .split('\n')
      .filter(Boolean),
  );
  const extensions = ['', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.json'];
  const resolve = (from, specifier) => {
    const base = posix.join(
      posix.dirname(from),
      specifier.replace(/\?.*$/, ''),
    );
    for (const candidate of [
      ...extensions.map((ext) => base + ext),
      ...extensions.slice(1).map((ext) => `${base}/index${ext}`),
    ])
      if (tracked.has(candidate)) return candidate;
    return null;
  };
  const imports =
    /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*|\bvi\.mock\s*\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g;

  const violations = [];
  for (const file of tracked) {
    if (!/^src\/.*\.(m?[jt]sx?|mdx)$/.test(file) || file.endsWith('.d.ts'))
      continue;
    const reads = kindOf(file).reads;
    for (const [, specifier] of readFileSync(join(ROOT, file), 'utf8').matchAll(
      imports,
    )) {
      const target = resolve(file, specifier);
      if (!target) continue;
      const missing = reads.filter(
        (group) => !kindOf(target).reads.includes(group),
      );
      if (missing.length)
        violations.push(
          `${file} (${kindOf(file).kind}) imports ${target} (${kindOf(target).kind}), which ${missing.join(', ')} would not rerun for`,
        );
    }
  }
  expect(violations).toEqual([]);
});

describe('the command', () => {
  let dir;
  const git = (...args) =>
    execFileSync(
      'git',
      ['-c', 'user.name=ci', '-c', 'user.email=ci@example.com', ...args],
      { cwd: dir, encoding: 'utf8' },
    );
  const write = (path, text) => {
    execFileSync('mkdir', ['-p', dirname(join(dir, path))]);
    writeFileSync(join(dir, path), text);
  };
  const run = (env, ...jobArgs) => {
    const output = join(dir, '.output');
    writeFileSync(output, '');
    execFileSync('node', [SCRIPT, ...jobArgs], {
      cwd: dir,
      stdio: 'pipe',
      env: {
        ...process.env,
        GITHUB_OUTPUT: output,
        GITHUB_STEP_SUMMARY: '',
        ...env,
      },
    });
    return Object.fromEntries(
      readFileSync(output, 'utf8')
        .trim()
        .split('\n')
        .map((line) => line.split('=')),
    );
  };

  beforeEach(() => {
    // A git hook exports GIT_DIR and GIT_INDEX_FILE, which would point every
    // git command here at the repository being committed instead of `dir`.
    for (const name of Object.keys(process.env)) {
      if (name.startsWith('GIT_')) vi.stubEnv(name, undefined);
    }

    dir = mkdtempSync(join(tmpdir(), 'plan-jobs-'));
    git('init', '-q', '-b', 'main');
    write('src/Button.tsx', 'export const Button = 1;\n');
    write('src/Button.test.tsx', 'it("works", () => {});\n');
    git('add', '.');
    git('commit', '-qm', 'base');
  });
  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
    vi.unstubAllEnvs();
  });

  /** Commit `change` on a branch and merge it the way GitHub's merge ref does. */
  const pullRequest = (change) => {
    git('checkout', '-qb', 'feature');
    change();
    git('add', '-A');
    git('commit', '-qm', 'change');
    git('checkout', '-q', 'main');
    git('merge', '-q', '--no-ff', '-m', 'merge', 'feature');
    const event = join(dir, '.event.json');
    // A fork's PR: no markers, so the command never calls the API.
    writeFileSync(
      event,
      JSON.stringify({
        pull_request: { number: 1, head: { repo: { full_name: 'fork/repo' } } },
      }),
    );
    return {
      GITHUB_EVENT_NAME: 'pull_request',
      GITHUB_EVENT_PATH: event,
      GITHUB_REPOSITORY: 'cube-js/cube-ui-kit',
    };
  };

  it('runs every job outside a pull request', () => {
    expect(run({ GITHUB_EVENT_NAME: 'push' }, 'size', 'tests')).toEqual({
      size: 'true',
      tests: 'true',
      'marker-tests': '',
    });
  });

  /** Commit `change` on `main` and describe the push, `before` its parent. */
  const push = (change, before = git('rev-parse', 'HEAD').trim()) => {
    change();
    git('add', '-A');
    git('commit', '-qm', 'change');
    const event = join(dir, '.event.json');
    writeFileSync(event, JSON.stringify({ before }));
    return { GITHUB_EVENT_NAME: 'push', GITHUB_EVENT_PATH: event };
  };
  const version = (value) =>
    write('package.json', `${JSON.stringify({ version: value }, null, 2)}\n`);

  it('plans a push for Chromatic by its files', () => {
    const spec = push(() =>
      write('src/Button.test.tsx', 'it("still works", () => {});\n'),
    );
    expect(run(spec, 'chromatic')).toEqual({ chromatic: 'false' });
    const story = push(() =>
      write('src/Button.stories.tsx', 'export default {};\n'),
    );
    expect(run(story, 'chromatic')).toEqual({ chromatic: 'true' });
  });

  it('skips Chromatic for a push that only bumps the version', () => {
    version('1.0.0');
    git('add', '-A');
    git('commit', '-qm', 'package');
    const env = push(() => {
      version('1.1.0');
      write('CHANGELOG.md', '# 1.1.0\n');
    });
    expect(run(env, 'chromatic')).toEqual({ chromatic: 'false' });
  });

  it('builds when the push’s base is unknown', () => {
    const change = () => write('README.md', 'notes\n');
    expect(run(push(change, '0'.repeat(40)), 'chromatic')).toEqual({
      chromatic: 'true',
    });
    expect(run(push(change, 'f'.repeat(40)), 'chromatic')).toEqual({
      chromatic: 'true',
    });
  });

  it('measures the size on every push', () => {
    const env = push(() => write('README.md', 'notes\n'));
    expect(run(env, 'size')).toEqual({ size: 'true' });
    expect(run(env, 'size', 'chromatic')).toEqual({
      size: 'true',
      chromatic: 'true',
    });
  });

  it('plans a pull request from its merge commit', () => {
    const env = pullRequest(() =>
      write('src/Button.test.tsx', 'it("still works", () => {});\n'),
    );
    expect(run(env, 'tests', 'chromatic')).toEqual({
      tests: 'true',
      'marker-tests': '',
      chromatic: 'false',
    });
  });

  it('counts the old path of a rename', () => {
    const env = pullRequest(() =>
      git('mv', 'src/Button.tsx', 'src/Button.stories.tsx'),
    );
    expect(run(env, 'tests').tests).toBe('true');
  });

  it('rejects an unknown job', () => {
    expect(() => run({}, 'nope')).toThrow();
  });
});
