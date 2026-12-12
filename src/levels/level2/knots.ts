import { CatmullRomCurve3, Vector3 } from 'three';

// ONE data source for the thin-line SVG step images, the 3D tube viewer AND the automatic checker
// (scripts/check-knots.mjs). Waypoints are [x, y, z]; z is in "levels" (1 level = LV units) unless `raw`.
// Over/under is nothing but z: a strand with the larger z passes OVER. The expected over/under order is written
// down by hand in `spec.cross` and the checker proves the geometry really produces exactly that order.
export type P3 = [number, number, number];
export const LV = 0.36; // z distance per level
export const ROPE_R = 0.15; // rope radius (3D) — SVG width is derived from it

export interface RopeDef { pts: P3[]; fill: string; color: string }
export interface KnotSpec {
  /** per rope: O/U letters for every crossing met walking along the rope from its first point (O = this rope passes over) */
  cross: string[];
  /** plain-language structure (shown on the review page, checked by the script where marked ✔ in the script) */
  rules: string[];
}
export interface KnotDef {
  id: string;
  /** advanced knots are optional (Level 3 needs only the 5 basic ones) */
  advanced?: boolean;
  ropes: RopeDef[];
  raw?: boolean;
  /** scales x/y of the whole knot (rope stays the same thickness) */
  scale?: number;
  post?: { r: number; y0: number; y1: number };
  /** a cleat seen from above: bar along x from -len to +len, half width w; horns are the two ends */
  cleat?: { len: number; w: number };
  /** marks[s][r] = waypoint index where rope r ends after step s (s=0..4; last = whole rope). -1 = whole, -2 = hidden. */
  marks: number[][];
  view: [number, number, number, number]; // xmin, ymin, xmax, ymax
  spec?: KnotSpec;
  /** named sections of each rope → index of their last waypoint (used by the checker) */
  sections?: Record<string, number>[];
  /** "tight" state: x/y of every waypoint is multiplied by fx/fy (z unchanged) — crossings must not change */
  tight?: { fx: number; fy: number };
}

const WHITE = '#ffffff', LBLUE = '#cfe3f5', CORAL = '#ff6b5b', NAVY = '#1b6ca8', SAND = '#f1e3cf', BROWN = '#c49a6c';

/** concatenates named sections; `idx[name]` = index of the last point of that section */
function seq(parts: [string, P3[]][]) {
  const pts: P3[] = [];
  const idx: Record<string, number> = {};
  for (const [name, p] of parts) { pts.push(...p); idx[name] = pts.length - 1; }
  return { pts, idx };
}
/** steps[s][rope] = section name | '' (hidden) | '*' (whole rope) */
function marksOf(idxs: Record<string, number>[], steps: string[][]): number[][] {
  return steps.map((row) => row.map((nm, r) => (nm === '' ? -2 : nm === '*' ? -1 : idxs[r][nm])));
}
const deg = (a: number) => (a * Math.PI) / 180;

