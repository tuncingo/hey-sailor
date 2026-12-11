import { lazy, Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import TopBar from '../../components/TopBar';
import Icon from '../../components/Icon';
import KnotSvg from './KnotSvg';
import { KNOTS, knotById } from './knots';
import { go } from '../../router';
import { useStore } from '../../store';

const Knot3D = lazy(() => import('./Knot3D'));

export default function KnotPage({ id }: { id: string }) {
  const { t } = useTranslation();
  const done = useStore((s) => s.knots.includes(id));
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [tight, setTight] = useState(false);
  const steps = t(`l2.k.${id}.s`, { returnObjects: true }) as string[];
  const idx = KNOTS.findIndex((k) => k.id === id);
  if (idx < 0) { go('l2'); return null; }
  const cur = Math.min(4, step);
  const def = knotById(id);
  return (
    <div className="app">
      <TopBar title={t(`l2.k.${id}.n`)} back="l2" />
      <div className="card rise">
        <h3 style={{ marginTop: 0 }}>{t('l2.page.use')}</h3>
        <p style={{ margin: 0 }}>{t(`l2.k.${id}.use`)}</p>
        <p className="mute" style={{ marginBottom: 0 }}>💡 {t(`l2.k.${id}.tip`)}</p>
        {def.advanced && <p style={{ marginBottom: 0 }}><span className="pill">{t('l2.advBadge')}</span></p>}
      </div>

      <div className="card rise">
        <h3 style={{ marginTop: 0 }}>{t('l2.page.steps')}</h3>
        <div className="kstrip">
          {[0, 1, 2, 3].map((n) => (
            <figure key={n} className={'kfig' + (cur === n && !playing ? ' on' : '')} onClick={() => { setPlaying(false); setStep(n); }}>
              <KnotSvg id={id} step={n} size={110} />
              <figcaption><b>{n + 1}</b></figcaption>
            </figure>
          ))}
          <figure className={'kfig fin' + (cur === 4 ? ' on' : '')} onClick={() => { setPlaying(false); setStep(4); }}>
            <KnotSvg id={id} step={4} size={110} />
            <figcaption><b>✓</b> {t('l2.page.finished')}</figcaption>
          </figure>
        </div>
        <ol className="ksteps">
          {steps.map((s, n) => <li key={n} className={n === cur ? 'on' : ''}>{s}</li>)}
        </ol>
      </div>

      <div className="card rise">
        <h3 style={{ marginTop: 0 }}>{t('l2.page.viewer')}</h3>
        <div className="k3d">
          <Suspense fallback={<div className="mute" style={{ padding: 40, textAlign: 'center' }}>…</div>}>
            <Knot3D id={id} tight={tight} step={step} playing={playing} onStep={(n) => setStep((o) => (o === n ? o : n))} onEnd={() => setPlaying(false)} />
          </Suspense>
        </div>
        <div className="mute" style={{ fontSize: '.85rem', margin: '8px 0' }}>{t('l2.page.drag')}</div>
        <div className="row" style={{ justifyContent: 'center' }}>
          <button className="iconbtn kc" aria-label={t('l2.page.restart')} onClick={() => { setStep(0); setPlaying(true); }}><Icon n="back" /></button>
          <button className="iconbtn kc" aria-label={t('l2.page.back')} disabled={step <= 0} onClick={() => { setPlaying(false); setStep(Math.max(0, cur - 1)); }}>‹</button>
          <button className="btn small" onClick={() => { if (!playing && step >= 4) setStep(0); setPlaying(!playing); }}>{playing ? t('l2.page.pause') : t('l2.page.play')}</button>
          <button className="iconbtn kc" aria-label={t('l2.page.next')} disabled={step >= 4} onClick={() => { setPlaying(false); setStep(Math.min(4, cur + 1)); }}>›</button>
        </div>
        <div className="mute" style={{ textAlign: 'center', marginTop: 8 }}>{t('l2.page.stepOf', { n: cur + 1, total: 5 })} — {steps[cur]}</div>
        {def.tight && (
          <div className="row" style={{ justifyContent: 'center', marginTop: 10 }}>
            <button className={'pillbtn' + (!tight ? ' on' : '')} onClick={() => setTight(false)}>{t('l2.page.loose')}</button>
            <button className={'pillbtn' + (tight ? ' on' : '')} onClick={() => setTight(true)}>{t('l2.page.tight')}</button>
          </div>
        )}
      </div>

      <div className="card rise" style={{ borderLeft: '5px solid var(--bad)' }}>
        <h3 style={{ marginTop: 0 }}>⚠️ {t('l2.page.mistake')}</h3>
        <p style={{ margin: 0 }}>{t(`l2.k.${id}.m`)}</p>
      </div>

      <button className="btn block" onClick={() => go('l2/test')}>{done ? '✓ ' : ''}{t('l2.page.tryTest')}</button>
    </div>
  );
}
