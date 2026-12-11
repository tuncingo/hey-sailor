import type React from 'react';
import { useState } from 'react';
import { useStore } from '../store';
import { go } from '../router';
import { useTest } from '../testMode';
import data from '../content/level1.json';

import { PREP } from '../levels/level3/prep';
const KNOTS = ['bowline', 'clovehitch', 'reefknot', 'figure8', 'cleathitch', 'sheetbend', 'doublebowline'];

export default function TestPanel() {
  const on = useTest((s) => s.on);
  const [open, setOpen] = useState(false);
  const { update, reset } = useStore();
  const [msg, setMsg] = useState('');
  void msg;
  if (!on) return null;
  const run = (label: string, f: () => void) => { f(); setMsg('✓ ' + label); setOpen(false); };
  const pill: React.CSSProperties = { position: 'fixed', right: 8, bottom: 8, zIndex: 100, background: '#d64545', color: '#fff', border: 0, borderRadius: 8, padding: '4px 9px', fontWeight: 900, fontSize: 12, letterSpacing: '.08em', opacity: .9 };
  return (
    <>
      <button style={pill} onClick={() => setOpen(!open)} aria-label="Test panel">TEST</button>
      {open && (
        <div className="card" style={{ position: 'fixed', right: 8, bottom: 42, zIndex: 100, width: 260, margin: 0, border: '2px solid #d64545' }}>
          <b>TEST</b>
          <div className="stack" style={{ marginTop: 10 }}>
            <button className="btn small block" onClick={() => run('Dersler tamam', () => update({ lessons: Object.fromEntries(data.lessons.map((l) => [l.id, 100])) }))}>Tüm dersleri tamamla</button>
            <button className="btn small block" onClick={() => run('Final geçildi', () => update({ lessons: Object.fromEntries(data.lessons.map((l) => [l.id, 100])), examPassed: true, examBest: 100 }))}>Final sınavını geçmiş say</button>
            <button className="btn small block" onClick={() => run('Tüm seviyeler açık', () => update({ lessons: Object.fromEntries(data.lessons.map((l) => [l.id, 100])), examPassed: true, examBest: 100, knots: KNOTS, academy: Object.fromEntries(['helm', 'trim', 'tack', 'jibe', 'upwind', 'mob', 'dock'].map((k) => [k, 100])), certDate: new Date().toISOString().slice(0, 10), certL3: true }))}>Tüm seviyeleri aç</button>
            <button className="btn small block" onClick={() => { setOpen(false); go('l2/review'); }}>Bağ inceleme sayfası</button>
            <button className="btn small block" onClick={() => run('Neta tamam', () => update({ prep: [...PREP] }))}>Tekneyi neta et (görevi geç)</button>
            <button className="btn small secondary block" onClick={() => { if (window.confirm('İlerleme sıfırlansın mı?')) run('Sıfırlandı', () => { reset(); window.location.hash = '#/'; }); }}>İlerlemeyi sıfırla</button>
            <button className="btn small secondary block" onClick={() => { try { localStorage.removeItem('heysailor.test'); } catch { /* ignore */ } window.location.reload(); }}>Test modunu kapat</button>
          </div>
          
        </div>
      )}
    </>
  );
}
