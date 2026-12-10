import { useState } from 'react';
import { useTranslation } from 'react-i18next';

interface B { x: number; y: number; rot: number; role: 'give' | 'stand'; power?: boolean; label: string }
const SCEN: { id: string; boats: B[] }[] = [
  { id: 'tack', boats: [{ x: 80, y: 140, rot: 60, role: 'give', label: 'A' }, { x: 230, y: 140, rot: -60, role: 'stand', label: 'B' }] },
  { id: 'wind', boats: [{ x: 120, y: 70, rot: 50, role: 'give', label: 'A' }, { x: 150, y: 140, rot: 50, role: 'stand', label: 'B' }] },
  { id: 'over', boats: [{ x: 70, y: 105, rot: 90, role: 'give', label: 'A' }, { x: 200, y: 105, rot: 90, role: 'stand', label: 'B' }] },
  { id: 'power', boats: [{ x: 70, y: 90, rot: 90, role: 'stand', label: 'A' }, { x: 170, y: 170, rot: 0, role: 'give', power: true, label: 'B' }] },
];

export default function RowDiagram() {
  const { t } = useTranslation();
  const [id, setId] = useState('tack');
  const sc = SCEN.find((s) => s.id === id)!;
  return (
    <div className="diagram">
      <div className="cap">{t('d.row.cap')}</div>
      <div className="tabs">{SCEN.map((s) => <button key={s.id} className={'chip' + (id === s.id ? ' on' : '')} onClick={() => setId(s.id)}>{t(`d.row.sc.${s.id}.n`)}</button>)}</div>
      <svg viewBox="0 0 300 210" role="img" aria-label={t('d.row.cap')}>
        <rect width="300" height="210" rx="14" fill="#d9ecfa" />
        <g transform="translate(150 8)"><path d="M0 0V22M-7 14L0 24 7 14" stroke="#0b2545" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>
        <text x="162" y="22" fontSize="11" fontWeight="800" fill="#0b2545">{t('d.wind.wind')}</text>
        {sc.boats.map((b) => (
          <g key={b.label} transform={`translate(${b.x} ${b.y}) rotate(${b.rot})`}>
            <line x1="0" y1="-14" x2="0" y2="-95" stroke={b.role === 'give' ? '#d64545' : '#1f9d6b'} strokeWidth="2" strokeDasharray="4 4" />
            <circle r="26" fill="none" stroke={b.role === 'give' ? '#d64545' : '#1f9d6b'} strokeWidth="3" strokeDasharray={b.role === 'give' ? '5 4' : '0'} />
            <path d="M0 -20C9 -10 9 12 6 20H-6C-9 12 -9 -10 0 -20z" fill={b.power ? '#ff6b5b' : '#fff'} stroke="#0b2545" strokeWidth="2.5" />
            {!b.power && <path d="M0 -12L0 6" stroke="#ff6b5b" strokeWidth="3.5" />}
          </g>
        ))}
        {sc.boats.map((b) => <text key={b.label} x={b.x} y={b.y + 46} textAnchor="middle" fontSize="12" fontWeight="800" fill={b.role === 'give' ? '#d64545' : '#1f9d6b'}>{b.label}: {t(b.role === 'give' ? 'd.row.give' : 'd.row.stand')}</text>)}
      </svg>
      <div className="readout">{t(`d.row.sc.${id}.d`)}</div>
    </div>
  );
}
