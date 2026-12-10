import { NO_GO, idealBoom, polarSpeed } from './polar';

// Coordinates: x = east, y = north (metres). Headings/directions are compass degrees (0 = N, clockwise).
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const KT = 0.514444; // m/s per knot
export const norm180 = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;
export const norm360 = (a: number) => ((a % 360) + 360) % 360;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export interface Wind { dir: number; speed: number } // dir = direction the wind blows FROM (deg), speed in knots
export interface Input {
  rudder: number;   // -1 (port) .. 1 (starboard)
  main: number;     // 0 = sheeted in .. 1 = fully eased
  jib: number;      // 0 = sheeted in .. 1 = fully eased
  throttle: number; // -1..1 (engine, only if motor on)
  motor: boolean;
}
export interface BoatState {
  x: number; y: number;
  heading: number;      // deg
  speed: number;        // through the water, knots (can be negative under engine)
  heel: number;         // deg, + = heeled to starboard
  rudder: number;       // actual rudder angle -1..1
  boom: number;         // boom angle from centreline, deg, + = to starboard
  jibAngle: number;     // same for the jib clew
  luffMain: boolean;
  luffJib: boolean;
  // derived (read-only for HUD)
  twd: number; tws: number; twa: number;  // true wind: direction from, speed (kt), angle relative to bow (+ = from starboard)
  awa: number; aws: number;               // apparent wind angle & speed (kt)
  eff: number;                            // 0..1 trim efficiency
  idealMain: number;
  stalled: boolean;                       // in the no-go zone
  jibeEvent: number;                      // counter, increments on every jibe
  tackEvent: number;                      // counter, increments on every tack
  slam: number;                           // 0..1, accidental-jibe strength (decays)
  time: number;
  yaw: number;                            // turn rate deg/s (momentum)
}

export function newBoat(x = 0, y = 0, heading = 0): BoatState {
  return { x, y, heading, speed: 0, heel: 0, rudder: 0, boom: 0, jibAngle: 0, luffMain: false, luffJib: false,
    twd: 0, tws: 0, twa: 0, awa: 0, aws: 0, eff: 0, idealMain: 0, stalled: false, jibeEvent: 0, tackEvent: 0, slam: 0, time: 0, yaw: 0 };
}
export const newInput = (): Input => ({ rudder: 0, main: 0.5, jib: 0.5, throttle: 0, motor: false });

/** sheet setting (0..1) -> max boom angle (deg) */
export const sheetToAngle = (s: number) => 4 + s * 84;
export const angleToSheet = (a: number) => clamp((a - 4) / 84, 0, 1);

function sail(angle: number, ideal: number) {
  const diff = angle - ideal;                // + = eased too far, - = too tight
  const luff = diff > 16;
  const f = diff > 0 ? diff / 55 : -diff / 38;
  return { luff, eff: luff ? Math.max(0.12, 1 - f * 1.2) : clamp(1 - Math.pow(f, 1.15) * 0.75, 0.2, 1) };
}

