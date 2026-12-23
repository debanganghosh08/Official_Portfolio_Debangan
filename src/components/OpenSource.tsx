import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Collapse } from './Collapse';
import { Icon } from './Icon';
import { SectionHead } from './SectionHead';
import { crossFade, springRotate } from '../lib/motion';
import snapshot from '../data/contributions.json';
import { CNCF_LOGO, SHOW_CLOSED_UNMERGED, YEAR_NOTES } from '../data/contributions.config';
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

/**
 * Written by scripts/fetch-contributions.mjs on every build. The JSON infers
 * `state` as a plain string, so it is narrowed here once rather than at every
 * use.
 */
const SNAPSHOT = snapshot as ContributionsSnapshot;

/** Exported only so scripts/check-contributions.mjs can render one row on its own. */
export const PrCard: React.FC<{ item: Contribution }> = ({ item }) => {
  const status = statusOf(item);
  const display = displayFor(item.repo);

  return (
    <li className="pr">
      <p className="pr-repo" title={item.repo}>
        {/* Decorative: the project name is the text right beside each mark. */}
        {display.logo && (
          <img className="pr-logo" src={display.logo} alt="" width={22} height={22} loading="lazy" decoding="async" />
        )}
        {display.name}
        {display.tag && (
          <span className="os-tag">
            ·{' '}
            <span className="os-tag-mark">
              {display.tag === 'CNCF' && (
                <img className="os-tag-logo" src={CNCF_LOGO} alt="" width={18} height={18} loading="lazy" decoding="async" />
              )}
              {display.tag}
            </span>
          </span>
        )}
      </p>
      <h4 className="pr-title">
        <a href={item.url} target="_blank" rel="noopener noreferrer">
          {item.title}
        </a>
      </h4>
      <span className={`os-badge os-badge--${status}`} data-status={status}>
        {STATUS_LABEL[status]}
      </span>
      <p className="pr-meta">
        #{item.number} · Opened <time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time>
      </p>
    </li>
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
        <motion.span
          style={{ display: 'block' }}
          animate={{ rotate: open ? 180 : 0 }}
          transition={reduceMotion ? crossFade : springRotate}
        >
          <Icon name="chevron-down" />
        </motion.span>
      </button>
      <Collapse open={open}>
        <ul id={listId} className="pr-list os-closed-list">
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
}

export const OpenSource: React.FC<OpenSourceProps> = ({
  data = SNAPSHOT,
  showClosed = SHOW_CLOSED_UNMERGED,
}) => {
  const years = groupByYear(data.items, showClosed);

  return (
    <section
      id="open-source"
      className="section"
      aria-labelledby="open-source-title"
      data-form="3"
      data-dim="0.8"
      data-dim-m="0.24"
    >
      <div className="wrap">
        <SectionHead index="04" title="Open Source" kicker="Upstream pull requests" id="open-source-title" />

        <p className="os-summary">{summaryLine(data.items, showClosed)}</p>
        {data.generatedAt && (
          <p className="os-updated">
            Updated <time dateTime={data.generatedAt}>{formatDate(data.generatedAt)}</time> from GitHub
          </p>
        )}

        {years.map(({ year, active, closed }) => (
          <section key={year} className="os-year" aria-labelledby={`os-year-${year}`}>
            <h3 className="os-year-title" id={`os-year-${year}`}>
              {year}
            </h3>
            {YEAR_NOTES[year] && <p className="os-year-note">{YEAR_NOTES[year]}</p>}

            {active.length > 0 && (
              <ul className="pr-list">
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
      </div>
    </section>
  );
};
