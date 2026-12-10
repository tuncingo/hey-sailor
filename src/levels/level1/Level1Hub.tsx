import { useTranslation } from 'react-i18next';
import { LESSON_PASS, useStore } from '../../store';
import TopBar from '../../components/TopBar';
import Icon from '../../components/Icon';
import { go, href } from '../../router';
import data from '../../content/level1.json';

export default function Level1Hub() {
  const { t } = useTranslation();
  const { lessons, examPassed, examBest } = useStore();
  const done = data.lessons.filter((l) => (lessons[l.id] ?? 0) >= LESSON_PASS).length;
  const all = done === data.lessons.length;
  return (
    <div className="app">
      <TopBar title={t('levels.1.title')} back="" />
      <div className="card">
        <div className="row"><div className="grow"><b>{t('l1.progress', { done, total: data.lessons.length })}</b></div>{examPassed && <span className="pill ok">{t('map.done')}</span>}</div>
        <div className="bar"><i style={{ width: `${((done + (examPassed ? 1 : 0)) / (data.lessons.length + 1)) * 100}%` }} /></div>
      </div>
      <div className="stack">
        {data.lessons.map((l, i) => {
          const best = lessons[l.id];
          const ok = (best ?? 0) >= LESSON_PASS;
          return (
            <a key={l.id} href={href(`l1/lesson/${l.id}`)} className="card level rise" style={{ animationDelay: `${i * 50}ms`, display: 'flex' }}>
              <div className="badge" style={ok ? { background: 'var(--ok)' } : undefined}><Icon n={ok ? 'check' : l.icon} size={26} /></div>
              <div className="grow">
                <div className="num">{t('l1.lesson')} {i + 1}</div>
                <h3 style={{ margin: 0 }}>{t(`l1.lessons.${l.id}.title`)}</h3>
                <div className="mute">{t(`l1.lessons.${l.id}.sub`)}</div>
              </div>
              {best !== undefined && <span className={'pill' + (ok ? ' ok' : '')}>{best}%</span>}
            </a>
          );
        })}
        <div className={'card level' + (all ? '' : ' locked')} style={{ cursor: all ? 'pointer' : 'default' }} role="button" tabIndex={0} onClick={() => all && go('l1/exam')}>
          <div className="badge" style={{ background: all ? 'var(--coral)' : undefined }}><Icon n={all ? 'rules' : 'lock'} size={26} /></div>
          <div className="grow">
            <h3 style={{ margin: 0 }}>{t('l1.examTitle')}</h3>
            <div className="mute">{all ? t('l1.examDesc') : t('l1.examLocked')}</div>
          </div>
          {examBest > 0 && <span className={'pill' + (examPassed ? ' ok' : '')}>{examBest}%</span>}
        </div>
        <a href={href('glossary')} className="card level" style={{ display: 'flex' }}>
          <div className="badge"><Icon n="book" size={26} /></div>
          <div className="grow"><h3 style={{ margin: 0 }}>{t('gloss.title')}</h3><div className="mute">{t('l1.glossDesc')}</div></div>
        </a>
      </div>
    </div>
  );
}
