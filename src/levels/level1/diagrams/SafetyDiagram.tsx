import { useState } from 'react';
import { useTranslation } from 'react-i18next';

const CARDS = [
  { id: 'mayday', c: '#d64545' },
  { id: 'panpan', c: '#e5a100' },
  { id: 'securite', c: '#1b6ca8' },
];

export default function SafetyDiagram() {
  const { t } = useTranslation();
  const [open, setOpen] = useState('mayday');
  return (
    <div className="diagram">
      <div className="cap">{t('d.safety.cap')}</div>
      {CARDS.map((c) => {
        const d = t(`d.safety.items.${c.id}`, { returnObjects: true }) as { n: string; when: string; say: string };
        const on = open === c.id;
        return (
          <button key={c.id} className="opt" style={{ borderColor: on ? c.c : undefined, borderLeft: `8px solid ${c.c}` }} onClick={() => setOpen(c.id)} aria-expanded={on}>
            <b style={{ color: c.c }}>{d.n}</b>
            {on && <><div style={{ fontWeight: 500, margin: '4px 0' }}>{d.when}</div><div className="expl" style={{ fontStyle: 'italic', fontWeight: 600, margin: '6px 0 0' }}>“{d.say}”</div></>}
          </button>
        );
      })}
      <div className="mute">{t('d.safety.hint')}</div>
    </div>
  );
}
