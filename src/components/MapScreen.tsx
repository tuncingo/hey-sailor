import { useTranslation } from 'react-i18next';
import { BASIC_KNOTS, levelStatus, routeDone, useStore } from '../store';
import { ROUTES } from '../levels/level4/routes';
import TopBar from './TopBar';
import Icon from './Icon';
import { BoatArt, Waves } from './Logo';
import { go } from '../router';
import l1 from '../content/level1.json';

const ICONS: Record<number, string> = { 1: 'book', 2: 'knot', 3: 'helm', 4: 'map' };

export default function MapScreen() {
  const { t } = useTranslation();
  const s = useStore();
  const st = levelStatus(s, l1.lessons.length);
  const pct1 = Math.round(((st.lessonsDone + (s.examPassed ? 1 : 0)) / (l1.lessons.length + 1)) * 100);
  const progress: Record<number, number> = { 1: pct1, 2: Math.round((BASIC_KNOTS.filter((k) => s.knots.includes(k)).length / BASIC_KNOTS.length) * 100), 3: s.certL3 ? 100 : 0, 4: Math.round((ROUTES.filter((r) => routeDone(s.l4[r.id])).length / Math.max(1, ROUTES.length)) * 100) };
  return (
    <div className="app">
      <TopBar />
      <div className="hero rise">
        <h1>{t('map.hello', { name: s.name })}</h1>
        <p>{t('map.sub')}</p>
        <BoatArt className="boat" />
        <Waves />
      </div>
      <h2>{t('map.title')}</h2>
      <div className="path stack">
        {[1, 2, 3, 4].map((n) => {
          const open = st.unlocked[n];
          const done = st.done[n];
          const soon = false;
          const click = () => { if (open) go(`l${n}`); };
          return (
            <div key={n} className={'card level rise' + (open ? '' : ' locked')} style={{ animationDelay: `${n * 70}ms`, cursor: open ? 'pointer' : 'default' }}
              role="button" tabIndex={0} aria-disabled={!open} onClick={click} onKeyDown={(e) => e.key === 'Enter' && click()}>
              <div className="badge"><Icon n={open ? ICONS[n] : 'lock'} size={28} /></div>
              <div className="grow">
                <div className="num">{t('map.level')} {n}</div>
                <h3 style={{ margin: 0 }}>{t(`levels.${n}.title`)}</h3>
                <div className="mute">{t(`levels.${n}.desc`)}</div>
                {open ? (
                  <div className="bar"><i style={{ width: `${progress[n]}%` }} /></div>
                ) : (
                  <div className="mute" style={{ marginTop: 6 }}>🔒 {t(`map.lock${n}`)}</div>
                )}
              </div>
              {done ? <span className="pill ok">{t('map.done')}</span> : soon ? <span className="pill coral">{t('map.soon')}</span> : open ? <span className="pill">{progress[n]}%</span> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
