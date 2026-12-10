import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useTest } from '../testMode';

export interface QItem { key: string; answer: number } // key = i18n path of {q,o,e}

function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}

export default function Quiz({ items, passPct, onDone, passText, failText }: {
  items: QItem[]; passPct: number; onDone: (pct: number, passed: boolean) => void; passText: string; failText: string;
}) {
  const { t } = useTranslation();
  const testOn = useTest((s) => s.on);
  const [round, setRound] = useState(0);
  const order = useMemo(() => items.map((it) => ({ ...it, perm: shuffle([0, 1, 2, 3]) })), [items, round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [right, setRight] = useState(0);
  const [fin, setFin] = useState(false);

  if (fin) {
    const pct = Math.round((right / order.length) * 100);
    const passed = pct >= passPct;
    return (
      <div className="card center rise">
        <div className="score">{right}/{order.length}</div>
        <h2>{passed ? t('quiz.pass') : t('quiz.fail')}</h2>
        <p className="mute">{passed ? passText : failText}</p>
        <div className="stack">
          <button className="btn block" onClick={() => onDone(pct, passed)}>{t('quiz.continue')}</button>
          {!passed && <button className="btn secondary block" onClick={() => { setRound(round + 1); setI(0); setPick(null); setRight(0); setFin(false); }}>{t('quiz.retry')}</button>}
        </div>
      </div>
    );
  }
  const it = order[i];
  const data = t(it.key, { returnObjects: true }) as { q: string; o: string[]; e: string };
  const shown = it.perm.map((p) => ({ p, text: data.o[p] }));
  const choose = (p: number) => { if (pick !== null) return; setPick(p); if (p === it.answer) setRight((r) => r + 1); };
  return (
    <div className="card rise" key={`${round}-${i}`}>
      <div className="row" style={{ marginBottom: 8 }}>
        <span className="pill">{t('quiz.progress', { n: i + 1, total: order.length })}</span>
        <div className="bar grow" style={{ margin: 0 }}><i style={{ width: `${(i / order.length) * 100}%` }} /></div>
      </div>
      <h3 style={{ margin: '12px 0' }}>{data.q}</h3>
      {shown.map(({ p, text }) => (
        <button key={p} className={'opt' + (pick !== null ? (p === it.answer ? ' right' : p === pick ? ' wrong' : '') : '')} disabled={pick !== null} onClick={() => choose(p)}>{text}{testOn && pick === null && p === it.answer && <span aria-hidden style={{ float: 'right', color: '#1f9d6b', opacity: .45 }}>●</span>}</button>
      ))}
      {pick !== null && (
        <>
          <div className="expl"><b>{pick === it.answer ? t('quiz.correct') : t('quiz.wrong')}</b> {data.e}</div>
          <button className="btn block" onClick={() => { if (i + 1 >= order.length) setFin(true); else { setI(i + 1); setPick(null); } }}>
            {i + 1 >= order.length ? t('quiz.finish') : t('quiz.next')}
          </button>
        </>
      )}
    </div>
  );
}
