/**
 * The instrument: one procedural point cloud that morphs between four forms
 * as the page scrolls (bust scan -> neural graph -> gateway topology -> signal
 * plane). Everything is generated here from a seeded RNG; there is no model
 * file, no texture and no footage.
 *
 * Plain factory rather than a React component, so three.js stays inside the
 * lazy chunk and the render loop is owned by exactly one object.
 */
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  LineBasicMaterial,
  LineSegments,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderer,
} from 'three';

export const ANCHOR_COUNT = 4;
export const FORM_COUNT = 4;

/**
 * A scanned subject for form 0, replacing the procedural bust: quantised
 * positions (world units * 32767 / 3) and one luminance byte per point.
 * Points are pre-shuffled, so any prefix is a uniform subsample.
 */
export interface Subject {
  pos: Int16Array;
  lum: Uint8Array;
}

export interface InstrumentOptions {
  count: number;
  /** When absent (the fetch failed), form 0 falls back to the procedural bust. */
  subject?: Subject | null;
  maxDpr: number;
  /** False under prefers-reduced-motion: one static frame, no loop. */
  animate: boolean;
  /** Called after every rendered frame with [x, y, depth, _] per anchor, in CSS px. */
  onFrame?: (anchors: Float32Array, form: number) => void;
}

export interface Instrument {
  setForm(form: number): void;
  setPointer(x: number, y: number): void;
  setRunning(running: boolean): void;
  resize(): void;
  dispose(): void;
}

/* ---------- seeded randomness ---------- */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const gauss = (rnd: () => number) => (rnd() + rnd() + rnd() + rnd() - 2) / 2;

type V3 = [number, number, number];

/* ---------- form 0: bust scan ---------- */

function bust(rnd: () => number, out: Float32Array, i: number): number {
  // Key light in head space: in front, a little above and to one side.
  const LX = 0.5;
  const LY = 0.42;
  const LZ = 0.76;
  const pick = rnd();
  let x: number;
  let y: number;
  let z: number;
  let lum: number;

  if (pick < 0.06) {
    // Dissolve: streaks trailing off behind the head, like a scan losing lock.
    const band = Math.floor(rnd() * 16);
    y = -1.1 + band * 0.17 + gauss(rnd) * 0.01;
    z = -0.55 - Math.pow(rnd(), 1.7) * 2.4;
    x = gauss(rnd) * 0.45;
    lum = 0.5 * (1 - Math.min(1, (-z - 0.55) / 2.4));
  } else if (pick < 0.64) {
    // Head: a shaped ellipsoid with a jaw taper, brow, sockets, nose and lips.
    const u = rnd() * 2 - 1;
    const th = rnd() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    const dx = s * Math.cos(th);
    const dy = u;
    const dz = s * Math.sin(th);
    x = dx * 0.7;
    y = dy * 0.96;
    z = dz * (dz < 0 ? 0.92 : 0.8);
    const jaw = smooth(0.0, -1, dy);
    x *= 1 - 0.3 * jaw;
    z *= 1 - 0.12 * jaw;
    lum = 0.03 + 0.97 * Math.pow(Math.max(0, dx * LX + dy * LY + dz * LZ), 1.5);
    if (dz > 0) {
      const nose = Math.exp(-((dx * dx) / 0.009 + ((dy + 0.1) * (dy + 0.1)) / 0.04));
      const brow = Math.exp(-((dy - 0.2) * (dy - 0.2)) / 0.006) * (Math.abs(dx) < 0.6 ? 1 : 0);
      const ex = Math.abs(dx) - 0.31;
      const socket = Math.exp(-((ex * ex) / 0.014 + ((dy - 0.09) * (dy - 0.09)) / 0.007));
      const lips = Math.exp(-((dx * dx) / 0.035 + ((dy + 0.44) * (dy + 0.44)) / 0.004));
      const chin = Math.exp(-((dx * dx) / 0.06 + ((dy + 0.78) * (dy + 0.78)) / 0.02));
      z += 0.14 * jaw + 0.31 * nose + 0.06 * brow - 0.09 * socket + 0.05 * lips + 0.07 * chin;
      lum *= 1 - 0.8 * socket;
      lum += 0.45 * nose + 0.18 * brow + 0.12 * lips;
      // Shadow under the nose and under the lower lip.
      lum *= 1 - 0.55 * Math.exp(-((dx * dx) / 0.02 + ((dy + 0.3) * (dy + 0.3)) / 0.003));
      lum *= 1 - 0.4 * Math.exp(-((dx * dx) / 0.04 + ((dy + 0.58) * (dy + 0.58)) / 0.004));
    }
    // Ears.
    x += Math.sign(dx) * 0.07 * Math.exp(-(((Math.abs(dx) - 0.97) ** 2) / 0.004 + (dy * dy) / 0.03 + (dz * dz) / 0.05));
    y += 0.62;
    // Lidar rings: a share of the points snap to horizontal slices.
    if (rnd() < 0.5) y = Math.round(y / 0.042) * 0.042;
  } else if (pick < 0.72) {
    // Neck.
    const th = rnd() * Math.PI * 2;
    const t = rnd();
    y = -0.16 - t * 0.5;
    x = Math.cos(th) * (0.29 + t * 0.03);
    z = Math.sin(th) * (0.31 + t * 0.03) - 0.08 + t * 0.03;
    lum = (0.06 + 0.6 * Math.pow(Math.max(0, Math.cos(th) * LX + Math.sin(th) * LZ), 1.2)) * (0.45 + 0.55 * t);
    if (rnd() < 0.5) y = Math.round(y / 0.042) * 0.042;
  } else {
    // Shoulders and chest, denser at the top so the bust fades downwards.
    const t = Math.pow(rnd(), 1.4);
    y = -0.6 - t * 1.0;
    const k = smooth(-0.6, -0.95, y);
    const w = 0.31 + 0.98 * k + 0.06 * t;
    const d = 0.33 + 0.17 * k;
    const th = rnd() * Math.PI * 2;
    x = Math.cos(th) * w;
    z = Math.sin(th) * d;
    let ny = 0.15;
    // Fill the top of the shoulders so they are a surface, not a rim.
    if (rnd() < 0.34) {
      const f = Math.sqrt(rnd());
      x *= f;
      z *= f;
      y = -0.6 - 0.35 * smooth(0.26, 1.15, Math.abs(x)) - 0.02 * rnd();
      ny = 0.9;
    }
    lum = 0.06 + 0.8 * Math.pow(Math.max(0, Math.cos(th) * 0.5 * LX + ny * LY + Math.sin(th) * LZ), 1.2);
    lum *= smooth(-1.62, -0.95, y);
    if (rnd() < 0.55) y = Math.round(y / 0.042) * 0.042;
  }

  out[i] = x + gauss(rnd) * 0.007;
  out[i + 1] = y + 0.3;
  out[i + 2] = z + gauss(rnd) * 0.007;
  return Math.min(1.25, Math.max(0, lum));
}

