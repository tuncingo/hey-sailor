import { useState } from 'react';
import { useTranslation } from 'react-i18next';

const SPOTS: { id: string; x: number; y: number }[] = [
  { id: 'bow', x: 352, y: 168 }, { id: 'stern', x: 50, y: 172 }, { id: 'hull', x: 215, y: 192 }, { id: 'keel', x: 224, y: 244 },
  { id: 'rudder', x: 86, y: 226 }, { id: 'tiller', x: 70, y: 156 }, { id: 'mast', x: 200, y: 56 }, { id: 'boom', x: 130, y: 152 },
  { id: 'mainsail', x: 150, y: 96 }, { id: 'jib', x: 272, y: 122 }, { id: 'cockpit', x: 130, y: 178 },
];

export default function PartsDiagram() {
  const { t } = useTranslation();
  const [sel, setSel] = useState('mast');
  const item = t(`d.parts.items.${sel}`, { returnObjects: true }) as { n: string; d: string };
  return (
    <div className="diagram">
      <div className="cap">{t('d.parts.cap')}</div>
      <svg viewBox="0 0 400 270" role="img" aria-label={t('d.parts.cap')}>
        <rect x="0" y="198" width="400" height="72" fill="#b6dcf2" />
        <path d="M0 204q25-8 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0v66H0z" fill="#8ecae6" opacity=".7" />
        <path d="M205 205h40l-13 50h-20z" fill="#12233d" /><ellipse cx="222" cy="256" rx="16" ry="5" fill="#12233d" />
        <path d="M82 200h14l-4 40H84z" fill="#6b7f99" />
        <path d="M200 24L350 160M200 24L46 170" stroke="#5d6f88" strokeWidth="1.5" fill="none" />
        <path d="M208 32L342 154L212 158z" fill="#fff" stroke="#c5d8ea" strokeWidth="2" />
        <path d="M196 30V150H74z" fill="#fff" stroke="#c5d8ea" strokeWidth="2" />
        <rect x="72" y="150" width="128" height="5" rx="2" fill="#a0653a" />
        <rect x="198" y="22" width="5" height="150" rx="2" fill="#8a96a8" />
        <path d="M38 168L362 158L332 206H82Q50 196 38 168z" fill="#fff" stroke="#0b2545" strokeWidth="3" />
        <path d="M44 178L358 166" stroke="#ff6b5b" strokeWidth="5" />
        <path d="M100 168h70v10h-70z" fill="#e6eef6" stroke="#0b2545" strokeWidth="2" />
        <path d="M96 166L60 152" stroke="#a0653a" strokeWidth="5" strokeLinecap="round" />
        {SPOTS.map((p) => (
          <g key={p.id} className={'hot' + (sel === p.id ? ' sel' : '')} onClick={() => setSel(p.id)} role="button" tabIndex={0} aria-label={t(`d.parts.items.${p.id}.n`)} onKeyDown={(e) => e.key === 'Enter' && setSel(p.id)}>
            <circle cx={p.x} cy={p.y} r="17" fill="transparent" />
            <circle className="dot" cx={p.x} cy={p.y} r={sel === p.id ? 10 : 7} stroke="#fff" strokeWidth="2.5" />
          </g>
        ))}
      </svg>
      <div className="readout"><b>{item.n}</b><div>{item.d}</div></div>
      <div className="mute" style={{ marginTop: 6 }}>{t('d.parts.hint')}</div>
    </div>
  );
}
