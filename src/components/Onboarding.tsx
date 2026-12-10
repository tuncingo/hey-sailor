import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useStore } from '../store';
import LangPicker from './LangPicker';
import { BoatArt, Waves } from './Logo';

export default function Onboarding() {
  const { t } = useTranslation();
  const update = useStore((s) => s.update);
  const [name, setName] = useState('');
  const ok = name.trim().length > 0;
  return (
    <div className="app">
      <div className="hero rise" style={{ marginTop: 16 }}>
        <h1>{t('app.name')}</h1>
        <p>{t('app.tagline')}</p>
        <BoatArt className="boat" />
        <Waves />
      </div>
      <div className="card rise">
        <h2>{t('onb.title')}</h2>
        <p className="mute">{t('onb.sub')}</p>
        <label className="lbl" htmlFor="nm">{t('onb.nameLabel')}</label>
        <input id="nm" type="text" value={name} maxLength={24} placeholder={t('onb.namePh')} onChange={(e) => setName(e.target.value)} autoComplete="given-name" />
        <label className="lbl">{t('onb.langLabel')}</label>
        <LangPicker />
        <p style={{ marginTop: 22 }}>
          <button className="btn block" disabled={!ok} onClick={() => update({ name: name.trim(), onboarded: true })}>{t('onb.start')}</button>
        </p>
        <p className="mute center" style={{ margin: 0 }}>{t('onb.local')}</p>
      </div>
    </div>
  );
}
