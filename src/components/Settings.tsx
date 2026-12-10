import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useStore } from '../store';
import TopBar from './TopBar';
import LangPicker from './LangPicker';

export default function Settings() {
  const { t } = useTranslation();
  const { name, update, reset } = useStore();
  const [v, setV] = useState(name);
  return (
    <div className="app">
      <TopBar title={t('ui.settings')} back="" />
      <div className="card">
        <label className="lbl" htmlFor="nm">{t('onb.nameLabel')}</label>
        <input id="nm" type="text" value={v} maxLength={24} onChange={(e) => { setV(e.target.value); if (e.target.value.trim()) update({ name: e.target.value.trim() }); }} />
        <label className="lbl">{t('onb.langLabel')}</label>
        <LangPicker />
      </div>
      <div className="card">
        <h3>{t('set.about')}</h3>
        <p className="mute">{t('set.aboutText')}</p>
        <p className="mute">{t('set.install')}</p>
      </div>
      <div className="card">
        <button className="btn secondary block" onClick={() => { if (window.confirm(t('set.resetConfirm'))) { reset(); window.location.hash = '#/'; } }}>{t('set.reset')}</button>
      </div>
    </div>
  );
}
