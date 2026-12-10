import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { session, useHud } from '../../sim/session';
import { useStore } from '../../store';
import type { View } from './Scene';

function RudderPad() {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const [v, setV] = useState(0);
  const active = useRef(false);
  const kb = useRef(false);
  const set = (x: number) => { session.input.rudder = x; setV(x); };
  const fromEvent = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    set(Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2.1)));
  };
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      if (!active.current && Math.abs(session.input.rudder) > 0.01) { set(session.input.rudder * 0.86); }
      else if (!active.current && session.input.rudder !== 0) set(0);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  // keyboard
  useEffect(() => {
    const keys = new Set<string>();
    const upd = () => {
      const l = keys.has('ArrowLeft') || keys.has('a'), r = keys.has('ArrowRight') || keys.has('d');
      if (l || r || kb.current) { kb.current = l || r; active.current = kb.current; }
      if (l !== r) set(l ? -1 : 1);
      const i = session.input;
      if (keys.has('w')) i.main = Math.max(0, i.main - 0.02); if (keys.has('s')) i.main = Math.min(1, i.main + 0.02);
      if (keys.has('q')) i.jib = Math.max(0, i.jib - 0.02); if (keys.has('e')) i.jib = Math.min(1, i.jib + 0.02);
      if (keys.has('ArrowUp')) i.throttle = Math.min(1, i.throttle + 0.03); if (keys.has('ArrowDown')) i.throttle = Math.max(-1, i.throttle - 0.03);
    };
    const kd = (e: KeyboardEvent) => { keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key); upd(); };
    const ku = (e: KeyboardEvent) => { keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key); upd(); };
    const id = setInterval(upd, 30);
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    return () => { clearInterval(id); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }, []);
  return (
    <div className="rpad" ref={ref} role="slider" aria-label={t('l3.ctl.rudder')} aria-valuenow={Math.round(v * 100)}
      onPointerDown={(e) => { active.current = true; (e.target as Element).setPointerCapture?.(e.pointerId); fromEvent(e); }}
      onPointerMove={(e) => active.current && e.buttons !== 0 && fromEvent(e)}
      onPointerUp={() => { active.current = false; }} onPointerCancel={() => { active.current = false; }}>
      <span className="rlab l">◀ {t('l3.ctl.port')}</span><span className="rlab r">{t('l3.ctl.stbd')} ▶</span>
      <div className="rknob" style={{ left: `${50 + v * 45}%`, transform: `translateX(-50%) rotate(${v * 120}deg)` }}>✥</div>
    </div>
  );
}

export default function Controls({ view, setView, enabled = true }: { view: View; setView: (v: View) => void; enabled?: boolean }) {
  const { t } = useTranslation();
  const { easyMode, update, prep } = useStore();
  const hud = useHud();
  const [, force] = useState(0);
  const [motor, setMotor] = useState(session.input.motor);
  void prep;
  useEffect(() => { session.easy = easyMode; }, [easyMode]);
  const i = session.input;
  const easyOn = easyMode && !session.noEasy;
  const slider = (label: string, key: 'main' | 'jib', ideal: number) => (
    <label className="slid">
      <span>{label}</span>
      <input type="range" min={0} max={1000} value={Math.round(i[key] * 1000)} disabled={easyOn || !enabled}
        onChange={(e) => { i[key] = +e.target.value / 1000; force((n) => n + 1); }} aria-label={label} />
      <em style={{ left: `${Math.max(0, Math.min(1, (ideal - 4) / 84)) * 100}%` }} aria-hidden />
    </label>
  );
  return (
    <div className="ctl">
      <div className="ctlrow">
        <div className="seg" role="group" aria-label={t('l3.ctl.view')}>
          {(['chase', 'helm', 'top'] as View[]).map((v) => <button key={v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>{t(`l3.ctl.${v}`)}</button>)}
        </div>
        <button className={'tgl' + (easyOn ? ' on' : '')} disabled={session.noEasy} onClick={() => update({ easyMode: !easyMode })} aria-pressed={easyOn}>{t('l3.ctl.easy')}</button>
        <button className={'tgl' + (motor ? ' on' : '')} onClick={() => { i.motor = !motor; i.throttle = 0; setMotor(!motor); }} aria-pressed={motor}>{t('l3.ctl.motor')}</button>
      </div>
      <div className="sliders">
        {slider(t('l3.ctl.main'), 'main', hud.idealMain + 3)}
        {slider(t('l3.ctl.jib'), 'jib', hud.idealMain * 0.82 + 3)}
        {motor && (
          <label className="slid"><span>{t('l3.ctl.throttle')}</span>
            <input type="range" min={-100} max={100} value={Math.round(i.throttle * 100)} onChange={(e) => { i.throttle = +e.target.value / 100; force((n) => n + 1); }} aria-label={t('l3.ctl.throttle')} /></label>
        )}
      </div>
      <RudderPad />
    </div>
  );
}