/* ---------- form 1: layered neural graph ---------- */

const LAYERS = [5, 8, 10, 8, 4];

function buildGraph(rnd: () => number) {
  const nodes: V3[][] = LAYERS.map((n, l) =>
    Array.from({ length: n }, (_, k): V3 => [
      (l - 2) * 1.12,
      (k - (n - 1) / 2) * 0.4,
      (rnd() - 0.5) * 0.6,
    ]),
  );
  const edges: [V3, V3][] = [];
  for (let l = 0; l < nodes.length - 1; l++) {
    // Each node feeds its three nearest neighbours in the next layer: enough
    // to read as a network, sparse enough to stay legible.
    const from = nodes[l];
    const to = nodes[l + 1];
    from.forEach((a, k) => {
      const mid = Math.round((k / Math.max(1, from.length - 1)) * (to.length - 1));
      for (const j of new Set([mid - 1, mid, mid + 1])) {
        if (j >= 0 && j < to.length) edges.push([a, to[j]]);
      }
    });
  }
  return { nodes, edges };
}

/* ---------- form 2: gateway and service topology ---------- */

function buildTopology() {
  const hub: V3 = [0, 0, 0];
  const ingress: V3 = [-2.45, 0, 0];
  const services: V3[] = [];
  const pods: V3[] = [];
  const edges: [V3, V3][] = [[ingress, [-0.46, 0, 0]]];
  const angles = [-60, 0, 60, 120, -120].map((d) => (d * Math.PI) / 180);
  angles.forEach((a, k) => {
    const s: V3 = [Math.cos(a) * 1.5, Math.sin(a) * 1.18, k % 2 ? 0.25 : -0.25];
    services.push(s);
    edges.push([[Math.cos(a) * 0.46, Math.sin(a) * 0.4, 0], s]);
    const fan = k % 2 === 0 ? 3 : 2;
    for (let p = 0; p < fan; p++) {
      const pa = a + (p - (fan - 1) / 2) * 0.55;
      const pod: V3 = [s[0] + Math.cos(pa) * 0.58, s[1] + Math.sin(pa) * 0.5, s[2]];
      pods.push(pod);
      edges.push([s, pod]);
    }
  });
  return { hub, ingress, services, pods, edges };
}

