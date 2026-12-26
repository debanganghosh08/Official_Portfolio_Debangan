import { useEffect, useRef, useState } from 'react';
import { createInstrument, type Subject } from './instrument';

// Int16 xyz then Uint8 rgb per point. A new layout gets a new file name, so a
// cached copy of an older one is never read as this one.
const SUBJECT_URL = '/assets/cloud/subject-rgb.bin';
/** How long one download may take, and how many are tried, before the bust stands in. */
const SUBJECT_TIMEOUT = 20_000;
const SUBJECT_TRIES = 2;
/** Bytes per point in the binary: three Int16 coordinates, then one luminance byte. */
const STRIDE = 9;

/** Resolves to null on any failure. */
async function fetchSubject(signal: AbortSignal): Promise<Subject | null> {
  try {
    const res = await fetch(SUBJECT_URL, { signal });
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    const n = Math.floor(buf.byteLength / STRIDE);
    if (n < 1000 || n * STRIDE !== buf.byteLength) return null;
    return { pos: new Int16Array(buf, 0, n * 3), rgb: new Uint8Array(buf, n * 6, n * 3) };
  } catch {
    return null;
  }
}

/**
 * A slow connection waits on the poster for the portrait instead of settling
 * for the generic bust; null means every try really failed.
 */
async function loadSubject(unmounted: AbortSignal): Promise<Subject | null> {
  for (let i = 0; i < SUBJECT_TRIES && !unmounted.aborted; i++) {
    const s = await fetchSubject(AbortSignal.any([unmounted, AbortSignal.timeout(SUBJECT_TIMEOUT)]));
    if (s) return s;
  }
  return null;
}

interface Props {
  lite: boolean;
  animate: boolean;
  onReady: () => void;
  onFail: () => void;
}

/** Box sizes in px at a 900px-tall viewport, per form, per anchor. */
/** Form 0 boxes for the scanned subject and for the procedural fallback. */
const SCAN_SIZES = [[236, 300], [170, 110], [176, 150], [190, 128]];
const BUST_SIZES = [[270, 330], [170, 110], [180, 150], [150, 130]];
const SIZES = [
  BUST_SIZES,
  [[170, 290], [120, 120], [120, 120], [120, 120]],
  [[150, 150], [120, 120], [120, 120], [120, 120]],
  [[180, 160], [112, 112], [130, 84], [112, 112]],
  [[110, 60], [110, 60], [110, 60], [110, 60]],
];
const LABELS = [
  ['TRK-01 HEAD', 'TRK-02 NECK', 'TRK-03 SHOULDER', 'TRK-04 TORSO'],
  ['', '', '', ''],
  ['MERGE', '', '', ''],
  ['GATEWAY', 'SERVICE', 'INGRESS', 'SERVICE'],
  ['', '', '', ''],
];
const LAYER_NAMES = ['L0 INPUT', 'L1 HIDDEN 1', 'L2 HIDDEN 2', 'L3 HIDDEN 3', 'L4 OUTPUT'];
/**
 * Which boxes show on which form. The network (form 1) shows one box, and only
 * while the pointer has pulled its layers apart; that entry is filled in live.
 */