// ───────────────────────── 1. Bowline (İzbarço) ─────────────────────────
// Layout: standing part S comes from the right along y=0 (z 0). It curls into the "hole" (left edge, top edge, then
// the right edge DESCENDS OVER S), continues as the big eye (below-left) and comes back as the working end:
//   rises from BEHIND, under S, up through the hole · out over the hole's right edge · behind S · round and back in
//   FRONT of S · over the right edge again · down through the hole (under S) · tail runs left INSIDE the eye.
function bowlineDef(): KnotDef {
  const s = seq([
    ['S', [[7.0, 0, 0], [5.6, 0, 0], [4.8, 0, 0], [3.9, 0, 0], [3.3, 0, 0], [2.5, 0, 0], [1.5, 0, 0], [0.9, 0, 0], [0.2, 0, 0], [-0.5, 0, 0]]],
    ['hole', [[-1.0, 0.5, 0], [-1.05, 1.1, 0], [-0.6, 1.5, 0], [0.4, 1.65, 0], [1.6, 1.65, 0], [2.3, 1.45, 0.3], [2.5, 1.2, 0.2], [2.5, 0.7, 0.3], [2.5, 0.0, 2.0], [2.45, -0.6, 1.4]]],
    ['eye', [[2.2, -1.3, 0], [1.5, -2.3, 0], [0.0, -3.0, 0], [-1.7, -2.9, 0], [-3.0, -2.1, 0], [-3.5, -0.9, 0], [-3.0, 0.0, -0.6], [-2.2, -0.3, -1.6], [-1.4, -0.3, -1.6], [-0.5, -0.3, -1.6]]],
    ['up', [[0.2, -0.3, -1.6], [0.2, 0.0, -1.6], [0.25, 0.4, -0.5], [0.5, 0.75, 0.9], [1.0, 1.15, 2.0]]],
    ['round', [[1.9, 1.2, 2.0], [2.5, 1.2, 2.0], [3.1, 1.15, 2.0], [3.6, 0.95, 1.4], [3.9, 0.6, 0], [3.9, 0.0, -1.6], [3.85, -0.5, -1.6], [3.6, -0.85, -0.4], [3.35, -0.5, 1.4], [3.3, 0.0, 2.0], [3.25, 0.4, 2.0], [2.9, 0.7, 2.0], [2.5, 0.7, 2.0], [1.8, 0.7, 2.0]]],
    ['down', [[1.1, 0.55, 1.4], [0.9, 0.3, 0], [0.9, 0.0, -1.6], [0.9, -0.35, -1.6]]],
    ['end', [[0.6, -0.8, -1.6], [-0.5, -0.95, -1.6], [-1.4, -1.0, -1.6], [-2.2, -1.05, -1.6]]],
  ]);
  return {
    id: 'bowline', scale: 1.4, view: [-6.8, -5.6, 10.6, 3.8],
    ropes: [{ pts: s.pts, fill: WHITE, color: CORAL }],
    sections: [s.idx], marks: marksOf([s.idx], [['eye'], ['up'], ['round'], ['down'], ['*']]),
    tight: { fx: 0.7, fy: 0.7 },
    spec: {
      cross: ['OUUOOUUOUOUOOU'],
      rules: ['Küçük delik (eye) kapanırken ip, uzun ucun (standing part) ÜSTÜNDEN iner.', 'Uç, delikten ARKADAN (aşağıdan) yukarı girer; standing part’ın ARKASINDAN dolaşır, ÖNÜNDEN geri gelir ve aynı delikten aşağı iner.', 'Bitmiş halde uç, ilmiğin (eye) İÇİNDE kalır ve ilmik ipine paralel durur.'],
    },
  };
}

