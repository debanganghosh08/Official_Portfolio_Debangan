/**
 * Refreshes src/data/contributions.json from GitHub at build time.
 *
 * GitHub is the only source of truth for the Open Source tab, so this script
 * copies what the search API says and nothing else: no hand-written entries,
 * no local branches, no guessing at outcomes. `state` is `merged` only when
 * GitHub returns a `merged_at`; everything else is `open` or `closed`.
 *
 * It runs before every build, including Vercel's, which is why every failure
 * path keeps the committed snapshot and exits 0. A GitHub outage or rate limit
 * should cost a day of freshness, never a deploy.
 *
 * Env:
 *   GITHUB_TOKEN    optional; raises the search rate limit. Never required.
 *   GITHUB_API_URL  optional; defaults to https://api.github.com.
 */
import { existsSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const AUTHOR = 'debanganghosh08';
// Upstream only: PRs into my own repositories are not open-source contributions.
const QUERY = `author:${AUTHOR} is:pr -user:${AUTHOR}`;
const API = (process.env.GITHUB_API_URL || 'https://api.github.com').replace(/\/+$/, '');
const OUT = fileURLToPath(new URL('../src/data/contributions.json', import.meta.url));
const PER_PAGE = 100;
// The search API never returns more than 1,000 results.
const MAX_PAGES = 10;
const TIMEOUT_MS = 15_000;

function warn(message) {
  console.warn(`[contributions] WARNING: ${message}`);
}

/** The build imports the snapshot, so make sure one exists even on a cold failure. */
function keepExisting(reason) {
  warn(`${reason}. Keeping the existing snapshot.`);
  if (!existsSync(OUT)) {
    writeFileSync(OUT, `${JSON.stringify({ generatedAt: null, items: [] }, null, 2)}\n`);
    warn('No snapshot existed, so an empty one was written.');
  }
  process.exit(0);
}

async function fetchPage(page) {
  const url = `${API}/search/issues?q=${encodeURIComponent(QUERY)}&per_page=${PER_PAGE}&page=${page}`;
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'portfolio-contributions-fetch',
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  const res = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`GitHub returned HTTP ${res.status} for page ${page}`);
  const body = await res.json();
  if (!body || !Array.isArray(body.items) || typeof body.total_count !== 'number') {
    throw new Error(`unexpected response shape on page ${page}`);
  }
  // A partial result would silently drop PRs, which is worse than stale data.
  if (body.incomplete_results) throw new Error('GitHub reported incomplete_results');
  return body;
}

function toItem(raw) {
  const repo = String(raw.repository_url ?? '').split('/repos/')[1];
  const ok =
    raw.pull_request &&
    repo &&
    Number.isInteger(raw.number) &&
    typeof raw.title === 'string' &&
    typeof raw.html_url === 'string' &&
    (raw.state === 'open' || raw.state === 'closed') &&
    typeof raw.created_at === 'string';
  if (!ok) throw new Error(`unexpected item shape (${raw.html_url ?? 'no url'})`);

  const mergedAt = raw.pull_request.merged_at ?? null;
  return {
    repo,
    number: raw.number,
    title: raw.title,
    url: raw.html_url,
    state: mergedAt ? 'merged' : raw.state,
    draft: raw.draft === true,
    createdAt: raw.created_at,
    closedAt: raw.closed_at ?? null,
    mergedAt,
  };
}

async function main() {
  const items = [];
  let total = 0;
  for (let page = 1; page <= MAX_PAGES; page++) {
    const body = await fetchPage(page);
    total = body.total_count;
    items.push(...body.items.map(toItem));
    if (items.length >= total || body.items.length < PER_PAGE) break;
  }
  if (items.length !== total) {
    throw new Error(`collected ${items.length} items but GitHub reported ${total}`);
  }

  // Newest first; the number breaks ties deterministically.
  items.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.number - a.number);

  const json = `${JSON.stringify({ generatedAt: new Date().toISOString(), items }, null, 2)}\n`;
  // Write-then-rename, so an interrupted run can never leave half a file behind.
  const tmp = `${OUT}.tmp`;
  writeFileSync(tmp, json);
  renameSync(tmp, OUT);

  const count = (s) => items.filter((i) => i.state === s).length;
  console.log(
    `[contributions] ${items.length} PRs (open ${count('open')}, closed ${count('closed')}, merged ${count('merged')}) -> src/data/contributions.json`,
  );
}

try {
  await main();
} catch (err) {
  keepExisting(err instanceof Error ? err.message : String(err));
}
