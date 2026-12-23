import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useInView } from 'motion/react';
import { useLenis } from 'lenis/react';
import { Icon } from '../components/Icon';
import { SectionHead } from '../components/SectionHead';
import {
  HOVER_PREVIEWS,
  LIFE_IMAGE_DIR,
  REEL_IMAGE_DIR,
  REEL_POSTER_SIZE,
  RADAR_MIN_EXP,
  RADAR_RINGS,
  REEL_VIDEO_DIR,
  channel,
  labels,
  life,
  reels,
  stats,
  type LifePhoto,
  type ReelPoster,
} from '../data/broadcast';

const pad = (n: number) => String(n).padStart(2, '0');

/** CSS custom properties, typed once so the inline styles below stay checked. */
type Vars = React.CSSProperties & Record<`--${string}`, string | number>;

/**
 * The Instagram glyph: rounded-square camera outline, lens and dot. One
 * gradient in user space runs across all three parts, warm at the bottom
 * left and violet-blue at the top right, as on the app icon.
 */
function InstagramGlyph() {
  const id = useId();
  const paint = `url(#${id})`;

  return (
    <svg className="bc-ig" viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={id} gradientUnits="userSpaceOnUse" cx="6.5" cy="25" r="27">
          <stop offset="0" stopColor="#FEDA75" />
          <stop offset="0.25" stopColor="#FA7E1E" />
          <stop offset="0.5" stopColor="#D62976" />
          <stop offset="0.75" stopColor="#962FBF" />
          <stop offset="1" stopColor="#4F5BD5" />
        </radialGradient>
      </defs>
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.4" stroke={paint} strokeWidth="2" />
      <circle cx="12" cy="12" r="4.3" stroke={paint} strokeWidth="2" />
      <circle cx="17.35" cy="6.65" r="1.25" fill={paint} />
    </svg>
  );
}

/*
  Radar geometry, in viewBox units. Spoke 0 points up and the rest follow
  clockwise. A figure sits at (log10(amount) - RADAR_MIN_EXP) decades from the
  centre, and the outermost ring is the full radius, so every spoke shares
  one scale and a point's distance can be read off the rings.
*/
const RADAR = { width: 400, height: 330, cx: 200, cy: 180, r: 104, labelGap: 9 } as const;
const RADAR_DECADES = Math.log10(RADAR_RINGS[RADAR_RINGS.length - 1].amount) - RADAR_MIN_EXP;
const SPOKES = stats.radar.length;

const radarRadius = (amount: number) => (RADAR.r * (Math.log10(amount) - RADAR_MIN_EXP)) / RADAR_DECADES;

function radarPoint(spoke: number, radius: number): [number, number] {
  const angle = (spoke / SPOKES) * Math.PI * 2;
  return [RADAR.cx + radius * Math.sin(angle), RADAR.cy - radius * Math.cos(angle)];
}

const fmt = (n: number) => n.toFixed(1);
const ringPath = (radius: number) =>
  stats.radar.map((_, i) => radarPoint(i, radius).map(fmt).join(',')).join(' ');
/** A viewBox coordinate as a percentage of the box, for the HTML labels laid over the drawing. */
const pct = (value: number, of: number) => `${((value / of) * 100).toFixed(2)}%`;

const RADAR_SHAPE = stats.radar.map((s, i) => radarPoint(i, radarRadius(s.amount)));
/** Which side of its spoke end a label hangs on, clockwise from the top. */
const LABEL_SIDES = ['top', 'right', 'bottom-right', 'bottom-left', 'left'] as const;
const RADAR_SUMMARY = `${channel.platform} channel figures as a radar chart on one log scale. ${stats.radar
  .map((s) => `${s.label}: ${s.value}`)
  .join('. ')}.`;

/**
 * The spider web. The drawing is one image with the five figures in its
 * label; the words around it are real text laid over the SVG, so they keep
 * their size when the web shrinks on a phone. The shape draws itself in
 * once, when the chart itself (not the block around it) scrolls into view.
 */
