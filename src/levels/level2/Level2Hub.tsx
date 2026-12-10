import { useTranslation } from 'react-i18next';
import TopBar from '../../components/TopBar';
import Icon from '../../components/Icon';
import KnotSvg from './KnotSvg';
import { KNOTS } from './knots';
import { go, href } from '../../router';
import { useStore } from '../../store';

export default function Level2Hub() {
  const { t } = useTranslation();
  const knots = useStore((s) => s.knots);
  const n = knots.length;
  return (
    <div className="app">
      <TopBar title={t('levels.2.title')} back="" />
      <div className="card">
        <p style={{ marginTop: 0 }}>{t('l2.intro')}</p>
        <div className="row"><div className="grow"><b>{t('l2.progress', { n })}</b></div>{n >= 6 && <span className="pill ok">{t('map.done')}</span>}</div>
        <div className="bar"><i style={{ width: `${(n / 6) * 100}%` }} /></div>
      </div>
      <div className="grid2 stack">
        {KNOTS.map((k, i) => {
          const ok = knots.includes(k.id);
          return (
            <a key={k.id} href={href(`l2/knot/${k.id}`)} className="card rise knotcard" style={{ animationDelay: `${i * 50}ms` }}>
              <div className="kthumb"><KnotSvg id={k.id} step={4} size={120} /></div>
              <div className="row"><h3 style={{ margin: 0 }} className="grow">{t(`l2.k.${k.id}.n`)}</h3>{ok && <span className="pill ok"><Icon n="check" size={14} /></span>}</div>
            </a>
          );
        })}
      </div>
      <div className="card level" style={{ cursor: 'pointer', display: 'flex' }} role="button" tabIndex={0} onClick={() => go('l2/test')} onKeyDown={(e) => e.key === 'Enter' && go('l2/test')}>
        <div className="badge" style={{ background: 'var(--coral)' }}><Icon n="rules" size={26} /></div>
        <div className="grow"><h3 style={{ margin: 0 }}>{t('l2.testCard.title')}</h3><div className="mute">{t('l2.testCard.desc')}</div></div>
      </div>
    </div>
  );
}
