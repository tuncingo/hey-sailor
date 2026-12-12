import { lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import TopBar from '../../components/TopBar';
import { go } from '../../router';
import { routeDone, useStore } from '../../store';
import { publishHud, resetSession, session, tick } from '../../sim/session';
import { useTest } from '../../testMode';
import SailView from '../level3/SailView';
import SeaMap from './SeaMap';
import { NM, buildGeo, efficiency, newTrack, onLand, onShoal, sailedNm, trackStep, type Geo, type Track } from './geo';
import { buildQuiz } from './quiz';
import { routeById } from './routes';

const Coast3D = lazy(() => import('./Coast3D'));
type Phase = 'brief' | 'sail' | 'arrived' | 'anchor' | 'quiz' | 'result';
const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);

export default function RouteRun({ id }: { id: string }) {
  const def = routeById(id);
  const { t } = useTranslation();
  if (!def) return <div className="app"><TopBar title={t('levels.4.title')} back="l4" /></div>;
  return <Run key={id} def={def} />;
}

function Run({ def }: { def: NonNullable<ReturnType<typeof routeById>> }) {
  const { t } = useTranslation();
  const { easyMode, update, l4 } = useStore();
  const g = useMemo<Geo>(() => buildGeo(def), [def]);
  const [phase, setPhase] = useState<Phase>('brief');
  const [map2d, setMap2d] = useState(false);
  const [grounded, setGrounded] = useState(0);        // number of groundings (> 0 while the dialog is open)
  const [groundOpen, setGroundOpen] = useState(false);
  const tr = useRef<Track>(newTrack());
  const hist = useRef<{ x: number; y: number; h: number }[]>([]);
  const gCount = useRef(0);
  const aground = useRef(false);
  const [, force] = useState(0);
  const [anchorOk, setAnchorOk] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const phaseR = useRef<Phase>('brief');
  phaseR.current = phase;

  const begin = () => {
    tr.current = newTrack(); hist.current = []; gCount.current = 0; aground.current = false; setGrounded(0); setGroundOpen(false);
    resetSession({ x: 0, y: 0, heading: def.start.heading, wind: def.wind, canMove: true, easy: easyMode, windShift: false });
    session.marks = []; session.input.motor = false;
    let n = 0;
    session.monitor = (s) => {
      if (phaseR.current !== 'sail' || aground.current) return;
      trackStep(tr.current, g);
      const b = s.boat;
      if (++n % 120 === 0) { hist.current.push({ x: b.x, y: b.y, h: b.heading }); if (hist.current.length > 8) hist.current.shift(); }
      if (onLand(g, b.x, b.y) || onShoal(g, b.x, b.y)) {
        aground.current = true; b.speed = 0; b.yaw = 0; s.canMove = false; gCount.current++; setGrounded(gCount.current); setGroundOpen(true);
        return;
      }
      if (Math.hypot(b.x - g.finish[0], b.y - g.finish[1]) < g.finishR) { s.frozen = true; s.canMove = false; setPhase('arrived'); }
    };
    setPhase('sail');
  };
  const refloat = () => {
    const h = hist.current[Math.max(0, hist.current.length - 4)] ?? { x: 0, y: 0, h: def.start.heading };
    const b = session.boat; b.x = h.x; b.y = h.y; b.heading = h.h; b.speed = 0; b.yaw = 0;
    session.canMove = true; aground.current = false; setGroundOpen(false);
  };
  useEffect(() => () => { session.monitor = null; session.frozen = false; }, []);

  // 2D chart mode has no 3D canvas, so it drives the simulation itself
  useEffect(() => {
    if (!map2d || phase !== 'sail') return;
    let raf = 0, last = performance.now();
    const loop = (now: number) => { tick((now - last) / 1000); last = now; publishHud(now); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [map2d, phase]);
  useEffect(() => { if (phase !== 'sail') return; const i = setInterval(() => force((n) => n + 1), 300); return () => clearInterval(i); }, [phase]);
  useEffect(() => {
    if (!useTest.getState().on) return;
    (window as unknown as { __l4: unknown }).__l4 = { g, tr: () => tr.current, session, tick, jump: (x: number, y: number) => { session.boat.x = x; session.boat.y = y; } };
  }, [g]);

  const save = (patch: Partial<{ anchorOk: boolean; quiz: number }>) => {
    const prev = l4[def.id];
    const eff = efficiency(tr.current, g);
    update({ l4: { ...l4, [def.id]: {
      arrived: true, eff, tacks: tr.current.tacks.length, sailedNm: +sailedNm(tr.current).toFixed(2),
      anchorOk: patch.anchorOk ?? prev?.anchorOk ?? false, quiz: patch.quiz ?? prev?.quiz ?? 0, best: Math.max(prev?.best ?? 0, eff),
    } } });
  };

  if (phase === 'brief') {
    const done = routeDone(l4[def.id]);
    return (
      <div className="app">
        <TopBar title={t(`l4.routes.${def.id}.n`)} back="l4" />
        <div className="card rise"><p style={{ margin: 0 }}>{t(`l4.routes.${def.id}.brief`)}</p></div>
        <div className="card"><SeaMap g={g} tr={newTrack()} wind={def.wind} /></div>
        <div className="card">
          <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
            <span className="pill">{t('l4.brief.wind', { dir: def.wind.dir, kt: def.wind.speed })}</span>
            <span className="pill">{t('l4.brief.dist', { nm: g.directNm.toFixed(1) })}</span>
            <span className="pill">{t('l4.brief.course', { brg: Math.round(g.bearing) })}</span>
            {done && <span className="pill ok">{t('l4.hub.done')}</span>}
          </div>
          <p className="mute" style={{ marginBottom: 8 }}>{t('l4.brief.tip')}</p>
          {def.schematic && <p className="mute" style={{ fontSize: '.85rem' }}>{t('l4.disc.schematic')}</p>}
          <button className="btn block" onClick={begin}>{t('l4.brief.go')}</button>
        </div>
      </div>
    );
  }

  const tk = tr.current;
  const b = session.boat;
  const toGo = Math.hypot(b.x - g.finish[0], b.y - g.finish[1]) * def.scale / NM;
  const brgNow = (((Math.atan2(g.finish[0] - b.x, g.finish[1] - b.y) * 180) / Math.PI) + 360) % 360;
  const eff = efficiency(tk, g);

  return (
    <SailView onBack={() => { if (window.confirm(t('l4.sail.leave'))) go('l4'); }} dock={false} mapMode={map2d || phase !== 'sail'}
      extra={<Coast3D g={g} />} enabled={phase === 'sail' && !groundOpen}>
      {phase === 'sail' && map2d && <div className="mapfull"><SeaMap g={g} tr={tk} live /></div>}
      {phase === 'sail' && (
        <>
          <div className="l4strip">
            <span className="hudpill">⟲ {t('l4.sail.tacks')} {tk.tacks.length}</span>
            <span className="hudpill">{t('l4.sail.toGo')} {toGo.toFixed(1)} {t('l4.map.nm')} · {Math.round(brgNow)}°</span>
            <span className="hudpill">{t('l4.sail.eff')} {eff}%</span>
            {useTest.getState().on && <button className="hudpill" style={{ border: 0, cursor: 'pointer', background: 'rgba(214,69,69,.85)', color: '#fff' }} onClick={() => { session.boat.x = g.finish[0] + 2; session.boat.y = g.finish[1] + 8; }}>TEST: varışa ışınla</button>}
            <button className="hudpill l4toggle" onClick={() => setMap2d(!map2d)} aria-pressed={map2d}>{map2d ? t('l4.sail.to3d') : t('l4.sail.to2d')}</button>
          </div>
          <div className="l4warn">{t('l4.disc.short')}</div>
        </>
      )}
      {phase === 'sail' && groundOpen && (
        <div className="cantmove"><div className="card">
          <h3 style={{ marginTop: 0 }}>⚠️ {t('l4.sail.ground.title')}</h3>
          <p>{t('l4.sail.ground.text')}</p>
          <p className="mute">{t('l4.sail.ground.count', { n: grounded })}</p>
          <button className="btn block" onClick={refloat}>{t('l4.sail.ground.retry')}</button>
          <button className="btn secondary block" style={{ marginTop: 10 }} onClick={begin}>{t('l4.sail.ground.restart')}</button>
        </div></div>
      )}
      {phase === 'arrived' && <Arrival g={g} tr={tk} grounded={grounded} onNext={() => { save({}); setPhase('anchor'); }} />}
      {phase === 'anchor' && <Anchor g={g} tr={tk} onDone={(ok) => { setAnchorOk(ok); save({ anchorOk: ok }); setPhase('quiz'); }} />}
      {phase === 'quiz' && <ChartQuiz g={g} onDone={(n) => { setQuizScore(n); save({ quiz: n }); setPhase('result'); }} />}
      {phase === 'result' && (
        <div className="cantmove"><div className="card" style={{ width: '100%', maxWidth: 420 }}>
          <h2 style={{ marginTop: 0 }}>{quizScore >= 3 && anchorOk ? '⚓ ' + t('l4.result.ok') : t('l4.result.again')}</h2>
          <ul style={{ paddingLeft: 20 }}>
            <li>{t('l4.result.sail', { eff, tacks: tk.tacks.length })}</li>
            <li>{t('l4.result.anchor', { v: anchorOk ? '✔' : '✘' })}</li>
            <li>{t('l4.result.quiz', { n: quizScore })}</li>
          </ul>
          {quizScore < 3 && <p className="mute">{t('l4.result.needQuiz')}</p>}
          <button className="btn block" onClick={() => go('l4')}>{t('l4.result.back')}</button>
          <button className="btn secondary block" style={{ marginTop: 10 }} onClick={() => { session.frozen = false; setPhase('brief'); }}>{t('l4.result.replay')}</button>
        </div></div>
      )}
    </SailView>
  );
}

function Arrival({ g, tr, grounded, onNext }: { g: Geo; tr: Track; grounded: number; onNext: () => void }) {
  const { t } = useTranslation();
  const eff = efficiency(tr, g);
  return (
    <div className="arrive"><div className="card">
      <h2 style={{ marginTop: 0 }}>🏁 {t('l4.arr.title')}</h2>
      <SeaMap g={g} tr={tr} className="seamap sm" />
      <div className="statgrid">
        <div><small>{t('l4.arr.tacks')}</small><b>{tr.tacks.length}</b></div>
        <div><small>{t('l4.arr.sailed')}</small><b>{sailedNm(tr).toFixed(1)} {t('l4.map.nm')}</b></div>
        <div><small>{t('l4.arr.direct')}</small><b>{g.directNm.toFixed(1)} {t('l4.map.nm')}</b></div>
        <div><small>{t('l4.arr.eff')}</small><b>{eff}%</b></div>
      </div>
      <p className="mute" style={{ marginBottom: 6 }}>{t('l4.arr.effNote')}{grounded ? ' ' + t('l4.arr.grounded', { n: grounded }) : ''}</p>
      <button className="btn block" onClick={onNext}>{t('l4.arr.next')}</button>
    </div></div>
  );
}

function Anchor({ g, tr, onDone }: { g: Geo; tr: Track; onDone: (ok: boolean) => void }) {
  const { t } = useTranslation();
  const [pick, setPick] = useState<string | null>(null);
  const [step, setStep] = useState<'spot' | 'scope'>('spot');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [tries, setTries] = useState(0);
  const spot = g.anchors.find((a) => a.id === pick);
  const best = g.anchors.find((a) => a.bottom === 'sand' && a.shelter)!;
  const opts = useMemo(() => shuffle([{ k: 0, ok: false }, { k: 1, ok: true }, { k: 2, ok: false }]), []);
  const confirm = () => {
    if (!spot) return;
    if (spot === best) { setMsg({ ok: true, text: t('l4.anchor.right') }); setTimeout(() => { setStep('scope'); setMsg(null); }, 1400); }
    else { setTries((n) => n + 1); setMsg({ ok: false, text: t(`l4.anchor.wrong.${spot.bottom === 'posidonia' ? 'posidonia' : 'rock'}`) }); }
  };
  if (step === 'scope') {
    return (
      <div className="arrive"><div className="card">
        <b>⚓ {t('l4.anchor.scopeTitle')}</b>
        <p>{t('l4.anchor.scopeQ', { d: best.depth })}</p>
        {opts.map((o) => <button key={o.k} className={'opt' + (msg ? (o.ok ? ' right' : '') : '')} disabled={!!msg} onClick={() => setMsg({ ok: o.ok, text: t(o.ok ? 'l4.anchor.scopeRight' : 'l4.anchor.scopeWrong') })}>{t(`l4.anchor.scope.${o.k}`)}</button>)}
        {msg && <><p style={{ fontWeight: 700 }}>{msg.text}</p><button className="btn block" onClick={() => onDone(tries < 3)}>{t('l4.anchor.next')}</button></>}
      </div></div>
    );
  }
  return (
    <div className="arrive"><div className="card">
      <b>⚓ {t('l4.anchor.title')}</b>
      <p className="mute" style={{ margin: '4px 0' }}>{t('l4.anchor.intro')}</p>
      <SeaMap g={g} tr={tr} className="seamap sm" anchors pick={pick} onPick={(id) => { setPick(id); setMsg(null); }} />
      {spot && <div className="row" style={{ flexWrap: 'wrap', gap: 6, margin: '8px 0' }}>
        <span className="pill">{t('l4.anchor.spot')} {spot.id}</span>
        <span className="pill">{t(`l4.anchor.bottom.${spot.bottom}`)}</span>
        <span className="pill">{t('l4.anchor.depth', { d: spot.depth })}</span>
        <span className={'pill' + (spot.shelter ? ' ok' : ' coral')}>{t(spot.shelter ? 'l4.anchor.sheltered' : 'l4.anchor.exposed')}</span>
      </div>}
      {msg && <p style={{ fontWeight: 700, color: msg.ok ? 'var(--ok)' : 'var(--coral-d)' }}>{msg.text}</p>}
      <button className="btn block" disabled={!spot} onClick={confirm}>{t('l4.anchor.confirm')}</button>
    </div></div>
  );
}

function ChartQuiz({ g, onDone }: { g: Geo; onDone: (n: number) => void }) {
  const { t } = useTranslation();
  const qs = useMemo(() => buildQuiz(g).map((q) => ({ ...q, opts: shuffle(q.opts) })), [g]);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [ok, setOk] = useState(0);
  const q = qs[i];
  const txt = (o: (typeof q.opts)[number]) => o.k === 'v' ? t(`l4.q.${q.id}.o`, { v: o.v }) : t(`l4.q.${q.id}.o${o.k}`);
  return (
    <div className="arrive"><div className="card">
      <div className="row"><b className="grow">🧭 {t('l4.quiz.title')}</b><span className="pill">{i + 1}/{qs.length}</span></div>
      <p style={{ fontWeight: 800 }}>{t(`l4.q.${q.id}.q`)}</p>
      {q.opts.map((o, k) => <button key={k} className={'opt' + (pick !== null ? (o.ok ? ' right' : pick === k ? ' wrong' : '') : '')} disabled={pick !== null} onClick={() => { setPick(k); if (o.ok) setOk((n) => n + 1); }}>{txt(o)}</button>)}
      {pick !== null && <>
        <p className="mute">{t(`l4.q.${q.id}.e`)}</p>
        <button className="btn block" onClick={() => { if (i + 1 >= qs.length) onDone(ok); else { setI(i + 1); setPick(null); } }}>{i + 1 >= qs.length ? t('l4.quiz.finish') : t('l2.test.next')}</button>
      </>}
    </div></div>
  );
}
