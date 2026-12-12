import { lazy, Suspense, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '../../components/Icon';
import { useStore } from '../../store';
import Hud from './Hud';
import Controls from './Controls';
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

/** 3D sea + HUD + controls. Children render as overlays (lesson bubbles, dialogs…). */
export default function SailView({ onBack, enabled = true, fenders = false, lines = false, children, lesson = false, dock = true, extra, mapMode = false, onView }: {
  onBack: () => void; lesson?: boolean; enabled?: boolean; fenders?: boolean; lines?: boolean; children?: React.ReactNode;
  dock?: boolean; extra?: React.ReactNode; mapMode?: boolean; onView?: (v: View) => void;
}) {
  const { t } = useTranslation();
  const [view, setViewS] = useState<View>('chase');
  const setView = (v: View) => { setViewS(v); onView?.(v); };
  const quality = useQuality();
  return (
    <div className={'sailpage' + (lesson ? ' lesson' : '')}>
      <Suspense fallback={<div className="sailload">{t('l3.loading')}</div>}>
        {!mapMode && <Scene view={view} quality={quality} fenders={fenders} lines={lines} dock={dock} extra={extra} />}
      </Suspense>
      <button className="iconbtn sailback" aria-label={t('ui.back')} onClick={onBack}><Icon n="back" /></button>
      <Hud />
      {children}
      <Controls view={view} setView={setView} enabled={enabled} />
    </div>
  );
}
