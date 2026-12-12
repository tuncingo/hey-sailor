import { buildKnot, type KnotDef } from './knots';

// Pure geometry analysis shared by the build-time checker (scripts/check-knots.mjs) and the review page.
// It looks at the REAL curves (the same ones that are drawn) and derives the crossing order from the z values.

export interface Crossing {
  ropeA: number; sA: number; zA: number; // rope, arc position (0..1), height at the crossing
  ropeB: number; sB: number; zB: number;
  x: number; y: number;
  over: 'A' | 'B';
  sign: 1 | -1;
  gap: number; // vertical gap in world units (must be ≥ rope diameter 0.3)
}
export interface Analysis {
  cross: string[]; // per rope: O/U string
  crossings: Crossing[];
  minDist: number; // smallest distance between two strands that are not neighbours along the rope
  minAt: string;
}

const N = 1000;

export function analyze(def: KnotDef, tight = false): Analysis {
  const k = buildKnot(def, tight);
  const pts = k.ropes.map((r) => r.curve.getSpacedPoints(N).map((v) => ({ x: v.x, y: v.y, z: v.z })));
  const hidden = (z: number) => !!def.raw && z < 0; // behind the post → not seen in the picture
  const crossings: Crossing[] = [];
  for (let a = 0; a < pts.length; a++) {
    for (let b = a; b < pts.length; b++) {
      for (let i = 0; i < N; i++) {
        for (let j = b === a ? i + 3 : 0; j < N; j++) {
          const p = pts[a][i], q = pts[a][i + 1], r = pts[b][j], s = pts[b][j + 1];
          const d1x = q.x - p.x, d1y = q.y - p.y, d2x = s.x - r.x, d2y = s.y - r.y;
          const den = d1x * d2y - d1y * d2x;
          if (Math.abs(den) < 1e-12) continue;
          const t = ((r.x - p.x) * d2y - (r.y - p.y) * d2x) / den;
          const u = ((r.x - p.x) * d1y - (r.y - p.y) * d1x) / den;
          if (t < 0 || t >= 1 || u < 0 || u >= 1) continue;
          const zA = p.z + (q.z - p.z) * t, zB = r.z + (s.z - r.z) * u;
          if (hidden(zA) || hidden(zB)) continue;
          const over = zA > zB ? 'A' : 'B';
          const cz = over === 'A' ? d1x * d2y - d1y * d2x : d2x * d1y - d2y * d1x; // over × under
          crossings.push({ ropeA: a, sA: (i + t) / N, zA, ropeB: b, sB: (j + u) / N, zB, x: p.x + d1x * t, y: p.y + d1y * t, over, sign: cz >= 0 ? 1 : -1, gap: Math.abs(zA - zB) });
        }
      }
    }
  }
  const merged: Crossing[] = [];
  for (const c of crossings) {
    if (!merged.some((m) => m.ropeA === c.ropeA && m.ropeB === c.ropeB && Math.abs(m.sA - c.sA) < 3 / N && Math.abs(m.sB - c.sB) < 3 / N)) merged.push(c);
  }
  const events = pts.map(() => [] as { s: number; ch: string }[]);
  for (const c of merged) {
    events[c.ropeA].push({ s: c.sA, ch: c.over === 'A' ? 'O' : 'U' });
    events[c.ropeB].push({ s: c.sB, ch: c.over === 'B' ? 'O' : 'U' });
  }
  const cross = events.map((e) => e.sort((x, y) => x.s - y.s).map((x) => x.ch).join(''));

  let minDist = 1e9, minAt = '';
  const total = k.ropes.map((r) => r.curve.getLength());
  const step = 3;
  for (let a = 0; a < pts.length; a++) {
    for (let b = a; b < pts.length; b++) {
      for (let i = 0; i < N; i += step) {
        for (let j = b === a ? i : 0; j < N; j += step) {
          if (a === b && ((j - i) / N) * total[a] < 1.4) continue;
          const p = pts[a][i], r = pts[b][j];
          if (hidden(p.z) || hidden(r.z)) continue;
          const d = Math.hypot(p.x - r.x, p.y - r.y, p.z - r.z);
          if (d < minDist) { minDist = d; minAt = `rope${a}@${(i / N).toFixed(2)} / rope${b}@${(j / N).toFixed(2)} (${p.x.toFixed(2)},${p.y.toFixed(2)})`; }
        }
      }
    }
  }
  return { cross, crossings: merged, minDist, minAt };
}

/** |Alexander determinant| at the given t for a one-rope diagram (open ends joined by an outer arc). */
export function alexander(a: Analysis, ts: number[]): number[] {
  const cs = a.crossings;
  const n = cs.length;
  const ev: { under: boolean; s: number }[] = [];
  cs.forEach((c) => {
    ev.push({ under: c.over === 'B', s: c.sA });
    ev.push({ under: c.over === 'A', s: c.sB });
  });
  const unders = ev.filter((e) => e.under).sort((x, y) => x.s - y.s);
  const arcOf = (s: number) => { let k = -1; unders.forEach((u, i) => { if (u.s <= s) k = i; }); return k < 0 ? unders.length - 1 : k; };
  return ts.map((t) => {
    const M: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
    cs.forEach((c, i) => {
      const o = arcOf(c.over === 'A' ? c.sA : c.sB);
      const uOut = arcOf(c.over === 'A' ? c.sB : c.sA);
      const uIn = (uOut - 1 + n) % n;
      const pos = c.sign > 0;
      M[i][o] += 1 - t;
      M[i][uIn] += pos ? t : -1;
      M[i][uOut] += pos ? -1 : t;
    });
    return Math.abs(det(M.slice(0, n - 1).map((r) => r.slice(0, n - 1))));
  });
}
function det(A: number[][]): number {
  const n = A.length;
  if (n === 0) return 1;
  const M = A.map((r) => r.slice());
  let d = 1;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r;
    if (Math.abs(M[p][i]) < 1e-12) return 0;
    if (p !== i) { [M[p], M[i]] = [M[i], M[p]]; d = -d; }
    d *= M[i][i];
    for (let r = i + 1; r < n; r++) { const f = M[r][i] / M[i][i]; for (let c = i; c < n; c++) M[r][c] -= f * M[i][c]; }
  }
  return d;
}
