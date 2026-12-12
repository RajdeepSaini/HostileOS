export const TAU = Math.PI * 2;

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const rand = (min: number, max: number) => min + Math.random() * (max - min);

export function shuffle<T>(items: readonly T[]): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export type Easing = (t: number) => number;

export const ease = {
  linear: (t: number) => t,
  inQuad: (t: number) => t * t,
  outQuad: (t: number) => 1 - (1 - t) * (1 - t),
  inOutQuad: (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  inOutSine: (t: number) => -(Math.cos(Math.PI * t) - 1) / 2,
  smoothstep: (t: number) => t * t * (3 - 2 * t),
} satisfies Record<string, Easing>;

/**
 * The signature Windows boot-spinner rhythm.
 *
 * Maps a linear phase `u` (in revolutions) to an angle in radians
 * (0 = 12 o'clock, increasing clockwise). Its derivative is
 *
 *   dθ/du = 2π · (1 − β·cos 2πu)
 *
 * so a dot crawls across the top arc, accelerates as it drops down through
 * the bottom, then decelerates again as it climbs back up. With a constant
 * time-lag between dots this also produces the classic "bunch up at the top,
 * stretch out at the bottom" breathing of the real thing.
 */
export const orbit = (u: number, beta: number) => TAU * u - beta * Math.sin(TAU * u);
