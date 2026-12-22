/**
 * The instrument: one point cloud that morphs between five forms as the page
 * scrolls (portrait scan -> layered network -> branching tree -> gateway
 * topology -> signal plane). The scan comes from a small binary; everything
 * else is generated here from a seeded RNG.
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
export const FORM_COUNT = 5;
export const NET_LAYERS = 5;

/**
 * A scanned subject for form 0, replacing the procedural bust: quantised
 * positions (world units * 32767 / 3) and one sRGB colour per point.
 * Points are pre-shuffled, so any prefix is a uniform subsample.
 */
export interface Subject {
  pos: Int16Array;
  rgb: Uint8Array;
}

export interface InstrumentOptions {
  count: number;
  /** When absent (the fetch failed), form 0 falls back to the procedural bust. */
  subject?: Subject | null;
  maxDpr: number;
  /** False under prefers-reduced-motion: one static frame, no loop. */
  animate: boolean;
  /**
   * Called after every rendered frame with [x, y, depth, scale] per anchor, in
   * CSS px, plus how far the network is pulled apart (0..1) and which of its
   * layers is in focus.
   */
  onFrame?: (anchors: Float32Array, form: number, explode: number, layer: number) => void;
}

export interface Instrument {
  setForm(form: number): void;
  /** Pointer in normalised viewport coordinates, or null when there is none. */
  setPointer(x: number | null, y?: number): void;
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

/* ---------- form 1: feed-forward network, layers as parallel planes ---------- */

/** [columns along z, rows along y] per layer: input, three hidden, output. */
const NET_SHAPE: [number, number][] = [[2, 2], [3, 3], [3, 3], [3, 3], [1, 2]];
const NET_DX = 1.05;
const NET_GAP = 0.42;
/** How far the layers pull apart along their axis when the pointer is on them. */
const NET_SPREAD = 0.5;

function buildNetwork() {
  const layers: V3[][] = NET_SHAPE.map(([cols, rows], l) => {
    const out: V3[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        out.push([(l - 2) * NET_DX, (r - (rows - 1) / 2) * NET_GAP, (c - (cols - 1) / 2) * NET_GAP]);
      }
    }
    return out;
  });
  const nodes: { p: V3; l: number }[] = [];
  const edges: { a: V3; b: V3; l: number }[] = [];
  layers.forEach((layer, l) => {
    for (const p of layer) nodes.push({ p, l });
    const next = layers[l + 1];
    if (next) for (const a of layer) for (const b of next) edges.push({ a, b, l });
  });
  return { nodes, edges };
}

/* ---------- form 2: branching tree, grafts converging on one junction ---------- */

const TREE_END = 2.7;
/** Points a flow particle travels before it fades and starts again. */
const TREE_SPAN = 7;

function buildTree() {
  const STEP = 0.06;
  // Waypoints in x, y. Between two waypoints y eases, so grafts leave and
  // rejoin on an S-curve. Higher lanes sit further back, for parallax.
  const ways: [number, number][][] = [
    [[-2.7, 0], [TREE_END, 0]],
    [[-2.25, 0], [-1.8, 0.55], [0.35, 0.55], [0.8, 0]],
    [[-1.25, 0.55], [-0.8, 1.05], [1.3, 1.05], [TREE_END, 0]],
    [[-1.75, 0], [-1.3, -0.5], [-0.25, -0.5], [0.2, 0]],
    [[-0.95, -0.5], [-0.5, -1.0], [1.55, -1.0], [TREE_END, 0]],
    [[1.0, 0], [1.4, 0.5], [1.95, 0.5], [TREE_END, 0]],
    [[0.5, 0], [0.9, -0.5], [1.8, -0.5], [TREE_END, 0]],
    [[-0.1, 1.05], [0.3, 1.45], [0.9, 1.45], [1.3, 1.05]],
    [[0.25, -1.0], [0.65, -1.42], [1.9, -1.42], [TREE_END, 0]],
  ];
  const at = (x: number, y: number): V3 => [x, y, -Math.abs(y) * 0.34];
  const branches: V3[][] = ways.map((way) => {
    const pts: V3[] = [];
    for (let k = 0; k < way.length - 1; k++) {
      const [x0, y0] = way[k];
      const [x1, y1] = way[k + 1];
      const n = Math.max(1, Math.round((x1 - x0) / STEP));
      for (let j = k === 0 ? 0 : 1; j <= n; j++) {
        const t = j / n;
        pts.push(at(x0 + (x1 - x0) * t, y0 + (y1 - y0) * smooth(0, 1, t)));
      }
    }
    return pts;
  });
  // Commits: every graft, lane change and merge, plus a steady row on the trunk.
  const commits: V3[] = [];
  for (const way of ways) for (const [x, y] of way) if (x < TREE_END) commits.push(at(x, y));
  for (let x = -2.4; x < 2.3; x += 0.6) commits.push(at(x, 0));
  const segments: { b: number; i: number }[] = [];
  branches.forEach((pts, b) => {
    // The trunk is listed twice so it reads as the heavier line.
    for (let rep = 0; rep < (b === 0 ? 2 : 1); rep++) for (let i = 0; i < pts.length - 1; i++) segments.push({ b, i });
  });
  return { branches, commits, segments, junction: at(TREE_END, 0) };
}

