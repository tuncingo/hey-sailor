import { CatmullRomCurve3, Vector3 } from 'three';

// One data source for BOTH the thin-line SVG step images and the 3D tube viewer.
// Waypoints are [x, y, z]; z is in "levels" (1 level = LV units) unless `raw` is true.
export type P3 = [number, number, number];
export const LV = 0.36; // z distance per level
export const ROPE_R = 0.15; // rope radius (3D) — SVG width is derived from it

export interface RopeDef { pts: P3[]; fill: string; color: string }
export interface KnotDef {
  id: string;
  ropes: RopeDef[];
  raw?: boolean;
  /** scales x/y of the whole knot (rope stays the same thickness) */
  scale?: number;
  post?: { r: number; y0: number; y1: number };
  /** marks[s][r] = waypoint index where rope r ends after step s (s=0..4; last = whole rope). -1 = hidden. */
  marks: number[][];
  view: [number, number, number, number]; // xmin, ymin, xmax, ymax
}

const WHITE = '#ffffff', LBLUE = '#cfe3f5', CORAL = '#ff6b5b', NAVY = '#1b6ca8', SAND = '#f1e3cf', BROWN = '#c49a6c';

// ───────────────────────── Bowline ─────────────────────────
const bowlineEye: P3[] = [[1.2, -2.0, 1], [-0.5, -2.4, 1], [-2.5, -2.5, 1], [-4.4, -1.9, 1], [-5.2, -0.3, 1], [-4.5, 1.3, 1], [-3.0, 1.7, 1], [-1.8, 1.0, 1], [-1.1, 0.55, 0.6]];
const bowHead: P3[] = [[7, -0.6, 1], [5, -0.6, 1], [3.6, -0.6, 1], [1.0, -0.6, 1], [0.2, -0.4, 1], [-0.45, 0.2, 1], [-0.55, 0.8, 1], [-0.1, 1.55, 1], [0.9, 1.95, 1], [2.0, 1.8, 1], [2.8, 1.0, 1.3], [2.9, 0.1, 2], [2.5, -0.6, 2], [2.1, -1.4, 1.4]];
const bowTail: P3[] = [[-0.5, 0.55, 0], [0.4, 0.5, 0], [1.2, 0.45, 0], [1.9, 0.2, 0], [1.8, -0.6, 0], [1.7, -0.95, 0], [1.4, -1.1, 0], [1.05, -0.95, 0.5], [1.0, -0.6, 2], [1.0, -0.15, 2], [0.6, 0.05, 1.2], [0.0, 0.0, 0.3], [-0.5, 0.0, 0], [-1.4, -0.05, 0], [-2.4, -0.3, 0]];
const bowline: KnotDef = {
  id: 'bowline', scale: 1.7, view: [-10.5, -5.6, 12.2, 4.6],
  ropes: [{ pts: [...bowHead, ...bowlineEye, ...bowTail], fill: WHITE, color: CORAL }],
  // loop closed(12) · end through the hole(25) · around the standing part(31) · back down the hole(36) · done
  marks: [[12], [25], [31], [36], [-1]],
};

// ───────────────────────── Double bowline (doubled eye) ─────────────────────────
function spiralEye(): P3[] {
  const c = [-3.9, -0.5], r0 = 2.8, r1 = 1.83, a0 = -62, a1 = -685;
  const out: P3[] = [[1.2, -2.0, 1]];
  const n = 26;
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = ((a0 + (a1 - a0) * t) * Math.PI) / 180, r = r0 + (r1 - r0) * t;
    out.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), 1]);
  }
  return out;
}
const dbl: P3[] = [...bowHead, ...spiralEye(), [-1.6, 0.55, 0.2], [-0.5, 0.55, 0], ...bowTail.slice(1, 14), [-1.7, -0.2, 0]];
const doubleBowline: KnotDef = {
  id: 'doublebowline', scale: 1.6, view: [-11.4, -5.9, 11.6, 4.4],
  ropes: [{ pts: dbl, fill: WHITE, color: CORAL }],
  marks: [[12], [12 + 28 + 2], [12 + 28 + 2 + 7], [12 + 28 + 2 + 13], [-1]],
};

// ───────────────────────── Sheet bend ─────────────────────────
const sheetBend: KnotDef = {
  id: 'sheetbend', scale: 1.3, view: [-8, -5.2, 5, 2.8],
  ropes: [
    { pts: [[-1.2, -5, 1], [-1.2, -2, 1], [-1.2, 0.2, 1], [-0.9, 1.1, 1], [0, 1.5, 1], [0.9, 1.1, 1], [1.2, 0.2, 1], [1.2, -2, 1], [1.2, -5, 1]], fill: LBLUE, color: NAVY },
    { pts: [[-5.5, -0.8, 1], [-3.5, -0.8, 1], [-2.2, -0.8, 1], [-1.7, -0.8, 0.3], [-1.2, -0.8, 0], [-0.5, -0.7, 0], [0.0, -0.6, 0.6], [0.6, -0.7, 1.4], [1.2, -0.8, 2], [1.9, -0.9, 2], [2.5, -1.4, 1.5], [2.5, -2.2, 0], [1.2, -2.7, 0], [0, -2.8, 0], [-1.2, -2.7, 0], [-2.2, -2.4, 0.2], [-2.8, -1.8, 0.6], [-2.8, -1.2, 0.3], [-2.7, -0.8, 0], [-2.6, -0.2, 0], [-2.5, 0.5, 0]], fill: WHITE, color: CORAL },
  ],
  // [B bight, A rope]: bight shown · A to bight · A hooks through · A behind both legs · A tucks under itself
  marks: [[8, 2], [8, 6], [8, 10], [8, 16], [-1, -1]],
};

