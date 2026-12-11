import { useTranslation } from 'react-i18next';
import TopBar from '../../components/TopBar';
import Icon from '../../components/Icon';
import { go } from '../../router';
import { useStore } from '../../store';
import { useTest } from '../../testMode';
import { ALL_IDS, LESSON_IDS, PASS, stars } from './lessons';

const ICON: Record<string, string> = { helm: 'helm', trim: 'wind', tack: 'rules', jibe: 'rules', upwind: 'map', mob: 'rules', dock: 'knot' };

export default function Academy() {
  const { t } = useTranslation();
  const { academy, certL3 } = useStore();
  const testOn = useTest((s) => s.on);
  const done = LESSON_IDS.filter((l) => (academy[l] ?? 0) >= PASS).length;
  const allDone = done === LESSON_IDS.length;
  return (
    <div className="app">
      <TopBar title={t('l3.hub.academy')} back="l3" />
      <div className="card">
        <p style={{ marginTop: 0 }}>{t('l3.academy.intro')}</p>
        <div className="row"><b className="grow">{t('l3.academy.progress', { n: done, total: LESSON_IDS.length })}</b>{certL3 && <span className="pill ok">{t('map.done')}</span>}</div>
        <div className="bar"><i style={{ width: `${((done + (certL3 ? 1 : 0)) / ALL_IDS.length) * 100}%` }} /></div>
      </div>
      <div className="stack">
        {ALL_IDS.map((id, i) => {
          const best = academy[id];
          const ok = (best ?? 0) >= PASS;
          const locked = id === 'dock' && !allDone && !testOn;
          return (
            <div key={id} className={'card level rise' + (locked ? ' locked' : '')} style={{ display: 'flex', cursor: locked ? 'default' : 'pointer', animationDelay: `${i * 40}ms` }}
              role="button" tabIndex={0} aria-disabled={locked} onClick={() => !locked && go(`l3/lesson/${id}`)} onKeyDown={(e) => e.key === 'Enter' && !locked && go(`l3/lesson/${id}`)}>
              <div className="badge" style={ok ? { background: 'var(--ok)' } : undefined}><Icon n={locked ? 'lock' : ok ? 'check' : ICON[id]} size={26} /></div>
              <div className="grow">
                <div className="num">{id === 'dock' ? t('l3.academy.final') : `${t('l3.les.lesson')} ${i + 1}`}</div>
                <h3 style={{ margin: 0 }}>{t(`l3.academy.${id}.title`)}</h3>
                <div className="mute">{locked ? t('l3.academy.dockLocked') : t(`l3.academy.${id}.sub`)}</div>
              </div>
              {best !== undefined && <span className={'pill' + (ok ? ' ok' : '')}>{'★'.repeat(stars(best)) || best + '%'}</span>}
            </div>
          );
        })}
        {certL3 && (
          <div className="card level rise" style={{ display: 'flex', cursor: 'pointer' }} role="button" tabIndex={0} onClick={() => go('l3/cert')} onKeyDown={(e) => e.key === 'Enter' && go('l3/cert')}>
            <div className="badge" style={{ background: 'var(--coral)' }}><Icon n="rules" size={26} /></div>
            <div className="grow"><h3 style={{ margin: 0 }}>🏅 {t('l3.les.cert')}</h3></div>
          </div>
        )}
      </div>
    </div>
  );
}
