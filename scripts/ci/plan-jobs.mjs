/**
 * Decides which CI jobs a pull request run needs, and says why in the run's
 * summary. It answers two questions for each job.
 *
 * 1. Can this PR affect the job at all? The PR's files are the difference
 *    between the merge commit CI checks out and its first parent, the base
 *    branch tip: exactly what merging would change. Each file has a kind (see
 *    `KINDS`), and each kind names the job groups that read it. A file no kind
 *    matches is `full` and runs everything, so an unforeseen path costs time,
 *    never coverage.
 *
 * 2. Has the job already passed on exactly these inputs? A job's inputs are
 *    every tracked file of a kind it reads, hashed by blob id, and the PR's
 *    changed paths among them, which select the specs the jsdom jobs run.
 *    When a job goes green, the `Tests & lint` aggregator saves an empty cache
 *    entry named after that hash: a pass marker. A later push to the same PR
 *    that leaves the hash alone (one that only edits a story, say) finds the
 *    marker and skips the job. A merge from `main` or a runtime edit changes
 *    the hash, so the job runs again. Markers are only written and read by
 *    this repository's own PRs, and a "Re-run all jobs" attempt ignores them.
 *
 * Chromatic is never skipped by a marker. Its skip marks the commit as
 * passing, which would approve visual changes an earlier push left unreviewed.
 *
 * Usage: node scripts/ci/plan-jobs.mjs <job>...
 *
 * Writes `<job>=true|false` for each job, plus `marker-<job>=<cache key>` for
 * jobs that use markers (empty when markers are off), to `$GITHUB_OUTPUT`.
 * A push is planned by its files (its `before` against the head) only when
 * every job asked for plans pushes (`push` in `JOBS`). Any other push, and
 * anything else that is not a pull request, runs every job.
 *
 * The plan jobs run it on the runner's own Node, without `setup-node` or an
 * install, so it uses no dependency and nothing newer than Node 20.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * Every job group a file can be read by. `tests` is the jsdom suites, which
 * select the specs a change reaches. `package` is `React Compiler / Form &
 * package`: the modern Form specs, then the build, pack, consumer and package
 * checks. The docs pages and readmes the package ships don't read `package`:
 * `Lint, types & diagnostics` checks them with `check:harness`, and the canary
 * packs them.
 */
const ALL = [
  'tests',
  'package',
  'browser',
  'a11y',
  'chromatic',
  'bundle',
  'canary',
];

/**
 * File kinds, first match wins. `reads` lists the job groups whose result the
 * file can change. `Lint, types & diagnostics` reads every file and always
 * runs, so it is never listed.
 *
 * `plan-jobs.test.mjs` checks every relative import in `src` against this
 * table: the imported file's kind must be read by every group that reads the
 * importer. Add a kind only for a path no job reads beyond what it says.
 */