// ───────────────────────── 2. Clove hitch (Kazık bağı) ─────────────────────────
// Pole along y. phi: 0 = towards the viewer, 90 = right, 180 = behind, 270 = left. Three radius layers (z = r·cosφ):
//   tail layer (innermost, next to the pole) < first turn < arm (outermost).
// 1. first full turn: front "/" (F1) → behind → back to the front-left
// 2. the end crosses OVER the first turn / standing part: the diagonal arm "\" → X in front
// 3. second full turn: arm → behind → back to the left, landing next to the first turn
// 4. the end is tucked UNDER the arm (between arm and pole) and leaves to the RIGHT; the standing part leaves LEFT.
function cloveDef(): KnotDef {
  const w = (phi: number, y: number, r: number): P3 => [r * Math.sin(deg(phi)), y, r * Math.cos(deg(phi))];
  const r1 = 1.04, rA = 1.36, rT = 0.72;
  const s = seq([
    ['S', [[-5.2, -1.15, 0.2], [-3.2, -1.1, 0.2], [-1.7, -1.05, 0.35]]],
    ['F1', [w(270, -1.0, r1), w(315, -0.55, r1), w(360, 0, r1), w(405, 0.55, r1), w(450, 1.0, r1)]],
    ['back', [w(495, 1.2, 1.1), w(540, 1.3, 1.2), w(585, 1.2, 1.3), w(630, 1.0, rA)]],
    ['arm', [w(675, 0.55, rA), w(720, 0, rA), w(765, -0.55, rA), w(810, -1.0, rA)]],
    ['back2', [w(855, -1.0, 1.1), w(900, -0.9, 0.9), w(945, -0.65, 0.78), w(990, -0.4, rT)]],
    ['tuck', [w(1035, -0.33, rT), w(1080, -0.3, rT), w(1125, -0.3, rT), w(1170, -0.3, rT)]],
    ['tail', [[1.8, -0.3, 0.3], [3.3, -0.3, 0.2], [5.2, -0.3, 0.2]]],
  ]);
  return {
    id: 'clovehitch', raw: true, view: [-5.4, -3.2, 5.4, 3.2], post: { r: 0.55, y0: -3.2, y1: 3.2 },
    ropes: [{ pts: s.pts, fill: SAND, color: BROWN }],
    sections: [s.idx], marks: marksOf([s.idx], [['back'], ['arm'], ['back2'], ['tuck'], ['*']]),
    tight: { fx: 1, fy: 0.62 },
    spec: {
      cross: ['OUOOUU'],
      rules: ['Toplam sarım 720°’den fazla: iki tam tur (birinci tur + ikinci tur) direğin etrafında.', 'Çalışan uç birinci turun / standing part’ın ÜSTÜNDEN çapraz kol olarak geçer → önde X.', 'İkinci tur birincinin yanına düşer; uç, çapraz kolun ALTINDAN (kol ile direk arasından) sokulur.', 'Standing part sola, çalışan uç sağa — çapraz kolun altından zıt yönlerde çıkar.'],
    },
  };
}

// ───────────────────────── 3. Reef / square knot (Camadan bağı) ─────────────────────────
// Two interlocked bights. Rope A comes from the left, turns back on itself (U) and goes back left; B is its mirror image
// (x → −x, z → 2−z). Top crossing: A OVER B · bottom crossing: B OVER A  ("right over left, then left over right").
function reefDef(): KnotDef {
  const A = seq([
    ['legU', [[-5.6, 1.0, 1], [-3.4, 1.0, 1], [-1.4, 1.0, 1]]],
    ['topX', [[-0.5, 0.82, 2], [0.2, 0.45, 2], [0.58, 0.13, 1]]],
    ['tip', [[0.66, 0, 1]]],
    ['botX', [[0.58, -0.13, 1], [0.2, -0.45, 0], [-0.5, -0.82, 0], [-1.4, -1.0, 1]]],
    ['legL', [[-3.4, -1.0, 1], [-5.6, -1.0, 1]]],
  ]);
  const B: P3[] = A.pts.map(([x, y, z]) => [-x, y, 2 - z]);
  return {
    id: 'reefknot', scale: 1.3, view: [-7.6, -2.4, 7.6, 2.4],
    ropes: [{ pts: A.pts, fill: WHITE, color: CORAL }, { pts: B, fill: LBLUE, color: NAVY }],
    sections: [A.idx, A.idx], marks: marksOf([A.idx, A.idx], [['*', ''], ['*', 'topX'], ['*', 'tip'], ['*', 'botX'], ['*', '*']]),
    tight: { fx: 0.7, fy: 0.7 },
    spec: {
      cross: ['OU', 'UO'],
      rules: ['İç içe geçmiş iki kanca (U): her ip kendi tarafına geri döner.', 'Üst çaprazda kırmızı mavinin ÜSTÜNDE, alt çaprazda mavi kırmızının ÜSTÜNDE (sağ sol üstüne, sonra sol sağ üstüne).', 'Her uç kendi ipinin standing part’ı ile AYNI tarafa çıkar — simetrik (granny knot’ta uçlar çapraz taraflarda kalır, kayar).'],
    },
  };
}

