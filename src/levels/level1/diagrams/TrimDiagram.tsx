import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { idealBoom } from '../../../sim/polar';

export default function TrimDiagram() {
  const { t } = useTranslation();
  const [a, setA] = useState(90);
  const [sheet, setSheet] = useState(60);
  const ideal = idealBoom(a);
  const diff = sheet - ideal;
  const state = diff > 9 ? 'luff' : diff < -9 ? 'over' : 'good';
  const rad = (d: number) => (d * Math.PI) / 180;
  const L = 110;
  const ex = Math.sin(rad(sheet)) * L, ey = Math.cos(rad(sheet)) * L;
  const bulge = state === 'luff' ? 0 : state === 'over' ? 26 : 16;
  const mx = ex / 2 + Math.cos(rad(sheet)) * bulge, my = ey / 2 - Math.sin(rad(sheet)) * bulge;
  const sailPath = state === 'luff'
    ? `M0 0q${ex * 0.2} ${ey * 0.1 + 8} ${ex * 0.35} ${ey * 0.3}t${ex * 0.3} ${ey * 0.3}t${ex * 0.35} ${ey * 0.4}`
    : `M0 0Q${mx} ${my} ${ex} ${ey}`;
  const col = state === 'good' ? '#1f9d6b' : state === 'luff' ? '#e5a100' : '#d64545';
  return (
    <div className="diagram">
      <div className="cap">{t('d.trim.cap')}</div>
      <svg viewBox="-150 -110 300 270" role="img" aria-label={t('d.trim.cap')} style={{ maxHeight: 320 }}>
        <rect x="-150" y="-110" width="300" height="270" rx="14" fill="#d9ecfa" />
        <g transform={`translate(${Math.sin(rad(-a)) * 100} ${-Math.cos(rad(-a)) * 100}) rotate(${-a})`} style={{ transition: 'transform .25s' }}>
          <path d="M0 -6V16M-7 6L0 16 7 6" stroke="#0b2545" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <text x="10" y="-2" fontSize="11" fontWeight="800" fill="#0b2545" transform={`rotate(${a})`}>{t('d.wind.wind')}</text>
        </g>
        <g>
          <path d="M0 -70C16 -44 16 38 9 66H-9C-16 38 -16 -44 0 -70z" fill="#fff" stroke="#0b2545" strokeWidth="3" />
          <g transform="translate(0 -22)">
            <path d={sailPath} fill="none" stroke={col} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="0" y1="0" x2={ex} y2={ey} stroke="#a0653a" strokeWidth="3" strokeLinecap="round" />
            <circle r="4" fill="#0b2545" />
            {[0.35, 0.7].map((f) => (
              <path key={f} d={state === 'good' ? `M${ex * f} ${ey * f}l${-6 * Math.cos(rad(sheet))} ${6 * Math.sin(rad(sheet))}` : `M${ex * f} ${ey * f}l${8 * Math.cos(rad(sheet))} ${-8 * Math.sin(rad(sheet))}`} stroke="#ff6b5b" strokeWidth="3" strokeLinecap="round" />
            ))}
          </g>
        </g>
      </svg>
      <label className="mute" htmlFor="ta">{t('d.trim.wind')}: <b>{a}°</b></label>
      <input id="ta" type="range" min="45" max="180" value={a} onChange={(e) => setA(+e.target.value)} />
      <label className="mute" htmlFor="ts">{t('d.trim.sheet')}: <b>{sheet}°</b></label>
      <input id="ts" type="range" min="0" max="90" value={sheet} onChange={(e) => setSheet(+e.target.value)} />
      <div className="readout" style={{ borderColor: col }}>
        <b style={{ color: col }}>{t(`d.trim.state.${state}.n`)}</b>
        <div>{t(`d.trim.state.${state}.d`)}</div>
      </div>
    </div>
  );
}
