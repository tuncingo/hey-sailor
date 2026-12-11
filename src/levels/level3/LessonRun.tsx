import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { go } from '../../router';
import { useStore } from '../../store';
import { session, tick, useHud } from '../../sim/session';
import { useTest } from '../../testMode';
import { norm180 } from '../../sim/physics';
import SailView from './SailView';
import { ALL_IDS, LESSONS, PASS, autoTrim, closeLesson, easeTo, openLesson, sailToward, startDemo, startTry, stars, steerTo, useLesson, type LessonId } from './lessons';

function Stars({ n }: { n: number }) { return <div className="stars" aria-label={`${n}/3`}>{[1, 2, 3].map((i) => <span key={i} className={i <= n ? 'on' : ''}>★</span>)}</div>; }

function TargetPill() {
  const { t } = useTranslation();
  const target = useLesson((s) => s.target);
  const heading = useHud((s) => s.heading);
  if (!target) return null;
  const b = session.boat;
  const brg = (Math.atan2(target.x - b.x, target.y - b.y) * 180) / Math.PI;
  const rel = norm180(brg - heading);
  const d = Math.round(Math.hypot(target.x - b.x, target.y - b.y));
  return (
    <div className="hudpill tgt"><svg width="26" height="26" viewBox="-13 -13 26 26"><g transform={`rotate(${rel})`}><path d="M0 -11 L6 7 L0 3 L-6 7 Z" fill="#ffd166" /></g></svg>{t('l3.les.target')} {d} m</div>
  );
}

/** Mooring quiz after a successful docking: pick the right knot for each line (ties Level 2 in). */
const MOOR = [{ ans: 'bowline', opts: ['bowline', 'clovehitch', 'figure8'] }, { ans: 'cleathitch', opts: ['cleathitch', 'reefknot', 'figure8'] }, { ans: 'clovehitch', opts: ['sheetbend', 'clovehitch', 'reefknot'] }, { ans: 'figure8', opts: ['figure8', 'reefknot', 'bowline'] }];
function Mooring({ onDone }: { onDone: (correct: number) => void }) {
  const { t } = useTranslation();
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [ok, setOk] = useState(0);
  const q = MOOR[i];
  const opts = useMemo(() => [...q.opts].sort(() => Math.random() - 0.5), [q]);
  const choose = (o: string) => { if (pick) return; setPick(o); if (o === q.ans) setOk((n) => n + 1); };
  const next = () => { if (i + 1 >= MOOR.length) onDone(ok); else { setI(i + 1); setPick(null); } };
  return (
    <div className="cantmove"><div className="card" style={{ width: '100%', maxWidth: 420 }}>
      <div className="row"><b className="grow">⚓ {t('l3.moor.title')}</b><span className="pill">{i + 1}/{MOOR.length}</span></div>
      <p className="mute">{t('l3.moor.intro')}</p>
      <p style={{ fontWeight: 800 }}>{t(`l3.moor.q.${i}`)}</p>
      {opts.map((o) => <button key={o} className={'opt' + (pick ? (o === q.ans ? ' right' : o === pick ? ' wrong' : '') : '')} disabled={!!pick} onClick={() => choose(o)}>{t(`l2.k.${o}.n`)}</button>)}
      {pick && <button className="btn block" onClick={next}>{t('l2.test.next')}</button>}
    </div></div>
  );
}

