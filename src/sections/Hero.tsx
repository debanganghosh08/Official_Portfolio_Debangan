import snapshot from '../data/contributions.json';
import { SHOW_CLOSED_UNMERGED } from '../data/contributions.config';
import { summaryLine, type ContributionsSnapshot } from '../data/contributions';
import { experienceData, profile } from '../data/site';

const current = experienceData.find((r) => r.current);
const upstream = summaryLine((snapshot as ContributionsSnapshot).items, SHOW_CLOSED_UNMERGED);

export function Hero() {
  return (
    <section id="top" className="hero" aria-labelledby="hero-name" data-form="0" data-dim="1" data-dim-m="1">
      <div className="hero-inner">
        <p className="hero-kicker">
          <span className="hero-kicker-mark" aria-hidden="true" />
          {profile.title}
        </p>
        <h1 className="hero-name" id="hero-name">
          <span>Debangan</span>
          <span>Ghosh</span>
        </h1>
        <p className="hero-line">
          Software developer working on backend systems and applied AI, and contributing upstream to
          open source.
        </p>
        <div className="hero-actions">
          <a className="btn btn--solid" href="#projects">
            View projects
          </a>
          <a className="btn" href="#contact">
            Contact
          </a>
        </div>
      </div>

      <dl className="hero-readout">
        {current && (
          <div>
            <dt>Now</dt>
            <dd>
              {current.title}, {current.company}
            </dd>
          </div>
        )}
        <div>
          <dt>Upstream</dt>
          <dd>{upstream}</dd>
        </div>
        <div>
          <dt>Base</dt>
          <dd>{profile.location}</dd>
        </div>
      </dl>
    </section>
  );
}
