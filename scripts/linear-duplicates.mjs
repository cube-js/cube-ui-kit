#!/usr/bin/env node
/**
 * `pnpm linear:duplicates <term>…` — search Linear for duplicates of one problem.
 *
 * `create-ticket` step 3 runs it. One search per term, in titles, descriptions
 * and comments, over every status from Triage to Duplicate, archived issues
 * included. The hits merge into one list, ranked by how many terms found each
 * issue, then whether it was among the first 20 hits of a term (Linear's search
 * also matches by meaning, so most loose hits come later), then open before
 * Done before Canceled and Duplicate, then the most recently updated. A closed match carries its last comment, because the reason
 * an issue closed is usually there; a Duplicate names its canonical issue, which
 * is listed as a match of its own; a Done match lists its GitHub PRs. It prints
 * no descriptions: read the plausible matches in full yourself.
 *
 * It calls Linear's GraphQL API with `LINEAR_API_KEY`, the key the `linear`
 * CLI and Linear's SDK read (in a cloud session the proxy fills it in), and
 * never prints it. Node's `fetch` ignores `HTTPS_PROXY` unless
 * `NODE_USE_ENV_PROXY=1` is set, so the package script sets it: without it the
 * request skips the session's proxy and Linear sees the placeholder key.
 *
 * Exit codes:
 *   0   every search completed (the list may be empty)
 *   1   LINEAR_API_KEY is missing or Linear rejected it
 *   2   bad arguments, or a --team or --project Linear does not know
 *   3   a search failed or came back truncated: a short or empty list is not
 *       "no duplicates". Narrow or retry the terms it names
 *   75  rate-limited: wait until resumeAfterEpoch, then run it again
 *
 * Usage:
 *   pnpm linear:duplicates Select "selection mode" useListState
 *   pnpm linear:duplicates ComboBox --team CUB --project "UI Kit"
 *   pnpm -s linear:duplicates Tooltip --json
 *   pnpm linear:duplicates Tooltip --limit 0
 */
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

export const ENDPOINT = 'https://api.linear.app/graphql';
/** Hits read per term. `searchIssues` allows 30 requests a minute, so a page is 100. */
export const CAP = 250;
const PAGE = 100;
const COMMENT_WIDTH = 300;
const TEXT_COMMENT_WIDTH = 240;
/** Hits up to this position in a term's results rank above the rest. */
export const RELEVANT = 20;
const CANONICAL_DEPTH = 3;

const INCOMPLETE = 3;
const RATE_LIMITED = 75;
const BAD_ARGUMENTS = 2;
const KEY_ERROR = 1;

const USAGE = `Usage: pnpm linear:duplicates <term>… [--team <key>]… [--project <name>] [--json] [--limit N]

One search per term: a component, prop or file name, the symptom, the error text.
  --team <key>      search only this team (repeatable; default: every team)
  --project <name>  search only this project
  --limit N         matches to print, 0 for all (default 30); --json always has all
  --json            print the result as JSON`;

const ISSUE_FIELDS = `
  id identifier title url updatedAt archivedAt
  state { name type }
  team { key }
  project { name }
  assignee { displayName }
  comments(first: 1, orderBy: createdAt) { nodes { createdAt body user { displayName } botActor { name } } }
  attachments(first: 20) { nodes { url sourceType metadata } }
  relations(first: 20) { nodes { type relatedIssue { id identifier title url state { name type } } } }
`;

const SEARCH_QUERY = `query Search($term: String!, $first: Int!, $after: String, $filter: IssueFilter) {
  searchIssues(term: $term, first: $first, after: $after, filter: $filter, includeArchived: true, includeComments: true) {
    pageInfo { hasNextPage endCursor }
    nodes { ${ISSUE_FIELDS} }
  }
}`;

const ISSUES_QUERY = `query Canonical($ids: [ID!]) {
  issues(filter: { id: { in: $ids } }, includeArchived: true, first: 100) { nodes { ${ISSUE_FIELDS} } }
}`;

const SCOPE_QUERY = `query Scope($teams: [String!], $project: String, $withTeams: Boolean!, $withProject: Boolean!) {
  teams(filter: { key: { in: $teams } }) @include(if: $withTeams) { nodes { key } }
  projects(filter: { name: { eqIgnoreCase: $project } }, includeArchived: true) @include(if: $withProject) { nodes { name } }
}`;

