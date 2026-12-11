import { useTranslation } from 'react-i18next';
import TopBar from '../../components/TopBar';
import Icon from '../../components/Icon';
import KnotSvg from './KnotSvg';
import { ADVANCED, BASIC } from './knots';
import { go, href } from '../../router';
import { BASIC_KNOTS, useStore } from '../../store';

export default function Level2Hub() {
  const { t } = useTranslation();
  const knots = useStore((s) => s.knots);
  const n = BASIC_KNOTS.filter((k) => knots.includes(k)).length;
  const card = (k: { id: string }, i: number) => {
    const ok = knots.includes(k.id);
    return (
      <a key={k.id} href={href(`l2/knot/${k.id}`)} className="card rise knotcard" style={{ animationDelay: `${i * 50}ms` }}>
        <div className="kthumb"><KnotSvg id={k.id} step={4} size={120} /></div>
        <div className="row"><h3 style={{ margin: 0 }} className="grow">{t(`l2.k.${k.id}.n`)}</h3>{ok && <span className="pill ok"><Icon n="check" size={14} /></span>}</div>
      </a>
    );
  };
  return (
    <div className="app">
      <TopBar title={t('levels.2.title')} back="" />
      <div className="card">
        <p style={{ marginTop: 0 }}>{t('l2.intro')}</p>
        <div className="row"><div className="grow"><b>{t('l2.progress', { n })}</b></div>{n >= BASIC_KNOTS.length && <span className="pill ok">{t('map.done')}</span>}</div>
        <div className="bar"><i style={{ width: `${(n / BASIC_KNOTS.length) * 100}%` }} /></div>
      </div>
      <h2>{t('l2.basicTitle')}</h2>
      <p className="mute" style={{ marginTop: -6 }}>{t('l2.basicDesc')}</p>
      <div className="grid2 stack">{BASIC.map(card)}</div>
      <h2>{t('l2.advTitle')}</h2>
      <p className="mute" style={{ marginTop: -6 }}>{t('l2.advDesc')}</p>
      <div className="grid2 stack">{ADVANCED.map((k, i) => card(k, i + BASIC.length))}</div>
      <div className="card level" style={{ cursor: 'pointer', display: 'flex' }} role="button" tabIndex={0} onClick={() => go('l2/test')} onKeyDown={(e) => e.key === 'Enter' && go('l2/test')}>
        <div className="badge" style={{ background: 'var(--coral)' }}><Icon n="rules" size={26} /></div>
        <div className="grow"><h3 style={{ margin: 0 }}>{t('l2.testCard.title')}</h3><div className="mute">{t('l2.testCard.desc')}</div></div>
      </div>
    </div>
  );
}
