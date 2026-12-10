import { create } from 'zustand';
import { angleToSheet, norm180, norm360, type BoatState } from '../../sim/physics';
import { idealBoom } from '../../sim/polar';
import { resetSession, session, type Mark, type Session } from '../../sim/session';

const R2D = 180 / Math.PI;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const PASS = 60;
export const LESSON_IDS = ['helm', 'trim', 'tack', 'jibe', 'upwind', 'mob'] as const;
export const ALL_IDS = [...LESSON_IDS, 'dock'] as const;
export type LessonId = (typeof ALL_IDS)[number];

// ───────────── instructor helpers (autopilot) ─────────────
export const steerTo = (s: Session, hdg: number) => { s.input.rudder = clamp(norm180(hdg - s.boat.heading) / 16, -1, 1); };
export const hdgErr = (s: Session, hdg: number) => Math.abs(norm180(hdg - s.boat.heading));
export function autoTrim(s: Session, k = 0.04) {
  const ideal = idealBoom(Math.abs(s.boat.twa));
  s.input.main += (angleToSheet(Math.min(88, ideal + 3)) - s.input.main) * k;
  s.input.jib += (angleToSheet(Math.min(88, ideal * 0.82 + 3)) - s.input.jib) * k;
}
export const easeTo = (s: Session, main: number, jib: number, k = 0.05) => { s.input.main += (main - s.input.main) * k; s.input.jib += (jib - s.input.jib) * k; };
export const dist = (b: BoatState, x: number, y: number) => Math.hypot(b.x - x, b.y - y);
export const bearing = (b: BoatState, x: number, y: number) => norm360(Math.atan2(x - b.x, y - b.y) * R2D);

/** steer toward a point, zig-zagging (tacking) when the direct course is inside the no-go zone */
export function sailToward(s: Session, x: number, y: number, st: Record<string, number>) {
  const b = s.boat, brg = bearing(b, x, y), wind = s.wind.dir;
  const rel = norm180(wind - brg);
  if (Math.abs(rel) > 54) { st.tack = 0; steerTo(s, brg); autoTrim(s); return; }
  if (!st.tack) { st.tack = Math.sign(norm180(wind - b.heading)) || 1; st.sx = b.x; st.sy = b.y; st.cool = 0; }
  // signed distance from the straight line start -> target
  const lx = x - st.sx, ly = y - st.sy, L = Math.hypot(lx, ly) || 1;
  const cross = ((b.x - st.sx) * ly - (b.y - st.sy) * lx) / L;
  st.cool = (st.cool ?? 0) + 1 / 60;
  if (Math.abs(cross) > 34 && st.cool > 8) { st.tack = -st.tack; st.cool = 0; }
  steerTo(s, norm360(wind - st.tack * 50)); autoTrim(s);
}

// ───────────── lesson store (UI) ─────────────
export interface LState {
  id: LessonId | null;
  phase: 'intro' | 'demo' | 'demoDone' | 'try' | 'result';
  step: number; goals: boolean[]; hint: string; score: number; passed: boolean; time: number; extra: Record<string, number | string>;
  target: { x: number; y: number } | null;
}
export const useLesson = create<LState>(() => ({ id: null, phase: 'intro', step: 0, goals: [], hint: '', score: 0, passed: false, time: 0, extra: {}, target: null }));
const set = (p: Partial<LState>) => useLesson.setState(p);

interface Upd { goals: boolean[]; hint?: string; done?: boolean; score?: number; target?: { x: number; y: number } | null; extra?: Record<string, number | string> }
type DemoStep = (s: Session, dt: number, t: number, st: Record<string, number>) => boolean;
export interface LessonDef {
  id: LessonId; noEasy?: boolean;
  setup: () => void;
  demo: DemoStep[];
  goals: number;
  init: () => Record<string, number>;
  update: (s: Session, dt: number, st: Record<string, number>) => Upd;
}

const WIND = { dir: 330, speed: 11 };
const base = (o: { x?: number; y?: number; heading: number; wind?: typeof WIND; main?: number; jib?: number }) => {
  resetSession({ x: o.x ?? 0, y: o.y ?? 150, heading: o.heading, wind: o.wind ?? WIND, canMove: true, easy: false, windShift: false });
  session.input.main = o.main ?? 0.35; session.input.jib = o.jib ?? 0.35;
  // settle the boat at cruising speed so lessons start with action
  session.boat.speed = 3.5;
};
const stars = (sc: number) => (sc >= 90 ? 3 : sc >= 75 ? 2 : sc >= PASS ? 1 : 0);
export { stars };

