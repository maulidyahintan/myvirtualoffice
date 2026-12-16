// Motion of Mochi hiding behind a sofa (action 'hiding-behind-sofa'): a slow arcing hop from beside the sofa
// to behind its backrest, then only the fluffy tail rises above the backrest and sways gently.
// Pure functions of the frames since the action started, in Mochi's rig coordinates (240 x 400). Unit-tested.

/** Frames of the hop from beside the sofa to behind it (about 1.2 s at 30 fps). */
export const SOFA_HOP_FRAMES = 36;
/** Where the hop starts: this far left of the hiding spot (rig px), just past the sofa's arm. */
const HOP_START_X_PX = -300;
/** Peak height of the hop (rig px), enough to clear the sofa's arm. */
const HOP_HEIGHT_PX = 200;
/** Frames the tail takes to rise above the backrest after Mochi has landed. */
const TAIL_RISE_FRAMES = 20;
/** One slow back-and-forth sway of the tail (3 s at 30 fps). */
const TAIL_SWAY_PERIOD_FRAMES = 90;
const TAIL_SWAY_DEG = 10;

export interface SofaHop {
  /** sideways offset of Mochi (rig px; 0 = behind the middle of the sofa) */
  x: number;
  /** height above the floor (rig px) */
  lift: number;
  /** landed behind the backrest: the body is no longer drawn, only the tail */
  hidden: boolean;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Gentle ease in and out, 0..1. */
function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

/** Where Mochi is during the hop, `elapsed` frames after the action started. */
export function sofaHop(elapsed: number): SofaHop {
  const t = clamp01(elapsed / SOFA_HOP_FRAMES);
  return {
    x: HOP_START_X_PX * (1 - smoothstep(t)),
    lift: Math.sin(t * Math.PI) * HOP_HEIGHT_PX,
    hidden: t >= 1,
  };
}

/** How far the tail pokes above the backrest, 0 (hidden) .. 1 (fully up), `elapsed` frames in. */
export function tailRise(elapsed: number): number {
  return smoothstep(clamp01((elapsed - SOFA_HOP_FRAMES) / TAIL_RISE_FRAMES));
}

/** Slow sway of the tail around its base (degrees). */
export function tailSway(frame: number): number {
  return Math.sin((frame / TAIL_SWAY_PERIOD_FRAMES) * Math.PI * 2) * TAIL_SWAY_DEG;
}
