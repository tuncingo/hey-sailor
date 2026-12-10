import { useTranslation } from 'react-i18next';
import TopBar from '../../components/TopBar';
import Icon from '../../components/Icon';
import { go } from '../../router';
import { useStore } from '../../store';
import { PREP } from './prep';

export default function Checklist() {
  const { t } = useTranslation();
  const { prep, update } = useStore();
  const left = PREP.filter((p) => !prep.includes(p));
  const toggle = (id: string) => update({ prep: prep.includes(id) ? prep.filter((x) => x !== id) : [...prep, id] });
  const ready = left.length === 0;
  return (
    <div className="app">
      <TopBar title={t('l3.prep.title')} back="l3" />
      <div className="card rise">
        <p style={{ marginTop: 0 }}>{t('l3.prep.intro')}</p>
        <div className="row"><b className="grow">{ready ? t('l3.prep.allDone') : t('l3.prep.remaining', { n: left.length })}</b>{ready && <span className="pill ok">{t('map.done')}</span>}</div>
        <div className="bar"><i style={{ width: `${((PREP.length - left.length) / PREP.length) * 100}%` }} /></div>
      </div>
      <div className="stack">
        {PREP.map((id, i) => {
          const ok = prep.includes(id);
          return (
            <button key={id} className={'card prepitem rise' + (ok ? ' on' : '')} style={{ animationDelay: `${i * 30}ms` }} onClick={() => toggle(id)} aria-pressed={ok}>
              <span className="chk">{ok ? <Icon n="check" size={20} /> : <b>{i + 1}</b>}</span>
              <span className="grow"><b>{t(`l3.prep.items.${id}.t`)}</b><span className="mute" style={{ display: 'block' }}>{t(`l3.prep.items.${id}.d`)}</span></span>
            </button>
          );
        })}
      </div>
      <button className="btn block" style={{ marginTop: 16 }} disabled={!ready} onClick={() => go('l3/sail')}>{t('l3.prep.goSail')}</button>
    </div>
  );
}
