import { useMemo } from 'react';
import { ROPE_R, buildKnot, knotById } from './knots';

const BG = '#f5faff', INK = '#0b2545';

interface Chunk { b: number; pts: string; fill: string }

/** Thin-line illustration of a knot after `step` (0..4; 4 = finished). Over/under are drawn by layer. */
export default function KnotSvg({ id, step, size = 180, thin = true, tight = false }: { id: string; step: number; size?: number; thin?: boolean; tight?: boolean }) {
  const k = useMemo(() => buildKnot(knotById(id), tight), [id, tight]);
  const [x0, y0, x1, y1] = k.def.view;
  const W = x1 - x0, H = y1 - y0;
  const sw = ROPE_R * 2; // rope width in knot units
  const line = thin ? 0.075 : 0.12;

  const { chunks, tips } = useMemo(() => {
    const out: Chunk[] = [];
    const tips: { x: number; y: number; fill: string }[] = [];
    k.ropes.forEach((r) => {
      const f = r.fracs[step];
      if (f <= 0.001) return;
      const N = Math.max(8, Math.round(420 * f));
      let cur: Chunk | null = null;
      let prev = '';
      for (let i = 0; i <= N; i++) {
        const p = r.curve.getPointAt((i / N) * f);
        const nb = Math.round(p.z / 0.3);
        // hysteresis: only change layer when clearly past the boundary (avoids flicker/seams)
        const b: number = cur && Math.abs(p.z / 0.3 - cur.b) < 0.8 ? cur.b : nb;
        const pt = `${p.x.toFixed(3)} ${(-p.y).toFixed(3)}`;
        if (!cur || b !== cur.b) {
          cur = { b, pts: (prev ? `M${prev}L` : 'M') + pt, fill: r.fill };
          out.push(cur);
        } else cur.pts += `L${pt}`;
        prev = pt;
        if (i === N) tips.push({ x: p.x, y: -p.y, fill: r.fill });
      }
    });
    return { chunks: out.sort((a, b) => a.b - b.b), tips };
  }, [k, step]);

  const post = k.def.post, cleat = k.def.cleat, sc = k.def.scale ?? 1;
  const obst = !!(post || cleat);
  return (
    <svg viewBox={`${x0} ${-y1} ${W} ${H}`} width={size} height={(size * H) / W} role="img" style={{ background: BG, borderRadius: 14, display: 'block' }}>
      <defs><clipPath id={`c-${id}`}><rect x={x0} y={-y1} width={W} height={H} /></clipPath></defs>
      <g clipPath={`url(#c-${id})`} strokeLinejoin="round" fill="none">
        {chunks.filter((c) => !obst || c.b < 0).map((c, i) => <Strand key={'a' + i} c={c} sw={sw} line={line} />)}
        {post && (
          <g>
            <rect x={-post.r} y={-post.y1} width={post.r * 2} height={post.y1 - post.y0} fill="#e3d5c3" stroke={INK} strokeWidth={line} />
            <path d={`M${-post.r * 0.3} ${-post.y1}V${-post.y0}`} stroke="#c9b79f" strokeWidth={0.08} />
          </g>
        )}
        {cleat && (
          <g>
            <rect x={-cleat.len * sc} y={-cleat.w * sc} width={cleat.len * sc * 2} height={cleat.w * sc * 2} rx={cleat.w * sc} fill="#c9d3dc" stroke={INK} strokeWidth={line} />
            {[-1, 1].map((d) => <ellipse key={d} cx={d * cleat.len * sc} cy={0} rx={cleat.w * sc * 1.5} ry={cleat.w * sc * 1.9} fill="#b7c3ce" stroke={INK} strokeWidth={line} />)}
            <path d={`M${-cleat.len * sc} 0H${cleat.len * sc}`} stroke="#e9eef3" strokeWidth={0.08} />
          </g>
        )}
        {obst && chunks.filter((c) => c.b >= 0).map((c, i) => <Strand key={'b' + i} c={c} sw={sw} line={line} />)}
        {!obst && chunks.map((c, i) => <Strand key={i} c={c} sw={sw} line={line} />)}
        {tips.map((t, i) => <circle key={i} cx={t.x} cy={t.y} r={sw / 2 + line / 2} fill={t.fill} stroke={INK} strokeWidth={line} />)}
      </g>
    </svg>
  );
}

function Strand({ c, sw, line }: { c: Chunk; sw: number; line: number }) {
  return (
    <>
      <path d={c.pts} stroke={BG} strokeWidth={sw + 0.34} />
      <path d={c.pts} stroke={INK} strokeWidth={sw + line * 2} />
      <path d={c.pts} stroke={c.fill} strokeWidth={sw} />
    </>
  );
}
