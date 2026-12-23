import { useEffect, useRef, useState } from 'react';
import { profile } from '../data/site';

const NAV = [
  { id: 'signal', label: 'Signal' },
  { id: 'work', label: 'Work' },
  { id: 'projects', label: 'Projects' },
  { id: 'open-source', label: 'Open Source' },
  { id: 'broadcast', label: 'Broadcast' },
  { id: 'record', label: 'Record' },
  { id: 'contact', label: 'Contact' },
];

export function HudNav() {
  const [active, setActive] = useState('');
  const [open, setOpen] = useState(false);
  const readout = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);

  // Scroll progress goes straight to the DOM: it changes every frame and
  // nothing else in the tree needs to know.
  useEffect(() => {
    let raf = 0;
    const write = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (readout.current) readout.current.textContent = String(Math.round(p * 100)).padStart(3, '0');
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(write);
    };
    write();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: '-40% 0px -55% 0px' },
    );
    for (const id of ['top', ...NAV.map((n) => n.id)]) {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className="hud">
      <a className="skip-link" href="#signal">
        Skip to content
      </a>
      <div className="hud-bar">
        <a className="hud-mark" href="#top" aria-label={`${profile.name}, back to top`}>
          <span className="hud-mark-dot" aria-hidden="true" />
          <span>D.Ghosh</span>
        </a>

        <nav className="hud-nav" aria-label="Sections">
          <ul id="hud-links" className={open ? 'is-open' : undefined}>
            {NAV.map((item, i) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  aria-current={active === item.id ? 'location' : undefined}
                  onClick={() => setOpen(false)}
                >
                  <span className="hud-num" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <p className="hud-progress" aria-hidden="true">
          <span>SCR</span>
          <span ref={readout}>000</span>
          <span>%</span>
        </p>

        <button
          type="button"
          className="hud-menu"
          aria-expanded={open}
          aria-controls="hud-links"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? 'Close' : 'Menu'}
        </button>
      </div>
      <span className="hud-track" aria-hidden="true">
        <span ref={bar} />
      </span>
    </header>
  );
}