// ───────────── lessons ─────────────
const helm: LessonDef = {
  id: 'helm', goals: 3,
  setup: () => base({ heading: 90 }),
  demo: [
    (s, _d, t) => { steerTo(s, 90); autoTrim(s); return t > 4; },
    (s, _d, _t, st) => { steerTo(s, 130); autoTrim(s); return hdgErr(s, 130) < 4 && (st.k = (st.k ?? 0) + 1) > 30; },
    (s, _d, _t, st) => { steerTo(s, 60); autoTrim(s); return hdgErr(s, 60) < 4 && (st.k = (st.k ?? 0) + 1) > 30; },
    (s, _d, t) => { steerTo(s, 90); autoTrim(s); return t > 6; },
  ],
  init: () => ({ i: 0, hold: 0, t: 0 }),
  update(s, dt, st) {
    const T = [130, 60, 90];
    st.t += dt;
    const g = [st.i > 0, st.i > 1, st.i > 2];
    if (st.i < 3) {
      const e = norm180(T[st.i] - s.boat.heading);
      if (Math.abs(e) < 8) { st.hold += dt; if (st.hold > 3) { st.i++; st.hold = 0; } } else st.hold = 0;
      const g2 = [st.i > 0, st.i > 1, st.i > 2];
      const hint = Math.abs(e) < 8 ? 'hold' : e > 0 ? 'stbd' : 'port';
      return { goals: g2, hint, target: null };
    }
    const sc = Math.round(clamp(100 - Math.max(0, st.t - 55) * 1.2, 55, 100));
    return { goals: g, done: true, score: sc };
  },
};

const trim: LessonDef = {
  id: 'trim', goals: 2, noEasy: true,
  setup: () => { base({ heading: 60, main: 0.92, jib: 0.92 }); session.helmLock = 60; session.noEasy = true; },
  demo: [
    (s, _d, t) => { s.helmLock = 60; return t > 5; },
    (s, _d, t) => { autoTrim(s, 0.03); return t > 7; },
    (s, _d, t) => { autoTrim(s, 0.1); return t > 5; },
  ],
  init: () => ({ ok: 0, t: 0, flog: 1 }),
  update(s, dt, st) {
    st.t += dt;
    const b = s.boat;
    const stopped = !b.luffMain && !b.luffJib;
    if (stopped) st.flog = 0;
    const good = b.eff >= 0.9 && stopped;
    st.ok = good ? st.ok + dt : 0;
    const goals = [!st.flog, st.ok > 5];
    const hint = b.luffMain || b.luffJib ? 'luff' : b.eff < 0.9 ? (b.boom !== 0 && Math.abs(b.boom) < b.idealMain ? 'tight' : 'tune') : 'hold';
    if (st.ok > 5) return { goals, done: true, score: Math.round(clamp(100 - Math.max(0, st.t - 30) * 1.1, 55, 100)) };
    return { goals, hint };
  },
};