export const KINDS = [
  // harnesspm's config and lock only change the agent files, which only
  // `Lint, types & diagnostics` checks.
  {
    kind: 'repo-notes',
    reads: [],
    test: /^((\.changeset|\.husky|\.claude|\.cursor|\.agents|docs\/rules|harnesspm)\/|harnesspm(\.lock)?\.json$)/,
  },
  // `ModernForm.docs.mdx` renders the guide, and the migration guide is built
  // into the package's `docs/` like the pages. Before the catch-all `notes`,
  // which takes every other `.md`.
  {
    kind: 'docs-guide',
    reads: ['chromatic', 'canary'],
    test: /^src\/components\/Form\/modern-form-(guide|migration)\.md$/,
  },
  // A `package.json` whose only change is its `version`, as in a Version
  // Packages merge: `changedFiles` lists it under this name. The specs, the
  // package and its banner read the version; nothing in Storybook shows it.
  {
    kind: 'version-bump',
    reads: ['tests', 'package', 'browser', 'bundle', 'canary'],
    test: /^package\.json \(version only\)$/,
  },
  // `tsdown` copies both into `dist/`.
  {
    kind: 'package-readme',
    reads: ['canary'],
    test: /^(README|CHANGELOG)\.md$/,
  },
  // Shipped in the package for harnesspm, and `src/harness.test.ts` imports its
  // script, so it comes before the catch-all `notes`.
  {
    kind: 'harness',
    reads: ['tests', 'package', 'canary'],
    test: /^harness\//,
  },
  // Read only by `pnpm test:types`, in `Lint, types & diagnostics`.
  { kind: 'type-fixture', reads: [], test: /^src\/.*\.test-d\.tsx?$/ },
  {
    kind: 'browser-spec',
    reads: ['browser'],
    test: /^src\/.*\.browser\.test\.tsx?$/,
  },
  // `React Compiler / Form & package` runs these, beside the package checks.
  // Keep the pattern in step with `include` in `vitest.form-react.config.ts`.
  {
    kind: 'form-spec',
    reads: ['tests', 'package'],
    test: /^src\/components\/Form\/modern\/(.*\.test\.tsx|(?:.*\/)?__snapshots__\/.+)$/,
  },
  {
    kind: 'spec',
    reads: ['tests'],
    test: /^src\/(.*\.test\.tsx?|(?:.*\/)?__snapshots__\/.+)$/,
  },
  // File snapshots can be Markdown, e.g. the public API snapshot.
  { kind: 'notes', reads: [], test: /\.md$/ },
  // `src/test/` is not narrow: the defaults-registry tooling in
  // `src/eslint-plugin/` imports it.
  {
    kind: 'fixture',
    reads: ['tests', 'package', 'browser'],
    test: /^src\/.*\.fixture\.tsx?$/,
  },
  // Built into the package's `docs/` at pack time (`scripts/prepare-docs.mjs`),
  // which the canary runs.
  {
    kind: 'docs-page',
    reads: ['chromatic', 'canary'],
    test: /^src\/.*\.docs\.mdx$/,
  },
  // The shipped docs take each page's title from its stories file.
  {
    kind: 'story',
    reads: ['a11y', 'chromatic', 'canary'],
    test: /^src\/(.*\.stories\.[jt]sx?|stories\/.+)$/,
  },
  {
    kind: 'size-config',
    reads: ['bundle'],
    test: /^(\.size-limit\.cjs|\.github\/workflows\/size-limit\.yml)$/,
  },
  // `bundle-deps.test.mjs` imports it too.
  {
    kind: 'size-baseline',
    reads: ['bundle', 'tests'],
    test: /^scripts\/bundle-deps-baseline\.json$/,
  },
  {
    kind: 'a11y-baseline',
    reads: ['a11y'],
    test: /^scripts\/a11y-baseline\.json$/,
  },
  // This planner, the required-jobs check and the jsdom jobs' spec selector
  // change only the jobs that always run (`plan`, `Tests & lint`) and the
  // jsdom jobs' selection, so only their specs can fail on them. Specs reach
  // them by import alone, so `test:changed` selects those specs.
  {
    kind: 'ci-script',
    reads: ['tests'],
    test: /^scripts\/(ci\/(plan-jobs|check-required-jobs)|test-changed)(\.test)?\.[cm]js$/,
  },
  // On a PR, `publish.yml` runs only the canary: its release jobs run on
  // pushes to `main`.
  {
    kind: 'canary-workflow',
    reads: ['canary'],
    test: /^\.github\/workflows\/publish\.yml$/,
  },
  // Workflows with no planned PR job: Chromatic's build of `main` and the
  // Chromium cache warmer run on `main` only, and CodeQL runs on every PR.
  {
    kind: 'unplanned-workflow',
    reads: [],
    test: /^\.github\/workflows\/(chromatic|codeql-analysis|warm-chromium-cache)\.yml$/,
  },
  {
    kind: 'chromium-action',
    reads: ['browser', 'a11y'],
    test: /^\.github\/actions\/install-chromium\//,
  },
];

const FULL = { kind: 'full', reads: ALL };

/**
 * The jobs this script plans, by the name each workflow asks for. `reads` is
 * the job group whose files the job reads; `marker` lets a pass marker skip it.
 * `push` lets a push to `main` skip it by its files too: `UI Review` and
 * TurboSnap walk back to the nearest `main` build, whose stories are the same.
 * The size check has no `push`: every push measures `main` for the next PR.
 */
export const JOBS = {
  tests: { reads: 'tests', marker: true },
  'compiled-tests': { reads: 'tests', marker: true },
  'form-react': { reads: 'package', marker: true },
  'browser-tests': { reads: 'browser', marker: true },
  a11y: { reads: 'a11y', marker: true },
  chromatic: { reads: 'chromatic', marker: false, push: true },
  size: { reads: 'bundle', marker: false },
  canary: { reads: 'canary', marker: false },
};

