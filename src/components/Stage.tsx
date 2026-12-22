import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';

const InstrumentCanvas = lazy(() => import('../scene/InstrumentCanvas'));

type Mode = 'pending' | 'poster' | 'lite' | 'full';

/** `?gl=full|lite|poster` forces a mode, for checking each path by hand. */
function pickMode(): Mode {
  const forced = new URLSearchParams(window.location.search).get('gl');
  if (forced === 'full' || forced === 'lite' || forced === 'poster') return forced;

  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean };
    deviceMemory?: number;
  };
  if (nav.connection?.saveData) return 'poster';
  try {
    const probe = document.createElement('canvas');
    if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) return 'poster';
  } catch {
    return 'poster';
  }
  const lowPower =
    window.matchMedia('(pointer: coarse)').matches ||
    window.innerWidth < 768 ||
    (nav.hardwareConcurrency ?? 8) <= 4 ||
    (nav.deviceMemory ?? 8) <= 4;
  return lowPower ? 'lite' : 'full';
}

/**
 * The fixed backdrop: a static poster that is always there, the WebGL
 * instrument fading in over it once it has loaded, and the tracking overlay.
 * Purely decorative, so the whole layer is hidden from assistive tech.
 */
export function Stage() {
  const [mode, setMode] = useState<Mode>('pending');
  const [ready, setReady] = useState(false);
  const reduce = useReducedMotion();

  // Decide after first paint, so the scene never competes with the hero text.
  useEffect(() => {
    let idle = 0;
    const raf = requestAnimationFrame(() => {
      idle = window.setTimeout(() => setMode(pickMode()), 60);
    });
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(idle);
    };
  }, []);

  const onReady = useCallback(() => setReady(true), []);
  const onFail = useCallback(() => setMode('poster'), []);
  const gl = mode === 'full' || mode === 'lite';

  return (
    <div className="stage" aria-hidden="true" data-mode={mode} data-ready={ready && gl ? '' : undefined}>
      <div className="stage-poster" />
      <div className="stage-layer">
        {gl && (
          <Suspense fallback={null}>
            <InstrumentCanvas
              lite={mode === 'lite'}
              animate={!reduce}
              onReady={onReady}
              onFail={onFail}
            />
          </Suspense>
        )}
        <div className="stage-hud">
          {/* Three of the four cluster anchors get a box: four crowded the cloud. */}
          {[0, 2, 3].map((k) => (
            <div key={k} data-anchor={k} className={k % 2 === 0 ? 'trk trk--lock' : 'trk'}>
              <i className="trk-c trk-c--tl" />
              <i className="trk-c trk-c--tr" />
              <i className="trk-c trk-c--bl" />
              <i className="trk-c trk-c--br" />
              {k % 2 === 0 && <span className="trk-x" />}
              <span className="trk-tag">
                <span className="trk-label" />
                <span className="trk-xyz" />
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="stage-scan" />
    </div>
  );
}
