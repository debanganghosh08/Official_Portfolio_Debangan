/**
 * Presentation settings for the Open Source tab. The data itself comes only
 * from GitHub (see scripts/fetch-contributions.mjs); nothing here adds,
 * removes or re-labels the outcome of a pull request.
 */

export interface RepoDisplay {
  /** Short, human name shown on the card in place of `owner/repo`. */
  name: string;
  /**
   * Set only where the repository itself says it is a CNCF project, so the
   * tag is a fact a stranger can check rather than a claim of affiliation.
   * kgateway's README calls it "a Cloud Native Computing Foundation sandbox
   * project"; volcano's describes itself as "Project under CNCF".
   */
  tag?: 'CNCF';
}

/** Repos not listed here fall back to their full `owner/repo` path. */
export const REPO_DISPLAY: Record<string, RepoDisplay> = {
  'kgateway-dev/kgateway': { name: 'kgateway', tag: 'CNCF' },
  'volcano-sh/volcano': { name: 'Volcano', tag: 'CNCF' },
  'google-parfait/jax_privacy': { name: 'JAX Privacy' },
  'openMF/community-ai': { name: 'Mifos Community AI' },
};

/**
 * Closed-without-merge PRs are real public history, so they stay visible, but
 * folded away under a count rather than given the same weight as live work.
 */
export const SHOW_CLOSED_UNMERGED = true;

/**
 * Years that always get a block, even before they hold a single PR, so the
 * current year is visible the moment it starts. Any other year that appears in
 * the data gets a block automatically.
 */
export const PINNED_YEARS = [2027, 2026];

/** A stated goal, worded as a goal: it is not a claim of selection. */
export const YEAR_NOTES: Record<number, string> = {
  2027: 'Goal for 2027: GSoC 2027 / LFX Mentorship via CNCF.',
};
