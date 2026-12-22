/**
 * Pure helpers behind the Open Source tab: status, grouping and the summary
 * line. Kept free of JSX and of the JSON import so the same rules can be
 * checked from plain Node (scripts/check-contributions.mjs) without a test
 * framework.
 */
import { PINNED_YEARS, REPO_DISPLAY, type RepoDisplay } from './contributions.config.ts';

export interface Contribution {
  repo: string;
  number: number;
  title: string;
  url: string;
  state: 'open' | 'closed' | 'merged';
  draft: boolean;
  createdAt: string;
  closedAt: string | null;
  mergedAt: string | null;
}

export interface ContributionsSnapshot {
  generatedAt: string | null;
  items: Contribution[];
}

export type StatusKey = 'merged' | 'open' | 'draft' | 'closed';

export const STATUS_LABEL: Record<StatusKey, string> = {
  merged: 'Merged',
  open: 'Open · in review',
  draft: 'Draft',
  closed: 'Closed',
};

/**
 * "Merged" is decided by `mergedAt` alone, never by `state`, so a malformed or
 * hand-edited entry can only ever under-claim. Anything not open and not
 * provably merged is "Closed".
 */
export function statusOf(item: Pick<Contribution, 'state' | 'draft' | 'mergedAt'>): StatusKey {
  if (item.mergedAt) return 'merged';
  if (item.state === 'open') return item.draft ? 'draft' : 'open';
  return 'closed';
}

export function displayFor(repo: string): RepoDisplay {
  return REPO_DISPLAY[repo] ?? { name: repo };
}

/** Year in UTC, so the grouping never depends on the visitor's time zone. */
export function yearOf(iso: string): number {
  return new Date(iso).getUTCFullYear();
}

/** e.g. "22 Dec 2026", in UTC for the same reason. */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export interface YearGroup {
  year: number;
  /** Merged first, then open and draft; newest first within each. */
  active: Contribution[];
  /** Closed without merge, newest first. */
  closed: Contribution[];
}

const RANK: Record<StatusKey, number> = { merged: 0, open: 1, draft: 1, closed: 2 };

export function groupByYear(items: Contribution[], showClosed: boolean): YearGroup[] {
  const years = new Set<number>(PINNED_YEARS);
  for (const item of items) years.add(yearOf(item.createdAt));

  return [...years]
    .sort((a, b) => b - a)
    .map((year) => {
      const inYear = items
        .filter((i) => yearOf(i.createdAt) === year)
        .sort(
          (a, b) =>
            RANK[statusOf(a)] - RANK[statusOf(b)] ||
            b.createdAt.localeCompare(a.createdAt) ||
            b.number - a.number,
        );
      return {
        year,
        active: inYear.filter((i) => statusOf(i) !== 'closed'),
        closed: showClosed ? inYear.filter((i) => statusOf(i) === 'closed') : [],
      };
    });
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * e.g. "16 pull requests to 4 upstream projects · 3 in review". Counts only
 * what the tab actually shows, and mentions merged work only once there is
 * some, so the line never draws attention to a zero.
 */
export function summaryLine(items: Contribution[], showClosed: boolean): string {
  const shown = showClosed ? items : items.filter((i) => statusOf(i) !== 'closed');
  if (shown.length === 0) return 'No upstream pull requests yet.';

  const count = (s: StatusKey) => shown.filter((i) => statusOf(i) === s).length;
  const projects = new Set(shown.map((i) => i.repo)).size;
  const parts = [
    `${plural(shown.length, 'pull request', 'pull requests')} to ${plural(projects, 'upstream project', 'upstream projects')}`,
  ];
  if (count('merged') > 0) parts.push(`${count('merged')} merged`);
  if (count('open') > 0) parts.push(`${count('open')} in review`);
  if (count('draft') > 0) parts.push(plural(count('draft'), 'draft', 'drafts'));
  return parts.join(' · ');
}
