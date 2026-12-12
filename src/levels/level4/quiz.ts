import type { Geo } from './geo';

export interface Q { id: number; params: Record<string, string | number>; opts: { k: string; v?: number | string; ok: boolean }[] }

/** "Harita Okuma" mini test: 2 questions are computed from the chart of the route just sailed, 3 are about chart symbols and tacking. */
export function buildQuiz(g: Geo): Q[] {
  const brg = Math.round(g.bearing / 5) * 5;
  const nm = Math.round(g.directNm * 10) / 10;
  const dbl = Math.round(nm * 2 * 10) / 10, half = Math.round((nm / 2) * 10) / 10;
  return [
    { id: 0, params: {}, opts: [{ k: 'v', v: brg, ok: true }, { k: 'v', v: (brg + 90) % 360, ok: false }, { k: 'v', v: (brg + 180) % 360, ok: false }] },
    { id: 1, params: {}, opts: [{ k: 'v', v: nm, ok: true }, { k: 'v', v: dbl, ok: false }, { k: 'v', v: half, ok: false }] },
    { id: 2, params: {}, opts: [{ k: '0', ok: true }, { k: '1', ok: false }, { k: '2', ok: false }] },
    { id: 3, params: {}, opts: [{ k: '0', ok: true }, { k: '1', ok: false }, { k: '2', ok: false }] },
    { id: 4, params: {}, opts: [{ k: '0', ok: true }, { k: '1', ok: false }, { k: '2', ok: false }] },
  ];
}
