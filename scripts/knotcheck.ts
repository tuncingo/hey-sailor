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
    // the end encircles the standing part exactly once: winding of the 'round' stretch about the point on S (3.6, 0)
    const rd = P.slice(S.up + 2, S.round);
    let wd = 0, pv = Math.atan2(rd[0][1], rd[0][0] - 3.6);
    for (let i = 1; i < rd.length; i++) { const an = Math.atan2(rd[i][1], rd[i][0] - 3.6); let dd = an - pv; while (dd > Math.PI) dd -= 2 * Math.PI; while (dd < -Math.PI) dd += 2 * Math.PI; wd += dd; pv = an; }
    ok(Math.abs(wd * 180 / Math.PI) > 300 && Math.abs(wd * 180 / Math.PI) < 420, `end makes ONE turn round the standing part (${Math.abs(wd * 180 / Math.PI).toFixed(0)}°)`);
  }
  if (def.id === 'clovehitch') {
    // total winding around the pole axis (y), unwrapped from the first wrap point to the end of the tuck
    const i0 = S.S + 1, i1 = S.tuck;
    let tot = 0, prev = Math.atan2(P[i0][0], P[i0][2]);
    for (let i = i0 + 1; i <= i1; i++) { const a2 = Math.atan2(P[i][0], P[i][2]); let d = a2 - prev; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; tot += d; prev = a2; }
    const deg2 = (tot * 180) / Math.PI;
    ok(deg2 >= 720, `total winding ${deg2.toFixed(0)}° ≥ 720° (two full turns)`);
    ok(P[0][0] < -3 && P[P.length - 1][0] > 3, 'standing part leaves LEFT, working end leaves RIGHT (opposite directions)');
    ok(a.crossings.length === 3, 'three front crossings: arm × first turn (the X), end × first turn, end × arm');
    const xc = a.crossings.find((c) => Math.abs(c.x) < 0.1 && Math.abs(c.y) < 0.1);
    ok(!!xc && ((xc.sA < xc.sB ? xc.zB > xc.zA : xc.zA > xc.zB)), 'the arm crosses OVER the first turn in the middle (X)');
    const tail = a.crossings.filter((c) => Math.max(c.sA, c.sB) > 0.65);
    ok(tail.length === 2 && tail.every((c) => (c.sA > c.sB ? c.over === 'B' : c.over === 'A')), 'the working end passes UNDER the arm and under the first turn (tucked between arm and pole)');
    const exitY = P[P.length - 1][1];
    ok(Math.abs(exitY - P[S.S][1]) < 1.2 && exitY > -1.3 && exitY < 0.3, 'both ends come out low, beside each other, under the arm');
  }
  if (def.id === 'reefknot') {
    const A = def.ropes[0].pts, B = def.ropes[1].pts;
    ok(A[0][0] < 0 && A[A.length - 1][0] < 0 && B[0][0] > 0 && B[B.length - 1][0] > 0, 'each end leaves on the SAME side as its own standing part');
    ok(A.every((p, i) => Math.abs(p[0] + B[i][0]) < 1e-9 && Math.abs(p[1] - B[i][1]) < 1e-9 && Math.abs(p[2] + B[i][2] - 2) < 1e-9), 'the two ropes are mirror images (symmetric knot)');
    const lk = a.crossings.filter((c) => c.ropeA !== c.ropeB).reduce((s, c) => s + c.sign, 0) / 2;
    ok(Math.abs(lk) === 1, `the two bights are linked (linking number ${lk}), not two loose rings`);
    ok(a.crossings.length === 2 && a.crossings.some((c) => c.over === 'A') && a.crossings.some((c) => c.over === 'B'), 'one crossing red-over-blue, the other blue-over-red');
    // reef (not granny): each hook goes OVER one leg of the other rope and UNDER the other leg, ends on their own side
    ok(a.cross.every((c) => c.includes('O') && c.includes('U')), 'each hook passes over one leg of the other rope and under the other leg');
    ok(Math.abs(lk) === 1 && A[0][0] < 0 && B[0][0] > 0 && A[A.length - 1][0] < 0 && B[B.length - 1][0] > 0, 'REEF, not granny: linked hooks AND every end on its own rope’s side (a granny leaves its ends on opposite sides)');
  }
  if (def.id === 'figure8') {
    ok(a.crossings.length === 4, '4 crossings');
    const al = alexander(a, [-1]);
    ok(Math.abs(al[0] - 5) < 1e-6, `determinant |Δ(−1)| = ${al[0].toFixed(3)} (figure-eight = 5; trefoil would be 3)`);
    // 4 crossings, alternating and reduced with determinant 5 ⇒ only the figure-eight knot 4₁ (trefoil would give 3, a plain twist/unknot 1)
    ok(a.cross[0].split('').every((c, i, arr) => i === 0 || c !== arr[i - 1]), 'strictly alternating over / under');
    ok(P[0][1] < -3 && P[P.length - 1][1] > 3, 'standing part leaves downward, working end leaves upward (opposite)');
  }
  if (def.id === 'cleathitch') {
    // full turn round the base (origin), under both horns
    const T = P.slice(2, S.T + 1);
    let wd = 0, pv = Math.atan2(T[0][1], T[0][0]);
    for (let i = 1; i < T.length; i++) { const an = Math.atan2(T[i][1], T[i][0]); let d = an - pv; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; wd += d; pv = an; }
    ok(Math.abs(wd * 180 / Math.PI) >= 300, `first turn goes right round the base (${Math.abs(wd * 180 / Math.PI).toFixed(0)}°)`);
    ok(P.slice(S.L + 1, S.T + 1).every((p) => p[2] < 0), 'that turn passes UNDER both horns (below the horn level)');
    const x12 = a.crossings.find((c) => Math.abs(c.x) < 0.3 && Math.abs(c.y) < 0.3);
    ok(!!x12 && (x12.sA < x12.sB ? x12.zB > x12.zA : x12.zA > x12.zB), 'the two diagonals cross in an X (a figure-eight from above), the later over the earlier');
    ok(P.slice(S.T + 1, S.Wfar + 1).some((p) => p[0] > 3.4) && P.slice(S.D2 + 1, S.loop + 1).some((p) => p[0] < -3.4), 'figure-eight goes round the far horn, then the lock loop sits on the NEAR horn');
    const lp = P.slice(S.D2 + 1, S.loop + 1);
    let w2 = 0, p2 = Math.atan2(lp[0][1], lp[0][0] + 3.1);
    for (let i = 1; i < lp.length; i++) { const an = Math.atan2(lp[i][1], lp[i][0] + 3.1); let d = an - p2; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; w2 += d; p2 = an; }
    ok(lp.every((p) => p[2] > 1.5) && Math.abs(w2 * 180 / Math.PI) >= 150, `locking hitch is a real loop lying OVER the horn (${Math.abs(w2 * 180 / Math.PI).toFixed(0)}° about the horn)`);
    const tail = a.crossings.filter((c) => Math.max(c.sA, c.sB) > 0.9 && Math.min(c.sA, c.sB) < 0.8);
    ok(tail.length === 2 && tail.every((c) => (c.sA > c.sB ? c.over === 'B' : c.over === 'A')), 'the end passes UNDER both diagonals');
    const e = P.slice(-3), d2 = P.slice(S.D2 - 3, S.D2 - 1);
    const ang = (v: number[][]) => Math.atan2(v[v.length - 1][1] - v[0][1], v[v.length - 1][0] - v[0][0]);
    let da = Math.abs(ang(e) - ang(d2)) * 180 / Math.PI; da = da % 180; da = Math.min(da, 180 - da);
    ok(da < 15, `finished end lies PARALLEL to the last diagonal (${da.toFixed(0)}° apart), it does not cross it`);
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
