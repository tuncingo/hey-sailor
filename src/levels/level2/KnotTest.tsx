import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import TopBar from '../../components/TopBar';
import KnotSvg from './KnotSvg';
import { ADVANCED, BASIC, KNOTS } from './knots';
import { go } from '../../router';
import { useStore } from '../../store';
import { useTest } from '../../testMode';

const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

export default function KnotTest() {
  const { t } = useTranslation();
  const { knots, update } = useStore();
  const testOn = useTest((s) => s.on);
  const [round, setRound] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [adv, setAdv] = useState(false); // optional advanced knots after the 5 basics
  const remainingBasic = BASIC.filter((k) => !knots.includes(k.id));
  const remainingAdv = ADVANCED.filter((k) => !knots.includes(k.id));
  const remaining = remainingBasic.length ? remainingBasic : adv ? remainingAdv : [];
  // question: a random remaining knot; options: it + 4 others (5 total, shuffled)
  const q = useMemo(() => {
    if (!remaining.length) return null;
    const k = remaining[Math.floor(Math.random() * remaining.length)];
    const others = shuffle(KNOTS.filter((x) => x.id !== k.id)).slice(0, 4);
    return { k, opts: shuffle([k, ...others]) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  if (!q) {
    return (
      <div className="app">
        <TopBar title={t('l2.testCard.title')} back="l2" />
        <div className="card" style={{ textAlign: 'center' }}>
          <h2>🎉 {t('l2.test.allDone')}</h2>
          <p>{t('l2.test.unlocked')}</p>
          {remainingAdv.length > 0 && !adv && <button className="btn secondary block" style={{ marginBottom: 8 }} onClick={() => { setAdv(true); setRound((r) => r + 1); }}>{t('l2.test.tryAdv')}</button>}
          <button className="btn block" onClick={() => go('')}>{t('l2.test.toMap')}</button>
        </div>
      </div>
    );
  }
  const answer = (id: string) => {
    if (pick) return;
    setPick(id);
    if (id === q.k.id && !knots.includes(id)) update({ knots: [...knots, id] });
  };
  const right = pick === q.k.id;
  return (
    <div className="app">
      <TopBar title={t('l2.testCard.title')} back="l2" />
      <div className="card rise">
        <div className="row"><b className="grow">{t('l2.test.q')}</b><span className="pill">{t('l2.test.left', { n: remaining.length })}</span></div>
        <div className="kthumb big"><KnotSvg id={q.k.id} step={4} size={240} /></div>
        {q.opts.map((o) => {
          const cls = pick ? (o.id === q.k.id ? ' right' : o.id === pick ? ' wrong' : '') : '';
          return <button key={o.id} className={'opt' + cls} disabled={!!pick} onClick={() => answer(o.id)}>{t(`l2.k.${o.id}.n`)}{testOn && !pick && o.id === q.k.id && <span aria-hidden style={{ float: 'right', color: '#1f9d6b', opacity: .45 }}>●</span>}</button>;
        })}
        {pick && (
          <>
            <p style={{ fontWeight: 700, color: right ? 'var(--ok)' : 'var(--bad)' }}>{right ? t('l2.test.right') : t('l2.test.wrong', { name: t(`l2.k.${q.k.id}.n`) })}</p>
            <button className="btn block" onClick={() => { setPick(null); setRound((r) => r + 1); }}>{t('l2.test.next')}</button>
          </>
        )}
      </div>
    </div>
  );
}