/** Bump to invalidate every pass marker at once. */
const MARKER_PREFIX = 'ci-pass-v1-';

export const kindOf = (path) =>
  KINDS.find(({ test }) => test.test(path)) ?? FULL;

/** How `changedFiles` lists a `package.json` whose only change is `version`. */
export const VERSION_BUMP = 'package.json (version only)';

/** Whether two `package.json` texts differ in nothing but `version`. */
export function isVersionBump(before, after) {
  const rest = (text) => JSON.stringify({ ...JSON.parse(text), version: '' });
  return rest(before) === rest(after);
}

/**
 * Hash of every tracked file a job group reads, from `git ls-tree -r` lines
 * (`<mode> <type> <blob>\t<path>`), so it changes exactly when one of them does.
 * It also hashes the changed paths the group reads: they select the specs the
 * jsdom jobs run, so a marker covers only the selection that passed.
 */
export function inputHash(tree, group, changedPaths) {
  const hash = createHash('sha256');
  for (const line of tree) {
    const path = line.slice(line.indexOf('\t') + 1);
    if (kindOf(path).reads.includes(group)) hash.update(`${line}\n`);
  }
  if (changedPaths) {
    hash.update(
      JSON.stringify(
        changedPaths
          .filter((path) => kindOf(path).reads.includes(group))
          .sort(),
      ),
    );
  }
  return hash.digest('hex').slice(0, 40);
}

export const markerKey = (job, hash) => `${MARKER_PREFIX}${job}-${hash}`;

/**
 * Decide each job.
 *
 * - `files`: the PR's changed files, or `null` when unknown (every job runs).
 * - `tree`: `git ls-tree -r HEAD` lines, or `null` when markers are off.
 * - `markers`: the marker keys that exist, or `null` to not look them up.
 *
 * Returns `{ [job]: { run, reason, marker } }`, where `reason` is one of
 * `affected`, `unaffected`, `passed` or `unknown`.
 */
export function plan({ jobs, files, tree = null, markers = null }) {
  const affected = files && new Set(files.flatMap((f) => kindOf(f).reads));
  return Object.fromEntries(
    jobs.map((job) => {
      const { reads, marker: usesMarker } = JOBS[job];
      if (affected && !affected.has(reads))
        return [job, { run: false, reason: 'unaffected', marker: '' }];
      const marker =
        usesMarker && tree ? markerKey(job, inputHash(tree, reads, files)) : '';
      if (marker && markers?.has(marker))
        return [job, { run: false, reason: 'passed', marker }];
      return [
        job,
        { run: true, reason: affected ? 'affected' : 'unknown', marker },
      ];
    }),
  );
}

const REASONS = {
  affected: (change) => `This ${change} changes files it reads.`,
  unaffected: (change) => `This ${change} changes no file it reads.`,
  passed: () =>
    'It already passed on these exact inputs in an earlier run of this PR.',
  unknown: (change) =>
    `This ${change} is not planned by its files, so it runs.`,
};

