import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import TopBar from '../../components/TopBar';
import KnotSvg from './KnotSvg';
import { KNOTS, type KnotDef } from './knots';
import { analyze } from './analyze';
import { go } from '../../router';
import { useTest } from '../../testMode';

const Knot3D = lazy(() => import('./Knot3D'));

/** mounts its children only while on screen (keeps the number of WebGL contexts low) */
function Visible({ children, h }: { children: React.ReactNode; h: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: '200px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} style={{ height: h }}>{on ? children : null}</div>;
}

const same = (a: string[] | undefined, b: string[]) => !!a && a.length === b.length && a.every((x, i) => x === b[i]);
const tr = (s: string) => s.replace(/O/g, 'Ü').replace(/U/g, 'A').split('').join(' ');

function Review({ def }: { def: KnotDef }) {
  const { t } = useTranslation();
  const [tight, setTight] = useState(false);
  const [step, setStep] = useState(4);
  const [playing, setPlaying] = useState(false);
  const steps = t(`l2.k.${def.id}.s`, { returnObjects: true }) as string[];
  const res = def.spec ? analyze(def, false) : null;
  const resT = def.spec && def.tight ? analyze(def, true) : null;
  return (
    <div className="card rise">
      <h2 style={{ marginTop: 0 }}>{t(`l2.k.${def.id}.n`)} {def.advanced && <span className="pill">ileri</span>}</h2>
      <div className="kstrip rev">
        {[0, 1, 2, 3, 4].map((n) => (
          <figure key={n} className={'kfig' + (n === 4 ? ' fin' : '') + (n === step && !playing ? ' on' : '')} onClick={() => { setStep(n); setPlaying(false); }}>
            <KnotSvg id={def.id} step={n} size={250} />
            <figcaption><b>{n === 4 ? '✓ Bitmiş' : `Adım ${n + 1}`}</b></figcaption>
          </figure>
        ))}
      </div>
      <ol className="ksteps">{steps.map((s, n) => <li key={n} className={n === step ? 'on' : ''}>{s}</li>)}</ol>
      <div className="k3d" style={{ marginTop: 10 }}>
        <Visible h={320}>
          <Suspense fallback={null}>
            <Knot3D id={def.id} tight={tight} step={step} playing={playing} onStep={(n) => setStep((o) => (o === n ? o : n))} onEnd={() => setPlaying(false)} />
          </Suspense>
        </Visible>
      </div>
      <div className="row" style={{ justifyContent: 'center', marginTop: 8 }}>
        <button className="btn small" onClick={() => { if (!playing) setStep(0); setPlaying(!playing); }}>{playing ? 'Durdur' : 'Baştan oynat'}</button>
        {def.tight && <>
          <button className={'pillbtn' + (!tight ? ' on' : '')} onClick={() => setTight(false)}>Gevşek</button>
          <button className={'pillbtn' + (tight ? ' on' : '')} onClick={() => setTight(true)}>Sıkılmış</button>
        </>}
      </div>
      <h3>Yazılı yapı (tek kaynak)</h3>
      {def.spec ? (
        <>
          <ul className="ksteps" style={{ listStyle: 'disc' }}>{def.spec.rules.map((r, i) => <li key={i} style={{ color: 'var(--ink)' }}>{r}</li>)}</ul>
          <p className="mute" style={{ fontSize: '.85rem' }}>
            Yazılı çapraz sırası (ip boyunca; Ü = bu ip üstten geçer, A = alttan):{' '}
            {def.spec.cross.map((c, i) => <code key={i} style={{ marginRight: 8 }}>{def.ropes.length > 1 ? `${i + 1}. ip: ` : ''}{tr(c)}</code>)}
            <br />
            Çizilen geometriden hesaplanan:{' '}
            {res && res.cross.map((c, i) => <code key={i} style={{ marginRight: 8 }}>{tr(c)}</code>)}
            <b style={{ color: res && same(res.cross, def.spec.cross) ? 'var(--ok)' : 'var(--bad)' }}>{res && same(res.cross, def.spec.cross) ? '✓ aynı' : '✗ FARKLI'}</b>
            {resT && <> · sıkılmış halde: <b style={{ color: same(resT.cross, def.spec.cross) ? 'var(--ok)' : 'var(--bad)' }}>{same(resT.cross, def.spec.cross) ? '✓ yapı bozulmadı' : '✗ bozuldu'}</b></>}
            <br />Çapraz sayısı: {res?.crossings.length}
          </p>
        </>
      ) : <p className="mute">İleri seviye bağ: geometri ilk sürümden aynen alındı; bu sürümde yeniden doğrulanmadı.</p>}
    </div>
  );
}

export default function KnotReview() {
  const on = useTest((s) => s.on);
  useEffect(() => { if (!on) go('l2'); }, [on]);
  if (!on) return null;
  return (
    <div className="app wide">
      <TopBar title="Bağ inceleme (test)" back="l2" />
      <div className="card">
        <p style={{ margin: 0 }}>Her bağ için: 4 adım + bitmiş hali büyük, altında 3B model. Deniz adamı gözüyle kontrol et. Bir resme dokunursan 3B model o adıma gider; “Sıkılmış” düğmesi bağı çekilmiş halde gösterir (yapı değişmemeli).</p>
        <p className="mute" style={{ marginBottom: 0 }}>Not: program çapraz sırasını ve yapı kurallarını otomatik doğruluyor (<code>npm run check:knots</code>); gerçek bağa uygunluğu sadece sen doğrulayabilirsin.</p>
      </div>
      {KNOTS.map((k) => <Review key={k.id} def={k} />)}
    </div>
  );
}
