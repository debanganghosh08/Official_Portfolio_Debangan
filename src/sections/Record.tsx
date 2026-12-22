import { SectionHead } from '../components/SectionHead';
import { achievements, educationData } from '../data/site';

export function Record() {
  return (
    <section id="record" className="section" aria-labelledby="record-title" data-form="3" data-dim="0.3" data-dim-m="0.22">
      <div className="wrap">
        <SectionHead index="05" title="Record" kicker="Education & Achievements" id="record-title" />

        <div className="record-grid">
          <div>
            <h3 className="sub-title">Academic Background</h3>
            <ol className="record-list">
              {educationData.map((item) => (
                <li key={item.title}>
                  <p className="record-kicker">
                    <span>Education</span>
                    <span>{item.date}</span>
                  </p>
                  <h4>{item.title}</h4>
                  {item.subtitle && <p className="record-sub">{item.subtitle}</p>}
                  <p className="record-text">{item.text}</p>
                </li>
              ))}
            </ol>
          </div>

          <div>
            <h3 className="sub-title">Achievements</h3>
            <ul className="record-list">
              {achievements.map((item) => (
                <li key={item.title}>
                  <p className="record-kicker">
                    <span>{item.org}</span>
                  </p>
                  <h4>{item.title}</h4>
                  <p className="record-text">{item.detail}</p>
                  {item.link && (
                    <a className="link" href={item.link} target="_blank" rel="noopener noreferrer">
                      {item.linkLabel}
                      <span className="sr-only"> ({item.title}, opens in a new tab)</span>
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
