import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '../../components/Icon';
import { go } from '../../router';
import { useStore } from '../../store';
import { resetSession, session } from '../../sim/session';
import Hud from './Hud';
import Controls from './Controls';
import { PREP } from './prep';
import type { View } from './Scene';

const Scene = lazy(() => import('./Scene'));

export function useQuality(): 'low' | 'high' {
  const q = useStore((s) => s.quality);
  return useMemo(() => {
    if (q !== 'auto') return q;
    const nav = navigator as Navigator & { deviceMemory?: number };
    const weak = (nav.hardwareConcurrency ?? 4) <= 4 || (nav.deviceMemory ?? 8) <= 3 || window.matchMedia('(pointer:coarse)').matches;
    return weak ? 'low' : 'high';
  }, [q]);
}

const BUOYS = [{ x: 140, y: 120, color: '#ff6b5b' }, { x: -120, y: 220, color: '#ffd166' }, { x: 260, y: -60, color: '#ff6b5b' }, { x: -200, y: -150, color: '#37d39a' }];

export default function SailPage() {
  const { t } = useTranslation();
  const { prep, easyMode } = useStore();
  const missing = PREP.filter((p) => !prep.includes(p));
  const ready = missing.length === 0;
  const [view, setView] = useState<View>('chase');
  const quality = useQuality();
  useEffect(() => { resetSession({ canMove: ready, easy: easyMode }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [ready]);
  useEffect(() => { session.canMove = ready; }, [ready]);
  return (
    <div className="sailpage">
      <Suspense fallback={<div className="sailload">{t('l3.loading')}</div>}>
        <Scene view={view} quality={quality} marks={BUOYS} fenders={!prep.includes('fenders')} lines={!prep.includes('lines')} />
      </Suspense>
      <button className="iconbtn sailback" aria-label={t('ui.back')} onClick={() => go('l3')}><Icon n="back" /></button>
      <Hud />
      {!ready && (
        <div className="cantmove">
          <div className="card">
            <h3 style={{ marginTop: 0 }}>⚓ {t('l3.cantMove.title')}</h3>
            <p style={{ margin: '0 0 8px' }}>{t('l3.cantMove.text')}</p>
            <ul style={{ margin: '0 0 12px', paddingLeft: 20 }}>{missing.map((m) => <li key={m}>{t(`l3.prep.items.${m}.t`)}</li>)}</ul>
            <button className="btn block small" onClick={() => go('l3/prep')}>{t('l3.cantMove.go')}</button>
          </div>
        </div>
      )}
      <Controls view={view} setView={setView} enabled={ready} />
    </div>
  );
}
