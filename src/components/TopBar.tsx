import { useTranslation } from 'react-i18next';
import Icon from './Icon';
import Logo from './Logo';
import { go, href } from '../router';

export default function TopBar({ title, back }: { title?: string; back?: string }) {
  const { t } = useTranslation();
  return (
    <header className="topbar">
      {back !== undefined ? (
        <button className="iconbtn" aria-label={t('ui.back')} onClick={() => go(back)}><Icon n="back" /></button>
      ) : null}
      {title ? <div className="title">{title}</div> : <div className="grow"><Logo /></div>}
      <a className="iconbtn" href={href('glossary')} aria-label={t('ui.glossary')}><Icon n="book" /></a>
      <a className="iconbtn" href={href('settings')} aria-label={t('ui.settings')}><Icon n="gear" /></a>
    </header>
  );
}