const tack: LessonDef = {
  id: 'tack', goals: 3,
  setup: () => base({ heading: 25, main: 0.12, jib: 0.1 }),
  demo: [
    (s, _d, t) => { steerTo(s, 25); autoTrim(s, 0.05); return t > 6; },
    (s, _d, t, st) => { steerTo(s, 275); autoTrim(s, 0.05); st.e = st.e ?? s.boat.tackEvent; return s.boat.tackEvent > st.e && hdgErr(s, 275) < 6 && t > 2; },
    (s, _d, t) => { steerTo(s, 275); autoTrim(s, 0.06); return t > 7; },
  ],
  init: () => ({ stage: 0, ev: -1, minSp: 99, sp0: 0, t: 0, ok: 0 }),
  update(s, dt, st) {
    st.t += dt;
    const b = s.boat;
    if (st.ev < 0) { st.ev = b.tackEvent; st.sp0 = Math.max(2.5, b.speed); }
    const ct = Math.abs(b.twa) >= 45 && Math.abs(b.twa) <= 70;
    if (st.stage === 0 && ct) st.ok += dt; else if (st.stage === 0) st.ok = 0;
    if (st.stage === 0 && st.ok > 1.5) st.stage = 1;
    if (st.stage === 1 && b.tackEvent > st.ev) st.stage = 2;
    if (st.stage >= 1) st.minSp = Math.min(st.minSp, b.speed);
    let rec = 0;
    if (st.stage === 2) { if (Math.abs(b.twa) > 44 && b.speed >= 3.2) { st.rec = (st.rec ?? 0) + dt; } else st.rec = 0; rec = st.rec; }
    const goals = [st.stage >= 1, st.stage >= 2, st.stage === 2 && rec > 2];
    let hint = st.stage === 0 ? (ct ? 'hold' : 'close') : st.stage === 1 ? (b.stalled ? 'irons' : 'turn') : (b.stalled ? 'irons' : 'trim');
    if (st.stage === 2 && rec > 2) {
      const ratio = clamp(st.minSp / st.sp0, 0, 1);
      return { goals, done: true, score: Math.round(40 + 60 * ratio - Math.max(0, st.t - 45) * 0.4) };
    }
    if (b.stalled && st.stage === 1 && b.speed < 0.3) hint = 'irons';
    return { goals, hint };
  },
};

const jibe: LessonDef = {
  id: 'jibe', goals: 3, noEasy: true,
  setup: () => { base({ heading: 140, main: 0.75, jib: 0.7 }); session.noEasy = true; },
  demo: [
    (s, _d, t) => { steerTo(s, 140); easeTo(s, 0.12, 0.1, 0.06); return t > 6; },
    (s, _d, t, st) => { steerTo(s, 200); easeTo(s, 0.12, 0.1, 0.06); st.e = st.e ?? s.boat.jibeEvent; return s.boat.jibeEvent > st.e && hdgErr(s, 200) < 6 && t > 3; },
    (s, _d, t) => { steerTo(s, 200); easeTo(s, 0.7, 0.65, 0.05); return t > 7; },
  ],
  init: () => ({ ev: -1, peak: 0, sheeted: 0, done: 0, t: 0 }),
  update(s, dt, st) {
    st.t += dt;
    const b = s.boat;
    if (st.ev < 0) st.ev = b.jibeEvent;
    if (s.input.main < 0.3) st.sheeted = 1;
    const jibed = b.jibeEvent > st.ev;
    if (jibed) { st.peak = Math.max(st.peak, b.slam, st.peak); st.done = 1; }
    const goals = [!!st.sheeted, !!st.done, st.done === 1 && st.peak < 0.4];
    const hint = !st.sheeted ? 'sheet' : !st.done ? 'turn' : st.peak >= 0.4 ? 'hard' : 'ok';
    if (st.done && b.slam <= 0.01 && Math.abs(b.twa) < 160) {
      return { goals, done: true, score: Math.round(clamp(100 * (1 - st.peak) - Math.max(0, st.t - 40) * 0.3, 40, 100)) };
    }
    return { goals, hint };
  },
};

const WM = { x: -33, y: 150 + 57 };           // windward mark: 65 m toward 330°
const LM = { x: 10, y: 150 - 17 };            // leeward mark: 20 m toward 150°
const upwind: LessonDef = {
  id: 'upwind', goals: 2,
  setup: () => { base({ heading: 90, main: 0.3, jib: 0.3 }); session.marks = [{ id: 'w', ...WM, kind: 'buoy', color: '#ff4b3c' }, { id: 'l', ...LM, kind: 'buoy', color: '#ffd166' }]; },
  demo: [
    (s, _d, t) => { steerTo(s, 18); autoTrim(s, 0.05); return t > 12; },
    (s, _d, t, st) => { st.e = st.e ?? s.boat.tackEvent; steerTo(s, 282); autoTrim(s, 0.05); return s.boat.tackEvent > st.e && hdgErr(s, 282) < 6 && t > 3; },
    (s, _d, t) => { steerTo(s, 282); autoTrim(s, 0.05); return t > 8; },
    (s, _d, t) => { steerTo(s, 215); autoTrim(s, 0.04); return t > 12; },
  ],
  init: () => ({ stage: 0, t: 0 }),
  update(s, dt, st) {
    st.t += dt;
    const b = s.boat;
    const tg = st.stage === 0 ? WM : LM;
    if (dist(b, tg.x, tg.y) < 12) st.stage++;
    const goals = [st.stage > 0, st.stage > 1];
    if (st.stage >= 2) return { goals, done: true, score: Math.round(clamp(100 - Math.max(0, st.t - 200) * 0.25, 60, 100)) };
    const brg = bearing(b, tg.x, tg.y);
    const hint = Math.abs(norm180(s.wind.dir - brg)) < 45 ? 'beat' : Math.abs(norm180(s.wind.dir - brg)) > 140 ? 'run' : 'reach';
    return { goals, hint, target: tg, extra: { d: Math.round(dist(b, tg.x, tg.y)) } };
  },
};

