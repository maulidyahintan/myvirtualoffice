// Motion of Mochi hiding behind a pillow on the bed (action 'hiding-behind-pillow'): a slow, low creep from
// beside the pillow to behind it, then only the tail rises above the pillow and sways gently.
// Pure functions of `elapsed` = frames since the action started, in Mochi's rig coordinates (240×400).

/** Frames of the slow creep behind the pillow (about 2 s at 30 fps). */
export const CREEP_FRAMES = 60;
/** Where the creep starts: this far left of the hiding spot (rig px), beside the pillow. */
const CREEP_START_X_PX = -260;
/** Leg swing per frame while creeping (radians), slow and careful, and the tiny bob of each step (rig px). */
const STEP_SPEED = 0.3;
const CREEP_BOB_PX = 2;
/** Mochi keeps low while sneaking so its ears stay below the top of the pillow. */
const CROUCH_SCALE_X = 1.08;
const CROUCH_SCALE_Y = 0.75;
/** Frames the crouch takes at the start of the creep. */
const CROUCH_FRAMES = 12;
/** Frames the tail takes to rise above the pillow after Mochi is hidden. */
const TAIL_RISE_FRAMES = 24;
/** One slow back-and-forth sway of the tail (about 3.3 s at 30 fps) and its size (degrees). */
const TAIL_SWAY_PERIOD_FRAMES = 100;
const TAIL_SWAY_DEG = 8;

export interface PillowCreepPose {
  /** sideways offset of Mochi (rig px; 0 = behind the middle of the pillow) */
  x: number;
  /** lift of the body on each step (rig px, up is positive) */
  lift: number;
  scaleX: number;
  scaleY: number;
  /** leg phase while creeping (null = standing still) */
  step: number | null;
  /** fully behind the pillow: the body is no longer drawn, only the tail */
  hidden: boolean;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Gentle ease in and out, 0..1. */
function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function lerp(from: number, to: number, progress: number): number {
  return from + (to - from) * progress;
}

/** Where Mochi is and how low it crouches, `elapsed` frames after the action started. */
export function pillowCreepPose(elapsed: number): PillowCreepPose {
  const t = clamp01(elapsed / CREEP_FRAMES);
  const crouch = smoothstep(clamp01(elapsed / CROUCH_FRAMES));
  const hidden = t >= 1;
  const step = hidden ? null : Math.max(0, elapsed) * STEP_SPEED;
  return {
    x: lerp(CREEP_START_X_PX, 0, smoothstep(t)),
    lift: step === null ? 0 : Math.abs(Math.sin(step)) * CREEP_BOB_PX,
    scaleX: lerp(1, CROUCH_SCALE_X, crouch),
    scaleY: lerp(1, CROUCH_SCALE_Y, crouch),
    step,
    hidden,
  };
}

/** How far the tail pokes above the pillow, 0 (hidden) .. 1 (fully up). */
export function pillowTailRise(elapsed: number): number {
  return smoothstep(clamp01((elapsed - CREEP_FRAMES) / TAIL_RISE_FRAMES));
}

/** Slow sway of the tail around its base (degrees). */
export function pillowTailSway(frame: number): number {
  return Math.sin((frame / TAIL_SWAY_PERIOD_FRAMES) * Math.PI * 2) * TAIL_SWAY_DEG;
}
