import { create } from 'zustand';
import { NO_GO, idealBoom, pointOfSail, type PointOfSail } from './polar';
import { angleToSheet, newBoat, newInput, norm180, step, type BoatState, type Input, type Wind } from './physics';

/** Mutable simulation session (lives outside React for speed). */
export interface Session {
  boat: BoatState;
  input: Input;
  wind: Wind;
  canMove: boolean;
  easy: boolean;           // auto trim + no-go protection
  frozen: boolean;         // pause
  autopilot: null | ((s: Session, dt: number) => void);   // instructor demo
  monitor: null | ((s: Session, dt: number) => void);     // student task evaluation
  helmLock: number | null;                                // hold this heading automatically
  noEasy: boolean;                                        // lesson forbids Easy Mode assists
  marks: Mark[];
  collide: null | ((b: BoatState) => void);
  windShift: boolean;
}
export interface Mark { id: string; x: number; y: number; kind: 'buoy' | 'person' | 'berth'; color?: string }
export const session: Session = {
  boat: newBoat(), input: newInput(), wind: { dir: 330, speed: 11 }, canMove: false, easy: false, frozen: false, autopilot: null, monitor: null, helmLock: null, noEasy: false, marks: [], collide: null, windShift: true,
};

export function resetSession(o: { x?: number; y?: number; heading?: number; wind?: Wind; canMove?: boolean; easy?: boolean; windShift?: boolean } = {}) {
  session.boat = newBoat(o.x ?? 0, o.y ?? 0, o.heading ?? 90);
  session.input = newInput();
  session.input.main = 0.35; session.input.jib = 0.35;
  session.wind = o.wind ?? { dir: 330, speed: 11 };
  session.canMove = o.canMove ?? true;
  session.easy = o.easy ?? false;
  session.windShift = o.windShift ?? true;
  session.frozen = false;
  session.autopilot = null; session.monitor = null; session.helmLock = null; session.noEasy = false; session.marks = []; session.collide = null;
  session.boat.jibAngle = 0; session.boat.boom = 0;
  step(session.boat, session.input, session.wind, 0.0001, false);
  session.boat.boom = -Math.sign(session.boat.awa || 1) * 15;
}

const FIXED = 1 / 60;
let acc = 0;
/** Advance the simulation by a frame time. Returns number of physics substeps run. */
export function tick(dt: number): number {
  if (session.frozen) return 0;
  acc += Math.min(dt, 0.1);
  let n = 0;
  const s = session;
  while (acc >= FIXED && n < 6) {
    acc -= FIXED; n++;
    if (s.helmLock !== null) s.input.rudder = Math.max(-1, Math.min(1, norm180(s.helmLock - s.boat.heading) / 18));
    if (s.autopilot) s.autopilot(s, FIXED);
    // gentle wind oscillation keeps the sea "alive" and trims honest
    if (s.windShift) s.wind = { ...s.wind, dir: s.wind.dir, speed: s.wind.speed };
    if (s.easy && !s.noEasy) {
      const b = s.boat;
      const ideal = idealBoom(Math.abs(b.twa));
      const want = angleToSheet(Math.min(88, ideal + 3));
      s.input.main += (want - s.input.main) * 0.05;
      s.input.jib += (angleToSheet(Math.min(88, ideal * 0.82 + 3)) - s.input.jib) * 0.05;
      const headsUp = Math.sign(s.input.rudder) === Math.sign(b.twa);
      if (Math.abs(b.twa) < NO_GO + 6 && headsUp && !s.input.motor) s.input.rudder *= 0.2;
    }
    step(s.boat, s.input, s.wind, FIXED, s.canMove);
    if (s.collide) s.collide(s.boat);
    if (s.monitor) s.monitor(s, FIXED);
  }
  return n;
}

export interface Hud {
  twd: number; tws: number; twa: number; awa: number; aws: number; speed: number; heading: number; heel: number;
  eff: number; pos: PointOfSail; tip: 'ok' | 'nogo' | 'luff' | 'over' | 'none'; main: number; jib: number; idealMain: number;
}
export const useHud = create<Hud>(() => ({
  twd: 0, tws: 0, twa: 0, awa: 0, aws: 0, speed: 0, heading: 0, heel: 0, eff: 0, pos: 'run', tip: 'none', main: 0, jib: 0, idealMain: 0,
}));
let lastHud = 0;
export function publishHud(now: number) {
  if (now - lastHud < 110) return;
  lastHud = now;
  const b = session.boat;
  let tip: Hud['tip'] = 'none';
  if (session.canMove) {
    if (b.stalled && !session.input.motor) tip = 'nogo';
    else if (b.luffMain || b.luffJib) tip = 'luff';
    else if (b.eff < 0.72) tip = 'over';
    else tip = 'ok';
  }
  useHud.setState({
    twd: b.twd, tws: b.tws, twa: b.twa, awa: b.awa, aws: b.aws, speed: b.speed, heading: b.heading, heel: b.heel, eff: b.eff,
    pos: pointOfSail(b.twa), tip, main: Math.abs(b.boom), jib: Math.abs(b.jibAngle), idealMain: b.idealMain,
  });
}
export const wrapDeg = norm180;