/** a person who fell overboard ~45 m behind the boat (noticed late) */
const astern = (b: BoatState): Mark => ({ id: 'p', x: b.x - Math.sin(b.heading * Math.PI / 180) * 45, y: b.y - Math.cos(b.heading * Math.PI / 180) * 45, kind: 'person' });
const mob: LessonDef = {
  id: 'mob', goals: 3,
  setup: () => base({ heading: 100, main: 0.55, jib: 0.5 }),
  demo: [
    (s, _d, t) => { steerTo(s, 100); autoTrim(s, 0.05); if (t > 3 && !s.marks.length) s.marks = [astern(s.boat)]; return t > 6; },
    (s, _d, _t, st) => { const p = s.marks[0]; sailToward(s, p.x, p.y, st); return dist(s.boat, p.x, p.y) < 18; },
    (s, _d, t, st) => { const p = s.marks[0]; if (t < 0.1) st.k = 0; steerTo(s, bearing(s.boat, p.x, p.y)); easeTo(s, 1, 1, 0.08); st.k = (st.k ?? 0) + 1; return (dist(s.boat, p.x, p.y) < 8 && s.boat.speed < 2) || t > 28; },
  ],
  init: () => ({ t: 0, dropped: 0, near: 0, slow: 0 }),
  update(s, dt, st) {
    st.t += dt;
    const b = s.boat;
    if (!st.dropped && st.t > 8) { st.dropped = 1; s.marks = [astern(b)]; }
    if (!st.dropped) return { goals: [false, false, false], hint: 'wait' };
    const p = s.marks[0];
    const d = dist(b, p.x, p.y);
    const goals = [d < 70 || st.near > 0, st.near > 0, false];
    if (d < 30) st.near = 1;
    goals[1] = !!st.near;
    const done = d < 6 && b.speed < 1.5;
    goals[2] = done;
    const elapsed = st.t - 8;
    if (done) return { goals, done: true, score: Math.round(clamp(100 - Math.max(0, elapsed - 70) * 0.35, 60, 100)) };
    const hint = d > 30 ? (Math.abs(norm180(s.wind.dir - bearing(b, p.x, p.y))) < 45 ? 'beat' : 'turn') : d < 18 && b.speed > 2 ? 'ease' : 'approach';
    return { goals, hint, target: { x: p.x, y: p.y }, extra: { d: Math.round(d) } };
  },
};

