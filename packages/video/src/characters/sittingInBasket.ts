// Motion of Mochi sitting in a woven basket (action 'sitting-in-basket-with-ribbon'): the basket rises from behind a
// garden fence with nobody in sight, glides down in front of it onto the ground, then Mochi sits up tall with its
// chest puffed out like a little king while its tail sways slowly.
// Pure functions of `elapsed` = frames since the action started, in Mochi's rig coordinates (240×400, floor y≈392).
import type { Expression } from '@kantor/shared/types';

/** Frames the basket takes to rise from behind the fence (1.5 s at 30 fps). */
export const RISE_FRAMES = 45;
/** Frames the basket takes to glide down in front of the fence (1.3 s). */
const DESCEND_FRAMES = 40;
/** Frame at which the basket rests on the ground. */
export const LANDED_FRAME = RISE_FRAMES + DESCEND_FRAMES;
/** Frames Mochi takes to sit up tall and puff its chest after landing (1 s). */
const PUFF_FRAMES = 30;
/** Frame at which Mochi sits fully proud. */
export const PROUD_FRAME = LANDED_FRAME + PUFF_FRAMES;

/** How far below the floor the basket starts, out of sight behind the fence (rig px). */
const HIDDEN_DROP_PX = 240;
/** Height of the basket's bottom above the floor at the top of its rise, clear of the fence tips (rig px). */
export const PEAK_LIFT_PX = 140;
/** Size of the basket while it is behind the fence, a little further away (1 = full size). */
export const BEHIND_SCALE = 0.85;

/** How much taller and wider Mochi grows when it puffs out its chest (fraction of its size). */
const PUFF_STRETCH_Y = 0.05;
const PUFF_STRETCH_X = 0.03;
/** How far Mochi raises its head when proud (rig px). */
const PROUD_HEAD_LIFT_PX = 8;

/** Slow tail sway: swing to each side (degrees) and one full sway (frames, 3 s). */
const TAIL_SWAY_DEG = 10;
const TAIL_SWAY_PERIOD_FRAMES = 90;

export interface BasketPose {
  /** height of the basket's bottom above the floor (rig px, negative = below the floor) */
  lift: number;
  /** size of the basket and Mochi (1 = full size) */
  scale: number;
  /** the basket is still behind the fence */
  behindFence: boolean;
}

export interface ProudPose {
  /** vertical and horizontal stretch of Mochi (1 = normal) */
  stretchY: number;
  stretchX: number;
  /** head bow (rig px, negative = raised) */
  headBowPx: number;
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

/** Where the basket is: rising behind the fence, then gliding down in front of it, then resting on the ground. */
export function basketPose(elapsed: number): BasketPose {
  if (elapsed < RISE_FRAMES) {
    const rise = smoothstep(clamp01(elapsed / RISE_FRAMES));
    return { lift: lerp(-HIDDEN_DROP_PX, PEAK_LIFT_PX, rise), scale: BEHIND_SCALE, behindFence: true };
  }
  const descend = smoothstep(clamp01((elapsed - RISE_FRAMES) / DESCEND_FRAMES));
  return { lift: lerp(PEAK_LIFT_PX, 0, descend), scale: lerp(BEHIND_SCALE, 1, descend), behindFence: false };
}

/** How proudly Mochi sits (0..1): grows softly after the basket has landed. */
export function proudProgress(elapsed: number): number {
  return smoothstep(clamp01((elapsed - LANDED_FRAME) / PUFF_FRAMES));
}

/** Mochi's puffed chest and raised head, `elapsed` frames after the action started. */
export function proudPose(elapsed: number): ProudPose {
  const proud = proudProgress(elapsed);
  return {
    stretchY: 1 + proud * PUFF_STRETCH_Y,
    stretchX: 1 + proud * PUFF_STRETCH_X,
    headBowPx: -proud * PROUD_HEAD_LIFT_PX,
  };
}

/** Slow sway of the tail around its base (degrees). */
export function basketTailSway(elapsed: number): number {
  return Math.sin((elapsed / TAIL_SWAY_PERIOD_FRAMES) * 2 * Math.PI) * TAIL_SWAY_DEG;
}

/** Mochi keeps still in the basket: a happy face would make it hop, so it sits calm instead. */
export function seatedExpression(expression: Expression): Expression {
  return expression === 'happy' ? 'calm' : expression;
}