/* ---------- form 3: gateway and service topology ---------- */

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
attribute vec3 aP4;
attribute vec3 aD1;
attribute vec3 aD2;
attribute vec3 aC;
attribute vec4 aR;
attribute vec4 aN;
attribute vec4 aT;
uniform float uF;
uniform float uTime;
uniform float uPx;
uniform float uMotion;
uniform float uGain;
uniform float uSize;
uniform float uSubject;
uniform float uWave;
uniform float uExplode;
uniform float uFocus;
uniform vec3 uIce;
uniform vec3 uBone;
uniform vec3 uNode;
varying vec3 vCol;
varying vec2 vNdc;

const float PI = 3.14159265;
float hash(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float seg(float i){
  float t = clamp(uF - i, 0.0, 1.0);
  t = clamp(t * 1.7 - aR.x * 0.7, 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}
void main(){
  float s0 = seg(0.0), s1 = seg(1.0), s2 = seg(2.0), s3 = seg(3.0);

  // Network. aN = (layer coordinate, role, phase, route). Roles: 0 node,
  // 1 edge, 2 signal. A signal rides its edge while the wave crosses it.
  float isSig = step(1.5, aN.y);
  float isNode = 1.0 - step(0.5, aN.y);
  float isEdge = 1.0 - isSig - isNode;
  float st = clamp(uWave - aN.x - aN.z * 0.45, 0.0, 1.0) * isSig;
  float lc = aN.x + st;
  vec3 q1 = aP1 + aD1 * st;
  float foc = max(0.0, 1.0 - abs(lc - uFocus)) * uExplode;
  float heat = exp(-pow((lc - uWave) / 0.36, 2.0));
  q1.x *= 1.0 + ${NET_SPREAD.toFixed(2)} * uExplode;
  q1.yz *= 1.0 + 0.16 * foc;
  q1.z += 0.42 * foc;

  // Tree. aT = (role, phase, brightness, branch phase). Roles: 0 line,
  // 1 commit, 2 junction, 3 flow.
  float isFlow = step(2.5, aT.x);
  float isLine = 1.0 - step(0.5, aT.x);
  float isJunction = step(1.5, aT.x) * (1.0 - isFlow);
  float ft = fract(aT.y + uTime * 0.3);
  vec3 q2 = aP2 + aD2 * (isFlow * ft);

  vec3 p = mix(position, q1, s0);
  p = mix(p, q2, s1);
  p = mix(p, aP3, s2);
  p = mix(p, aP4, s3);

  float transit = sin(s0 * PI) + sin(s1 * PI) + sin(s2 * PI) + sin(s3 * PI);
  vec3 n = vec3(sin(aR.x * 40.0 + uTime * 0.7), cos(aR.y * 37.0 + uTime * 0.6), sin(aR.z * 51.0 + uTime * 0.5));
  float calm = 1.0 - 0.75 * s0 * (1.0 - s2);
  p += n * (0.006 * uMotion * calm + transit * 0.34 * (0.25 + aR.y));
  float sw = transit * (aR.z - 0.5) * 1.4;
  p.xz = mat2(cos(sw), -sin(sw), sin(sw), cos(sw)) * p.xz;

  // Slice glitch on the scan only, in short bursts.
  float head = 1.0 - clamp(uF, 0.0, 1.0);
  float band = floor(p.y * 9.0 + 20.0);
  float burst = step(0.72, sin(uTime * 0.83) * sin(uTime * 0.37 + 1.3));
  float g = step(0.86, hash(band + floor(uTime * 5.0))) * burst * head * uMotion;
  p.x += g * (hash(band * 3.7) - 0.5) * 0.34;

  // Signal plane ripple.
  p.y += s3 * 0.07 * sin(p.x * 1.9 + uTime * 0.8) * cos(p.z * 1.6 - uTime * 0.5) * uMotion;

  // Light travelling along the tree towards the junction, and along routes.
  float treeW = s1 * (1.0 - s2);
  float treePulse = treeW * isLine * smoothstep(0.9, 1.0, sin(aP2.x * 2.6 - uTime * 1.5 + aT.w * 6.2832) * 0.5 + 0.5) * uMotion;
  float routeW = s2 * (1.0 - s3) * step(0.0, aN.w);
  float routePulse = routeW * smoothstep(0.86, 1.0, sin(aN.w * 6.2832 - uTime * 2.2 + aT.y * 6.2832) * 0.5 + 0.5) * uMotion;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  vNdc = gl_Position.xy / gl_Position.w;

  float z1 = isNode * (1.0 + 0.45 * heat + 0.3 * foc) + isEdge * 0.46 + isSig * 0.8;
  float z2 = mix(0.66, 1.0, step(0.5, aT.x));
  float sz = mix(mix(mix(1.0, z1, s0), z2, s1), 1.0, s2);
  float vary = mix(0.55 + aR.y * 1.05, 0.85 + aR.y * 0.45, uSubject * (1.0 - s0));
  gl_PointSize = uPx * uSize * vary * sz * (1.0 + routePulse * 1.6) / -mv.z;

  float a0 = mix(0.03 + 1.45 * aR.w, 1.0, uSubject);
  float a1 = isNode * (0.42 + 1.05 * heat + 0.5 * foc) + isEdge * (0.2 + 0.45 * heat + 0.4 * foc) + isSig * sin(st * PI) * 1.7;
  float a2 = aT.z * mix(1.0, sin(ft * PI), isFlow) * (1.0 + 0.3 * isJunction * sin(uTime * 1.7) * uMotion);
  float a3 = 0.5 + 0.5 * aT.y;
  float alpha = mix(mix(mix(a0, a1, s0), a2, s1), a3, s2);
  alpha *= (1.0 + treePulse * 2.4 + routePulse * 1.8) * (1.0 - 0.45 * g);
  alpha *= uGain * smoothstep(11.5, 5.0, -mv.z);

  // The scan keeps the photo's colours; as it dissolves they fall back to the
  // site palette. Hot network nodes and the junction go towards white.
  vec3 pal = mix(uIce, uBone, step(0.58, aR.z));
  pal = mix(pal, vec3(1.0), step(0.965, aR.z));
  vec3 cNet = mix(mix(uNode, uIce, isEdge), vec3(1.0), clamp(heat * 0.85 + foc * 0.35, 0.0, 1.0) * (1.0 - 0.6 * isEdge));
  vec3 cTree = mix(pal, vec3(1.0), 0.55 * isJunction + 0.5 * isFlow);
  vec3 col = mix(mix(pal, aC, uSubject), cNet, s0);
  col = mix(col, cTree, s1);
  col = mix(col, pal, s2);
  vCol = col * alpha;
}
`;

const FRAG = /* glsl */ `
precision mediump float;
varying vec3 vCol;
varying vec2 vNdc;
float disc(vec2 c){ return smoothstep(0.5, 0.1, length(c)); }
void main(){
  vec2 c = gl_PointCoord - 0.5;
  // Lens fringe: channels separate towards the edge of the frame.
  vec2 o = vNdc * 0.11;
  vec3 a = vec3(disc(c - o), disc(c), disc(c + o));
  gl_FragColor = vec4(vCol * a, 1.0);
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
  const p4 = new Float32Array(N * 3);
  const d1 = new Float32Array(N * 3);
  const d2 = new Float32Array(N * 3);
  const col = new Uint8Array(N * 3);
  const aR = new Float32Array(N * 4);
  const aN = new Float32Array(N * 4);
  const aT = new Float32Array(N * 4);

  const subject = opts.subject ?? null;
  const net = buildNetwork();
  const tree = buildTree();
  const topo = buildTopology();

  const along = (out: Float32Array, i: number, a: V3, b: V3, t: number, j: number) => {
    out[i] = a[0] + (b[0] - a[0]) * t + gauss(rnd) * j;
    out[i + 1] = a[1] + (b[1] - a[1]) * t + gauss(rnd) * j;
    out[i + 2] = a[2] + (b[2] - a[2]) * t + gauss(rnd) * j;
  };
  const cluster = (out: Float32Array, i: number, c: V3, r: number) => {
    out[i] = c[0] + gauss(rnd) * r;
    out[i + 1] = c[1] + gauss(rnd) * r;
    out[i + 2] = c[2] + gauss(rnd) * r;
  };

  for (let n = 0; n < N; n++) {
    const i = n * 3;
    const r4 = n * 4;
    let lum = 0;
    if (subject && n * 3 + 2 < subject.rgb.length) {
      p0[i] = (subject.pos[i] / 32767) * 3;
      p0[i + 1] = (subject.pos[i + 1] / 32767) * 3;
      p0[i + 2] = (subject.pos[i + 2] / 32767) * 3;
      col[i] = subject.rgb[i];
      col[i + 1] = subject.rgb[i + 1];
      col[i + 2] = subject.rgb[i + 2];
    } else {
      lum = bust(rnd, p0, i);
    }

    // Network: glowing nodes, faint edges, and signals waiting on their edge.
    const role = rnd();
    aN[r4 + 2] = rnd();
    aN[r4 + 3] = -1;
    if (role < 0.36) {
      const node = net.nodes[Math.floor(rnd() * net.nodes.length)];
      cluster(p1, i, node.p, rnd() < 0.7 ? 0.05 : 0.12);
      aN[r4] = node.l;
      aN[r4 + 1] = 0;
    } else {
      const e = net.edges[Math.floor(rnd() * net.edges.length)];
      if (role < 0.82) {
        const t = rnd();
        along(p1, i, e.a, e.b, t, 0.003);
        aN[r4] = e.l + t;
        aN[r4 + 1] = 1;
      } else {
        cluster(p1, i, e.a, 0.014);
        d1[i] = e.b[0] - e.a[0];
        d1[i + 1] = e.b[1] - e.a[1];
        d1[i + 2] = e.b[2] - e.a[2];
        aN[r4] = e.l;
        aN[r4 + 1] = 2;
      }
    }

    // Tree: branch lines, commits, the junction, and particles flowing to it.
    const part = rnd();
    aT[r4 + 1] = rnd();
    if (part < 0.5) {
      const s = tree.segments[Math.floor(rnd() * tree.segments.length)];
      const pts = tree.branches[s.b];
      along(p2, i, pts[s.i], pts[s.i + 1], rnd(), 0.005);
      aT[r4] = 0;
      aT[r4 + 2] = 0.5 + 0.35 * rnd();
      aT[r4 + 3] = s.b * 0.37;
    } else if (part < 0.64) {
      cluster(p2, i, tree.commits[Math.floor(rnd() * tree.commits.length)], rnd() < 0.7 ? 0.03 : 0.07);
      aT[r4] = 1;
      aT[r4 + 2] = 0.6;
    } else if (part < 0.74) {
      if (rnd() < 0.6) {
        cluster(p2, i, tree.junction, rnd() < 0.6 ? 0.06 : 0.16);
      } else {
        const th = rnd() * Math.PI * 2;
        const R = rnd() < 0.5 ? 0.3 : 0.42;
        p2[i] = tree.junction[0] + Math.cos(th) * R + gauss(rnd) * 0.006;
        p2[i + 1] = tree.junction[1] + Math.sin(th) * R + gauss(rnd) * 0.006;
        p2[i + 2] = tree.junction[2];
      }
      aT[r4] = 2;
      aT[r4 + 2] = 0.8;
    } else {
      const pts = tree.branches[Math.floor(rnd() * tree.branches.length)];
      const k = Math.floor(rnd() * (pts.length - TREE_SPAN));
      const a = pts[k];
      const b = pts[k + TREE_SPAN];
      cluster(p2, i, a, 0.012);
      d2[i] = b[0] - a[0];
      d2[i + 1] = b[1] - a[1];
      d2[i + 2] = b[2] - a[2];
      aT[r4] = 3;
      aT[r4 + 2] = 0.85;
    }

    // Topology.
    const q = rnd();
    if (q < 0.17) {
      // Gateway: a double ring.
      const th = rnd() * Math.PI * 2;
      const R = rnd() < 0.6 ? 0.46 : 0.3;
      p3[i] = Math.cos(th) * R + gauss(rnd) * 0.008;
      p3[i + 1] = Math.sin(th) * R * 0.87 + gauss(rnd) * 0.008;
      p3[i + 2] = gauss(rnd) * 0.03;
    } else if (q < 0.45) {
      // Services: wire cubes.
      const s = topo.services[Math.floor(rnd() * topo.services.length)];
      const e = CUBE_EDGES[Math.floor(rnd() * CUBE_EDGES.length)];
      const t = rnd();
      const h = 0.17;
      p3[i] = s[0] + (e[0][0] + (e[1][0] - e[0][0]) * t) * h;
      p3[i + 1] = s[1] + (e[0][1] + (e[1][1] - e[0][1]) * t) * h;
      p3[i + 2] = s[2] + (e[0][2] + (e[1][2] - e[0][2]) * t) * h;
    } else if (q < 0.58) {
      // Pods: small clusters.
      const s = topo.pods[Math.floor(rnd() * topo.pods.length)];
      const r = 0.07 * Math.cbrt(rnd());
      const u = rnd() * 2 - 1;
      const th = rnd() * Math.PI * 2;
      const sn = Math.sqrt(1 - u * u);
      p3[i] = s[0] + r * sn * Math.cos(th);
      p3[i + 1] = s[1] + r * u;
      p3[i + 2] = s[2] + r * sn * Math.sin(th);
    } else if (q < 0.9) {
      // Routes.
      const e = topo.edges[Math.floor(rnd() * topo.edges.length)];
      const t = rnd();
      along(p3, i, e[0], e[1], t, 0.004);
      aN[r4 + 3] = t;
    } else {
      // Outer orbit, dashed.
      const th = (Math.floor(rnd() * 90) / 90) * Math.PI * 2 + rnd() * 0.035;
      p3[i] = Math.cos(th) * 2.35;
      p3[i + 1] = Math.sin(th) * 1.85;
      p3[i + 2] = -0.3;
    }

    // Signal plane: a terrain wireframe.
    let gx = (rnd() * 2 - 1) * 4.6;
    let gz = (rnd() * 2 - 1) * 3.2;
    if (rnd() < 0.5) gx = Math.round(gx / 0.23) * 0.23;
    else gz = Math.round(gz / 0.23) * 0.23;
    p4[i] = gx;
    p4[i + 1] = -1.05 + 0.16 * Math.sin(gx * 1.3) * Math.cos(gz * 1.1);
    p4[i + 2] = gz;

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
  geometry.setAttribute('aP4', new BufferAttribute(p4, 3));
  geometry.setAttribute('aD1', new BufferAttribute(d1, 3));
  geometry.setAttribute('aD2', new BufferAttribute(d2, 3));
  geometry.setAttribute('aC', new BufferAttribute(col, 3, true));
  geometry.setAttribute('aR', new BufferAttribute(aR, 4));
  geometry.setAttribute('aN', new BufferAttribute(aN, 4));
  geometry.setAttribute('aT', new BufferAttribute(aT, 4));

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
      uSubject: { value: subject ? 1 : 0 },
      uWave: { value: -10 },
      uExplode: { value: 0 },
      uFocus: { value: 2 },
      uIce: { value: new Color('#A9CCFF') },
      uBone: { value: new Color('#E9E7E2') },
      uNode: { value: new Color('#74C2FF') },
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
    // Slot 0 is moved every frame to the network layer in focus.
    [
      [0, 0, 0],
      [0, 0, 0],
      [-2 * NET_DX, 0, 0],
      [2 * NET_DX, 0, 0],
    ],
    [tree.junction, [0, 0, 0], [-2.25, 0, 0], [1.3, 1.05, -0.36]],
    [[0, 0, 0], topo.services[1], [-2.2, 0, 0], topo.services[3]],
    [
      [0, -1.05, 0],
      [2, -1.05, 0],
      [-2, -1.05, 0],
      [1, -1.05, 1],
    ],
  ];

  // The scan is a relief of a front-facing portrait, so it stays near frontal;
  // the procedural bust reads best in profile.
  const baseRotY = [subject ? -0.24 : -1.08, 0.66, 0.1, 0, 0];
  const baseRotX = [0.02, 0.24, 0.06, 0.12, 0.2];
  const wideX0 = subject ? 1.36 : 1;
  const wideY0 = subject ? 0.36 : -0.12;
  const wideS0 = subject ? 1.27 : 1.12;
  const tallY0 = subject ? 1.16 : 0.95;
  const tallS0 = subject ? 0.76 : 0.62;
  // The reduced set has a third of the points, so each has to carry more.
  const sparse = N < 30000 ? 1 : 0;
  const gain0 = subject ? 1.25 + 0.75 * sparse : 0.8;

  let form = 0;
  let shownForm = 0;
  let pointerX = 0;
  let pointerY = 0;
  let pointerOn = false;
  let px = 0;
  let py = 0;
  let explode = 0;
  let focus = 2;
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
      // Subject on the right, copy on the left; the tree spans the page.
      const shift = Math.min(1.9, 0.9 + (width / height - 1.05) * 1.1);
      group.position.set(shift * sample([wideX0, 1.38, 0, 1.36, 0], f), sample([wideY0, 0.45, 0, 0, -0.6], f), 0);
      group.scale.setScalar(sample([wideS0, 0.8, 1.1, 0.68, 1.1], f));
    } else {
      const s = Math.min(1, 0.52 + (width / height) * 0.62);
      group.position.set(sample([0.1, 0, 0, 0, 0], f), sample([tallY0, 1.0, 0.9, 1.0, -0.2], f), 0);
      group.scale.setScalar(s * sample([tallS0, 0.5, 0.44, 0.6, 0.9], f));
    }
  }

  const layerX = (l: number) => (l - 2) * NET_DX * (1 + NET_SPREAD * explode);

  /**
   * Is the pointer on the network, and which layer is it nearest to? Works in
   * screen space from the last rendered pose.
   */
  function hover(f: number): number {
    if (!pointerOn || !opts.animate || Math.abs(f - 1) > 0.25) return -1;
    const mx = (pointerX * 0.5 + 0.5) * width;
    const my = (pointerY * 0.5 + 0.5) * height;
    const unit = (height / (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z)) * group.scale.x;
    let best = -1;
    let bestD = Infinity;
    let minX = Infinity;
    let maxX = -Infinity;
    let cy = 0;
    for (let l = 0; l < NET_LAYERS; l++) {
      v.set(layerX(l), 0, 0).applyMatrix4(group.matrixWorld).project(camera);
      const sx = (v.x * 0.5 + 0.5) * width;
      cy += ((-v.y * 0.5 + 0.5) * height) / NET_LAYERS;
      minX = Math.min(minX, sx);
      maxX = Math.max(maxX, sx);
      const d = Math.abs(sx - mx);
      if (d < bestD) {
        bestD = d;
        best = l;
      }
    }
    const pad = unit * 0.7;
    const inside = mx > minX - pad && mx < maxX + pad && Math.abs(my - cy) < unit * 1.15;
    return inside ? best : -1;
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
    const near = hover(f);
    explode += ((near < 0 ? 0 : 1) - explode) * 0.07;
    if (explode < 0.001) explode = 0;
    if (near >= 0) focus += (near - focus) * 0.16;
    anchors[1][0] = [layerX(Math.round(focus)), 0, 0.42 * explode];

    material.uniforms.uF.value = f;
    material.uniforms.uTime.value = time;
    material.uniforms.uExplode.value = explode;
    material.uniforms.uFocus.value = focus;
    // The activation sweeps input to output, rests, and starts again.
    material.uniforms.uWave.value = opts.animate ? -0.9 + ((time * 0.62) % 7.4) : -10;
    material.uniforms.uGain.value = sample([gain0, 0.7, 1.5, 0.4, 0.55], f);
    layout(f);
    // While the scan is showing, point size follows the group scale a little so
    // a small subject does not clog. The other forms and the bust are untouched.
    const scan = subject ? Math.max(0, 1 - f) : 0;
    const fit = 1 + scan * (0.6 * Math.min(1.5, group.scale.x) - 0.6 + 0.22 * sparse);
    material.uniforms.uSize.value = sample([1, 0.8, 0.74, 0.72, 0.85], f) * fit;
    const sway = opts.animate ? Math.sin(time * 0.23) * 0.07 : 0;
    // A slow orbit while the network is up, so its depth is obvious.
    const net1 = Math.max(0, 1 - Math.abs(f - 1));
    const orbit = opts.animate ? Math.sin(time * 0.31) * 0.34 * net1 * (1 - 0.6 * explode) : 0;
    group.rotation.y = sample(baseRotY, f) + sway + orbit + px * 0.3;
    group.rotation.x = sample(baseRotX, f) - py * 0.16;

    const g3 = Math.max(0, 1 - Math.abs(f - 3) * 2.4);
    topoLines.visible = g3 > 0.01;
    (topoLines.material as LineBasicMaterial).opacity = g3 * 0.3;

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
      opts.onFrame(out, f, explode, Math.round(focus));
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
      pointerOn = x !== null;
      if (x !== null) {
        pointerX = x;
        pointerY = y ?? 0;
      }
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
      topoLines.geometry.dispose();
      (topoLines.material as LineBasicMaterial).dispose();
      renderer.dispose();
    },
  };
}