// ───────────── docking ─────────────
export const BERTH = { x: 0, y: -1.45 };
const dock: LessonDef = {
  id: 'dock', goals: 3,
  setup: () => {
    resetSession({ x: -85, y: 28, heading: 95, wind: { dir: 330, speed: 8 }, canMove: true, easy: false, windShift: false });
    session.input.motor = true; session.input.main = 0.4; session.input.jib = 0.4; session.boat.speed = 2.5;
    session.marks = [{ id: 'b', ...BERTH, kind: 'berth' }];
    session.collide = (b) => {
      if (Math.abs(b.x) < 11.5 && b.y < BERTH.y - 0.05) {
        const imp = Math.abs(b.speed);
        if (imp > 0.6) (session as unknown as { impact: number }).impact = Math.max((session as unknown as { impact?: number }).impact ?? 0, imp);
        b.y = BERTH.y - 0.05; b.speed *= 0.25;
      }
    };
    (session as unknown as { impact: number }).impact = 0;
  },
  demo: [
    (s) => { s.input.throttle = 0.45; steerTo(s, bearing(s.boat, -30, 3)); autoTrim(s, 0.03); return dist(s.boat, -30, 3) < 10; },
    (s, _d, t) => {
      const b = s.boat;
      steerTo(s, 90 + clamp((b.y - BERTH.y) * 9, -30, 30));
      const want = clamp(-b.x / 7, 0.3, 2.2);
      s.input.throttle = clamp((want - b.speed) * 0.5, -0.6, 0.5);
      if (b.x > -1.5) { s.input.throttle = clamp(-b.speed * 0.9, -0.6, 0.2); }
      return (Math.abs(b.x) < 2.5 && Math.abs(b.speed) < 0.35) || t > 70;
    },
    (s, _d, t) => { steerTo(s, 90); s.input.throttle = 0; return t > 3; },
  ],
  init: () => ({ t: 0, hold: 0 }),
  update(s, dt, st) {
    st.t += dt;
    const b = s.boat;
    const d = Math.hypot(b.x - BERTH.x, b.y - BERTH.y);
    const align = Math.min(Math.abs(norm180(b.heading - 90)), Math.abs(norm180(b.heading - 270)));
    const close = d < 4;
    const ok = close && align < 20 && Math.abs(b.speed) < 0.8;
    st.hold = ok ? st.hold + dt : 0;
    const goals = [d < 25, close && align < 20, st.hold > 2.5];
    const hint = !goals[0] ? 'approach' : !close ? 'slow' : align >= 20 ? 'align' : Math.abs(b.speed) >= 0.8 ? 'brake' : 'hold';
    const imp = (session as unknown as { impact?: number }).impact ?? 0;
    if (st.hold > 2.5) {
      const sc = 100 - imp * 22 - d * 4 - align * 0.6 - Math.max(0, st.t - 240) * 0.1;
      return { goals, done: true, score: Math.round(clamp(sc, 20, 100)), extra: { impact: Math.round(imp * 10) / 10 } as Record<string, number> };
    }
    return { goals, hint, target: BERTH, extra: { d: Math.round(d) } as Record<string, number> };
  },
};

export const LESSONS: Record<LessonId, LessonDef> = { helm, trim, tack, jibe, upwind, mob, dock };

// ───────────── runner ─────────────
let cur: { def: LessonDef; si: number; t: number; st: Record<string, number> } | null = null;
let lastPub = '';

export function openLesson(id: LessonId) {
  const def = LESSONS[id];
  def.setup();
  session.frozen = true;
  cur = { def, si: 0, t: 0, st: {} };
  set({ id, phase: 'intro', step: 0, goals: new Array(def.goals).fill(false), hint: '', score: 0, passed: false, time: 0, extra: {}, target: null });
}
export function closeLesson() { session.autopilot = null; session.monitor = null; session.frozen = false; cur = null; set({ id: null }); }

export function startDemo() {
  if (!cur) return;
  const { def } = cur;
  def.setup(); cur.si = 0; cur.t = 0; cur.st = {};
  session.frozen = false; session.monitor = null;
  set({ phase: 'demo', step: 0, hint: '', goals: new Array(def.goals).fill(false), target: null });
  session.autopilot = (s, dt) => {
    if (!cur) return;
    const c = cur; c.t += dt;
    const fn = c.def.demo[c.si];
    if (fn(s, dt, c.t, c.st)) {
      c.si++; c.t = 0; c.st = {};
      if (c.si >= c.def.demo.length) { s.autopilot = null; s.helmLock = null; set({ phase: 'demoDone' }); s.frozen = true; return; }
      set({ step: c.si });
    }
  };
}
export function startTry() {
  if (!cur) return;
  const { def } = cur;
  def.setup(); session.frozen = false; session.autopilot = null;
  const st = def.init();
  lastPub = '';
  set({ phase: 'try', goals: new Array(def.goals).fill(false), hint: '', time: 0, target: null });
  let time = 0;
  session.monitor = (s, dt) => {
    time += dt;
    const u = def.update(s, dt, st);
    const key = JSON.stringify([u.goals, u.hint, Math.floor(time), u.extra, u.target ? 1 : 0]);
    if (key !== lastPub) { lastPub = key; set({ goals: u.goals, hint: u.hint ?? '', time: Math.floor(time), target: u.target ?? null, extra: u.extra ?? {} }); }
    if (u.done) {
      s.monitor = null;
      const sc = Math.max(0, Math.min(100, u.score ?? 0));
      set({ phase: 'result', goals: u.goals, score: sc, passed: sc >= PASS, extra: u.extra ?? {}, time: Math.floor(time) });
    }
  };
}
