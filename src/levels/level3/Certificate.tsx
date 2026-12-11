import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import TopBar from '../../components/TopBar';
import { useStore } from '../../store';
import { LESSON_IDS } from './lessons';

export default function Certificate() {
  const { t, i18n } = useTranslation();
  const { name, academy, certDate } = useStore();
  const ref = useRef<SVGSVGElement>(null);
  const avg = Math.round([...LESSON_IDS, 'dock' as const].reduce((a, id) => a + (academy[id] ?? 0), 0) / (LESSON_IDS.length + 1));
  const date = certDate ? new Date(certDate).toLocaleDateString(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const save = () => {
    const svg = ref.current; if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = 1600; c.height = 1130;
      const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((b) => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'hey-sailor-level3-certificate.png'; a.click(); }, 'image/png');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
  };
  return (
    <div className="app cert">
      <TopBar title={t('l3.cert.title')} back="l3/academy" />
      <div className="card" style={{ padding: 8 }}>
        <svg ref={ref} viewBox="0 0 800 565" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: 'auto', display: 'block' }} fontFamily="Nunito, system-ui, sans-serif">
          <rect width="800" height="565" fill="#f5faff" />
          <rect x="14" y="14" width="772" height="537" rx="18" fill="none" stroke="#0b2545" strokeWidth="4" />
          <rect x="28" y="28" width="744" height="509" rx="12" fill="none" stroke="#ff6b5b" strokeWidth="2" />
          <path d="M28 470 Q 130 440 230 470 T 430 470 T 630 470 T 772 470 L772 537 L28 537 Z" fill="#dff0fb" />
          <path d="M28 495 Q 130 465 230 495 T 430 495 T 630 495 T 772 495 L772 537 L28 537 Z" fill="#bfe0f5" />
          <g transform="translate(400 100)" fill="#0b2545"><path d="M0 -42 L0 20 M-26 12 L0 -42 L28 12 Z M-34 20 Q0 40 34 20 Z" stroke="#0b2545" strokeWidth="3" fill="#ff6b5b" strokeLinejoin="round" /></g>
          <text x="400" y="168" textAnchor="middle" fontSize="20" fontWeight="800" fill="#ff6b5b" letterSpacing="4">HEY SAILOR</text>
          <text x="400" y="218" textAnchor="middle" fontSize="38" fontWeight="900" fill="#0b2545">{t('l3.cert.title')}</text>
          <text x="400" y="262" textAnchor="middle" fontSize="16" fill="#41607f">{t('l3.cert.givenTo')}</text>
          <text x="400" y="318" textAnchor="middle" fontSize="44" fontWeight="900" fill="#0b2545">{name}</text>
          <line x1="230" y1="334" x2="570" y2="334" stroke="#ff6b5b" strokeWidth="2" />
          <text x="400" y="372" textAnchor="middle" fontSize="17" fill="#0b2545">{t('l3.cert.text')}</text>
          <text x="400" y="400" textAnchor="middle" fontSize="15" fill="#41607f">{t('l3.cert.score', { n: avg })}</text>
          <text x="400" y="440" textAnchor="middle" fontSize="15" fontWeight="800" fill="#0b2545">{date}</text>
        </svg>
      </div>
      <div className="stack">
        <button className="btn block" onClick={save}>{t('l3.cert.save')}</button>
        <button className="btn secondary block" onClick={() => window.print()}>{t('l3.cert.print')}</button>
      </div>
    </div>
  );
}
