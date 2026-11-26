// Motion of Mochi chasing a dry leaf (action 'chasing-leaf'): a leaf drifts slowly to and fro in front of Mochi
// (on its left), rocking like a falling leaf, while Mochi keeps making small soft hops after it, reaching up with
// a front paw at the top of every hop to try to pat the leaf, and shuffling gently left and right behind it.
// Pure functions of `elapsed` = frames since the action started, in Mochi's rig coordinates (240×400).
import type { PawOffset } from './pushingToyCar';

/** Frames of one small hop (take-off, top, soft landing) and how high it goes (rig px). */
export const HOP_FRAMES = 40;
const HOP_HEIGHT_PX = 14;
/** How far the front paw reaches forward (left) and up at the top of a hop (rig px). */
const PAW_REACH_PX = 34;
const PAW_LIFT_PX = 46;

/** Where the leaf floats on average (rig px): in front of Mochi, a little above its front paw. */
export const LEAF_REST_X = 22;
export const LEAF_REST_Y = 292;
/** Frames for one slow drift of the leaf to and fro, and how far it drifts and bobs (rig px). */
export const LEAF_DRIFT_FRAMES = 150;
const LEAF_DRIFT_PX = 18;
const LEAF_BOB_PX = 12;
/** How far the leaf rocks as it drifts (degrees). */
const LEAF_ROCK_DEG = 25;

/** Mochi shuffles after the leaf a little later and a little less far (frames, rig px). */
const FOLLOW_LAG_FRAMES = 20;
const FOLLOW_PX = 10;
/** Frames over which the following eases in, so nothing jumps when the action starts. */
const FOLLOW_EASE_IN_FRAMES = 30;

const FULL_TURN = 2 * Math.PI;

export interface LeafPose {
  /** Centre of the leaf (rig px). */
  x: number;
  y: number;
  /** Rocking of the leaf (degrees). */
  rotate: number;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function smooth(progress: number): number {
  const p = clamp01(progress);
  return p * p * (3 - 2 * p);
}

/** 0 on the ground, 1 at the top of the hop; eases softly into take-off and landing. */
function hopShare(elapsed: number): number {
  if (elapsed < 0) return 0;
  const t = (elapsed % HOP_FRAMES) / HOP_FRAMES;
  return Math.sin(Math.PI * t) ** 2;
}

/** How high Mochi's body is lifted by the current small hop (rig px). */
export function leafHop(elapsed: number): number {
  return hopShare(elapsed) * HOP_HEIGHT_PX;
}

/** The front paw reaching up towards the leaf at the top of every hop. */
export function swipePaw(elapsed: number): PawOffset {
  const share = hopShare(elapsed);
  return { dx: -share * PAW_REACH_PX, lift: share * PAW_LIFT_PX };
}

function driftAngle(elapsed: number): number {
  return (elapsed / LEAF_DRIFT_FRAMES) * FULL_TURN;
}

/** The leaf drifting slowly to and fro in a lazy figure of eight, rocking as it floats. */
export function leafPose(elapsed: number): LeafPose {
  const angle = driftAngle(elapsed);
  return {
    x: LEAF_REST_X + Math.sin(angle) * LEAF_DRIFT_PX,
    y: LEAF_REST_Y + Math.sin(2 * angle) * LEAF_BOB_PX,
    rotate: Math.cos(angle) * LEAF_ROCK_DEG,
  };
}

/** Mochi's sideways shuffle after the leaf (rig px), following the leaf's drift a moment later. */
export function followX(elapsed: number): number {
  const easeIn = smooth(elapsed / FOLLOW_EASE_IN_FRAMES);
  return Math.sin(driftAngle(elapsed - FOLLOW_LAG_FRAMES)) * FOLLOW_PX * easeIn;
}