export default function LessonRun({ id }: { id: LessonId }) {
  const { t } = useTranslation();
  const { academy, update } = useStore();
  const L = useLesson();
  const [moor, setMoor] = useState<number | null>(null);   // knots right (docking only)
  const saved = useRef('');
  const idx = ALL_IDS.indexOf(id);
  const next = ALL_IDS[idx + 1];
  useEffect(() => { if (useTest.getState().on) (window as unknown as { __sim: unknown }).__sim = { session, tick, lessons: { LESSONS, useLesson, startTry, startDemo, steerTo, autoTrim, sailToward, easeTo } };
    openLesson(id); setMoor(null); saved.current = ''; return () => closeLesson(); }, [id]);

  // docking: finish with the mooring quiz, then compute the combined score
  const dockDone = id === 'dock' && L.phase === 'result';
  const needMoor = dockDone && moor === null;
  const score = id === 'dock' && moor !== null ? Math.round(L.score * 0.7 + (moor / 3) * 100 * 0.3) : L.score;
  const passed = score >= PASS;
  useEffect(() => {
    if (L.phase !== 'result' || needMoor) return;
    const key = id + ':' + score;
    if (saved.current === key) return;
    saved.current = key;
    if (score >= PASS) {
      const patch: Parameters<typeof update>[0] = { academy: { ...academy, [id]: Math.max(academy[id] ?? 0, score) } };
      if (id === 'dock') { patch.certL3 = true; patch.certDate = new Date().toISOString().slice(0, 10); }
      update(patch);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [L.phase, needMoor, score]);

  const bubbles = t(`l3.academy.${id}.demo`, { returnObjects: true }) as string[];
  const goals = t(`l3.academy.${id}.goals`, { returnObjects: true }) as string[];
  const hint = L.hint ? t(`l3.academy.${id}.hints.${L.hint}`, { defaultValue: '' }) : '';

  return (
    <SailView lesson onBack={() => go('l3/academy')} enabled={L.phase === 'try'}>
      {L.phase === 'demo' && (
        <div className="bubble"><span className="av">⚓</span><div><small>{t('l3.les.instructor')}</small>{bubbles[Math.min(L.step, bubbles.length - 1)]}</div>
          <button className="btn small secondary" onClick={() => startTry()}>{t('l3.les.skip')}</button></div>
      )}
      {L.phase === 'try' && (
        <div className="goalbox">
          {goals.map((g, i) => <div key={i} className={L.goals[i] ? 'g on' : 'g'}><span>{L.goals[i] ? '✓' : i + 1}</span>{g}</div>)}
          {hint && <div className="bubble inline"><span className="av">⚓</span><div>{hint}</div></div>}
          <TargetPill />
        </div>
      )}
      {L.phase === 'intro' && (
        <div className="cantmove"><div className="card" style={{ width: '100%', maxWidth: 420 }}>
          <div className="num">{t('l3.les.lesson')} {idx + 1}/{ALL_IDS.length}</div>
          <h3 style={{ margin: '2px 0 8px' }}>{t(`l3.academy.${id}.title`)}</h3>
          <p style={{ marginTop: 0 }}>{t(`l3.academy.${id}.goal`)}</p>
          <ul className="goallist">{goals.map((g, i) => <li key={i}>{g}</li>)}</ul>
          <div className="stack">
            <button className="btn block" onClick={() => startDemo()}>▶ {t('l3.les.watch')}</button>
            <button className="btn secondary block" onClick={() => startTry()}>{t('l3.les.skipTry')}</button>
          </div>
        </div></div>
      )}
      {L.phase === 'demoDone' && (
        <div className="cantmove"><div className="card" style={{ width: '100%', maxWidth: 420 }}>
          <h3 style={{ marginTop: 0 }}>{t('l3.les.yourTurn')}</h3>
          <p>{t('l3.les.yourTurnText')}</p>
          <div className="stack"><button className="btn block" onClick={() => startTry()}>{t('l3.les.try')}</button><button className="btn secondary block" onClick={() => startDemo()}>{t('l3.les.again')}</button></div>
        </div></div>
      )}
      {needMoor && <Mooring onDone={(n) => setMoor(n)} />}
      {L.phase === 'result' && !needMoor && (
        <div className="cantmove"><div className="card" style={{ width: '100%', maxWidth: 420, textAlign: 'center' }}>
          <Stars n={stars(score)} />
          <h2 style={{ margin: '4px 0' }}>{passed ? t('l3.les.passed') : t('l3.les.failed')}</h2>
          <div style={{ fontSize: '2rem', fontWeight: 900, color: passed ? 'var(--ok)' : 'var(--coral-d)' }}>{score}%</div>
          {id === 'dock' && <p className="mute">{t('l3.les.dockBreak', { dock: L.score, knots: moor ?? 0 })}</p>}
          <p className="mute">{passed ? t('l3.les.passText', { n: PASS }) : t('l3.les.failText', { n: PASS })}</p>
          <div className="stack">
            {passed && id === 'dock' && <button className="btn block" onClick={() => go('l3/cert')}>🏅 {t('l3.les.cert')}</button>}
            {passed && next && <button className="btn block" onClick={() => go(`l3/lesson/${next}`)}>{t('l3.les.next')}</button>}
            <button className={'btn block' + (passed ? ' secondary' : '')} onClick={() => { setMoor(null); saved.current = ''; openLesson(id); startTry(); }}>{t('l3.les.retry')}</button>
            <button className="btn secondary block" onClick={() => go('l3/academy')}>{t('l3.les.backList')}</button>
          </div>
        </div></div>
      )}
    </SailView>
  );
}
