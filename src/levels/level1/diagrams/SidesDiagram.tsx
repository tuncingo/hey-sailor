import { useState } from 'react';
import { useTranslation } from 'react-i18next';

export default function SidesDiagram() {
  const { t } = useTranslation();
  const [th, setTh] = useState(0);
  const phi = ((th + 180) % 360) - 180; // -180..180 (0 = dead ahead, + = starboard side)
  const green = phi >= 0 && phi <= 112.5;
  const red = phi <= 0 && phi >= -112.5;
  const stern = Math.abs(phi) >= 112.5;
  const mast = Math.abs(phi) <= 112.5;
  const rad = (d: number) => (d * Math.PI) / 180;
  const ox = Math.sin(rad(th)) * 105, oy = -Math.cos(rad(th)) * 105;
  const msg = green && red ? 'both' : red ? 'red' : green ? 'green' : 'stern';
  const Chip = ({ on, c, label }: { on: boolean; c: string; label: string }) => (
    <span className="pill" style={{ background: on ? c : '#e8ecf2', color: on ? '#fff' : '#9aa7ba', marginRight: 6 }}>{label}</span>
  );
  return (
    <div className="diagram">
      <div className="cap">{t('d.sides.cap')}</div>
      <svg viewBox="-140 -140 280 280" role="img" aria-label={t('d.sides.cap')} style={{ maxHeight: 320 }}>
        <rect x="-140" y="-140" width="280" height="280" rx="16" fill="#0e2748" />
        <circle r="105" fill="none" stroke="#2c4a75" strokeDasharray="4 6" />
        <path d="M0 -50C16 -28 16 28 9 50H-9C-16 28 -16 -28 0 -50z" fill="#e6eef6" stroke="#8aa9c4" strokeWidth="2" />
        <text x="-34" y="-8" fontSize="10" fontWeight="800" fill="#ff8f85" textAnchor="middle">{t('d.sides.port')}</text>
        <text x="34" y="-8" fontSize="10" fontWeight="800" fill="#6fe0ae" textAnchor="middle">{t('d.sides.stbd')}</text>
        <circle cx="-11" cy="-30" r={red ? 7 : 4} fill="#ff3b3b" opacity={red ? 1 : .25} />
        <circle cx="11" cy="-30" r={green ? 7 : 4} fill="#25d27d" opacity={green ? 1 : .25} />
        <circle cx="0" cy="48" r={stern ? 6 : 3.5} fill="#fff" opacity={stern ? 1 : .25} />
        <circle cx="0" cy="-4" r={mast ? 5 : 3} fill="#fff" opacity={mast ? 1 : .25} />
        <line x1="0" y1="0" x2={ox} y2={oy} stroke="#ffd166" strokeWidth="1.5" strokeDasharray="3 4" opacity=".7" />
        <g transform={`translate(${ox} ${oy})`}><circle r="11" fill="#ffd166" /><circle r="4" fill="#0e2748" /></g>
      </svg>
      <label className="mute" htmlFor="sd">{t('d.sides.slider')}</label>
      <input id="sd" type="range" min="0" max="360" step="5" value={th} onChange={(e) => setTh(+e.target.value)} />
      <div className="readout">
        <div style={{ marginBottom: 6 }}>
          <Chip on={red} c="#e23b3b" label={t('d.sides.lRed')} /><Chip on={green} c="#1f9d6b" label={t('d.sides.lGreen')} />
          <Chip on={mast} c="#5d6f88" label={t('d.sides.lMast')} /><Chip on={stern} c="#5d6f88" label={t('d.sides.lStern')} />
        </div>
        <div>{t(`d.sides.msg.${msg}`)}</div>
      </div>
    </div>
  );
}
