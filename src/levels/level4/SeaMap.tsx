import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { session } from '../../sim/session';
import { NM, type Geo, type Track, type XY } from './geo';

/** Our own chart style (schematic, not a nautical chart): water, land, shoals, the zig-zag track, tack points and a triangle boat marker. */
export default function SeaMap({ g, tr, live = false, anchors, pick, onPick, className, wind: w }: {
  g: Geo; tr: Track; live?: boolean; className?: string; wind?: { dir: number; speed: number };
  anchors?: boolean; pick?: string | null; onPick?: (id: string) => void;
}) {
  const { t } = useTranslation();
  const [, force] = useState(0);
  useEffect(() => { if (!live) return; const id = setInterval(() => force((n) => n + 1), 120); return () => clearInterval(id); }, [live]);
  const bb = g.bounds, pad = 0;
  const W = bb.maxX - bb.minX + pad * 2, H = bb.maxY - bb.minY + pad * 2;
  const P = ([x, y]: XY): string => `${(x - bb.minX + pad).toFixed(1)},${(bb.maxY - y + pad).toFixed(1)}`;
  const poly = (p: XY[]) => p.map(P).join(' ');
  const b = session.boat;
  const bp = P([b.x, b.y]).split(',').map(Number);
  const u = W / 100; // 1 % of the chart width, used to size text and strokes
  const fs = u * 2.1;
  const nm = NM / g.def.scale; // 1 nautical mile in chart units
    const wind = (w ?? session.wind).dir, windKt = (w ?? session.wind).speed;
  return (
    <svg className={className ?? 'seamap'} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t('l4.map.label')} preserveAspectRatio="xMidYMid meet">
      <defs>
        <pattern id="shoalp" width={u * 1.4} height={u * 1.4} patternUnits="userSpaceOnUse"><circle cx={u * 0.4} cy={u * 0.4} r={u * 0.18} fill="#5fb7b0" /></pattern>
      </defs>
      <rect width={W} height={H} fill="#bfe2f3" />
      {g.shoals.map((p, i) => <polygon key={'s' + i} points={poly(p)} fill="#d6f1ee" stroke="#5fb7b0" strokeWidth={u * 0.2} strokeDasharray={`${u * 0.8} ${u * 0.5}`}><title>{t('l4.map.shoal')}</title></polygon>)}
      {g.shoals.map((p, i) => <polygon key={'sp' + i} points={poly(p)} fill="url(#shoalp)" opacity=".8" />)}
      {g.land.map((p, i) => <polygon key={'l' + i} points={poly(p)} fill="#efe2bd" stroke="#b39b5e" strokeWidth={u * 0.28} strokeLinejoin="round" />)}
      {/* direct line start → finish */}
      <polyline points={`${P([0, 0])} ${P(g.finish)}`} fill="none" stroke="#0b2545" strokeOpacity=".45" strokeWidth={u * 0.22} strokeDasharray={`${u * 1.2} ${u * 0.9}`} />
      {tr.pts.length > 1 && <polyline points={poly(tr.pts)} fill="none" stroke="#ff6b5b" strokeWidth={u * 0.5} strokeLinejoin="round" strokeLinecap="round" />}
      {/* start and finish */}
      <circle cx={P([0, 0]).split(',')[0]} cy={P([0, 0]).split(',')[1]} r={u * 0.9} fill="#fff" stroke="#0b2545" strokeWidth={u * 0.25} />
      <text x={+P([0, 0]).split(',')[0] + u * 1.6} y={+P([0, 0]).split(',')[1] + fs * 0.35} fontSize={fs} fontWeight={800} fill="#0b2545">{t('l4.map.start')}</text>
      <circle cx={P(g.finish).split(',')[0]} cy={P(g.finish).split(',')[1]} r={g.finishR} fill="#37d39a" fillOpacity=".18" stroke="#1f9e72" strokeWidth={u * 0.28} strokeDasharray={`${u * 0.9} ${u * 0.6}`} />
      <text x={+P(g.finish).split(',')[0] + g.finishR + u * 0.8} y={+P(g.finish).split(',')[1] + fs * 0.35} fontSize={fs} fontWeight={800} fill="#146b4d">{t('l4.map.finish')}</text>
      {anchors && g.anchors.map((a) => {
        const [ax, ay] = P([a.x, a.y]).split(',').map(Number);
        const on = pick === a.id;
        return (
          <g key={a.id} onClick={() => onPick?.(a.id)} style={{ cursor: onPick ? 'pointer' : 'default' }} role="button" aria-label={`${t('l4.anchor.spot')} ${a.id}`}>
            <circle cx={ax} cy={ay} r={u * 2.1} fill={on ? '#ffd166' : '#fff'} stroke="#0b2545" strokeWidth={u * 0.3} />
            <text x={ax} y={ay + fs * 0.36} fontSize={fs * 1.1} fontWeight={900} textAnchor="middle" fill="#0b2545">{a.id}</text>
          </g>
        );
      })}
      {tr.tacks.map((p, i) => { const [x, y] = P(p).split(',').map(Number); return (
        <g key={'t' + i}><circle cx={x} cy={y} r={u * 1.15} fill="#ffd166" stroke="#0b2545" strokeWidth={u * 0.22} /><text x={x} y={y + fs * 0.34} fontSize={fs * 0.9} fontWeight={900} textAnchor="middle" fill="#0b2545">{i + 1}</text></g>
      ); })}
      {live && <polygon points={`0,${-u * 2.2} ${u * 1.5},${u * 1.7} 0,${u * 0.8} ${-u * 1.5},${u * 1.7}`} transform={`translate(${bp[0]} ${bp[1]}) rotate(${b.heading})`} fill="#fff" stroke="#0b2545" strokeWidth={u * 0.3} strokeLinejoin="round" />}
      {/* wind arrow, north arrow, scale bar */}
      <g transform={`translate(${u * 5} ${u * 6})`}>
        <circle r={u * 3.4} fill="#fff" fillOpacity=".8" stroke="#0b2545" strokeOpacity=".4" />
        <g transform={`rotate(${wind + 180})`}><path d={`M0 ${-u * 2.6} L${u * 0.9} ${-u * 0.6} L${u * 0.3} ${-u * 0.6} L${u * 0.3} ${u * 2.4} L${-u * 0.3} ${u * 2.4} L${-u * 0.3} ${-u * 0.6} L${-u * 0.9} ${-u * 0.6} Z`} fill="#2d8be0" /></g>
        <text y={u * 5.4} fontSize={fs * 0.9} fontWeight={800} textAnchor="middle" fill="#0b2545">{Math.round(windKt)} {t('l3.hud.kt')}</text>
      </g>
      <g transform={`translate(${W - u * 4} ${u * 5})`}><path d={`M0 ${-u * 2.6} L${u * 1.1} ${u * 1.4} L0 ${u * 0.5} L${-u * 1.1} ${u * 1.4} Z`} fill="#0b2545" /><text y={u * 3.9} fontSize={fs} fontWeight={900} textAnchor="middle" fill="#0b2545">N</text></g>
      <g transform={`translate(${u * 3} ${H - u * 3})`}><rect width={nm} height={u * 0.7} fill="#0b2545" /><text y={-u * 0.5} fontSize={fs * 0.95} fontWeight={800} fill="#0b2545">1 {t('l4.map.nm')}</text></g>
    </svg>
  );
}