// ───────────────────────── 4. Figure-eight stopper (Kropi / Sekiz bağı) ─────────────────────────
// A 4-crossing ALTERNATING diagram (twist with 2 crossings + clasp with 2 crossings) of the figure-eight knot 4₁,
// cut open: standing part S leaves at the bottom-left, working end E at the bottom-right.
function figure8Def(): KnotDef {
  const s = seq([
    ['S', [[-2.1, -4.7, 1], [-2.1, -3.2, 1], [-2.1, -1.9, 1]]],
    ['aUp', [[-2.1, -1.2, 1], [-1.5, -0.55, 0], [-0.9, 0, 1], [-1.5, 0.55, 2], [-2.1, 1.2, 1], [-2.1, 2.2, 1]]],
    ['aArc', [[-1.6, 2.9, 1], [-0.4, 3.25, 1], [0.9, 3.2, 1], [1.9, 2.8, 1], [2.6, 2.1, 1], [2.6, 1.4, 1]]],
    ['Tdown', [[2.6, 0.5, 1], [2.53, -0.12, 1], [2.1, -0.32, 0], [1.5, -0.4, 1], [0.9, -0.32, 2], [0.47, -0.12, 1], [0.4, 0.5, 1], [0.4, 1.4, 1]]],
    ['bArc', [[0.3, 2.15, 1], [-0.15, 2.4, 1], [-0.7, 2.3, 1], [-0.9, 1.9, 1]]],
    ['bDown', [[-0.9, 1.2, 1], [-1.5, 0.55, 0], [-2.1, 0, 1], [-1.5, -0.55, 2], [-0.9, -1.2, 1], [-0.9, -2.0, 1]]],
    ['Bhook', [[-0.5, -2.45, 1], [0.3, -2.45, 1], [0.9, -2.0, 1], [0.9, -1.0, 1], [0.9, -0.3, 0], [0.95, 0.1, 1], [1.15, 0.33, 1], [1.5, 0.4, 1], [1.9, 0.33, 1], [2.1, 0.1, 1], [2.1, -0.3, 2], [2.1, -1.0, 1], [2.1, -2.6, 1]]],
    ['E', [[2.1, -3.4, 1], [2.1, -4.7, 1]]],
  ]);
  return {
    id: 'figure8', scale: 1.25, view: [-6.0, -6.4, 6.0, 4.7],
    ropes: [{ pts: s.pts, fill: WHITE, color: CORAL }],
    sections: [s.idx], marks: marksOf([s.idx], [['aArc'], ['Tdown'], ['bDown'], ['Bhook'], ['*']]),
    tight: { fx: 0.74, fy: 0.78 },
    spec: {
      cross: ['UOUOUOUO'],
      rules: ['4 çapraz, kesin sırayla üst-alt-üst-alt (sekiz düğümü 4₁; kontrol programı determinantı 5 bulur: dört çaprazlı tek böyle düğüm 4₁).', 'Bir burgu (2 çapraz) + bir kenet (2 çapraz) → iki göz “8” biçimini verir.', 'Standing part ve çalışan uç düğümün zıt taraflarından çıkar.'],
    },
  };
}

