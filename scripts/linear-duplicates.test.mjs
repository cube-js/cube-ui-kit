import packageJson from '../package.json';

import { CAP, ENDPOINT, main, RELEVANT } from './linear-duplicates.mjs';

const KEY = 'lin_api_secret_value';
const NOW = Date.parse('2026-12-14T12:00:00Z');

function issue(identifier, overrides = {}) {
  const {
    type = 'started',
    name,
    comment,
    attachments = [],
    duplicateOf,
  } = overrides;
  return {
    id: `id-${identifier}`,
    identifier,
    title: overrides.title ?? `Issue ${identifier}`,
    url: `https://linear.app/cube-d3/issue/${identifier}`,
    updatedAt: overrides.updatedAt ?? '2026-12-01T00:00:00Z',
    archivedAt: overrides.archivedAt ?? null,
    state: { name: name ?? type, type },
    team: { key: 'CUB' },
    project: { name: 'UI Kit' },
    assignee: { displayName: 'andrew' },
    comments: {
      nodes: comment
        ? [
            {
              createdAt: '2026-11-30T00:00:00Z',
              body: comment,
              user: { displayName: 'tenphi' },
            },
          ]
        : [],
    },
    attachments: { nodes: attachments },
    relations: {
      nodes: duplicateOf
        ? [
            {
              type: 'duplicate',
              relatedIssue: {
                id: `id-${duplicateOf.identifier}`,
                identifier: duplicateOf.identifier,
                title: `Issue ${duplicateOf.identifier}`,
                url: `https://linear.app/cube-d3/issue/${duplicateOf.identifier}`,
                state: {
                  name: duplicateOf.name ?? 'Done',
                  type: duplicateOf.type ?? 'completed',
                },
              },
            },
          ]
        : [],
    },
  };
}

function json(body, { status = 200, headers = {} } = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });
}

/**
 * A fake Linear: `search[term]` is a list of pages (each a list of issues, or a
 * Response to send as is); `issues` answers the canonical lookup by id.
 */
function fakeLinear({ search = {}, issues = [], scope } = {}) {
  const calls = [];
  const fetch = async (url, init) => {
    const { query, variables } = JSON.parse(init.body);
    calls.push({ url, headers: init.headers, query, variables });
    if (query.startsWith('query Scope')) return json({ data: scope });
    if (query.startsWith('query Canonical')) {
      return json({
        data: {
          issues: {
            nodes: issues.filter((node) => variables.ids.includes(node.id)),
          },
        },
      });
    }
    const pages = search[variables.term] ?? [[]];
    const index = variables.after ? Number(variables.after) : 0;
    const page = pages[index];
    if (page instanceof Response) return page;
    return json({
      data: {
        searchIssues: {
          pageInfo: {
            hasNextPage: index + 1 < pages.length,
            endCursor: String(index + 1),
          },
          nodes: page.slice(0, variables.first),
        },
      },
    });
  };
  return { fetch, calls };
}

async function run(argv, linear, env = { LINEAR_API_KEY: KEY }) {
  const out = [];
  const err = [];
  const code = await main(argv, {
    fetch: linear.fetch,
    env,
    now: () => NOW,
    stdout: (text) => out.push(text),
    stderr: (text) => err.push(text),
  });
  return { code, stdout: out.join('\n'), stderr: err.join('\n') };
}

async function runJson(argv, linear) {
  const result = await run([...argv, '--json'], linear);
  return { ...result, data: JSON.parse(result.stdout) };
}

