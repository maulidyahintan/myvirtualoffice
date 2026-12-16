// A bee buzzing around a spot (a flower, a hive): a lazy figure-eight loop with a little jitter, wings beating
// fast, and the body turned the way it flies. Pure functions of the frame, unit-tested.

export interface BeePose {
  x: number;
  y: number;
  /** Which way the bee faces: 1 = right, -1 = left. */
  facing: 1 | -1;
  /** Wing opening 0..1 (fast beat). */
  wing: number;
}

/** One figure-eight around the spot takes about this many frames (plus a per-bee variation). */
const LOOP_FRAMES = 150;
const LOOP_VARIATION_FRAMES = 60;
/** A wing beat takes this many frames: fast, but slower than a flicker. */
const WING_BEAT_FRAMES = 3;
const JITTER_PX = 4;

/** Deterministic pseudo-random 0..1, so every render of a frame looks the same. */
const seeded = (seed: number) => {
  const s = Math.sin(seed * 91.7 + 47.3) * 43758.5453;
  return s - Math.floor(s);
};

/** Where bee `seed` is at `frame`, looping within `radiusX`×`radiusY` around (`centerX`, `centerY`). */
export function beePose(frame: number, seed: number, centerX: number, centerY: number, radiusX: number, radiusY: number): BeePose {
  const period = LOOP_FRAMES + seeded(seed) * LOOP_VARIATION_FRAMES;
  const t = ((frame / period + seeded(seed + 1)) % 1) * Math.PI * 2;
  const x = centerX + Math.sin(t) * radiusX + Math.sin(frame / 5 + seed) * JITTER_PX;
  const y = centerY + Math.sin(2 * t) * radiusY * 0.5 + Math.cos(frame / 4 + seed) * JITTER_PX;
  // the horizontal speed is the derivative of sin(t): cos(t) > 0 means flying right
  const facing = Math.cos(t) >= 0 ? 1 : -1;
  const wing = 0.5 + 0.5 * Math.sin((frame / WING_BEAT_FRAMES) * Math.PI);
  return { x, y, facing, wing };
}
