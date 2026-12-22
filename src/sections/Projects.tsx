import { useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { Icon } from '../components/Icon';
import { SectionHead } from '../components/SectionHead';
import { categories, projectsData, type Project } from '../data/site';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface FanCardProps {
  project: Project;
  index: number;
  count: number;
  pos: MotionValue<number>;
  step: MotionValue<number>;
  active: boolean;
  onSelect: (index: number) => void;
}

/** One card in the fan. Its whole pose is a function of its distance from the focus. */
function FanCard({ project, index, count, pos, step, active, onSelect }: FanCardProps) {
  const x = useTransform(() => {
    const d = index - pos.get();
    return Math.sign(d) * Math.pow(Math.abs(d), 0.86) * step.get();
  });
  const y = useTransform(pos, (p) => Math.min(Math.abs(index - p), 4) ** 2 * 6);
  const z = useTransform(pos, (p) => -Math.min(Math.abs(index - p), 4) * 120);
  const rotateY = useTransform(pos, (p) => clamp(index - p, -3, 3) * -21);
  const rotateZ = useTransform(pos, (p) => clamp(index - p, -3, 3) * 3.2);
  const opacity = useTransform(pos, (p) => 1 - clamp((Math.abs(index - p) - 3) / 1.2, 0, 1));
  const zIndex = useTransform(pos, (p) => 200 - Math.round(Math.abs(index - p) * 10));

  return (
    <motion.button
      type="button"
      className="fan-card"
      style={{ x, y, z, rotateY, rotateZ, opacity, zIndex }}
      data-active={active ? '' : undefined}
      aria-pressed={active}
      tabIndex={-1}
      onClick={() => onSelect(index)}
    >
      <figure>
        {project.featured && <span className="fan-badge">Flagship</span>}
        <img src={project.image} alt="" width="600" height="450" loading="lazy" decoding="async" draggable={false} />
      </figure>
      <span className="fan-caption">
        <span className="fan-caption-idx">
          {String(index + 1).padStart(2, '0')}/{String(count).padStart(2, '0')} · {project.category}
        </span>
        <span className="fan-caption-title">{project.title}</span>
      </span>
    </motion.button>
  );
}

export function Projects() {
  const [category, setCategory] = useState('all');
  const [active, setActive] = useState(0);
  const [dragging, setDragging] = useState(false);
  const reduce = useReducedMotion();
  const fan = useRef<HTMLDivElement>(null);
  const pos = useMotionValue(0);
  const step = useMotionValue(200);
  const drag = useRef({ pointer: -1, startX: 0, startPos: 0, moved: false });

  const items = projectsData.filter((p) => category === 'all' || p.category.toLowerCase() === category);
  const count = items.length;
  const current = items[Math.min(active, count - 1)];

  const go = (index: number) => {
    const next = clamp(Math.round(index), 0, count - 1);
    setActive(next);
    animate(pos, next, reduce ? { duration: 0 } : { type: 'spring', bounce: 0.12, duration: 0.55 });
  };

  const pickCategory = (cat: string) => {
    setCategory(cat.toLowerCase());
    setActive(0);
    pos.stop();
    pos.set(0);
  };

  // Card spacing follows the stage width.
  useEffect(() => {
    const el = fan.current;
    if (!el) return;
    const ro = new ResizeObserver(() => step.set(clamp(el.clientWidth * 0.19, 96, 236)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [step]);

  // Horizontal wheel and trackpad swipes spin the fan; vertical scroll is never captured.
  useEffect(() => {
    const el = fan.current;
    if (!el) return;
    let settle = 0;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      pos.stop();
      pos.set(clamp(pos.get() + e.deltaX / step.get(), 0, count - 1));
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        const next = clamp(Math.round(pos.get()), 0, count - 1);
        setActive(next);
        animate(pos, next, { type: 'spring', bounce: 0, duration: 0.35 });
      }, 110);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      window.clearTimeout(settle);
      el.removeEventListener('wheel', onWheel);
    };
  }, [count, pos, step]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pos.stop();
    drag.current = { pointer: e.pointerId, startX: e.clientX, startPos: pos.get(), moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (d.pointer !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    if (!d.moved) {
      if (Math.abs(dx) < 6) return;
      d.moved = true;
      setDragging(true);
      fan.current?.setPointerCapture(e.pointerId);
    }
    pos.set(clamp(d.startPos - dx / step.get(), -0.35, count - 0.65));
  };
  const onPointerEnd = (e: React.PointerEvent) => {
    const d = drag.current;
    if (d.pointer !== e.pointerId) return;
    d.pointer = -1;
    if (d.moved) {
      setDragging(false);
      go(pos.get());
    }
  };
  const onSelect = (index: number) => {
    // A drag that ends over a card is not a click on it.
    if (drag.current.moved) return;
    go(index);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') go(active + 1);
    else if (e.key === 'ArrowLeft') go(active - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(count - 1);
    else return;
    e.preventDefault();
  };

  return (
    <section id="projects" className="section projects" aria-labelledby="projects-title" data-form="2" data-dim="0" data-dim-m="0">
      <div className="wrap">
        <SectionHead index="03" title="Projects" kicker="Selected work" id="projects-title" />

        <ul className="filters" aria-label="Filter projects by category">
          {categories.map((cat) => (
            <li key={cat}>
              <button type="button" aria-pressed={category === cat.toLowerCase()} onClick={() => pickCategory(cat)}>
                {cat}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div
        ref={fan}
        className="fan"
        role="group"
        aria-roledescription="carousel"
        aria-label="Projects. Use the left and right arrow keys to move between cards."
        tabIndex={0}
        data-dragging={dragging ? '' : undefined}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        {items.map((project, index) => (
          <FanCard
            key={project.title}
            project={project}
            index={index}
            count={count}
            pos={pos}
            step={step}
            active={index === active}
            onSelect={onSelect}
          />
        ))}
      </div>

      <div className="wrap">
        <div className="fan-controls">
          <button type="button" onClick={() => go(active - 1)} disabled={active === 0} aria-label="Previous project">
            Prev
          </button>
          <span className="fan-count" aria-hidden="true">
            {String(active + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </span>
          <button type="button" onClick={() => go(active + 1)} disabled={active === count - 1} aria-label="Next project">
            Next
          </button>
        </div>
        <p className="fan-hint" aria-hidden="true">
          Drag, swipe or use the arrow keys
        </p>

        <motion.article
          key={current.title}
          className="project-detail panel"
          aria-live="polite"
          initial={{ opacity: 0, y: reduce ? 0 : 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduce ? 0.16 : 0.35, ease: 'easeOut' }}
        >
          <header className="project-detail-head">
            <p>
              {current.category}
              {current.featured && ' · Flagship'}
            </p>
            <h3>{current.title}</h3>
          </header>
          <div className="project-detail-body">
            <p>{current.description}</p>
            {current.highlights && (
              <ul className="tags" aria-label="Project highlights">
                {current.highlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
            {current.note && <p className="project-note">{current.note}</p>}
            {(current.link || current.repo) && (
              <div className="project-links">
                {current.link && (
                  <a className="btn" href={current.link} target="_blank" rel="noopener noreferrer">
                    <span>View live</span>
                    <Icon name="open-outline" />
                  </a>
                )}
                {current.repo && (
                  <a className="btn" href={current.repo} target="_blank" rel="noopener noreferrer">
                    <span>View on GitHub</span>
                    <Icon name="logo-github" />
                  </a>
                )}
              </div>
            )}
          </div>
        </motion.article>
      </div>
    </section>
  );
}