describe('linear-duplicates', () => {
  it('runs with Node told to use the environment proxy, which adds the key in a cloud session', () => {
    expect(packageJson.scripts['linear:duplicates']).toMatch(
      /^NODE_USE_ENV_PROXY=1 node /,
    );
  });

  it('searches every status, archived issues and comments, and sends the key only as the header', async () => {
    const linear = fakeLinear({ search: { Tooltip: [[issue('CUB-1')]] } });
    const { code, stdout, stderr } = await run(['Tooltip'], linear);

    expect(code).toBe(0);
    expect(linear.calls).toHaveLength(1);
    const [call] = linear.calls;
    expect(call.url).toBe(ENDPOINT);
    expect(call.headers.authorization).toBe(KEY);
    expect(call.query).toContain('includeArchived: true');
    expect(call.query).toContain('includeComments: true');
    // Linear lists comments newest first: the first one is the last comment.
    expect(call.query).toContain('comments(first: 1, orderBy: createdAt)');
    expect(call.variables.filter).toBeNull();
    expect(stdout).toContain(
      'CUB-1  started (started)  1/1 terms  Issue CUB-1',
    );
    expect(`${stdout}${stderr}`).not.toContain(KEY);
  });

  it('merges hits into one entry per issue and ranks by terms, relevance, status, then recency', async () => {
    const filler = Array.from({ length: RELEVANT }, (_, index) =>
      issue(`CUB-9${String(index).padStart(2, '0')}`),
    );
    const linear = fakeLinear({
      search: {
        Select: [
          [
            issue('CUB-5', { type: 'canceled', name: 'Canceled' }),
            issue('CUB-1', { type: 'completed', name: 'Done' }),
            issue('CUB-2', { updatedAt: '2026-11-01T00:00:00Z' }),
            issue('CUB-3', { updatedAt: '2026-12-10T00:00:00Z' }),
            ...filler,
            issue('CUB-6'),
          ],
        ],
        'selection mode': [
          [
            issue('CUB-4', { updatedAt: '2026-12-05T00:00:00Z' }),
            issue('CUB-1', { type: 'completed', name: 'Done' }),
          ],
        ],
      },
    });
    const { code, data } = await runJson(
      ['Select', 'selection mode', 'Select'],
      linear,
    );

    expect(code).toBe(0);
    expect(linear.calls).toHaveLength(2);
    const order = data.matches.map((match) => match.id);
    const at = (id) => order.indexOf(id);
    // CUB-1: both terms. Then a term's first 20 hits: open by recency, then
    // Canceled. Then the hits past position 20, open ones included.
    expect(order.slice(0, 3)).toEqual(['CUB-1', 'CUB-3', 'CUB-4']);
    expect(at('CUB-900')).toBeLessThan(at('CUB-2'));
    expect(at('CUB-2')).toBeLessThan(at('CUB-5'));
    expect(at('CUB-5')).toBeLessThan(at('CUB-916'));
    expect(order.at(-1)).toBe('CUB-6');
    expect(data.matches[0]).toMatchObject({
      terms: ['Select', 'selection mode'],
      bestPosition: 2,
      state: { name: 'Done', type: 'completed' },
      team: 'CUB',
      project: 'UI Kit',
      assignee: 'andrew',
    });
    expect(data.matches[0]).not.toHaveProperty('description');
  });

  it('gives a closed match its last comment, shortened, and a Done match its GitHub PRs', async () => {
    const linear = fakeLinear({
      search: {
        Tooltip: [
          [
            issue('CUB-1', {
              type: 'completed',
              name: 'Done',
              comment: `Fixed by the delay change.\n\n${'x'.repeat(400)}`,
              attachments: [
                {
                  url: 'https://github.com/cube-js/cube-ui-kit/pull/12',
                  sourceType: 'github',
                  metadata: {
                    number: 12,
                    status: 'merged',
                    mergedAt: '2026-11-20T10:00:00Z',
                    targetBranch: 'main',
                    reviews: [],
                  },
                },
                {
                  url: 'https://github.com/cube-js/cube-ui-kit/commit/abc',
                  sourceType: 'github',
                },
                {
                  url: 'https://cube.slack.com/archives/C1/p1',
                  sourceType: 'slack',
                },
              ],
            }),
            issue('CUB-2', {
              type: 'canceled',
              name: 'Canceled',
              comment: 'By design: use `delay`.',
            }),
            issue('CUB-3', { comment: 'Still open.' }),
          ],
        ],
      },
    });
    const { data } = await runJson(['Tooltip'], linear);
    const [done, canceled, open] = ['CUB-1', 'CUB-2', 'CUB-3'].map((id) =>
      data.matches.find((match) => match.id === id),
    );

    expect(done.lastComment.author).toBe('tenphi');
    expect(
      done.lastComment.body.startsWith('Fixed by the delay change. xxx'),
    ).toBe(true);
    expect(done.lastComment.body).toHaveLength(300);
    expect(done.pullRequests).toEqual([
      {
        number: 12,
        url: 'https://github.com/cube-js/cube-ui-kit/pull/12',
        status: 'merged',
        mergedAt: '2026-11-20T10:00:00Z',
        targetBranch: 'main',
      },
    ]);
    expect(canceled.lastComment.body).toBe('By design: use `delay`.');
    expect(canceled.pullRequests).toEqual([]);
    expect(open.lastComment).toBeNull();

    const text = (await run(['Tooltip'], linear)).stdout;
    expect(text).toContain(
      'PR #12 merged into main 2026-11-20  https://github.com/cube-js/cube-ui-kit/pull/12',
    );
    expect(text).toContain(
      'last comment, tenphi 2026-11-30: By design: use `delay`.',
    );
  });

  it("names a Duplicate's canonical issue and lists it as a match of its own", async () => {
    const canonical = issue('CUB-100', {
      type: 'completed',
      name: 'Done',
      comment: 'Shipped in 0.230.0.',
      updatedAt: '2026-01-01T00:00:00Z',
    });
    const linear = fakeLinear({
      search: {
        ComboBox: [
          [
            issue('CUB-7'),
            issue('CUB-8', {
              type: 'duplicate',
              name: 'Duplicate',
              comment: 'Duplicate of CUB-100',
              duplicateOf: { identifier: 'CUB-100' },
            }),
          ],
        ],
      },
      issues: [canonical],
    });
    const { code, data, stdout } = await runJson(['ComboBox'], linear).then(
      async (result) => ({
        ...result,
        stdout: (await run(['ComboBox'], linear)).stdout,
      }),
    );

    expect(code).toBe(0);
    const duplicate = data.matches.find((match) => match.id === 'CUB-8');
    expect(duplicate.duplicateOf).toEqual({
      id: 'CUB-100',
      title: 'Issue CUB-100',
      url: 'https://linear.app/cube-d3/issue/CUB-100',
      state: { name: 'Done', type: 'completed' },
    });
    expect(duplicate.lastComment.body).toBe('Duplicate of CUB-100');
    const listed = data.matches.find((match) => match.id === 'CUB-100');
    expect(listed).toMatchObject({
      terms: [],
      duplicates: ['CUB-8'],
      bestPosition: null,
      lastComment: { body: 'Shipped in 0.230.0.' },
    });
    // It ranks with the terms that found its duplicate.
    expect(data.matches.map((match) => match.id)).toEqual([
      'CUB-7',
      'CUB-100',
      'CUB-8',
    ]);
    expect(stdout).toContain('duplicate of CUB-100 (Done)');
    expect(stdout).toContain('canonical issue of: CUB-8');
    expect(JSON.stringify(data)).not.toContain('canonicalId');
  });

  it('follows every page, and reports a term truncated at the cap', async () => {
    const pageOf = (start, size) =>
      Array.from({ length: size }, (_, index) => issue(`CUB-${start + index}`));
    const linear = fakeLinear({
      search: {
        short: [pageOf(1000, 100), pageOf(1100, 30)],
        broad: [
          pageOf(2000, 100),
          pageOf(2100, 100),
          pageOf(2200, 100),
          pageOf(2300, 100),
        ],
      },
    });
    const { code, data } = await runJson(['short', 'broad'], linear);

    expect(data.searches).toEqual([
      { term: 'short', status: 'ok', hits: 130 },
      { term: 'broad', status: 'truncated', hits: CAP },
    ]);
    expect(
      linear.calls.map((call) => [
        call.variables.term,
        call.variables.first,
        call.variables.after,
      ]),
    ).toEqual([
      ['short', 100, null],
      ['short', 100, '1'],
      ['broad', 100, null],
      ['broad', 100, '1'],
      ['broad', 50, '2'],
    ]);
    expect(data.complete).toBe(false);
    expect(code).toBe(3);

    const text = await run(['short', 'broad'], linear);
    expect(text.stdout).toContain(
      'INCOMPLETE: a short or empty list is not "no duplicates"',
    );
    expect(text.stdout).toContain(
      "'broad': TRUNCATED: more than 250 hits; narrow the term or the scope",
    );
  });

  it('reports a failed search by term and exits 3, keeping the other terms', async () => {
    const linear = fakeLinear({
      search: {
        good: [[issue('CUB-1')]],
        bad: [
          json(
            { errors: [{ message: 'Internal server error' }] },
            { status: 500 },
          ),
        ],
      },
    });
    const { code, stdout } = await run(['good', 'bad'], linear);

    expect(code).toBe(3);
    expect(stdout).toContain('CUB-1');
    expect(stdout).toContain(
      "'bad': FAILED after 0 hits: Linear returned an error: Internal server error",
    );
    expect(stdout).toContain("'good': 1 hit");
  });

  it('exits 75 with when to retry when Linear rate-limits', async () => {
    const reset = NOW + 90_000;
    const linear = fakeLinear({
      search: {
        busy: [
          json(
            {
              errors: [
                {
                  message: 'Rate limit exceeded',
                  extensions: { code: 'RATELIMITED' },
                },
              ],
            },
            {
              status: 400,
              headers: {
                'x-ratelimit-requests-remaining': '0',
                'x-ratelimit-requests-reset': String(reset),
              },
            },
          ),
        ],
      },
    });
    const { code, stdout } = await run(['busy'], linear);

    expect(code).toBe(75);
    expect(JSON.parse(stdout)).toEqual({
      status: 'rate-limited',
      error: 'Rate limit exceeded',
      resumeAfterEpoch: reset / 1000,
    });
  });

  it('says so when the key is missing, without calling Linear', async () => {
    const linear = fakeLinear();
    const { code, stderr, stdout } = await run(['Tooltip'], linear, {});

    expect(code).toBe(1);
    expect(stderr).toContain('LINEAR_API_KEY is not set');
    expect(stdout).toBe('');
    expect(linear.calls).toHaveLength(0);
  });

  it('says so when Linear rejects the key, and never prints it', async () => {
    const linear = fakeLinear({
      search: {
        Tooltip: [
          json(
            {
              errors: [
                {
                  message: `Authentication required: ${KEY}`,
                  extensions: { code: 'AUTHENTICATION_ERROR' },
                },
              ],
            },
            { status: 401 },
          ),
        ],
      },
    });
    const { code, stderr, stdout } = await run(['Tooltip'], linear);

    expect(code).toBe(1);
    expect(stderr).toContain('Linear rejected LINEAR_API_KEY (HTTP 401)');
    expect(`${stdout}${stderr}`).not.toContain(KEY);
  });

  it('narrows to teams and a project, and rejects one Linear does not know', async () => {
    const known = fakeLinear({
      scope: {
        teams: { nodes: [{ key: 'CUB' }] },
        projects: { nodes: [{ name: 'UI Kit' }] },
      },
      search: { Tooltip: [[issue('CUB-1')]] },
    });
    const { code } = await run(
      ['Tooltip', '--team', 'cub', '--project', 'UI Kit'],
      known,
    );
    expect(code).toBe(0);
    expect(known.calls[1].variables.filter).toEqual({
      team: { key: { in: ['CUB'] } },
      project: { name: { eqIgnoreCase: 'UI Kit' } },
    });

    const unknown = fakeLinear({
      scope: { teams: { nodes: [{ key: 'CUB' }] } },
    });
    const result = await run(
      ['Tooltip', '--team', 'CUB', '--team', 'NOPE'],
      unknown,
    );
    expect(result.code).toBe(2);
    expect(result.stderr).toContain('Linear has no team NOPE');
    expect(unknown.calls).toHaveLength(1);
  });

  it('exits 2 on bad arguments', async () => {
    const linear = fakeLinear();
    expect((await run([], linear)).code).toBe(2);
    expect((await run(['  '], linear)).code).toBe(2);
    expect((await run(['Tooltip', '--limit', 'x'], linear)).code).toBe(2);
    expect((await run(['Tooltip', '--bogus'], linear)).code).toBe(2);
    expect(linear.calls).toHaveLength(0);
  });

  it('prints the first --limit matches and says how many more there are', async () => {
    const linear = fakeLinear({
      search: { Tooltip: [[issue('CUB-1'), issue('CUB-2'), issue('CUB-3')]] },
    });
    const { stdout } = await run(['Tooltip', '--limit', '2'], linear);

    expect(stdout).toContain('3 matches for 1 term (complete)');
    expect(stdout).toContain('… 1 more: --limit 0 prints all');
    expect(
      (await run(['Tooltip', '--limit', '0'], linear)).stdout,
    ).not.toContain('more:');
  });

  it('retries once on a dropped connection or a 5xx before a search counts as failed', async () => {
    const answers = [
      () => Promise.reject(new Error('socket hang up')),
      () =>
        json({
          data: {
            searchIssues: {
              pageInfo: { hasNextPage: false },
              nodes: [issue('CUB-1')],
            },
          },
        }),
      () => json({}, { status: 502 }),
      () => json({}, { status: 503 }),
    ];
    const linear = { fetch: () => answers.shift()() };
    const { code, stdout } = await run(['flaky', 'down'], linear);

    expect(answers).toHaveLength(0);
    expect(code).toBe(3);
    expect(stdout).toContain("'flaky': 1 hit");
    expect(stdout).toContain(
      "'down': FAILED after 0 hits: Linear returned an error: HTTP 503",
    );
  });

  it('prints a hint where a closed match lacks its closing reason, PR or canonical issue', async () => {
    const linear = fakeLinear({
      search: {
        Menu: [
          [
            issue('CUB-1', { type: 'completed', name: 'Done' }),
            issue('CUB-2', { type: 'canceled', name: 'Canceled' }),
            issue('CUB-3', { type: 'duplicate', name: 'Duplicate' }),
          ],
        ],
      },
    });
    const blocks = (await run(['Menu'], linear)).stdout.split('\n\n');
    const block = (id) => blocks.find((text) => text.startsWith(id));

    expect(block('CUB-1')).toContain(
      '    no GitHub PR attached\n    no comments',
    );
    expect(block('CUB-2')).toContain(
      '    no comments: no closing reason recorded',
    );
    expect(block('CUB-2')).not.toContain('no GitHub PR attached');
    expect(block('CUB-3')).toContain('    no canonical issue recorded');
  });

  it('makes the run incomplete when a canonical issue cannot be read', async () => {
    const base = fakeLinear({
      search: {
        Select: [
          [
            issue('CUB-8', {
              type: 'duplicate',
              name: 'Duplicate',
              duplicateOf: { identifier: 'CUB-100' },
            }),
          ],
        ],
      },
    });
    const linear = {
      fetch: (url, init) =>
        init.body.includes('query Canonical')
          ? Promise.resolve(
              json(
                { errors: [{ message: 'Query too complex' }] },
                { status: 400 },
              ),
            )
          : base.fetch(url, init),
    };
    const { code, data } = await runJson(['Select'], linear);

    expect(code).toBe(3);
    expect(data.complete).toBe(false);
    expect(data.detailErrors).toEqual([
      { ids: ['CUB-8'], error: 'Linear returned an error: Query too complex' },
    ]);
    expect(data.matches[0]).toMatchObject({ id: 'CUB-8', detailsFailed: true });
    expect((await run(['Select'], linear)).stdout).toContain(
      '  details of CUB-8: FAILED: Linear returned an error: Query too complex; their closing reason, PRs or canonical issue are missing',
    );
  });
});
