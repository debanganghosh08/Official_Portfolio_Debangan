import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'motion/react';

const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#/+_';

interface DecryptProps {
  text: string;
  className?: string;
}

/**
 * Resolves a heading out of noise, once, when it scrolls into view. The real
 * text is always in the DOM for assistive tech and for server rendering; the
 * scramble is a decorative twin that is hidden from the accessibility tree.
 */
export function Decrypt({ text, className }: DecryptProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(text);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { once: true, amount: 0.6 });

  useEffect(() => {
    if (!inView || reduce) return;
    const duration = Math.min(900, 320 + text.length * 30);
    const start = performance.now();
    let raf = 0;
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      if (frame++ % 2 === 0 || p === 1) {
        const solved = Math.floor(p * text.length);
        let next = '';
        for (let i = 0; i < text.length; i++) {
          next += i < solved || text[i] === ' ' ? text[i] : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        }
        setShown(next);
      }
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduce, text]);

  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{shown}</span>
    </span>
  );
}