function Radar() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });

  return (
    <figure ref={ref} className="bc-radar" data-in={inView ? '' : undefined}>
      <div className="bc-radar-plot">
        <svg viewBox={`0 0 ${RADAR.width} ${RADAR.height}`} role="img" aria-label={RADAR_SUMMARY}>
          {RADAR_RINGS.map((ring) => (
            <polygon key={ring.label} className="bc-radar-ring" points={ringPath(radarRadius(ring.amount))} />
          ))}
          {stats.radar.map((s, i) => {
            const [x, y] = radarPoint(i, RADAR.r);
            return <line key={s.label} className="bc-radar-spoke" x1={RADAR.cx} y1={RADAR.cy} x2={fmt(x)} y2={fmt(y)} />;
          })}
          <polygon className="bc-radar-shape" points={RADAR_SHAPE.map((p) => p.map(fmt).join(',')).join(' ')} />
          {RADAR_SHAPE.map(([x, y], i) => (
            <circle key={stats.radar[i].label} className="bc-radar-dot" cx={fmt(x)} cy={fmt(y)} r="3.2" />
          ))}
        </svg>

        {/* The same figures are in the image label above, so these are for the eye only. */}
        <div className="bc-radar-text" aria-hidden="true">
          {RADAR_RINGS.map((ring) => (
            <span
              key={ring.label}
              className="bc-radar-tick"
              style={{
                left: pct(RADAR.cx, RADAR.width),
                top: pct(RADAR.cy - radarRadius(ring.amount), RADAR.height),
              }}
            >
              {ring.label}
            </span>
          ))}
          {stats.radar.map((s, i) => {
            const [x, y] = radarPoint(i, RADAR.r + RADAR.labelGap);
            return (
              <span
                key={s.label}
                className="bc-radar-label"
                data-side={LABEL_SIDES[i]}
                style={{ left: pct(x, RADAR.width), top: pct(y, RADAR.height) }}
              >
                <b>{s.value}</b>
                {s.label}
              </span>
            );
          })}
        </div>
      </div>
      <figcaption>{labels.radarScale}</figcaption>
    </figure>
  );
}

/** The channel readout: three headline figures and the radar, every figure plain text. */
function Stats() {
  return (
    <div className="bc-stats">
      <div className="bc-account">
        <h3 className="bc-stats-title">{labels.statsTitle}</h3>
        <p className="bc-id">
          <span>{channel.handle}</span>
          <span>{channel.displayLine}</span>
        </p>
        <dl className="bc-readout">
          {stats.tiles.map((tile) => (
            <div key={tile.label}>
              <dt>{tile.label}</dt>
              <dd>
                {tile.value}
                {tile.unit && <span> {tile.unit}</span>}
              </dd>
            </div>
          ))}
        </dl>
        <a className="btn bc-cta" href={channel.profileUrl} target="_blank" rel="noopener noreferrer">
          <span className="bc-cta-sheen" aria-hidden="true" />
          <InstagramGlyph />
          <span>{channel.cta}</span>
          <span className="sr-only"> ({labels.newTab})</span>
        </a>
      </div>

      <Radar />

      <p className="bc-source">{stats.source}</p>
    </div>
  );
}

/** How long the pointer has to rest on a card before its clip is asked for. */
const PREVIEW_INTENT_MS = 120;

/**
 * Read at the moment of the hover, not once at load, so a changed system
 * setting is honoured straight away. Touch screens, reduced motion and
 * Save-Data all get the poster only.
 */
function previewsAllowed(): boolean {
  if (!HOVER_PREVIEWS) return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (window.matchMedia('(hover: none)').matches) return false;
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  return connection?.saveData !== true;
}

/**
 * One reel. The poster is all that loads with the page: the <video> element,
 * and with it the request for the clip, only exists after the first hover or
 * keyboard focus. Leaving pauses and rewinds it, and the poster shows again.
 */
