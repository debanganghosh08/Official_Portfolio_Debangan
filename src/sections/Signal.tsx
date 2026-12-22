import { SectionHead } from '../components/SectionHead';
import { affiliations, profile, servicesData } from '../data/site';

export function Signal() {
  return (
    <section id="signal" className="section" aria-labelledby="signal-title" data-form="1" data-dim="0.9" data-dim-m="0.42">
      <div className="wrap">
        <SectionHead index="01" title="Signal" kicker="About me" id="signal-title" />

        <div className="signal-lead">
          <div className="subject">
            <figure className="subject-frame">
              <img src={profile.portrait} alt={profile.name} width="480" height="452" loading="lazy" decoding="async" />
              <i className="trk-c trk-c--tl" aria-hidden="true" />
              <i className="trk-c trk-c--tr" aria-hidden="true" />
              <i className="trk-c trk-c--bl" aria-hidden="true" />
              <i className="trk-c trk-c--br" aria-hidden="true" />
            </figure>
            <dl>
              <div>
                <dt>Name</dt>
                <dd>{profile.name}</dd>
              </div>
              <div>
                <dt>Role</dt>
                <dd>{profile.title}</dd>
              </div>
              <div>
                <dt>Base</dt>
                <dd>{profile.location}</dd>
              </div>
            </dl>
          </div>

          <div className="prose">
            <p>
              I am a software developer working on backend systems and applied AI, across roles as a
              software developer, backend engineer and AI engineer. I work mainly in Python,
              JavaScript, SQL and C++, with FastAPI, Docker, PyTorch and TensorFlow, and I am active
              on Kaggle where my best global ranking is 962. Earlier in 2026 I contributed to Google
              DeepMind&apos;s open-source JAX privacy repository and was{' '}
              <a
                className="link"
                href="https://arxiv.org/pdf/2602.17861#search=%22Debangan%20Ghosh%22"
                target="_blank"
                rel="noopener noreferrer"
              >
                acknowledged in one of their research papers
              </a>
              .
            </p>

            <p>
              Something I care about is making AI tooling genuinely useful inside a real codebase,
              rather than a novelty bolted on the side. Right now that means owning the engineering
              of SparqAI, a GTM ROI platform that went from a laptop to production this autumn, and
              building{' '}
              <a
                className="link"
                href="https://github.com/debanganghosh08/LORD_CLAUDE"
                target="_blank"
                rel="noopener noreferrer"
              >
                LORD
              </a>
              , an open-source harness that gives any IDE coding model the discipline of a senior
              engineer. Alongside those I keep two personal systems, a provider-independent digital
              twin and an agent-operated job-search pipeline, both built on the same rule: the durable
              value lives in the specification, the decisions and the tests, not in whichever model
              wrote the code. I am still early in my career and learning quickly, and I enjoy work
              where the hard part is understood properly before it gets built.
            </p>
          </div>
        </div>

        <div className="services" data-form="2" data-dim="0.8" data-dim-m="0.4" data-lead="0.34">
          <h3 className="sub-title">What I&apos;m doing</h3>
          <ul className="service-list">
            {servicesData.map((service, index) => (
              <li key={service.title}>
                <span className="service-num" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h4>{service.title}</h4>
                <p>{service.text}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="affiliations">
          <h3 className="sub-title">Contributions &amp; Internships</h3>
          <ul className="affiliation-list">
            {affiliations.map((item) => (
              <li key={item.name}>
                <img src={item.image} alt={item.name} loading="lazy" decoding="async" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