const CLOSED = new Set(['completed', 'canceled', 'duplicate']);
// Ties on terms: what is still open first, then Done, then Canceled and Duplicate.
const ORDER = { completed: 1, canceled: 2, duplicate: 2 };

class UsageError extends Error {}
class KeyError extends Error {}
class RateLimited extends Error {
  constructor(message, resumeAfterEpoch) {
    super(message);
    this.resumeAfterEpoch = resumeAfterEpoch;
  }
}

/** Seconds since the epoch at which Linear lets this key search again. */
function resumeAfter(headers, now) {
  const retryAfter = Number(headers.get('retry-after'));
  if (retryAfter > 0) return Math.ceil(now / 1000 + retryAfter);
  const resets = ['requests', 'complexity', 'endpoint-requests']
    .filter((kind) => headers.get(`x-ratelimit-${kind}-remaining`) === '0')
    .map((kind) => Number(headers.get(`x-ratelimit-${kind}-reset`)))
    .filter((reset) => reset > now);
  return Math.ceil((resets.length ? Math.max(...resets) : now + 60_000) / 1000);
}

function firstLine(text) {
  return String(text).split('\n')[0].slice(0, 300);
}

/** One POST, retried once on a dropped connection or a 5xx before it counts as failed. */
async function send(fetch, key, query, variables) {
  const init = {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: key },
    body: JSON.stringify({ query, variables }),
  };
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(ENDPOINT, init);
      if (response.status < 500 || attempt === 2) return response;
    } catch (error) {
      if (attempt === 2) {
        throw new Error(`cannot reach Linear: ${firstLine(error.message)}`);
      }
    }
  }
}

/** A GraphQL client that never puts the key in an error, a log or the output. */
function linearClient({ fetch, key, now }) {
  return async function request(query, variables) {
    const response = await send(fetch, key, query, variables);
    const body = await response.json().catch(() => null);
    const errors = body?.errors ?? [];
    const codes = errors.map((error) => error.extensions?.code);
    if (response.status === 429 || codes.includes('RATELIMITED')) {
      throw new RateLimited(
        firstLine(errors[0]?.message ?? 'Linear rate limit reached'),
        resumeAfter(response.headers, now()),
      );
    }
    if (response.status === 401 || codes.includes('AUTHENTICATION_ERROR')) {
      throw new KeyError(
        `Linear rejected LINEAR_API_KEY (HTTP ${response.status}): check that the key is current`,
      );
    }
    if (!response.ok || errors.length || !body?.data) {
      const reason = errors[0]?.message ?? `HTTP ${response.status}`;
      throw new Error(`Linear returned an error: ${firstLine(reason)}`);
    }
    return body.data;
  };
}

export function parseCli(argv) {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        team: { type: 'string', multiple: true },
        project: { type: 'string' },
        json: { type: 'boolean' },
        limit: { type: 'string' },
        help: { type: 'boolean', short: 'h' },
      },
    });
  } catch (error) {
    throw new UsageError(error.message);
  }
  const { values, positionals } = parsed;
  if (values.help) return { help: true };
  const terms = [
    ...new Set(positionals.map((term) => term.trim()).filter(Boolean)),
  ];
  if (!terms.length) throw new UsageError('give at least one non-empty term');
  const tooLong = terms.find((term) => term.length > 1024);
  if (tooLong)
    throw new UsageError(
      `a term is over 1024 characters: ${tooLong.slice(0, 40)}…`,
    );
  const limit = values.limit === undefined ? 30 : Number(values.limit);
  if (!Number.isInteger(limit) || limit < 0) {
    throw new UsageError(
      `--limit takes a whole number, 0 for all, not ${values.limit}`,
    );
  }
  const teams = [
    ...new Set((values.team ?? []).map((team) => team.trim().toUpperCase())),
  ];
  if (teams.some((team) => !team))
    throw new UsageError('--team needs a team key');
  const project = values.project?.trim();
  if (values.project !== undefined && !project)
    throw new UsageError('--project needs a name');
  return { terms, teams, project, limit, json: Boolean(values.json) };
}

/** Fails on a team key or project name Linear does not know, so a typo is not an empty list. */
async function checkScope(request, { teams, project }) {
  if (!teams.length && !project) return;
  const data = await request(SCOPE_QUERY, {
    teams,
    project: project ?? null,
    withTeams: teams.length > 0,
    withProject: Boolean(project),
  });
  const known = new Set((data.teams?.nodes ?? []).map((team) => team.key));
  const unknown = teams.filter((team) => !known.has(team));
  if (unknown.length)
    throw new UsageError(`Linear has no team ${unknown.join(', ')}`);
  if (project && !data.projects?.nodes?.length) {
    throw new UsageError(`Linear has no project named "${project}"`);
  }
}

