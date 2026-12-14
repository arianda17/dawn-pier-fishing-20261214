// game/src/math.js — tiny math helpers: seeded RNG, lerp, clamp, easing, distance.
// No external deps; everything here is procedural and deterministic when seeded.
export function mulberry32(seed) {
  return () => {
    let t = (seed += 0x6D2B79F5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
export const randRange = (rng, lo, hi) => lo + rng() * (hi - lo);
export const randPick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