function ReelCard({ reel, index }: { reel: ReelPoster; index: number }) {
  const video = useRef<HTMLVideoElement>(null);
  const intent = useRef(0);
  const [mounted, setMounted] = useState(false);
  const [active, setActive] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => () => window.clearTimeout(intent.current), []);

  // Runs once the element exists, and again on every later hover.
  useEffect(() => {
    const el = video.current;
    if (!active || !el) return;
    el.muted = true;
    // A leave while the clip is still loading rejects with AbortError, and a
    // browser that refuses autoplay with NotAllowedError. Either way the
    // poster is still showing, which is the right fallback.
    el.play().catch(() => {});
  }, [active, mounted]);

  const start = () => {
    if (active || !previewsAllowed()) return;
    window.clearTimeout(intent.current);
    intent.current = window.setTimeout(() => {
      setMounted(true);
      setActive(true);
    }, PREVIEW_INTENT_MS);
  };

  const stop = () => {
    window.clearTimeout(intent.current);
    setActive(false);
    setPlaying(false);
    const el = video.current;
    if (el) {
      el.pause();
      el.currentTime = 0;
    }
  };

  const objectPosition = `50% ${reel.focusY}%`;

  return (
    <li className="bc-reel">
      <a
        href={reel.url}
        target="_blank"
        rel="noopener noreferrer"
        onPointerEnter={(e) => {
          if (e.pointerType !== 'touch') start();
        }}
        onPointerLeave={(e) => {
          if (!e.currentTarget.matches(':focus-visible')) stop();
        }}
        onFocus={(e) => {
          if (e.currentTarget.matches(':focus-visible')) start();
        }}
        onBlur={(e) => {
          if (!e.currentTarget.matches(':hover')) stop();
        }}
      >
        <span className="bc-reel-frame" data-playing={playing ? '' : undefined}>
          <img
            src={`${REEL_IMAGE_DIR}/${reel.file}.webp`}
            alt=""
            width={REEL_POSTER_SIZE.width}
            height={REEL_POSTER_SIZE.height}
            loading="lazy"
            decoding="async"
            draggable={false}
            style={{ objectPosition }}
          />
          {mounted && (
            <video
              ref={video}
              src={`${REEL_VIDEO_DIR}/${reel.file}.mp4`}
              muted
              loop
              playsInline
              preload="auto"
              disablePictureInPicture
              tabIndex={-1}
              aria-hidden="true"
              onPlaying={() => setPlaying(true)}
              style={{ objectPosition }}
            />
          )}
          {active && (
            <span className="bc-reel-state" aria-hidden="true">
              {playing ? 'Playing' : 'Play'}
            </span>
          )}
        </span>
        <span className="bc-reel-cap">
          <span className="bc-reel-idx" aria-hidden="true">
            R{pad(index + 1)}
          </span>
          <span className="bc-reel-title">{reel.title}</span>
        </span>
        <span className="sr-only"> ({labels.newTab})</span>
      </a>
    </li>
  );
}

interface RailView {
  first: number;
  last: number;
  atStart: boolean;
  atEnd: boolean;
}

/**
 * A native scroll-snap rail: touch, trackpad and keyboard all work without any
 * gesture code. The buttons only ask the browser to scroll by one card.
 */
function ReelRail() {
  const rail = useRef<HTMLUListElement>(null);
  const [view, setView] = useState<RailView>({ first: 0, last: 0, atStart: true, atEnd: false });

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const cards = Array.from(el.children) as HTMLElement[];
      const left = el.scrollLeft;
      const right = left + el.clientWidth;
      let first = -1;
      let last = -1;
      cards.forEach((card, i) => {
        if (card.offsetLeft >= left - 2 && card.offsetLeft + card.offsetWidth <= right + 2) {
          if (first < 0) first = i;
          last = i;
        }
      });
      // Narrower than one card: report the card under the leading edge.
      if (first < 0) {
        first = last = Math.max(0, cards.findIndex((card) => card.offsetLeft + card.offsetWidth > left + 2));
      }
      const next: RailView = {
        first,
        last,
        atStart: left <= 2,
        atEnd: left >= el.scrollWidth - el.clientWidth - 2,
      };
      setView((prev) =>
        prev.first === next.first &&
        prev.last === next.last &&
        prev.atStart === next.atStart &&
        prev.atEnd === next.atEnd
          ? prev
          : next,
      );
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    const ro = new ResizeObserver(queue);
    ro.observe(el);
    el.addEventListener('scroll', queue, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener('scroll', queue);
    };
  }, []);

  const step = (dir: 1 | -1) => {
    const el = rail.current;
    const cards = el?.children;
    if (!el || !cards || cards.length < 2) return;
    const pitch = (cards[1] as HTMLElement).offsetLeft - (cards[0] as HTMLElement).offsetLeft;
    // No `behavior` here: the rail's own CSS decides, so reduced motion is honoured.
    el.scrollBy({ left: dir * pitch });
  };

  const range = view.first === view.last ? pad(view.first + 1) : `${pad(view.first + 1)}\u2013${pad(view.last + 1)}`;

  return (
    <div className="bc-reels">
      <div className="wrap bc-rail-head">
        <h3 className="sub-title" id="bc-reels-title">
          {labels.reelsTitle}
        </h3>
        <div className="bc-rail-controls">
          <button type="button" onClick={() => step(-1)} disabled={view.atStart} aria-label="Previous reels">
            Prev
          </button>
          <span className="bc-rail-count" aria-hidden="true">
            {range} / {pad(reels.length)}
          </span>
          <button type="button" onClick={() => step(1)} disabled={view.atEnd} aria-label="Next reels">
            Next
          </button>
        </div>
      </div>

      {/* Sideways gestures stay with the rail; vertical ones still scroll the page. */}
      <ul ref={rail} className="bc-rail" aria-labelledby="bc-reels-title" data-lenis-prevent-horizontal="">
        {reels.map((reel, i) => (
          <ReelCard key={reel.file} reel={reel} index={i} />
        ))}
      </ul>
    </div>
  );
}