function searchFilter({ teams, project }) {
  const filter = {};
  if (teams.length) filter.team = { key: { in: teams } };
  if (project) filter.project = { name: { eqIgnoreCase: project } };
  return Object.keys(filter).length ? filter : null;
}

/** One term, every page up to the cap. A rate limit or a rejected key stops the whole run. */
async function search(request, term, filter) {
  const nodes = [];
  let after = null;
  try {
    for (;;) {
      const data = await request(SEARCH_QUERY, {
        term,
        first: Math.min(PAGE, CAP - nodes.length),
        after,
        filter,
      });
      const { pageInfo, nodes: page } = data.searchIssues;
      nodes.push(...page);
      if (!pageInfo.hasNextPage || !page.length) {
        return [{ term, status: 'ok', hits: nodes.length }, nodes];
      }
      if (nodes.length >= CAP) {
        return [{ term, status: 'truncated', hits: nodes.length }, nodes];
      }
      after = pageInfo.endCursor;
    }
  } catch (error) {
    if (error instanceof RateLimited || error instanceof KeyError) throw error;
    return [
      { term, status: 'failed', hits: nodes.length, error: error.message },
      nodes,
    ];
  }
}

function shorten(text, width = COMMENT_WIDTH) {
  const flat = String(text ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .join(' ');
  return flat.length <= width ? flat : `${flat.slice(0, width - 1)}…`;
}

function state(value) {
  return { name: value.name, type: value.type };
}

function lastComment(node) {
  const comment = node.comments?.nodes?.[0];
  if (!comment) return null;
  return {
    author: comment.user?.displayName ?? comment.botActor?.name ?? null,
    createdAt: comment.createdAt,
    body: shorten(comment.body),
  };
}

function pullRequest({ url, metadata = {} }) {
  return {
    number: metadata.number ?? Number(url.match(/\/pull\/(\d+)/)?.[1]),
    url,
    status: metadata.status ?? null,
    mergedAt: metadata.mergedAt ?? null,
    targetBranch: metadata.targetBranch ?? null,
  };
}

/** The compact entry for one issue: no description, by design. */
function describe(node) {
  const type = node.state.type;
  const canonical =
    type === 'duplicate'
      ? (node.relations?.nodes ?? []).find(
          (relation) => relation.type === 'duplicate',
        )?.relatedIssue
      : null;
  return {
    id: node.identifier,
    title: node.title,
    url: node.url,
    state: state(node.state),
    team: node.team?.key ?? null,
    project: node.project?.name ?? null,
    assignee: node.assignee?.displayName ?? null,
    updatedAt: node.updatedAt,
    archived: Boolean(node.archivedAt),
    terms: [],
    bestPosition: null,
    lastComment: CLOSED.has(type) ? lastComment(node) : null,
    duplicateOf: canonical
      ? {
          id: canonical.identifier,
          title: canonical.title,
          url: canonical.url,
          state: state(canonical.state),
        }
      : null,
    duplicates: [],
    pullRequests:
      type === 'completed'
        ? (node.attachments?.nodes ?? [])
            .filter(
              (attachment) =>
                attachment.sourceType === 'github' &&
                attachment.url.includes('/pull/'),
            )
            .map(pullRequest)
        : [],
    canonicalId: canonical?.id,
  };
}

/** Lists each Duplicate's canonical issue as a match of its own, following a chain a few steps. */
async function addCanonicals(request, matches) {
  for (let depth = 0; depth < CANONICAL_DEPTH; depth++) {
    const byId = new Map();
    for (const match of matches.values()) {
      if (match.canonicalId && !matches.has(match.duplicateOf.id)) {
        byId.set(match.canonicalId, match.duplicateOf.id);
      }
    }
    if (!byId.size) return;
    const data = await request(ISSUES_QUERY, { ids: [...byId.keys()] });
    for (const node of data.issues.nodes)
      matches.set(node.identifier, describe(node));
    // An issue Linear could not return still has its name and status on the duplicate.
    for (const identifier of byId.values()) {
      if (!matches.has(identifier)) matches.set(identifier, null);
    }
  }
}

function link(matches) {
  const list = [...matches.values()].filter(Boolean);
  for (const match of list) {
    if (!match.duplicateOf) continue;
    const canonical = matches.get(match.duplicateOf.id);
    if (!canonical) continue;
    canonical.duplicates.push(match.id);
  }
  for (const match of list) delete match.canonicalId;
  return list;
}

/** Terms that found the issue, or found a duplicate of it. */
function reach(match, byIdentifier, seen = new Set()) {
  if (seen.has(match.id)) return new Set();
  seen.add(match.id);
  const terms = new Set(match.terms);
  for (const id of match.duplicates) {
    for (const term of reach(byIdentifier.get(id), byIdentifier, seen))
      terms.add(term);
  }
  return terms;
}

/** The best position at which a term found the issue or a duplicate of it. */
function relevance(match, byIdentifier) {
  const positions = [
    match,
    ...match.duplicates.map((id) => byIdentifier.get(id)),
  ]
    .map((entry) => entry.bestPosition)
    .filter((position) => position !== null);
  return positions.length ? Math.min(...positions) : Infinity;
}

export function rank(list) {
  const byIdentifier = new Map(list.map((match) => [match.id, match]));
  const keyed = list.map((match) => ({
    match,
    terms: reach(match, byIdentifier).size,
    tier: relevance(match, byIdentifier) <= RELEVANT ? 0 : 1,
    order: ORDER[match.state.type] ?? 0,
    updated: Date.parse(match.updatedAt) || 0,
  }));
  keyed.sort(
    (a, b) =>
      b.terms - a.terms ||
      a.tier - b.tier ||
      a.order - b.order ||
      b.updated - a.updated,
  );
  return keyed.map(({ match }) => match);
}

export async function findDuplicates({ terms, teams, project }, request) {
  await checkScope(request, { teams, project });
  const filter = searchFilter({ teams, project });
  const searches = [];
  const matches = new Map();
  for (const term of terms) {
    const [entry, nodes] = await search(request, term, filter);
    searches.push(entry);
    for (const [index, node] of nodes.entries()) {
      if (!matches.has(node.identifier))
        matches.set(node.identifier, describe(node));
      const match = matches.get(node.identifier);
      if (match.terms.includes(term)) continue;
      match.terms.push(term);
      match.bestPosition = Math.min(match.bestPosition ?? Infinity, index + 1);
    }
  }
  const detailErrors = [];
  try {
    await addCanonicals(request, matches);
  } catch (error) {
    if (error instanceof RateLimited || error instanceof KeyError) throw error;
    // The duplicates whose canonical issue could not be listed.
    const missing = [...matches.values()].filter(
      (match) => match?.duplicateOf && !matches.get(match.duplicateOf.id),
    );
    for (const match of missing) match.detailsFailed = true;
    detailErrors.push({
      ids: missing.map((match) => match.id),
      error: error.message,
    });
  }
  const result = {
    complete:
      !detailErrors.length && searches.every((entry) => entry.status === 'ok'),
    scope: { teams, project: project ?? null },
    searches,
    matches: rank(link(matches)),
  };
  if (detailErrors.length) result.detailErrors = detailErrors;
  return result;
}

function count(number, noun, plural = `${noun}s`) {
  return `${number} ${number === 1 ? noun : plural}`;
}

function scopeLabel({ teams, project }) {
  const parts = [teams.length ? `team ${teams.join(', ')}` : 'every team'];
  if (project) parts.push(`project ${project}`);
  return parts.join(', ');
}

function renderPullRequest(pr) {
  const into = pr.targetBranch ? ` into ${pr.targetBranch}` : '';
  const when = pr.mergedAt ? ` ${pr.mergedAt.slice(0, 10)}` : '';
  return `    PR #${pr.number} ${pr.status ?? 'linked'}${into}${when}  ${pr.url}`;
}

function renderMatch(match, termCount) {
  const lines = [
    '',
    `${match.id}  ${match.state.name} (${match.state.type})  ${match.terms.length}/${termCount} terms  ${match.title}`,
    `    ${[
      match.url,
      match.team && `team ${match.team}`,
      match.project && `project ${match.project}`,
      match.assignee ? `assignee ${match.assignee}` : 'unassigned',
      match.archived && 'archived',
    ]
      .filter(Boolean)
      .join(' · ')}`,
  ];
  if (match.terms.length) {
    const terms = match.terms.map((term) => `'${term}'`).join(', ');
    lines.push(`    via: ${terms} (best hit #${match.bestPosition})`);
  }
  if (match.duplicates.length) {
    lines.push(`    canonical issue of: ${match.duplicates.join(', ')}`);
  }
  if (match.duplicateOf) {
    lines.push(
      `    duplicate of ${match.duplicateOf.id} (${match.duplicateOf.state.name})`,
    );
  } else if (match.state.type === 'duplicate') {
    lines.push('    no canonical issue recorded');
  }
  const type = match.state.type;
  lines.push(...match.pullRequests.map(renderPullRequest));
  if (type === 'completed' && !match.pullRequests.length) {
    lines.push('    no GitHub PR attached');
  }
  if (match.lastComment) {
    const { author, createdAt, body } = match.lastComment;
    lines.push(
      `    last comment, ${author ?? 'unknown'} ${createdAt.slice(0, 10)}: ${shorten(body, TEXT_COMMENT_WIDTH)}`,
    );
  } else if (CLOSED.has(type)) {
    lines.push(
      type === 'completed'
        ? '    no comments'
        : '    no comments: no closing reason recorded',
    );
  }
  return lines;
}

function renderSearch(entry) {
  if (entry.status === 'failed') {
    return `  '${entry.term}': FAILED after ${entry.hits} hits: ${entry.error}`;
  }
  if (entry.status === 'truncated') {
    return `  '${entry.term}': TRUNCATED: more than ${entry.hits} hits; narrow the term or the scope`;
  }
  return `  '${entry.term}': ${count(entry.hits, 'hit')}`;
}

export function render(result, limit) {
  const { searches, matches } = result;
  const verdict = result.complete
    ? 'complete'
    : 'INCOMPLETE: a short or empty list is not "no duplicates"';
  const lines = [
    `Linear, ${scopeLabel(result.scope)}: ${count(matches.length, 'match', 'matches')} for ${count(searches.length, 'term')} (${verdict})`,
  ];
  const shown = limit === 0 ? matches : matches.slice(0, limit);
  for (const match of shown) lines.push(...renderMatch(match, searches.length));
  if (shown.length < matches.length) {
    lines.push(
      '',
      `… ${matches.length - shown.length} more: --limit 0 prints all`,
    );
  }
  lines.push('', 'Searches:', ...searches.map(renderSearch));
  for (const { ids, error } of result.detailErrors ?? []) {
    lines.push(
      `  details of ${ids.join(', ')}: FAILED: ${error}; their closing reason, PRs or canonical issue are missing`,
    );
  }
  return lines.join('\n');
}

export async function main(argv, io = {}) {
  const {
    fetch = globalThis.fetch,
    env = process.env,
    now = Date.now,
    stdout = (text) => process.stdout.write(`${text}\n`),
    stderr = (text) => process.stderr.write(`${text}\n`),
  } = io;
  let options;
  try {
    options = parseCli(argv);
  } catch (error) {
    stderr(`linear-duplicates: ${error.message}\n\n${USAGE}`);
    return BAD_ARGUMENTS;
  }
  if (options.help) {
    stdout(USAGE);
    return 0;
  }
  const key = env.LINEAR_API_KEY?.trim();
  if (!key) {
    stderr(
      'linear-duplicates: LINEAR_API_KEY is not set. Set it to a Linear API key (Settings → Security & access → Personal API keys); in a cloud session the proxy fills it in.',
    );
    return KEY_ERROR;
  }
  const request = linearClient({ fetch, key, now });
  let result;
  try {
    result = await findDuplicates(options, request);
  } catch (error) {
    if (error instanceof RateLimited) {
      stdout(
        JSON.stringify({
          status: 'rate-limited',
          error: error.message,
          resumeAfterEpoch: error.resumeAfterEpoch,
        }),
      );
      return RATE_LIMITED;
    }
    if (error instanceof UsageError) {
      stderr(`linear-duplicates: ${error.message}`);
      return BAD_ARGUMENTS;
    }
    if (error instanceof KeyError) {
      stderr(`linear-duplicates: ${error.message}`);
      return KEY_ERROR;
    }
    stderr(`linear-duplicates: ${error.message}`);
    return INCOMPLETE;
  }
  stdout(
    options.json
      ? JSON.stringify(result, null, 2)
      : render(result, options.limit),
  );
  return result.complete ? 0 : INCOMPLETE;
}

const invoked = process.argv[1] && realpathSync(process.argv[1]);
if (invoked === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
