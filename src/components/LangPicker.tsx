import i18n from '../i18n';
import { LANGS, useStore, type Lang } from '../store';

export default function LangPicker() {
  const lang = useStore((s) => s.lang);
  const update = useStore((s) => s.update);
  const pick = (l: Lang) => { void i18n.changeLanguage(l); update({ lang: l }); };
  return (
    <div className="chips" role="radiogroup">
      {LANGS.map((l) => (
        <button key={l.code} role="radio" aria-checked={lang === l.code} className={'chip' + (lang === l.code ? ' on' : '')} onClick={() => pick(l.code)}>{l.native}</button>
      ))}
    </div>
  );
}