interface LightboxProps {
  photos: LifePhoto[];
  index: number;
  open: boolean;
  onStep: (dir: 1 | -1) => void;
  onClose: () => void;
}

/**
 * A native modal <dialog>: the browser puts it in the top layer, makes the
 * rest of the page inert, keeps focus inside and closes it on Escape. What is
 * left to do here is the page scroll lock and moving between photos.
 */
function Lightbox({ photos, index, open, onStep, onClose }: LightboxProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const lenis = useLenis();
  const photo = photos[index];

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    else if (!open && el.open) el.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    lenis?.stop();
    document.documentElement.classList.add('bc-locked');
    return () => {
      document.documentElement.classList.remove('bc-locked');
      lenis?.start();
    };
  }, [open, lenis]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') onStep(1);
    else if (e.key === 'ArrowLeft') onStep(-1);
    else return;
    e.preventDefault();
  };

  return (
    <dialog
      ref={dialog}
      className="bc-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer. Use the left and right arrow keys to move between photos."
      onClose={onClose}
      onKeyDown={onKeyDown}
      // A click on the dialog itself is a click on the backdrop around the photo.
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
    >
      {open && (
        <div className="bc-lightbox-inner">
          <div className="bc-lightbox-bar">
            <span aria-hidden="true">
              {pad(index + 1)} / {pad(photos.length)}
            </span>
            <button type="button" className="bc-lightbox-btn" onClick={() => dialog.current?.close()} autoFocus>
              <Icon name="close-outline" />
              <span>Close</span>
            </button>
          </div>

          <figure className="bc-lightbox-figure">
            <img
              key={photo.file}
              src={`${LIFE_IMAGE_DIR}/${photo.file}.webp`}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              decoding="async"
            />
            <figcaption aria-live="polite">
              <span className="sr-only">
                Photo {index + 1} of {photos.length}:{' '}
              </span>
              {photo.caption}
            </figcaption>
          </figure>

          <div className="bc-lightbox-nav">
            <button type="button" className="bc-lightbox-btn" onClick={() => onStep(-1)} aria-label="Previous photo">
              Prev
            </button>
            <button type="button" className="bc-lightbox-btn" onClick={() => onStep(1)} aria-label="Next photo">
              Next
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}

/**
 * A justified gallery: every photo keeps its own proportions and each row is
 * stretched to the full measure, so nothing is cropped. The boxes are sized
 * from the stored dimensions, not from the images, so nothing moves on load.
 */
function LifeGallery() {
  const [viewer, setViewer] = useState({ index: 0, open: false });
  const tiles = useRef<(HTMLButtonElement | null)[]>([]);

  const onStep = useCallback(
    (dir: 1 | -1) => setViewer((v) => ({ ...v, index: (v.index + dir + life.length) % life.length })),
    [],
  );
  const onClose = () => {
    setViewer((v) => ({ ...v, open: false }));
    // Hand focus back to the photo that was last on screen, not only the one that opened the viewer.
    tiles.current[viewer.index]?.focus();
  };

  return (
    <div className="wrap bc-life">
      <h3 className="sub-title" id="bc-life-title">
        {labels.lifeTitle}
      </h3>
      <ul className="bc-gallery" aria-labelledby="bc-life-title">
        {life.map((photo, i) => (
          <li key={photo.file} style={{ '--ar': (photo.width / photo.height).toFixed(4) } as Vars}>
            <button
              type="button"
              className="bc-shot"
              ref={(el) => {
                tiles.current[i] = el;
              }}
              aria-haspopup="dialog"
              onClick={() => setViewer({ index: i, open: true })}
            >
              <img
                src={`${LIFE_IMAGE_DIR}/${photo.file}.webp`}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                loading="lazy"
                decoding="async"
                draggable={false}
              />
              <span className="bc-shot-lock" aria-hidden="true" />
              <span className="bc-shot-tag">
                <span className="bc-shot-idx" aria-hidden="true">
                  {pad(i + 1)}
                </span>
                {photo.caption}
              </span>
              <span className="sr-only"> (open larger view)</span>
            </button>
          </li>
        ))}
      </ul>

      <Lightbox photos={life} index={viewer.index} open={viewer.open} onStep={onStep} onClose={onClose} />
    </div>
  );
}

export function Broadcast() {
  return (
    <section
      id="broadcast"
      className="section"
      aria-labelledby="broadcast-title"
      data-form="3"
      data-dim="0.14"
      data-dim-m="0.08"
    >
      <div className="wrap">
        <SectionHead index="05" title="Broadcast" kicker="Content & Life" id="broadcast-title" />
        <p className="bc-intro">{channel.intro}</p>
        <Stats />
      </div>

      <ReelRail />
      <LifeGallery />
    </section>
  );
}
