import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { go } from '../../router';
import { useStore } from '../../store';
import { resetSession, session } from '../../sim/session';
import { PREP } from './prep';
import SailView from './SailView';

const BUOYS = [{ id: 'a', x: 140, y: 120, kind: 'buoy' as const, color: '#ff6b5b' }, { id: 'b', x: -120, y: 220, kind: 'buoy' as const, color: '#ffd166' }, { id: 'c', x: 260, y: -60, kind: 'buoy' as const, color: '#ff6b5b' }, { id: 'd', x: -200, y: -150, kind: 'buoy' as const, color: '#37d39a' }];

export default function SailPage() {
  const { t } = useTranslation();
  const { prep, easyMode } = useStore();
  const missing = PREP.filter((p) => !prep.includes(p));
  const ready = missing.length === 0;
  useEffect(() => { resetSession({ canMove: ready, easy: easyMode }); session.marks = BUOYS; session.input.motor = false; /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [ready]);
  useEffect(() => { session.canMove = ready; }, [ready]);
  return (
    <SailView onBack={() => go('l3')} enabled={ready} fenders={!prep.includes('fenders')} lines={!prep.includes('lines')}>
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
    </SailView>
  );
}
