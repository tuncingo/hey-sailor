import { KNOTS, type KnotDef } from '../src/levels/level2/knots';
import { analyze, alexander, type Analysis } from '../src/levels/level2/analyze';

type R = { ok: boolean; msg: string };
const inPoly = (x: number, y: number, poly: [number, number][]) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const xy = (p: number[]): [number, number] => [p[0], p[1]];

/** knot-specific structural rules written from the sailor's description of each knot */
function rules(def: KnotDef, a: Analysis): R[] {
  const out: R[] = [];
  const P = def.ropes[0].pts, S = def.sections?.[0] ?? {};
  const ok = (cond: boolean, msg: string) => out.push({ ok: cond, msg });
  if (def.id === 'bowline') {
    const eyePoly: [number, number][] = [...P.slice(S.hole + 1, S.eye + 1).map(xy), [0.2, -0.3], [0.2, 0], [2.5, 0], xy(P[S.hole])];
    const holePoly: [number, number][] = [...P.slice(S.S, S.hole + 1).map(xy), [2.5, 0]];
    const end = P[P.length - 1];
    ok(inPoly(end[0], end[1], eyePoly), 'working end lies INSIDE the eye');
    const up = P.slice(S.eye + 1, S.up + 1), down = P.slice(S.round + 1, S.down + 1);
    const zero = (pts: typeof P, dir: number) => { for (let i = 1; i < pts.length; i++) if ((dir > 0 && pts[i - 1][2] < 0 && pts[i][2] >= 0) || (dir < 0 && pts[i - 1][2] > 0 && pts[i][2] <= 0)) return pts[i]; return null; };
    const u = zero(up, 1), d = zero(down, -1);
    ok(!!u && inPoly(u[0], u[1], holePoly), 'end goes UP through the hole (from behind)');
    ok(!!d && inPoly(d[0], d[1], holePoly), 'end goes back DOWN through the same hole');
    ok(P.slice(S.up + 1, S.round + 1).some((p) => p[0] > 3.5), 'end goes round the standing part (to its far side)');
  }
  if (def.id === 'clovehitch') {
    ok(P[0][0] < -3 && P[P.length - 1][0] > 3, 'ends leave in OPPOSITE directions (left / right)');
    ok(a.crossings.length === 1 && Math.abs(a.crossings[0].x) < 0.1, 'exactly one crossing, in the middle (the X)');
    ok(a.crossings[0]?.over === 'B', 'second turn crosses OVER the first');
  }
  if (def.id === 'reefknot') {
    const A = def.ropes[0].pts, B = def.ropes[1].pts;
    ok(A[0][0] < 0 && A[A.length - 1][0] < 0 && B[0][0] > 0 && B[B.length - 1][0] > 0, 'each end leaves on the SAME side as its own standing part');
    ok(A.every((p, i) => Math.abs(p[0] + B[i][0]) < 1e-9 && Math.abs(p[1] - B[i][1]) < 1e-9 && Math.abs(p[2] + B[i][2] - 2) < 1e-9), 'the two ropes are mirror images (symmetric knot)');
    const lk = a.crossings.filter((c) => c.ropeA !== c.ropeB).reduce((s, c) => s + c.sign, 0) / 2;
    ok(Math.abs(lk) === 1, `the two bights are linked (linking number ${lk}), not two loose rings`);
    ok(a.crossings.length === 2 && a.crossings.some((c) => c.over === 'A') && a.crossings.some((c) => c.over === 'B'), 'one crossing red-over-blue, the other blue-over-red');
  }
  if (def.id === 'figure8') {
    ok(a.crossings.length === 4, '4 crossings');
    const al = alexander(a, [-1, 2, 3]);
    const k2 = Math.log2(al[1]), k3 = Math.log(al[2]) / Math.log(3);
    ok(Math.abs(al[0] - 5) < 1e-6, `determinant |Δ(−1)| = ${al[0].toFixed(3)} (figure-eight = 5)`);
    ok(Math.abs(k2 - Math.round(k2)) < 1e-6 && Math.abs(k3 - Math.round(k3)) < 1e-6 && Math.round(k2) === Math.round(k3), `Alexander polynomial = t²−3t+1 (|Δ(2)|=${al[1].toFixed(3)}, |Δ(3)|=${al[2].toFixed(3)})`);
    ok(a.cross[0].split('').every((c, i, arr) => i === 0 || c !== arr[i - 1]), 'strictly alternating over / under');
    ok(P[0][0] < 0 && P[P.length - 1][0] > 0, 'standing part and working end leave on opposite sides');
  }
  if (def.id === 'cleathitch') {
    ok(P.slice(S.L + 1, S.W1 + 1).every((p) => p[0] > 2), 'first turn is round the FAR horn (right)');
    ok(P.slice(S.D1 + 1, S.W2 + 1).every((p) => p[0] < -2), 'figure-eight goes round the NEAR horn (left)');
    const x12 = a.crossings.find((c) => Math.abs(c.x) < 0.3 && Math.abs(c.y) < 0.3);
    ok(!!x12 && (x12.sA < x12.sB ? x12.zB > x12.zA : x12.zA > x12.zB), 'the two diagonals cross in an X, the later one over the earlier');
    const tail = a.crossings.filter((c) => Math.max(c.sA, c.sB) > 0.9 && Math.min(c.sA, c.sB) < 0.8);
    ok(tail.length === 2 && tail.every((c) => (c.sA > c.sB ? c.over === 'B' : c.over === 'A')), 'the end is tucked UNDER both diagonals (locking hitch)');
  }
  return out;
}

export function run(): boolean {
  let all = true;
  for (const def of KNOTS) {
    console.log(`\n■ ${def.id}${def.advanced ? ' (advanced: geometry unchanged from v1, not re-verified)' : ''}`);
    if (!def.spec) continue;
    for (const tight of def.tight ? [false, true] : [false]) {
      const a = analyze(def, tight);
      const tag = tight ? 'tight' : 'loose';
      const same = a.cross.length === def.spec.cross.length && a.cross.every((c, i) => c === def.spec!.cross[i]);
      const minGap = a.crossings.length ? Math.min(...a.crossings.map((c) => c.gap)) : 9;
      const gapOk = minGap >= 0.3, dOk = a.minDist >= 0.27;
      console.log(`  [${tag}] ${a.crossings.length} crossings · order ${JSON.stringify(a.cross)} ${same ? '✔ = spec' : '✘ spec says ' + JSON.stringify(def.spec.cross)}`);
      console.log(`  [${tag}] vertical gap at crossings ${minGap.toFixed(2)} ${gapOk ? '✔' : '✘ (<0.30)'} · closest non-neighbour strands ${a.minDist.toFixed(2)} ${dOk ? '✔' : '✘ (<0.27)'} at ${a.minAt}`);
      if (!same || !gapOk || !dOk) all = false;
      if (!tight) for (const r of rules(def, a)) { console.log(`  ${r.ok ? '✔' : '✘'} ${r.msg}`); if (!r.ok) all = false; }
    }
  }
  console.log(all ? '\nALL KNOT CHECKS PASSED' : '\nKNOT CHECKS FAILED');
  return all;
}