// ───────────────────────── 5. Cleat hitch (Koç boynuzuna volta) ─────────────────────────
// Top view of a cleat: bar along x, far horn on the RIGHT, near horn on the LEFT. The load line arrives from lower-left.
// T  full turn round the BASE, passing UNDER both horns · D1 diagonal over the bar (SW→NE) · Wfar round the far horn ·
// D2 diagonal back (NE→… crosses D1 → X) · loop = locking hitch: a loop folded back on itself, slipped over the near horn ·
// end tucks under both diagonals and lies PARALLEL to the last diagonal.
function cleatDef(): KnotDef {
  const s = seq([
    ['L', [[-8, -3.3, 0], [-5.5, -2.6, 0], [-3.2, -2.05, 0], [-1, -1.95, 0], [1.5, -1.95, 0]]],
    ['T', [[3.3, -1.8, -0.6], [4.2, -1.2, -0.6], [4.45, 0, -0.6], [4.2, 1.2, -0.6], [3.3, 1.65, -0.6], [1, 1.6, -0.6], [-1.5, 1.6, -0.6], [-3.3, 1.55, -0.6], [-4.2, 1.1, -0.6], [-4.45, 0, -0.6], [-4.1, -0.9, -0.6], [-3.4, -1.2, -0.6], [-2.9, -1.1, -0.3]]],
    ['D1', [[-2.5, -0.95, 0.5], [-1.8, -0.68, 1.3], [-0.9, -0.34, 2.0], [0, 0, 2.1], [0.9, 0.34, 2.0], [1.8, 0.68, 1.3], [2.5, 0.95, 0.5]]],
    ['Wfar', [[3.1, 1.05, -0.4], [3.65, 0.55, -0.4], [3.8, 0, -0.4], [3.65, -0.55, -0.4], [3.1, -1.05, -0.4]]],
    ['D2', [[2.5, -0.95, 0.5], [1.8, -0.68, 1.5], [0.9, -0.34, 3.0], [0, 0, 3.3], [-0.9, 0.34, 3.0], [-1.8, 0.68, 1.5], [-2.5, 0.95, 0.5]]],
    ['loop', [[-3.1, 1.05, 2.0], [-3.65, 0.55, 2.4], [-3.8, 0, 2.5], [-3.65, -0.55, 2.4], [-3.1, -1.0, 2.0]]],
    ['end', [[-2.4, -0.45, 1.2], [-1.9, 0.1, 0.8], [-1.2, 0.75, 0.7], [-0.5, 0.72, 0.7], [0.5, 0.33, 0.7], [1.5, -0.05, 0.7], [2.2, -0.3, 0.7]]],
  ]);
  return {
    id: 'cleathitch', scale: 1.1, view: [-6.0, -4.6, 6.0, 3.4], cleat: { len: 3.0, w: 0.4 },
    ropes: [{ pts: s.pts, fill: SAND, color: BROWN }],
    sections: [s.idx], marks: marksOf([s.idx], [['T'], ['Wfar'], ['D2'], ['loop'], ['*']]),
    spec: {
      cross: ['UOOOUU'],
      rules: ['Önce UZAK boynuzun yanından başlayıp kaideyi TAM BİR TUR dola: ip İKİ boynuzun da ALTINDAN geçer.', 'Gövdenin üstünden çapraz geç, uzak boynuza dolan, çapraz geri dön: üstten bakınca “8” (X) görünür. İstersen ikinci bir 8 yap (en fazla bir tane).', 'Kilit volta: ucu kendi üstüne katlayıp aşağıdan bir ilmik yap, ilmiği boynuzun üstüne geçir.', 'Sıkınca uç son çaprazın altında ve ona PARALEL kalır.'],
    },
  };
}

// ───────────── Advanced: pieces reused by the double bowline (unchanged from the first version) ─────────────
const bowHead: P3[] = [[7, -0.6, 1], [5, -0.6, 1], [3.6, -0.6, 1], [1.0, -0.6, 1], [0.2, -0.4, 1], [-0.45, 0.2, 1], [-0.55, 0.8, 1], [-0.1, 1.55, 1], [0.9, 1.95, 1], [2.0, 1.8, 1], [2.8, 1.0, 1.3], [2.9, 0.1, 2], [2.5, -0.6, 2], [2.1, -1.4, 1.4]];
const bowTail: P3[] = [[-0.5, 0.55, 0], [0.4, 0.5, 0], [1.2, 0.45, 0], [1.9, 0.2, 0], [1.8, -0.6, 0], [1.7, -0.95, 0], [1.4, -1.1, 0], [1.05, -0.95, 0.5], [1.0, -0.6, 2], [1.0, -0.15, 2], [0.6, 0.05, 1.2], [0.0, 0.0, 0.3], [-0.5, 0.0, 0], [-1.4, -0.05, 0], [-2.4, -0.3, 0]];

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
  id: 'doublebowline', advanced: true, scale: 1.6, view: [-11.4, -5.9, 11.6, 4.4],
  ropes: [{ pts: dbl, fill: WHITE, color: CORAL }],
  marks: [[12], [12 + 28 + 2], [12 + 28 + 2 + 7], [12 + 28 + 2 + 13], [-1]],
};