function git(...args) {
  return execFileSync('git', ['-c', 'core.quotePath=false', ...args], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
    .split('\n')
    .filter(Boolean);
}

/** The commit `HEAD`'s first parent, or `null` unless `HEAD` is a merge. */
function mergeBase() {
  const [, ...parents] = git(
    'rev-list',
    '--parents',
    '-n',
    '1',
    'HEAD',
  )[0].split(' ');
  return parents.length === 2 ? parents[0] : null;
}

/**
 * The files changed between `base` and `HEAD`, or `null` when `base` is not a
 * commit the checkout has: a pull request's `HEAD` must be the merge commit
 * `actions/checkout` makes, and a push's `before` is all zeros for a new branch
 * and needs `fetch-depth: 2` for a one-commit push. A `package.json` whose only
 * change is `version` is listed as `VERSION_BUMP`.
 */
function changedFiles(base) {
  if (!base || /^0+$/.test(base)) return null;
  try {
    git('cat-file', '-e', `${base}^{commit}`);
  } catch {
    return null;
  }
  const show = (rev) => git('show', `${rev}:package.json`).join('\n');
  const versionOnly = () => {
    try {
      return isVersionBump(show(base), show('HEAD'));
    } catch {
      return false; // Added, removed or not JSON: an ordinary change.
    }
  };
  // `--no-renames` lists both sides of a rename, so moving runtime code into
  // a story still counts the runtime path.
  return git('diff', '--no-renames', '--name-only', base, 'HEAD').map((file) =>
    file === 'package.json' && versionOnly() ? VERSION_BUMP : file,
  );
}

/** Every pass-marker key saved for this pull request's merge ref. */
async function existingMarkers({ api, repository, token, ref }) {
  const keys = new Set();
  for (let page = 1; page <= 10; page++) {
    const query = new URLSearchParams({
      ref,
      key: MARKER_PREFIX,
      per_page: '100',
      page: String(page),
    });
    const response = await fetch(
      `${api}/repos/${repository}/actions/caches?${query}`,
      {
        headers: {
          accept: 'application/vnd.github+json',
          authorization: `Bearer ${token}`,
          'x-github-api-version': '2022-11-28',
        },
      },
    );
    if (!response.ok)
      throw new Error(`${response.status} ${response.statusText}`);
    const { actions_caches: caches } = await response.json();
    for (const { key } of caches) keys.add(key);
    if (caches.length < 100) break;
  }
  return keys;
}

function summary(decisions, files, change) {
  const rows = Object.entries(decisions).map(
    ([job, { run, reason }]) =>
      `| \`${job}\` | ${run ? '✅ runs' : '⏭️ skipped'} | ${REASONS[reason](change)} |`,
  );
  const lines = [
    '### 🧭 Job plan',
    '',
    '| Job | Decision | Why |',
    '|---|---|---|',
    ...rows,
  ];
  if (files) {
    const byKind = new Map();
    for (const file of files) {
      const { kind } = kindOf(file);
      byKind.set(kind, [...(byKind.get(kind) ?? []), file]);
    }
    lines.push(
      '',
      `<details><summary>${files.length} changed files</summary>`,
      '',
    );
    for (const [kind, list] of byKind)
      lines.push(
        `- **${kind}**: ${list
          .slice(0, 50)
          .map((f) => `\`${f}\``)
          .join(', ')}${list.length > 50 ? ', …' : ''}`,
      );
    lines.push('', '</details>');
  }
  return `${lines.join('\n')}\n`;
}

async function main(jobs) {
  const unknown = jobs.filter((job) => !Object.hasOwn(JOBS, job));
  if (!jobs.length || unknown.length)
    throw new Error(
      `Usage: plan-jobs.mjs <job>... where a job is one of: ${Object.keys(JOBS).join(', ')}` +
        (unknown.length ? ` (unknown: ${unknown.join(', ')})` : ''),
    );

  const env = process.env;
  const event = env.GITHUB_EVENT_PATH
    ? JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, 'utf8'))
    : {};
  const pr =
    env.GITHUB_EVENT_NAME === 'pull_request' ? event.pull_request : null;
  const push =
    env.GITHUB_EVENT_NAME === 'push' && jobs.every((job) => JOBS[job].push);
  const files = pr
    ? changedFiles(mergeBase())
    : push
      ? changedFiles(event.before)
      : null;

  // A fork's PR runs code its author controls, so it neither saves markers
  // nor trusts them. A "Re-run all jobs" attempt reruns everything it needs.
  const trusted =
    Boolean(pr) && pr.head?.repo?.full_name === env.GITHUB_REPOSITORY;
  const usesMarkers = trusted && jobs.some((job) => JOBS[job].marker);
  const tree = usesMarkers ? git('ls-tree', '-r', 'HEAD') : null;
  let markers = null;
  if (usesMarkers && env.GITHUB_RUN_ATTEMPT === '1') {
    markers = await existingMarkers({
      api: env.GITHUB_API_URL ?? 'https://api.github.com',
      repository: env.GITHUB_REPOSITORY,
      token: env.GITHUB_TOKEN,
      ref: `refs/pull/${pr.number}/merge`,
    }).catch((error) => {
      console.log(
        `::warning::Could not list pass markers (${error.message}); running every affected job.`,
      );
      return null;
    });
  }

  const decisions = plan({ jobs, files, tree, markers });
  const outputs = Object.entries(decisions).flatMap(
    ([job, { run, marker }]) => [
      `${job}=${run}`,
      ...(JOBS[job].marker ? [`marker-${job}=${marker}`] : []),
    ],
  );
  const text = summary(decisions, files, pr ? 'PR' : 'push');
  console.log(text);
  if (env.GITHUB_OUTPUT)
    appendFileSync(env.GITHUB_OUTPUT, `${outputs.join('\n')}\n`);
  else console.log(outputs.join('\n'));
  if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, text);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
