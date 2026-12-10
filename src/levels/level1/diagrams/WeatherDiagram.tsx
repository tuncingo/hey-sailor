import { useState } from 'react';
import { useTranslation } from 'react-i18next';

const KN = ['< 1', '1–3', '4–6', '7–10', '11–16', '17–21', '22–27', '28–33', '34–40'];

export default function WeatherDiagram() {
  const { t } = useTranslation();
  const [b, setB] = useState(3);
  const amp = 3 + b * 5.5;
  const band = b <= 3 ? 'a1' : b === 4 ? 'a2' : b === 5 ? 'a3' : 'a4';
  const col = b <= 3 ? '#1f9d6b' : b === 4 ? '#6aa84f' : b === 5 ? '#e5a100' : '#d64545';
  let path = 'M0 120';
  for (let x = 0; x <= 400; x += 8) path += ` L${x} ${120 + Math.sin(x / (34 - b * 2)) * amp}`;
  path += ' V190 H0z';
  const flag = 12 + b * 9;
  return (
    <div className="diagram">
      <div className="cap">{t('d.weather.cap')}</div>
      <svg viewBox="0 0 400 190" role="img" aria-label={t('d.weather.cap')}>
        <rect width="400" height="190" rx="14" fill={b >= 6 ? '#9fb0c6' : '#cfe8f8'} style={{ transition: 'fill .4s' }} />
        <path d={path} fill="#1b6ca8" opacity=".85" />
        <rect x="40" y="30" width="4" height="90" fill="#5d6f88" />
        <path d={`M44 32L${44 + flag} ${34 + b * 1.5}L44 52z`} fill="#ff6b5b" />
        {b >= 5 && <path d="M120 100q8-6 16 0M260 112q8-6 16 0M330 96q8-6 16 0" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />}
      </svg>
      <label className="mute" htmlFor="bf">{t('d.weather.slider')}: <b>{b}</b></label>
      <input id="bf" type="range" min="0" max="8" value={b} onChange={(e) => setB(+e.target.value)} />
      <div className="readout" style={{ borderColor: col }}>
        <b>{t(`d.weather.bf.${b}.n`)}</b> · {KN[b]} {t('d.weather.kn')}
        <div>{t(`d.weather.bf.${b}.s`)}</div>
        <div style={{ color: col, fontWeight: 800, marginTop: 4 }}>{t(`d.weather.${band}`)}</div>
      </div>
    </div>
  );
}