// ───────────────────────── Reef knot (two interlocked bights) ─────────────────────────
const reef: KnotDef = {
  id: 'reefknot', scale: 1.3, view: [-8.6, -3.1, 8.6, 3.1],
  ropes: [
    { pts: [[-6.5, 1.0, 1], [-3, 1.0, 1], [-0.5, 1.0, 1], [0.7, 0.8, 1], [1.3, 0.45, 2.5], [1.3, 0, 1], [1.3, -0.45, -0.5], [0.7, -0.8, 1], [-0.5, -1.0, 1], [-3, -1.0, 1], [-6.5, -1.0, 1]], fill: WHITE, color: CORAL },
    { pts: [[6.5, 0.55, 1], [3, 0.55, 1], [1.3, 0.55, 1], [0.0, 0.55, 1], [-1.0, 0.45, 1], [-1.4, 0.0, 1], [-1.0, -0.45, 1], [0.0, -0.55, 1], [1.3, -0.55, 1], [3, -0.55, 1], [6.5, -0.55, 1]], fill: LBLUE, color: NAVY },
  ],
  marks: [[10, -2], [10, 3], [10, 6], [10, 8], [-1, -1]],
};

// ───────────────────────── Clove hitch (rope around a post, X in front) ─────────────────────────
function cloveHitch(): KnotDef {
  const d = (a: number) => (a * Math.PI) / 180;
  const w = (deg: number, y: number, r: number): P3 => [r * Math.sin(d(deg)), y, r * Math.cos(d(deg))];
  const r1 = 0.82, r2 = 1.22;
  const pts: P3[] = [
    [-5, -1.7, 0.3], [-3, -1.6, 0.3], [-1.7, -1.5, 0.3],
    w(-90, -1.4, r1), w(-45, -1.1, r1), w(0, -0.6, r1), w(45, -0.05, r1), w(90, 0.3, r1), w(135, 0.6, r1), w(180, 0.8, r1), w(225, 1.0, r1), w(270, 1.2, r1),
    w(315, 1.0, r2), w(360, 0.45, r2), w(405, -0.2, r2), w(450, -0.8, r2), w(495, -1.1, r2), w(540, -1.4, r2), w(585, -1.6, r2), w(630, -1.8, r2),
    [-1.9, -2.0, 0.3], [-3.5, -2.4, 0.3], [-5, -2.6, 0.3],
  ];
  return {
    id: 'clovehitch', raw: true, view: [-5.4, -3.4, 5.4, 3.4], post: { r: 0.62, y0: -3.4, y1: 3.4 },
    ropes: [{ pts, fill: SAND, color: BROWN }],
    marks: [[8], [11], [14], [19], [-1]],
  };
}

// ───────────────────────── Figure-eight stopper (parametric 4₁ knot, opened) ─────────────────────────
function figureEight(): KnotDef {
  const S = 0.85, e = 0.05, n = 110;
  const knot: P3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = e + ((2 * Math.PI - 2 * e) * i) / n;
    const k = 2 + Math.cos(2 * t);
    knot.push([S * k * Math.cos(3 * t), S * k * Math.sin(3 * t), S * Math.sin(4 * t)]);
  }
  const pts: P3[] = [[7, 1.15, 0], [5.2, 1.0, 0], [3.9, 0.85, 0], [3.2, 0.6, 0], ...knot, [3.2, -0.35, 0], [3.9, -0.65, 0], [5.0, -0.8, 0]];
  const a = 4, m = (f: number) => a + Math.round(f * n);
  return { id: 'figure8', raw: true, view: [-3.6, -3.4, 7.4, 3.4], ropes: [{ pts, fill: WHITE, color: CORAL }], marks: [[m(0.2)], [m(0.45)], [m(0.7)], [m(0.92)], [-1]] };
}

export const KNOTS: KnotDef[] = [bowline, cloveHitch(), reef, sheetBend, doubleBowline, figureEight()];
export const knotById = (id: string) => KNOTS.find((k) => k.id === id)!;

// ───────────────────────── geometry builder ─────────────────────────
export interface BuiltRope { curve: CatmullRomCurve3; fill: string; color: string; fracs: number[] /* per step 0..4 */ }
export interface BuiltKnot { def: KnotDef; ropes: BuiltRope[] }

const cache = new Map<string, BuiltKnot>();
export function buildKnot(def: KnotDef): BuiltKnot {
  const hit = cache.get(def.id);
  if (hit) return hit;
  const ropes = def.ropes.map((r, ri) => {
    const sc = def.scale ?? 1;
    const v = r.pts.map(([x, y, z]) => new Vector3(x * sc, y * sc, def.raw ? z : z * LV));
    const curve = new CatmullRomCurve3(v, false, 'centripetal');
    const L = curve.getLengths(2000);
    const total = L[L.length - 1];
    const n = v.length;
    const fracs = def.marks.map((m) => {
      const idx = m[ri];
      if (idx === -2) return 0;
      if (idx === -1) return 1;
      return L[Math.round((idx / (n - 1)) * 2000)] / total;
    });
    return { curve, fill: r.fill, color: r.color, fracs };
  });
  const out = { def, ropes };
  cache.set(def.id, out);
  return out;
}