/** Advance the boat by dt seconds. Mutates b. */
export function step(b: BoatState, inp: Input, w: Wind, dt: number, canMove = true): void {
  b.time += dt;
  const h = b.heading * D2R;
  // ── wind ──
  const tws = w.speed * KT;
  const wx = -Math.sin(w.dir * D2R) * tws, wy = -Math.cos(w.dir * D2R) * tws;     // true wind vector (blowing toward)
  const vx = Math.sin(h) * b.speed * KT, vy = Math.cos(h) * b.speed * KT;
  const ax = wx - vx, ay = wy - vy;                                                // apparent wind vector (toward)
  const aws = Math.hypot(ax, ay) / KT;
  const awd = norm360(Math.atan2(-ax, -ay) * R2D);                                 // apparent direction it comes FROM
  b.awa = norm180(awd - b.heading);
  b.aws = aws;
  b.twd = w.dir; b.tws = w.speed;
  b.twa = norm180(w.dir - b.heading);
  const atwa = Math.abs(b.twa);
  b.stalled = atwa < NO_GO && !inp.motor;

  // ── sail trim ──
  const idealM = idealBoom(atwa);
  b.idealMain = idealM;
  const mainLim = sheetToAngle(inp.main), jibLim = sheetToAngle(inp.jib);
  const sm = sail(mainLim, idealM), sj = sail(jibLim, idealM * 0.82);
  b.luffMain = sm.luff || b.stalled; b.luffJib = sj.luff || b.stalled;
  b.eff = canMove ? 0.6 * sm.eff + 0.4 * sj.eff : 0;

  // ── boom swing (tack / jibe) ──
  const side = Math.sign(b.awa) || 1;      // wind from starboard (+) -> sails on the port (leeward) side
  const wantMain = -side * (b.luffMain && !b.stalled ? mainLim * 0.95 : mainLim);
  const wantJib = -side * jibLim * 0.9;
  const crossing = Math.sign(wantMain) !== (Math.sign(b.boom) || Math.sign(wantMain));
  const jibing = crossing && atwa > 100;
  const swingRate = jibing ? 140 + 160 * clamp((mainLim - 25) / 60, 0, 1) : 70;
  // tack / jibe events: the wind changes side of the bow / stern
  const st = b as unknown as { _pt?: number };
  const cur = Math.sign(b.twa) || 1;
  if (st._pt !== undefined && st._pt !== cur) {
    if (atwa > 100) { b.jibeEvent++; b.slam = Math.max(b.slam, clamp((mainLim - 25) / 60, 0, 1)); }
    else if (atwa < 80) b.tackEvent++;
  }
  st._pt = cur;
  const dm = wantMain - b.boom;
  b.boom += clamp(dm, -swingRate * dt, swingRate * dt);
  const dj = wantJib - b.jibAngle;
  b.jibAngle += clamp(dj, -110 * dt, 110 * dt);
  // ── speed ──
  const wsRel = clamp(w.speed / 12, 0.15, 1.6);                         // wind strength factor (12 kt = 1)
  let target = 0;
  if (canMove) {
    const polar = polarSpeed(atwa) * 7.2 * Math.pow(wsRel, 0.75);     // ~7.2 kt hull speed-ish at 12 kt on best angle
    target = b.stalled ? 0 : polar * b.eff * (1 - Math.min(0.35, Math.abs(b.heel) / 90));
    if (inp.motor) target = inp.throttle >= 0 ? inp.throttle * 5.5 : inp.throttle * 2.5;   // under engine the sails don't drive the boat
  }
  const tau = target > b.speed ? 5.5 : b.stalled ? 9 : 3.2;   // momentum carries the boat through the no-go zone
  b.speed += (target - b.speed) * (1 - Math.exp(-dt / tau));
  if (b.stalled && !inp.motor) b.speed *= Math.exp(-dt * 0.04);
  b.slam = Math.max(0, b.slam - dt * 1.4);
  if (b.slam > 0.6) b.speed *= Math.exp(-dt * 1.0);

  // ── heel ──
  const power = aws * aws * Math.sin(Math.min(Math.abs(b.awa), 120) * D2R) * (b.stalled ? 0.1 : 1) * (0.5 + 0.5 * b.eff);
  const mainOverSheet = clamp((idealM + 6 - mainLim) / 40, 0, 1) * 0.4 + 1;
  let heelT = -side * clamp(power * 0.14 * mainOverSheet * (canMove ? 1 : 0), 0, 32);
  heelT += (b.slam > 0 ? -side * b.slam * 10 : 0);
  b.heel += (heelT - b.heel) * (1 - Math.exp(-dt / 1.4));

  // ── rudder & turning ──
  const rr = 1.8;                                                        // rudder rate (units/s)
  b.rudder += clamp(inp.rudder - b.rudder, -rr * dt, rr * dt);
  const flow = Math.max(Math.abs(b.speed), inp.motor ? Math.abs(inp.throttle) * 2.6 : 0, b.stalled ? 1.6 : 0);
  let turn = b.rudder * 32 * (flow / (flow + 1.8)) * (canMove ? 1 : 0);   // deg/s
  turn += side * clamp(Math.abs(b.heel) / 30, 0, 1) * 0.45 * Math.min(1, Math.abs(b.speed) / 5); // weather helm: a heeled boat rounds up
  b.yaw += (turn - b.yaw) * (1 - Math.exp(-dt / 0.7));
  b.heading = norm360(b.heading + b.yaw * dt);

  // ── position (with a little leeway) ──
  const lee = clamp(Math.abs(b.heel) * 0.1, 0, 3.2) * (b.speed > 0.5 ? 1 : 0);
  const dir = (b.heading + (b.twa >= 0 ? -lee : lee)) * D2R;
  b.x += Math.sin(dir) * b.speed * KT * dt;
  b.y += Math.cos(dir) * b.speed * KT * dt;
}

export function trimAdvice(b: BoatState): 'ok' | 'easeMain' | 'sheetInMain' | 'nogo' {
  if (b.stalled) return 'nogo';
  return b.luffMain ? 'sheetInMain' : 'ok';
}