// ───────────────────────── Sheet bend ─────────────────────────
const sheetBend: KnotDef = {
  id: 'sheetbend', advanced: true, scale: 1.3, view: [-8, -5.2, 5, 2.8],
  ropes: [
    { pts: [[-1.2, -5, 1], [-1.2, -2, 1], [-1.2, 0.2, 1], [-0.9, 1.1, 1], [0, 1.5, 1], [0.9, 1.1, 1], [1.2, 0.2, 1], [1.2, -2, 1], [1.2, -5, 1]], fill: LBLUE, color: NAVY },
    { pts: [[-5.5, -0.8, 1], [-3.5, -0.8, 1], [-2.2, -0.8, 1], [-1.7, -0.8, 0.3], [-1.2, -0.8, 0], [-0.5, -0.7, 0], [0.0, -0.6, 0.6], [0.6, -0.7, 1.4], [1.2, -0.8, 2], [1.9, -0.9, 2], [2.5, -1.4, 1.5], [2.5, -2.2, 0], [1.2, -2.7, 0], [0, -2.8, 0], [-1.2, -2.7, 0], [-2.2, -2.4, 0.2], [-2.8, -1.8, 0.6], [-2.8, -1.2, 0.3], [-2.7, -0.8, 0], [-2.6, -0.2, 0], [-2.5, 0.5, 0]], fill: WHITE, color: CORAL },
  ],
  // [B bight, A rope]: bight shown · A to bight · A hooks through · A behind both legs · A tucks under itself
  marks: [[8, 2], [8, 6], [8, 10], [8, 16], [-1, -1]],
};


// ───────────────────────── Advanced knots (optional): sheet bend & double bowline — unchanged geometry ─────────────────────────
const BOWLINE = bowlineDef(), CLOVE = cloveDef(), REEF = reefDef(), FIG8 = figure8Def(), CLEAT = cleatDef();

/** the 5 basic knots (mandatory for Level 3), in teaching order */
export const BASIC_IDS = ['bowline', 'clovehitch', 'reefknot', 'figure8', 'cleathitch'];
export const KNOTS: KnotDef[] = [BOWLINE, CLOVE, REEF, FIG8, CLEAT, sheetBend, doubleBowline];
export const BASIC = KNOTS.filter((k) => !k.advanced);
export const ADVANCED = KNOTS.filter((k) => k.advanced);
export const knotById = (id: string) => KNOTS.find((k) => k.id === id)!;

// ───────────────────────── geometry builder ─────────────────────────
export interface BuiltRope { curve: CatmullRomCurve3; fill: string; color: string; fracs: number[] /* per step 0..4 */ }
export interface BuiltKnot { def: KnotDef; ropes: BuiltRope[]; tight: boolean }

const cache = new Map<string, BuiltKnot>();
export function buildKnot(def: KnotDef, tight = false): BuiltKnot {
  const key = def.id + (tight ? ':t' : '');
  const hit = cache.get(key);
  if (hit) return hit;
  const t = tight && def.tight ? def.tight : { fx: 1, fy: 1 };
  const ropes = def.ropes.map((r, ri) => {
    const sc = def.scale ?? 1;
    const v = r.pts.map(([x, y, z]) => new Vector3(x * sc * t.fx, y * sc * t.fy, def.raw ? z : z * LV));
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
  const out = { def, ropes, tight };
  cache.set(key, out);
  return out;
}