const CUBE_EDGES: [V3, V3][] = (() => {
  const c: V3[] = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) c.push([x, y, z]);
  const e: [V3, V3][] = [];
  for (let a = 0; a < 8; a++) {
    for (let b = a + 1; b < 8; b++) {
      const diff = [0, 1, 2].filter((k) => c[a][k] !== c[b][k]).length;
      if (diff === 1) e.push([c[a], c[b]]);
    }
  }
  return e;
})();

/* ---------- shaders ---------- */

const VERT = /* glsl */ `
attribute vec3 aP1;
attribute vec3 aP2;
attribute vec3 aP3;
attribute vec4 aR;
attribute vec3 aE;
uniform float uF;
uniform float uTime;
uniform float uPx;
uniform float uMotion;
uniform float uGain;
uniform float uSize;
varying float vAlpha;
varying float vTone;
varying vec2 vNdc;

float hash(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float seg(float i){
  float t = clamp(uF - i, 0.0, 1.0);
  t = clamp(t * 1.7 - aR.x * 0.7, 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}
void main(){
  float s0 = seg(0.0), s1 = seg(1.0), s2 = seg(2.0);
  vec3 p = mix(position, aP1, s0);
  p = mix(p, aP2, s1);
  p = mix(p, aP3, s2);

  float transit = sin(s0 * 3.14159) + sin(s1 * 3.14159) + sin(s2 * 3.14159);
  vec3 n = vec3(sin(aR.x * 40.0 + uTime * 0.7), cos(aR.y * 37.0 + uTime * 0.6), sin(aR.z * 51.0 + uTime * 0.5));
  p += n * (0.006 * uMotion + transit * 0.34 * (0.25 + aR.y));
  float sw = transit * (aR.z - 0.5) * 1.4;
  p.xz = mat2(cos(sw), -sin(sw), sin(sw), cos(sw)) * p.xz;

  // Slice glitch on the bust only, in short bursts.
  float head = 1.0 - clamp(uF, 0.0, 1.0);
  float band = floor(p.y * 9.0 + 20.0);
  float burst = step(0.72, sin(uTime * 0.83) * sin(uTime * 0.37 + 1.3));
  float g = step(0.86, hash(band + floor(uTime * 5.0))) * burst * head * uMotion;
  p.x += g * (hash(band * 3.7) - 0.5) * 0.34;

  // Signal plane ripple.
  p.y += s2 * 0.07 * sin(p.x * 1.9 + uTime * 0.8) * cos(p.z * 1.6 - uTime * 0.5) * uMotion;

  // Pulses travelling along graph and route edges.
  float w0 = s0 * (1.0 - s1) * step(0.0, aE.x);
  float w1 = s1 * (1.0 - s2) * step(0.0, aE.y);
  float ph = w0 * aE.x + w1 * aE.y;
  float pulse = (w0 + w1) * smoothstep(0.86, 1.0, sin(ph * 6.2832 - uTime * 2.2 + aE.z * 6.2832) * 0.5 + 0.5) * uMotion;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  vNdc = gl_Position.xy / gl_Position.w;
  gl_PointSize = uPx * uSize * (0.55 + aR.y * 1.05) * (1.0 + pulse * 1.6) / -mv.z;
  vAlpha = uGain * smoothstep(11.5, 5.0, -mv.z) * mix(0.03 + 1.45 * aR.w, 0.5 + 0.5 * aE.z, s0) * (1.0 + pulse * 1.8) * (1.0 - 0.45 * g);
  vTone = aR.z;
}
`;

const FRAG = /* glsl */ `
precision mediump float;
uniform vec3 uIce;
uniform vec3 uBone;
varying float vAlpha;
varying float vTone;
varying vec2 vNdc;
float disc(vec2 c){ return smoothstep(0.5, 0.1, length(c)); }
void main(){
  vec2 c = gl_PointCoord - 0.5;
  // Lens fringe: channels separate towards the edge of the frame.
  vec2 o = vNdc * 0.11;
  vec3 a = vec3(disc(c - o), disc(c), disc(c + o));
  vec3 col = mix(uIce, uBone, step(0.58, vTone));
  col = mix(col, vec3(1.0), step(0.965, vTone));
  gl_FragColor = vec4(col * a * vAlpha, 1.0);
}
`;

