import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NO_GO, idealBoom, pointOfSail, polarSpeed } from '../../../sim/polar';

export default function WindDiagram() {
  const { t } = useTranslation();
  const [a, setA] = useState(90);
  const [side, setSide] = useState<1 | -1>(1);
  const pos = pointOfSail(a);
  const sp = polarSpeed(a);
  const b = idealBoom(a);
  const rad = (d: number) => (d * Math.PI) / 180;
  const w = (r: number, deg: number) => [Math.sin(rad(deg)) * r, -Math.cos(rad(deg)) * r];
  const [x1, y1] = w(120, -NO_GO), [x2, y2] = w(120, NO_GO);
  const bx = side * Math.sin(rad(b)) * 40, by = Math.cos(rad(b)) * 40;
  return (
    <div className="diagram">
      <div className="cap">{t('d.wind.cap')}</div>
      <svg viewBox="-150 -150 300 300" role="img" aria-label={t('d.wind.cap')} style={{ maxHeight: 340 }}>
        <circle r="128" fill="#d9ecfa" stroke="#b6d4ea" strokeWidth="2" />
        <path d={`M0 0L${x1} ${y1}A120 120 0 0 1 ${x2} ${y2}z`} fill="#ff6b5b" opacity=".22" />
        <text y="-96" textAnchor="middle" fontSize="11" fontWeight="800" fill="#d64545">{t('d.wind.nogo')}</text>
        {[0, 45, 90, 135, 180, 225, 270, 315].map((d) => { const [px, py] = w(128, d); const [qx, qy] = w(118, d); return <line key={d} x1={px} y1={py} x2={qx} y2={qy} stroke="#8aa9c4" strokeWidth="2" />; })}
        <g transform="translate(0 -126)"><path d="M0 12V-8M-8 2L0 12 8 2" stroke="#0b2545" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>
        <text x="16" y="-128" fontSize="12" fontWeight="800" fill="#0b2545">{t('d.wind.wind')}</text>
        <g transform={`rotate(${side * a})`} style={{ transition: 'transform .25s' }}>
          <path d="M0 -42C14 -22 14 24 8 42H-8C-14 24 -14 -22 0 -42z" fill="#fff" stroke="#0b2545" strokeWidth="3" />
          <path d="M0 -42L0 -32" stroke="#ff6b5b" strokeWidth="4" />
          <line x1="0" y1="-8" x2={bx} y2={by - 8} stroke="#ff6b5b" strokeWidth="5" strokeLinecap="round" />
          <circle cx="0" cy="-8" r="3" fill="#0b2545" />
        </g>
      </svg>
      <label className="mute" htmlFor="wa">{t('d.wind.slider')}: <b>{a}°</b></label>
      <input id="wa" type="range" min="0" max="180" step="1" value={a} onChange={(e) => setA(+e.target.value)} />
      <div className="row" style={{ marginBottom: 6 }}>
        <button className={'chip' + (side === -1 ? ' on' : '')} onClick={() => setSide(-1)}>{t('d.wind.stbd')}</button>
        <button className={'chip' + (side === 1 ? ' on' : '')} onClick={() => setSide(1)}>{t('d.wind.port')}</button>
      </div>
      <div className="readout">
        <b>{t(`d.wind.pos.${pos}.n`)}</b>
        <div>{t(`d.wind.pos.${pos}.d`)}</div>
        <div className="bar"><i style={{ width: `${Math.round(sp * 100)}%` }} /></div>
        <div className="mute">{t('d.wind.speed')}: {Math.round(sp * 100)}%</div>
      </div>
    </div>
  );
}
