import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import TopBar from './TopBar';
import Icon from './Icon';
import gloss from '../content/glossary.json';
import en from '../locales/en.json';

const norm = (s: string, lang: string) => s.toLocaleLowerCase(lang).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
const CATS = ['all', 'boat', 'sailing', 'weather', 'safety'] as const;

export default function Glossary() {
  const { t, i18n } = useTranslation();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<(typeof CATS)[number]>('all');
  const enG = (en as unknown as { g: Record<string, { t: string }> }).g;
  const list = useMemo(() => {
    const nq = norm(q.trim(), i18n.language);
    return gloss
      .map((g) => ({ ...g, term: t(`g.${g.id}.t`), def: t(`g.${g.id}.d`), en: enG[g.id].t }))
      .filter((g) => (cat === 'all' || g.cat === cat) && (!nq || norm(`${g.term} ${g.def} ${g.en}`, i18n.language).includes(nq)))
      .sort((a, b) => a.term.localeCompare(b.term, i18n.language));
  }, [q, cat, i18n.language, t, enG]);
  return (
    <div className="app">
      <TopBar title={t('gloss.title')} back="" />
      <div className="card">
        <div className="row" style={{ position: 'relative' }}>
          <input type="search" value={q} placeholder={t('gloss.search')} onChange={(e) => setQ(e.target.value)} style={{ paddingLeft: 44 }} />
          <span style={{ position: 'absolute', left: 14, color: 'var(--mute)', display: 'flex' }}><Icon n="search" size={20} /></span>
        </div>
        <div className="tabs" style={{ marginTop: 12 }}>
          {CATS.map((c) => <button key={c} className={'chip' + (cat === c ? ' on' : '')} onClick={() => setCat(c)}>{t(`gloss.cat.${c}`)}</button>)}
        </div>
        <div className="mute">{t('gloss.count', { n: list.length })}</div>
        {list.map((g) => (
          <div className="gl-item" key={g.id}>
            <span className="term">{g.term}</span>{i18n.language !== 'en' && <span className="en">{g.en}</span>}
            <div>{g.def}</div>
          </div>
        ))}
        {list.length === 0 && <p className="mute center" style={{ padding: 20 }}>{t('gloss.none')}</p>}
      </div>
    </div>
  );
}
