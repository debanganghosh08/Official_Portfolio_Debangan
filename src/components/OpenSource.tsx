import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import BorderGlow from './BorderGlow';
import ShinyText from './ShinyText';
import { Collapse } from './Collapse';
import { Icon } from './Icon';
import { crossFade, springRotate } from '../lib/motion';
import type { TabId } from '../lib/tabs';
import snapshot from '../data/contributions.json';
import { SHOW_CLOSED_UNMERGED, YEAR_NOTES } from '../data/contributions.config';
import {
  STATUS_LABEL,
  displayFor,
  formatDate,
  groupByYear,
  statusOf,
  summaryLine,
  type Contribution,
  type ContributionsSnapshot,
} from '../data/contributions';
import './OpenSource.css';

/**
 * Written by scripts/fetch-contributions.mjs on every build. The JSON infers
 * `state` as a plain string, so it is narrowed here once rather than at every
 * use.
 */
const SNAPSHOT = snapshot as ContributionsSnapshot;

/** Exported only so scripts/check-contributions.mjs can render one card on its own. */
export const PrCard: React.FC<{ item: Contribution }> = ({ item }) => {
  const status = statusOf(item);
  const display = displayFor(item.repo);

  return (
    // Same glow, palette and sizing as the Achievements cards, so the two tabs
    // read as one system.
    <BorderGlow
      as="li"
      borderRadius={14}
      backgroundColor="var(--eerie-black-1)"
      glowColor="45 100 72"
      colors={['#ffdb70', '#e5a13c', '#ff8f00']}
      edgeSensitivity={30}
      className="w-full"
      contentClassName="achievement-content relative z-[1]"
    >
      <div className="os-card-head">
        <p className="achievement-org" title={item.repo}>
          {display.name}
          {display.tag && <span className="os-tag">· {display.tag}</span>}
        </p>
        <span className={`os-badge os-badge--${status}`} data-status={status}>
          {STATUS_LABEL[status]}
        </span>
      </div>
      <h4 className="h4 achievement-title os-pr-title">
        <a className="os-pr-link" href={item.url} target="_blank" rel="noopener noreferrer">
          {item.title}
        </a>
      </h4>
      <p className="os-meta">
        #{item.number} · Opened <time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time>
      </p>
    </BorderGlow>
  );
};

/**
 * Closed work stays on the page because it is public history, but folded:
 * it is context for the live work above it, not the headline.
 */
const ClosedGroup: React.FC<{ year: number; items: Contribution[] }> = ({ year, items }) => {
  const [open, setOpen] = useState(false);
  const reduceMotion = useReducedMotion();
  const listId = `os-closed-${year}`;

  return (
    <div className="os-closed">
      <button
        type="button"
        className="os-closed-toggle"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={listId}
      >
        <span>Closed without merge ({items.length})</span>
        {/* The same chevron and spring the sidebar uses for its own fold. */}
        <motion.span
          style={{ display: 'block' }}
          animate={{ rotate: open ? 180 : 0 }}
          transition={reduceMotion ? crossFade : springRotate}
        >
          <Icon name="chevron-down" />
        </motion.span>
      </button>
      <Collapse open={open}>
        <ul id={listId} className="achievement-list os-closed-list">
          {items.map((item) => (
            <PrCard key={item.url} item={item} />
          ))}
        </ul>
      </Collapse>
    </div>
  );
};

interface OpenSourceProps {
  /** Defaults to the build-time snapshot; a fixture can be passed for checks. */
  data?: ContributionsSnapshot;
  showClosed?: boolean;
  /** Lets the footer link switch tabs without this page owning tab state. */
  onNavigate?: (tab: TabId) => void;
}

export const OpenSource: React.FC<OpenSourceProps> = ({
  data = SNAPSHOT,
  showClosed = SHOW_CLOSED_UNMERGED,
  onNavigate,
}) => {
  const reduceMotion = useReducedMotion();
  const years = groupByYear(data.items, showClosed);

  const goToAchievements = () => {
    onNavigate?.('achievements');
    // Mirrors the navbar: a hard jump to the top gives no sense of where the page went.
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  return (
    <article className="open-source active" data-page="open-source">
      <header>
        <h2 className="h2 article-title">
          <ShinyText text="Open Source Contributions" speed={3} />
        </h2>
      </header>

      <p className="os-summary">{summaryLine(data.items, showClosed)}</p>
      {data.generatedAt && (
        <p className="os-updated">
          Updated <time dateTime={data.generatedAt}>{formatDate(data.generatedAt)}</time>
        </p>
      )}

      {years.map(({ year, active, closed }) => (
        <section key={year} className="os-year" aria-labelledby={`os-year-${year}`}>
          <h3 className="h3 os-year-title" id={`os-year-${year}`}>
            {year}
          </h3>
          {YEAR_NOTES[year] && <p className="os-year-note">{YEAR_NOTES[year]}</p>}

          {active.length > 0 && (
            <ul className="achievement-list">
              {active.map((item) => (
                <PrCard key={item.url} item={item} />
              ))}
            </ul>
          )}
          {/* An empty year says so plainly instead of being padded out. */}
          {active.length === 0 && closed.length === 0 && (
            <p className="os-empty">No pull requests opened in {year} yet.</p>
          )}
          {closed.length > 0 && <ClosedGroup year={year} items={closed} />}
        </section>
      ))}

      {onNavigate && (
        <footer className="os-footer">
          <button type="button" className="achievement-link" onClick={goToAchievements}>
            See Achievements
          </button>
        </footer>
      )}
    </article>
  );
};
