import { session } from '../../sim/session';

// Level 4 geography. Routes are JSON (lat/lon). The simulation runs in a compressed world: 1 sim metre = `scale` real metres,
// so a 4 nm leg takes a few minutes. Distances shown to the student are always REAL nautical miles.
export type LL = [number, number]; // lat, lon
export interface Anchorage { id: string; lat: number; lon: number; bottom: 'sand' | 'posidonia' | 'rock'; depth: number; shelter: boolean }
export interface RouteDef {
  id: string; schematic?: boolean; scale: number;
  start: { lat: number; lon: number; heading: number };
  finish: { lat: number; lon: number; radiusM: number };
  wind: { dir: number; speed: number };
  land: LL[][]; shoals: LL[][];
  anchorages: Anchorage[];
}
export type XY = [number, number];
export const NM = 1852;

export interface Geo {
  def: RouteDef;
  land: XY[][]; shoals: XY[][];
  finish: XY; finishR: number;
  anchors: (Anchorage & { x: number; y: number })[];
  toXY: (lat: number, lon: number) => XY;
  directNm: number; bearing: number;
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
}

export function buildGeo(def: RouteDef): Geo {
  const lat0 = def.start.lat, lon0 = def.start.lon;
  const kx = 111320 * Math.cos((lat0 * Math.PI) / 180), ky = 110574;
  const toXY = (lat: number, lon: number): XY => [((lon - lon0) * kx) / def.scale, ((lat - lat0) * ky) / def.scale];
  const conv = (p: LL[]): XY[] => p.map(([a, o]) => toXY(a, o));
  const finish = toXY(def.finish.lat, def.finish.lon);
  const dx = finish[0] * def.scale, dy = finish[1] * def.scale;
  // chart window: start, finish, shoals and anchorages plus a margin; land simply runs off the edge of the chart
  const all = [...def.shoals.flat(), ...def.anchorages.map((a): LL => [a.lat, a.lon])].map(([a, o]) => toXY(a, o));
  all.push([0, 0], finish);
  let xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  const mg = 0.42 * Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  xs = [Math.min(...xs) - mg, Math.max(...xs) + mg]; ys = [Math.min(...ys) - mg, Math.max(...ys) + mg];
  return {
    def, land: def.land.map(conv), shoals: def.shoals.map(conv), finish, finishR: Math.max(30, def.finish.radiusM / def.scale),
    anchors: def.anchorages.map((a) => { const [x, y] = toXY(a.lat, a.lon); return { ...a, x, y }; }), toXY,
    directNm: Math.hypot(dx, dy) / NM, bearing: (((Math.atan2(dx, dy) * 180) / Math.PI) + 360) % 360,
    bounds: { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) },
  };
}

export function inPoly(x: number, y: number, poly: XY[]): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
export const onLand = (g: Geo, x: number, y: number) => g.land.some((p) => inPoly(x, y, p));
export const onShoal = (g: Geo, x: number, y: number) => g.shoals.some((p) => inPoly(x, y, p));

/** Voyage tracker: samples the zig-zag track, detects tacks and measures sailed vs direct distance. */
export interface Track {
  pts: XY[]; tacks: XY[]; sailedM: number; lastTack: number; last: XY | null; startAt: number;
}
export const newTrack = (): Track => ({ pts: [], tacks: [], sailedM: 0, lastTack: 0, last: null, startAt: 0 });
export function trackStep(tr: Track, g: Geo) {
  const b = session.boat;
  if (!tr.last) { tr.last = [b.x, b.y]; tr.pts.push([b.x, b.y]); tr.lastTack = b.tackEvent; return; }
  const d = Math.hypot(b.x - tr.last[0], b.y - tr.last[1]);
  tr.sailedM += d * g.def.scale; tr.last = [b.x, b.y];
  const lp = tr.pts[tr.pts.length - 1];
  if (Math.hypot(b.x - lp[0], b.y - lp[1]) > 3) tr.pts.push([b.x, b.y]);
  if (b.tackEvent !== tr.lastTack) { tr.lastTack = b.tackEvent; tr.tacks.push([b.x, b.y]); }
}
/** efficiency %, direct distance / distance actually sailed (a perfect straight run = 100 %) */
export const efficiency = (tr: Track, g: Geo) => (tr.sailedM > 1 ? Math.min(100, Math.round(((g.directNm * NM) / tr.sailedM) * 100)) : 100);
export const sailedNm = (tr: Track) => tr.sailedM / NM;
