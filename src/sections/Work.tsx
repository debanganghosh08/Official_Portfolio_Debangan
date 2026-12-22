import { useRef } from 'react';
import { motion, useInView, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { SectionHead } from '../components/SectionHead';
import { experienceData, skillGroups, type Role } from '../data/site';

function RoleItem({ item }: { item: Role }) {
  const ref = useRef<HTMLLIElement>(null);
  // "Locked" while the role sits in the middle band of the viewport.
  const locked = useInView(ref, { margin: '-30% 0px -45% 0px' });

  return (
    <li ref={ref} className="role" data-locked={locked ? '' : undefined}>
      <span className="role-mark" aria-hidden="true" />
      <div className="role-meta">
        <span>{item.date}</span>
        <span>{item.type}</span>
        {item.current && <span className="role-current">Current</span>}
        <span className="role-lock" aria-hidden="true">
          {locked ? 'Lock' : 'Scanning'}
        </span>
      </div>
      <div>
        <h3>{item.title}</h3>
        <p className="role-company">{item.company}</p>
        <p className="role-text">{item.text}</p>
      </div>
    </li>
  );
}

export function Work() {
  const list = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: list, offset: ['start 55%', 'end 55%'] });
  const top = useTransform(scrollYProgress, (p) => `${p * 100}%`);

  return (
    <section id="work" className="section" aria-labelledby="work-title" data-form="2" data-dim="0.16" data-dim-m="0.12">
      <div className="wrap">
        <SectionHead index="02" title="Work" kicker="Career" id="work-title" />

        <h3 className="sub-title">Experience</h3>
        <div className="roles" ref={list}>
          <span className="roles-rail" aria-hidden="true">
            {!reduce && <motion.span className="roles-scan" style={{ top }} />}
          </span>
          <ol className="roles-list">
            {experienceData.map((item) => (
              <RoleItem key={item.company} item={item} />
            ))}
          </ol>
        </div>

        <div className="skills">
          <h3 className="sub-title">Skills</h3>
          <ul className="skill-groups">
            {skillGroups.map((group) => (
              <li key={group.group}>
                <h4>{group.group}</h4>
                <ul className="tags">
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
