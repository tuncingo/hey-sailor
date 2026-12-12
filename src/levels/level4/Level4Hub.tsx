import { useTranslation } from 'react-i18next';
import TopBar from '../../components/TopBar';
import Icon from '../../components/Icon';
import { go } from '../../router';
import { routeDone, useStore } from '../../store';
import { ROUTES, UPCOMING } from './routes';

export default function Level4Hub() {
  const { t } = useTranslation();
  const { l4, l4Ack, update } = useStore();
  return (
    <div className="app">
      <TopBar title={t('levels.4.title')} back="" />
      <div className="card disc rise">
        <h3 style={{ margin: '0 0 6px' }}>⚠️ {t('l4.disc.title')}</h3>
        <p style={{ margin: 0 }}>{t('l4.disc.text')}</p>
        {!l4Ack && <button className="btn small" style={{ marginTop: 10 }} onClick={() => update({ l4Ack: true })}>{t('l4.disc.ack')}</button>}
      </div>
      <div className="card"><p style={{ margin: 0 }}>{t('l4.hub.intro')}</p></div>
      <h2>{t('l4.hub.routes')}</h2>
      <div className="stack">
        {ROUTES.map((r) => {
          const res = l4[r.id]; const done = routeDone(res); const open = l4Ack;
          return (
            <div key={r.id} className={'card level rise' + (open ? '' : ' locked')} style={{ display: 'flex', cursor: open ? 'pointer' : 'default' }} role="button" tabIndex={0} aria-disabled={!open}
              onClick={() => open && go(`l4/route/${r.id}`)} onKeyDown={(e) => e.key === 'Enter' && open && go(`l4/route/${r.id}`)}>
              <div className="badge" style={done ? { background: 'var(--ok)' } : undefined}><Icon n={done ? 'check' : open ? 'map' : 'lock'} size={26} /></div>
              <div className="grow"><h3 style={{ margin: 0 }}>{t(`l4.routes.${r.id}.n`)}</h3><div className="mute">{t(`l4.routes.${r.id}.desc`)}</div>
                {res?.arrived && <div className="mute" style={{ marginTop: 4 }}>{t('l4.hub.best', { eff: res.best, tacks: res.tacks })}</div>}
                {!open && <div className="mute" style={{ marginTop: 4 }}>{t('l4.hub.needAck')}</div>}</div>
              {done && <span className="pill ok">{t('l4.hub.done')}</span>}
            </div>
          );
        })}
        {UPCOMING.map((id) => (
          <div key={id} className="card level locked" style={{ display: 'flex' }}>
            <div className="badge"><Icon n="lock" size={26} /></div>
            <div className="grow"><h3 style={{ margin: 0 }}>{t(`l4.routes.${id}.n`)}</h3><div className="mute">{t('l4.hub.soon')}</div></div>
          </div>
        ))}
      </div>
    </div>
  );
}
