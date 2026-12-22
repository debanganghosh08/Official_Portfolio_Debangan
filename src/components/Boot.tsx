import { useEffect, useState } from 'react';

const KEY = 'dg-boot';

function shouldBoot(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    if (sessionStorage.getItem(KEY)) return false;
  } catch {
    return false;
  }
  return true;
}

/**
 * CRT power-on. Runs once per session, lasts about a second, and any key or
 * click ends it early. Never shown under prefers-reduced-motion.
 */
export function Boot() {
  const [on, setOn] = useState(shouldBoot);

  useEffect(() => {
    if (!on) return;
    try {
      sessionStorage.setItem(KEY, '1');
    } catch {
      // Private mode: the boot simply replays next visit.
    }
    const end = () => setOn(false);
    const timer = window.setTimeout(end, 1150);
    window.addEventListener('keydown', end);
    window.addEventListener('pointerdown', end);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', end);
      window.removeEventListener('pointerdown', end);
    };
  }, [on]);

  if (!on) return null;
  return (
    <div className="boot" aria-hidden="true">
      <div className="boot-beam" />
      <p className="boot-line">
        <span>&gt; instrument online</span>
      </p>
    </div>
  );
}
