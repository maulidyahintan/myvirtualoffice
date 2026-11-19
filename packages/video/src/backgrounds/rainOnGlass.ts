// Rain on a window pane: drops that gather, run down the glass leaving a short trail and fade at the bottom,
// and ripples in the puddles outside. Pure functions of the frame, unit-tested.

export interface GlassDrop {
  x: number;
  y: number;
  /** Length of the wet trail above the drop (px). */
  trail: number;
  opacity: number;
}

/** A drop takes this many frames to run from the top to the bottom of the glass (plus a per-drop variation). */
const RUN_FRAMES = 90;
const RUN_VARIATION_FRAMES = 60;
/** The drop hangs still this share of its cycle before it starts to run. */
const HANG_SHARE = 0.35;
const MAX_TRAIL_PX = 46;

/** Deterministic pseudo-random 0..1 for a seed, so every render of a frame looks the same. */
export function seeded(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Drops on a pane `width`×`height` at `frame`. */
export function glassDrops(frame: number, count: number, width: number, height: number): GlassDrop[] {
  return Array.from({ length: count }, (_, i) => {
    const period = RUN_FRAMES + seeded(i * 3 + 1) * RUN_VARIATION_FRAMES;
    const phase = ((frame + seeded(i * 5 + 2) * period) % period) / period;
    const run = Math.max(0, (phase - HANG_SHARE) / (1 - HANG_SHARE));
    // starts slow, then slides faster as it gathers water
    const travel = run * run;
    const top = seeded(i * 7 + 3) * height * 0.4;
    return {
      x: seeded(i * 11 + 4) * width,
      y: top + travel * (height - top),
      trail: run * MAX_TRAIL_PX,
      opacity: 0.75 * (1 - travel),
    };
  });
}

/** A ripple in a puddle: it grows over this many frames, fading as it spreads. */
const RIPPLE_FRAMES = 28;
const RIPPLE_MAX_RADIUS_PX = 26;

/** Radius and opacity of ripple `index` at `frame`. */
export function ripple(frame: number, index: number): { radius: number; opacity: number } {
  const t = ((frame + seeded(index * 13 + 5) * RIPPLE_FRAMES) % RIPPLE_FRAMES) / RIPPLE_FRAMES;
  return { radius: 4 + t * RIPPLE_MAX_RADIUS_PX, opacity: 0.6 * (1 - t) };
}
