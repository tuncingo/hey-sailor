// Simplified polar for a ~33 ft cruising sloop. Reused by the Level 3 physics engine (stage 3).
export const NO_GO = 42; // degrees either side of the wind

const POLAR: [number, number][] = [
  [0, 0], [NO_GO, 0], [48, 0.55], [60, 0.72], [75, 0.85], [90, 0.92], [110, 1], [130, 0.97], [150, 0.85], [165, 0.72], [180, 0.66],
];

/** Relative boat speed 0..1 for a true wind angle (degrees, 0 = head to wind). */
export function polarSpeed(twa: number): number {
  const a = Math.min(180, Math.abs(twa));
  for (let i = 1; i < POLAR.length; i++) {
    const [a1, s1] = POLAR[i];
    const [a0, s0] = POLAR[i - 1];
    if (a <= a1) return a1 === a0 ? s1 : s0 + ((s1 - s0) * (a - a0)) / (a1 - a0);
  }
  return POLAR[POLAR.length - 1][1];
}

export type PointOfSail = 'nogo' | 'closehauled' | 'closereach' | 'beam' | 'broad' | 'run';
export function pointOfSail(twa: number): PointOfSail {
  const a = Math.abs(twa);
  if (a < NO_GO) return 'nogo';
  if (a < 55) return 'closehauled';
  if (a < 80) return 'closereach';
  if (a < 110) return 'beam';
  if (a < 160) return 'broad';
  return 'run';
}

/** Ideal boom angle from the centerline for the given wind angle (degrees). */
export function idealBoom(twa: number): number {
  return Math.max(4, Math.min(88, (Math.abs(twa) - 35) * 0.62));
}
