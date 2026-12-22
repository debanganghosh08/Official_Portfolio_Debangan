/**
 * Status control for the Open Source tab, without a test framework.
 *
 * Renders the real component to HTML (through Vite, so TSX and the JSON import
 * resolve exactly as in the app) with fixture data, and asserts that a PR is
 * only ever labelled "Merged" when it carries a `mergedAt`.
 *
 *   node scripts/check-contributions.mjs
 */
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const base = {
  repo: 'example/repo',
  title: 'Fixture',
  draft: false,
  createdAt: '2026-06-01T00:00:00Z',
  closedAt: null,
  mergedAt: null,
};
const fixtures = [
  // The spec's case: closed, no mergedAt.
  { ...base, number: 1, url: 'https://github.com/example/repo/pull/1', state: 'closed', closedAt: '2026-06-02T00:00:00Z' },
  // A lying state with no mergedAt must still not render as merged.
  { ...base, number: 2, url: 'https://github.com/example/repo/pull/2', state: 'merged' },
  // Only this one is genuinely merged.
  { ...base, number: 3, url: 'https://github.com/example/repo/pull/3', state: 'merged', mergedAt: '2026-06-03T00:00:00Z', closedAt: '2026-06-03T00:00:00Z' },
  { ...base, number: 4, url: 'https://github.com/example/repo/pull/4', state: 'open', draft: true },
  { ...base, number: 5, url: 'https://github.com/example/repo/pull/5', state: 'open' },
];

const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  logLevel: 'error',
});
let failed = false;
try {
  const { statusOf, STATUS_LABEL } = await server.ssrLoadModule('/src/data/contributions.ts');
  const { OpenSource, PrCard } = await server.ssrLoadModule('/src/components/OpenSource.tsx');

  const status = (n) => statusOf(fixtures.find((f) => f.number === n));
  assert.equal(status(1), 'closed');
  assert.equal(STATUS_LABEL[status(1)], 'Closed');
  assert.equal(status(2), 'closed');
  assert.equal(status(3), 'merged');
  assert.equal(status(4), 'draft');
  assert.equal(status(5), 'open');

  // Full tab render: closed PRs sit in a fold that starts shut.
  const html = renderToStaticMarkup(
    createElement(OpenSource, {
      data: { generatedAt: '2026-06-04T00:00:00Z', items: fixtures },
      showClosed: true,
    }),
  );
  const badges = [...html.matchAll(/data-status="(\w+)">([^<]+)</g)].map((m) => [m[1], m[2]]);
  // The fold is collapsed by default, so only the three non-closed cards render:
  // merged first, then open work (same date here, so higher number first).
  assert.deepEqual(badges, [
    ['merged', 'Merged'],
    ['open', 'Open · in review'],
    ['draft', 'Draft'],
  ]);
  assert.equal((html.match(/>Merged</g) ?? []).length, 1, 'exactly one Merged badge');
  assert.match(html, /Closed without merge \(2\)/);
  assert.match(html, /5 pull requests to 1 upstream project · 1 merged · 1 in review · 1 draft/);

  // Render the closed cards on their own, so the fold is not what hides "Merged".
  const cards = {};
  for (const n of [1, 2]) {
    const card = renderToStaticMarkup(createElement(PrCard, { item: fixtures[n - 1] }));
    assert.match(card, /data-status="closed">Closed</);
    assert.doesNotMatch(card, /Merged/i);
    cards[n] = card.match(/data-status="(\w+)">([^<]+)</).slice(1);
  }

  console.log('check-contributions: OK');
  console.log('  full tab badges:', JSON.stringify(badges));
  console.log('  closed card, no mergedAt (#1):', JSON.stringify(cards[1]));
  console.log('  state "merged" but no mergedAt (#2):', JSON.stringify(cards[2]));
} catch (err) {
  failed = true;
  console.error('check-contributions: FAILED');
  console.error(err);
} finally {
  await server.close();
}
process.exit(failed ? 1 : 0);
