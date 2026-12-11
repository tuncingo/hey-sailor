import { useTranslation } from 'react-i18next';
import { useHud } from '../../sim/session';

const Arrow = ({ deg, color, size = 44 }: { deg: number; color: string; size?: number }) => (
  <svg width={size} height={size} viewBox="-22 -22 44 44" aria-hidden>
    <circle r="20" fill="rgba(255,255,255,.14)" stroke="rgba(255,255,255,.5)" />
    <path d="M0 -8 L0 -17 M-4 -12 L0 -17 L4 -12" stroke="rgba(255,255,255,.7)" strokeWidth="1.5" fill="none" />
    <g transform={`rotate(${deg})`}><path d="M0 -19 L5 -9 L1.5 -9 L1.5 12 L-1.5 12 L-1.5 -9 L-5 -9 Z" fill={color} /></g>
  </svg>
);

export default function Hud() {
  const { t } = useTranslation();
  const h = useHud();
  const tipColor = h.tip === 'ok' ? '#37d39a' : h.tip === 'none' ? 'transparent' : '#ffb454';
  return (
    <div className="hud">
      <div className="hudrow">
        <div className="hudbox"><Arrow deg={h.twa + 180} color="#7cc7ff" /><div><small>{t('l3.hud.trueWind')}</small><b>{h.tws.toFixed(0)} {t('l3.hud.kt')}</b><small>{Math.abs(h.twa).toFixed(0)}°</small></div></div>
        <div className="hudbox"><Arrow deg={h.awa + 180} color="#ffd166" /><div><small>{t('l3.hud.appWind')}</small><b>{h.aws.toFixed(0)} {t('l3.hud.kt')}</b><small>{Math.abs(h.awa).toFixed(0)}°</small></div></div>
        <div className="hudbox big"><div><small>{t('l3.hud.speed')}</small><b>{Math.max(0, h.speed).toFixed(1)}</b><small>{t('l3.hud.kt')}</small></div></div>
        <div className="hudbox"><div className="compass" style={{ transform: `rotate(${-h.heading}deg)` }} aria-hidden><i>N</i></div><div><small>{t('l3.hud.heading')}</small><b>{Math.round(h.heading).toString().padStart(3, '0')}°</b><small>{t('l3.hud.heel')} {Math.abs(h.heel).toFixed(0)}°</small></div></div>
      </div>
      <div className="hudrow" style={{ justifyContent: 'center' }}>
        <span className="hudpill">{t(`l3.pos.${h.pos}`)}</span>
        <span className="hudpill"><i className="trimbar"><u style={{ width: `${Math.round(h.eff * 100)}%`, background: h.eff > 0.8 ? '#37d39a' : h.eff > 0.5 ? '#ffd166' : '#ff7a6b' }} /></i>{t('l3.hud.trim')} {Math.round(h.eff * 100)}%</span>
      </div>
      {h.tip !== 'none' && <div className="hudtip" style={{ borderColor: tipColor }}>{t(`l3.tip.${h.tip}`)}</div>}
    </div>
  );
}
