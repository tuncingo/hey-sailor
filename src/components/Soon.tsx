import { useTranslation } from 'react-i18next';
import TopBar from './TopBar';
import { BoatArt } from './Logo';

export default function Soon({ level }: { level: number }) {
  const { t } = useTranslation();
  return (
    <div className="app">
      <TopBar title={t(`levels.${level}.title`)} back="" />
      <div className="card center rise" style={{ padding: 36 }}>
        <BoatArt className="boat" />
        <h2>{t('map.soon')}</h2>
        <p className="mute">{t('map.soonText')}</p>
      </div>
    </div>
  );
}