const SHOWN = [
  [1, 1, 1, 1],
  [0, 0, 0, 0],
  [1, 0, 0, 0],
  [1, 1, 1, 1],
  [0, 0, 0, 0],
];

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export default function InstrumentCanvas({ lite, animate, onReady, onFail }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // undefined while the scan is loading, null if it could not be loaded.
  const [subject, setSubject] = useState<Subject | null | undefined>(undefined);

  useEffect(() => {
    const abort = new AbortController();
    loadSubject(abort.signal).then((s) => {
      if (!abort.signal.aborted) setSubject(s);
    });
    return () => abort.abort();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || subject === undefined) return;
    const sizes = [subject ? SCAN_SIZES : BUST_SIZES, ...SIZES.slice(1)];

    // The stage layer (dimmed per section) and the tracking overlay are siblings
    // of the canvas; both are written to directly, every frame.
    const layerEl = canvas.parentElement;
    const hudEl = layerEl?.querySelector<HTMLElement>('.stage-hud') ?? null;
    const boxes = hudEl ? Array.from(hudEl.querySelectorAll<HTMLElement>('.trk')) : [];
    const slots = boxes.map((b) => Number(b.dataset.anchor));
    const labels = boxes.map((b) => b.querySelector<HTMLElement>('.trk-label'));
    const coords = boxes.map((b) => b.querySelector<HTMLElement>('.trk-xyz'));
    let labelKey = -1;
    let tick = 0;

    const onFrame = (a: Float32Array, f: number, explode: number, layer: number) => {
      const near = Math.round(f);
      const i0 = Math.min(sizes.length - 2, Math.floor(f));
      const t = smooth(0, 1, f - i0);
      const settle = 1 - Math.min(1, Math.abs(f - near) * 3.2);
      const k900 = canvas.clientHeight / 900;
      const key = near * 10 + (near === 1 ? layer : 0);
      if (key !== labelKey) {
        labelKey = key;
        labels.forEach((l, n) => {
          if (l) l.textContent = near === 1 && slots[n] === 0 ? LAYER_NAMES[layer] : LABELS[near][slots[n]];
        });
      }
      const writeCoords = tick++ % 6 === 0;
      for (let n = 0; n < boxes.length; n++) {
        const k = slots[n];
        const x = a[k * 4];
        const y = a[k * 4 + 1];
        const scale = a[k * 4 + 3] * k900;
        const w = (sizes[i0][k][0] + (sizes[i0 + 1][k][0] - sizes[i0][k][0]) * t) * scale;
        const h = (sizes[i0][k][1] + (sizes[i0 + 1][k][1] - sizes[i0][k][1]) * t) * scale;
        const el = boxes[n];
        el.style.width = `${w.toFixed(1)}px`;
        el.style.height = `${h.toFixed(1)}px`;
        el.style.transform = `translate3d(${(x - w / 2).toFixed(1)}px, ${(y - h / 2).toFixed(1)}px, 0)`;
        const shown = near === 1 && k === 0 ? explode : SHOWN[near][k];
        el.style.opacity = (settle * shown).toFixed(3);
        if (writeCoords && coords[n]) {
          coords[n]!.textContent = `x:${String(Math.round(x)).padStart(4, '0')} y:${String(Math.round(y)).padStart(4, '0')} z:${a[k * 4 + 2].toFixed(2)}`;
        }
      }
    };

    let instrument: ReturnType<typeof createInstrument>;
    try {
      instrument = createInstrument(canvas, {
        count: lite ? 15000 : 46000,
        subject,
        maxDpr: lite ? 1.25 : 1.5,
        animate,
        onFrame,
      });
    } catch {
      onFail();
      return;
    }

    /*
      Each section declares the form it wants and how bright the cloud may be
      behind it. The morph to the next section's form happens over the last
      stretch of scroll before that section arrives.
    */
    const narrow = window.matchMedia('(max-width: 899px)');
    let stops: { top: number; form: number; dim: number; lead: number }[] = [];
    const measure = () => {
      stops = Array.from(document.querySelectorAll<HTMLElement>('[data-form]')).map((el) => ({
        top: el.getBoundingClientRect().top + window.scrollY,
        form: Number(el.dataset.form),
        dim: Number((narrow.matches ? el.dataset.dimM : el.dataset.dim) ?? el.dataset.dim ?? 1),
        // How much scroll, in viewport heights, the morph into this stop takes.
        lead: Number(el.dataset.lead ?? 0.65),
      }));
    };

    let dim = 1;
    let hidden = document.hidden;
    const apply = () => {
      const vh = window.innerHeight;
      const y = window.scrollY + vh * 0.35;
      let i = 0;
      while (i < stops.length - 1 && stops[i + 1].top <= y) i++;
      const cur = stops[i];
      const next = stops[i + 1];
      let form = cur?.form ?? 0;
      dim = cur?.dim ?? 1;
      if (cur && next) {
        const t = smooth(next.top - vh * next.lead, next.top, y);
        form += (next.form - form) * t;
        dim += (next.dim - dim) * t;
      }
      // Reduced motion: no in-between states, each section simply shows its form.
      instrument.setForm(animate ? form : Math.round(form));
      if (layerEl) {
        layerEl.style.opacity = dim.toFixed(3);
        layerEl.style.visibility = dim < 0.02 ? 'hidden' : 'visible';
      }
      if (hudEl) hudEl.style.opacity = smooth(0.4, 0.75, dim).toFixed(3);
      // Nothing to see, nothing to draw.
      instrument.setRunning(dim >= 0.02 && !hidden);
    };

    let raf = 0;
    const onScroll = () => {
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          apply();
        });
    };
    const onResize = () => {
      instrument.resize();
      measure();
      apply();
    };
    const onVisibility = () => {
      hidden = document.hidden;
      apply();
    };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      instrument.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    };
    const onLeave = () => instrument.setPointer(null);
    const onContext = (e: Event) => e.preventDefault();

    // Section heights settle as fonts and images arrive.
    const ro = new ResizeObserver(() => {
      measure();
      apply();
    });
    ro.observe(document.body);

    measure();
    apply();
    onReady();

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibility);
    if (animate) {
      window.addEventListener('pointermove', onPointer, { passive: true });
      document.documentElement.addEventListener('pointerleave', onLeave);
    }
    canvas.addEventListener('contextmenu', onContext);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointermove', onPointer);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('contextmenu', onContext);
      instrument.dispose();
    };
  }, [lite, animate, subject, onReady, onFail]);

  return <canvas ref={canvasRef} className="stage-canvas" aria-hidden="true" />;
}
