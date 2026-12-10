import { useTranslation } from 'react-i18next';
import TopBar from '../../components/TopBar';
import Icon from '../../components/Icon';
import { go } from '../../router';
import { useStore } from '../../store';
import { PREP } from './prep';
import { useTest } from '../../testMode';

export default function Level3Hub() {
  const { t } = useTranslation();
  const prep = useStore((s) => s.prep);
  const ready = PREP.every((p) => prep.includes(p));
  const testOn = useTest((s) => s.on);
  const canAcademy = ready || testOn;
  const n = PREP.filter((p) => prep.includes(p)).length;
  return (
    <div className="app">
      <TopBar title={t('levels.3.title')} back="" />
      <div className="card"><p style={{ margin: 0 }}>{t('l3.hub.intro')}</p></div>
      <div className="stack">
        <div className="card level rise" style={{ display: 'flex', cursor: 'pointer' }} role="button" tabIndex={0} onClick={() => go('l3/prep')} onKeyDown={(e) => e.key === 'Enter' && go('l3/prep')}>
          <div className="badge" style={ready ? { background: 'var(--ok)' } : undefined}><Icon n={ready ? 'check' : 'rules'} size={26} /></div>
          <div className="grow"><h3 style={{ margin: 0 }}>{t('l3.prep.title')}</h3><div className="mute">{ready ? t('l3.prep.allDone') : t('l3.hub.prepDesc')}</div></div>
          <span className={'pill' + (ready ? ' ok' : '')}>{n}/{PREP.length}</span>
        </div>
        <div className="card level rise" style={{ display: 'flex', cursor: 'pointer' }} role="button" tabIndex={0} onClick={() => go('l3/sail')} onKeyDown={(e) => e.key === 'Enter' && go('l3/sail')}>
          <div className="badge" style={{ background: 'var(--coral)' }}><Icon n="helm" size={26} /></div>
          <div className="grow"><h3 style={{ margin: 0 }}>{t('l3.hub.free')}</h3><div className="mute">{ready ? t('l3.hub.freeDesc') : t('l3.hub.freeLocked')}</div></div>
        </div>
        <div className={'card level rise' + (canAcademy ? '' : ' locked')} style={{ display: 'flex', cursor: canAcademy ? 'pointer' : 'default' }} role="button" tabIndex={0} aria-disabled={!canAcademy}
          onClick={() => canAcademy && go('l3/academy')} onKeyDown={(e) => e.key === 'Enter' && canAcademy && go('l3/academy')}>
          <div className="badge"><Icon n={canAcademy ? 'rules' : 'lock'} size={26} /></div>
          <div className="grow"><h3 style={{ margin: 0 }}>{t('l3.hub.academy')}</h3><div className="mute">{canAcademy ? t('l3.hub.academyDesc') : t('l3.hub.freeLocked')}</div></div>
        </div>
      </div>
    </div>
  );
}