/* ---------- factory ---------- */

export function createInstrument(canvas: HTMLCanvasElement, opts: InstrumentOptions): Instrument {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: false,
    alpha: true,
    powerPreference: 'high-performance',
    stencil: false,
    depth: false,
  });
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const camera = new PerspectiveCamera(34, 1, 0.1, 40);
  camera.position.set(0, 0, 8);
  const group = new Group();
  scene.add(group);

  const N = opts.count;
  const rnd = mulberry32(20261222);
  const p0 = new Float32Array(N * 3);
  const p1 = new Float32Array(N * 3);
  const p2 = new Float32Array(N * 3);
  const p3 = new Float32Array(N * 3);
  const aR = new Float32Array(N * 4);
  const aE = new Float32Array(N * 3);

  const subject = opts.subject ?? null;
  const graph = buildGraph(rnd);
  const topo = buildTopology();
  const flatNodes = graph.nodes.flat();

  const along = (out: Float32Array, i: number, a: V3, b: V3, t: number, j: number) => {
    out[i] = a[0] + (b[0] - a[0]) * t + gauss(rnd) * j;
    out[i + 1] = a[1] + (b[1] - a[1]) * t + gauss(rnd) * j;
    out[i + 2] = a[2] + (b[2] - a[2]) * t + gauss(rnd) * j;
  };

  for (let n = 0; n < N; n++) {
    const i = n * 3;
    let lum: number;
    if (subject && n < subject.lum.length) {
      p0[i] = (subject.pos[i] / 32767) * 3;
      p0[i + 1] = (subject.pos[i + 1] / 32767) * 3;
      p0[i + 2] = (subject.pos[i + 2] / 32767) * 3;
      lum = subject.lum[n] / 255;
    } else {
      lum = bust(rnd, p0, i);
    }

    // Graph.
    aE[i] = -1;
    aE[i + 1] = -1;
    aE[i + 2] = rnd();
    if (rnd() < 0.3) {
      const node = flatNodes[Math.floor(rnd() * flatNodes.length)];
      const r = 0.075 * Math.cbrt(rnd());
      const u = rnd() * 2 - 1;
      const th = rnd() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      p1[i] = node[0] + r * s * Math.cos(th);
      p1[i + 1] = node[1] + r * u;
      p1[i + 2] = node[2] + r * s * Math.sin(th);
    } else {
      const e = graph.edges[Math.floor(rnd() * graph.edges.length)];
      const t = rnd();
      along(p1, i, e[0], e[1], t, 0.004);
      aE[i] = t;
    }

    // Topology.
    const q = rnd();
    if (q < 0.17) {
      // Gateway: a double ring.
      const th = rnd() * Math.PI * 2;
      const R = rnd() < 0.6 ? 0.46 : 0.3;
      p2[i] = Math.cos(th) * R + gauss(rnd) * 0.008;
      p2[i + 1] = Math.sin(th) * R * 0.87 + gauss(rnd) * 0.008;
      p2[i + 2] = gauss(rnd) * 0.03;
    } else if (q < 0.45) {
      // Services: wire cubes.
      const s = topo.services[Math.floor(rnd() * topo.services.length)];
      const e = CUBE_EDGES[Math.floor(rnd() * CUBE_EDGES.length)];
      const t = rnd();
      const h = 0.17;
      p2[i] = s[0] + (e[0][0] + (e[1][0] - e[0][0]) * t) * h;
      p2[i + 1] = s[1] + (e[0][1] + (e[1][1] - e[0][1]) * t) * h;
      p2[i + 2] = s[2] + (e[0][2] + (e[1][2] - e[0][2]) * t) * h;
    } else if (q < 0.58) {
      // Pods: small clusters.
      const s = topo.pods[Math.floor(rnd() * topo.pods.length)];
      const r = 0.07 * Math.cbrt(rnd());
      const u = rnd() * 2 - 1;
      const th = rnd() * Math.PI * 2;
      const sn = Math.sqrt(1 - u * u);
      p2[i] = s[0] + r * sn * Math.cos(th);
      p2[i + 1] = s[1] + r * u;
      p2[i + 2] = s[2] + r * sn * Math.sin(th);
    } else if (q < 0.9) {
      // Routes.
      const e = topo.edges[Math.floor(rnd() * topo.edges.length)];
      const t = rnd();
      along(p2, i, e[0], e[1], t, 0.004);
      aE[i + 1] = t;
    } else {
      // Outer orbit, dashed.
      const th = (Math.floor(rnd() * 90) / 90) * Math.PI * 2 + rnd() * 0.035;
      p2[i] = Math.cos(th) * 2.35;
      p2[i + 1] = Math.sin(th) * 1.85;
      p2[i + 2] = -0.3;
    }

    // Signal plane: a terrain wireframe.
    let gx = (rnd() * 2 - 1) * 4.6;
    let gz = (rnd() * 2 - 1) * 3.2;
    if (rnd() < 0.5) gx = Math.round(gx / 0.23) * 0.23;
    else gz = Math.round(gz / 0.23) * 0.23;
    p3[i] = gx;
    p3[i + 1] = -1.05 + 0.16 * Math.sin(gx * 1.3) * Math.cos(gz * 1.1);
    p3[i + 2] = gz;

    const r4 = n * 4;
    aR[r4] = rnd();
    aR[r4 + 1] = rnd();
    aR[r4 + 2] = rnd();
    aR[r4 + 3] = lum;
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(p0, 3));
  geometry.setAttribute('aP1', new BufferAttribute(p1, 3));
  geometry.setAttribute('aP2', new BufferAttribute(p2, 3));
  geometry.setAttribute('aP3', new BufferAttribute(p3, 3));
  geometry.setAttribute('aR', new BufferAttribute(aR, 4));
  geometry.setAttribute('aE', new BufferAttribute(aE, 3));

  const material = new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      uF: { value: 0 },
      uTime: { value: 0 },
      uPx: { value: 30 },
      uMotion: { value: opts.animate ? 1 : 0 },
      uGain: { value: 0.8 },
      uSize: { value: 1 },
      uIce: { value: new Color('#A9CCFF') },
      uBone: { value: new Color('#E9E7E2') },
    },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  group.add(points);

  const makeLines = (edges: [V3, V3][]) => {
    const arr = new Float32Array(edges.length * 6);
    edges.forEach((e, k) => {
      arr.set(e[0], k * 6);
      arr.set(e[1], k * 6 + 3);
    });
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(arr, 3));
    const m = new LineBasicMaterial({
      color: 0xa9ccff,
      transparent: true,
      opacity: 0,
      blending: AdditiveBlending,
      depthTest: false,
      depthWrite: false,
    });
    const l = new LineSegments(g, m);
    l.frustumCulled = false;
    l.visible = false;
    group.add(l);
    return l;
  };
  const graphLines = makeLines(graph.edges);
  const topoLines = makeLines(topo.edges);

  /* Cluster anchors the HUD boxes follow, per form. */
  const anchors: V3[][] = [
    subject
      ? [
          [0.04, 0.52, 0.25],
          [0, -0.3, 0.1],
          [-0.66, -0.82, 0.1],
          [0.5, -1.12, 0.2],
        ]
      : [
          [0, 0.92, 0.3],
          [0, -0.12, 0.1],
          [-1.05, -0.72, 0],
          [0.85, -0.95, 0.1],
        ],
    [
      [-2.24, 0, 0],
      [0, 1.0, 0],
      [2.24, 0, 0],
      [1.12, -1.0, 0],
    ],
    [
      [0, 0, 0],
      topo.services[1],
      [-2.2, 0, 0],
      topo.services[3],
    ],
    [
      [0, -1.05, 0],
      [2, -1.05, 0],
      [-2, -1.05, 0],
      [1, -1.05, 1],
    ],
  ];

  // The scan is a relief of a front-facing portrait, so it stays near frontal;
  // the procedural bust reads best in profile.
  const baseRotY = [subject ? -0.24 : -1.08, 0.42, 0, 0];
  const baseRotX = [0.02, 0.1, 0.12, 0.2];
  const wideX0 = subject ? 1.12 : 1;
  const wideY0 = subject ? 0.1 : -0.12;
  const wideS0 = subject ? 1.08 : 1.12;
  const tallY0 = subject ? 1.1 : 0.95;
  const tallS0 = subject ? 0.66 : 0.62;
  const gain0 = subject ? 0.62 : 0.8;

  let form = 0;
  let shownForm = 0;
  let pointerX = 0;
  let pointerY = 0;
  let px = 0;
  let py = 0;
  let running = false;
  let raf = 0;
  let width = 1;
  let height = 1;
  let disposed = false;
  const t0 = performance.now();
  const out = new Float32Array(ANCHOR_COUNT * 4);
  const v = new Vector3();

  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const sample = (arr: number[], f: number) => {
    const i = Math.min(arr.length - 2, Math.floor(f));
    return lerp(arr[i], arr[i + 1], smooth(0, 1, f - i));
  };

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, opts.maxDpr);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    material.uniforms.uPx.value = (height * dpr) / 26;
    if (!running) frame();
  }

  function layout(f: number) {
    const wide = width / height > 1.05;
    if (wide) {
      // Subject on the right, copy on the left.
      const shift = Math.min(1.9, 0.9 + (width / height - 1.05) * 1.1);
      group.position.set(shift * sample([wideX0, 1.3, 1.36, 0], f), sample([wideY0, 0, 0, -0.6], f), 0);
      group.scale.setScalar(sample([wideS0, 0.74, 0.68, 1.1], f));
    } else {
      const s = Math.min(1, 0.52 + (width / height) * 0.62);
      group.position.set(sample([0.1, 0, 0, 0], f), sample([tallY0, 1.0, 1.0, -0.2], f), 0);
      group.scale.setScalar(s * sample([tallS0, 0.6, 0.6, 0.9], f));
    }
  }

  function frame() {
    if (disposed) return;
    const time = opts.animate ? (performance.now() - t0) / 1000 : 4.2;
    // Ease towards the scroll target so a fast flick still reads as a morph.
    shownForm = opts.animate ? shownForm + (form - shownForm) * 0.085 : form;
    if (Math.abs(form - shownForm) < 0.0005) shownForm = form;
    px += (pointerX - px) * 0.06;
    py += (pointerY - py) * 0.06;

    const f = shownForm;
    material.uniforms.uF.value = f;
    material.uniforms.uTime.value = time;
    material.uniforms.uGain.value = sample([gain0, 0.4, 0.4, 0.55], f);
    layout(f);
    // While the scan is showing, point size follows the group scale a little so
    // a small subject does not clog. The other forms and the bust are untouched.
    const scan = subject ? Math.max(0, 1 - f) : 0;
    const fit = 1 + scan * (0.6 * Math.min(1.2, group.scale.x) - 0.6);
    material.uniforms.uSize.value = sample([1, 0.72, 0.72, 0.85], f) * fit;
    const sway = opts.animate ? Math.sin(time * 0.23) * 0.07 : 0;
    group.rotation.y = sample(baseRotY, f) + sway + px * 0.3;
    group.rotation.x = sample(baseRotX, f) - py * 0.16;

    const g1 = Math.max(0, 1 - Math.abs(f - 1) * 2.4);
    const g2 = Math.max(0, 1 - Math.abs(f - 2) * 2.4);
    graphLines.visible = g1 > 0.01;
    topoLines.visible = g2 > 0.01;
    (graphLines.material as LineBasicMaterial).opacity = g1 * 0.2;
    (topoLines.material as LineBasicMaterial).opacity = g2 * 0.3;

    renderer.render(scene, camera);

    if (opts.onFrame) {
      const i0 = Math.min(FORM_COUNT - 2, Math.floor(f));
      const t = smooth(0, 1, f - i0);
      for (let k = 0; k < ANCHOR_COUNT; k++) {
        const a = anchors[i0][k];
        const b = anchors[i0 + 1][k];
        v.set(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t));
        v.applyMatrix4(group.matrixWorld);
        const depth = v.z;
        v.project(camera);
        out[k * 4] = (v.x * 0.5 + 0.5) * width;
        out[k * 4 + 1] = (-v.y * 0.5 + 0.5) * height;
        out[k * 4 + 2] = depth;
        out[k * 4 + 3] = group.scale.x;
      }
      opts.onFrame(out, f);
    }
  }

  function loop() {
    raf = requestAnimationFrame(loop);
    frame();
  }

  resize();

  return {
    setForm(next) {
      form = Math.min(FORM_COUNT - 1, Math.max(0, next));
      if (!running) frame();
    },
    setPointer(x, y) {
      pointerX = x;
      pointerY = y;
    },
    setRunning(next) {
      const want = next && opts.animate;
      if (want === running) return;
      running = want;
      cancelAnimationFrame(raf);
      if (running) loop();
    },
    resize,
    dispose() {
      disposed = true;
      running = false;
      cancelAnimationFrame(raf);
      geometry.dispose();
      material.dispose();
      for (const l of [graphLines, topoLines]) {
        l.geometry.dispose();
        (l.material as LineBasicMaterial).dispose();
      }
      renderer.dispose();
    },
  };
}
