// Motion of Mochi pushing a toy car (action 'pushing-toy-car'): Mochi pats a little blue toy car with its front
// paw a few times, each pat nudging it towards the sofa on its left; the last pat sets it rolling slowly under
// the sofa, then Mochi creeps closer, bows its head and peeks under the sofa, curious.
// Pure functions of `elapsed` = frames since the action started, in Mochi's rig coordinates (240×400).

/** Number of pats with the front paw and the frames of one pat (lift, tap down, hold, pull back). */
export const PAT_COUNT = 3;
export const PAT_FRAMES = 24;
/** Share of a pat at which the paw lands on the car, and the share at which it starts pulling back. */
const PAW_LANDS_SHARE = 0.5;
const PAW_RETURNS_SHARE = 0.75;
/** How far the paw reaches forward (left, rig px) and how high it lifts before tapping the car. */
const PAW_REACH_PX = 24;
const PAW_LIFT_PX = 22;
/** Height of the paw resting on the car's side while it taps (rig px above the floor pose). */
const PAW_ON_CAR_PX = 12;

/** Car centre at the start (rig x) and the small nudge of each soft pat (rig px). */
export const CAR_START_X = 116;
const CAR_NUDGE_PX = 8;
/** Where the car comes to rest, out of sight under the sofa (rig x). */
export const CAR_HIDDEN_X = -70;
/** The last pat starts the roll when the paw lands; the roll then slows down to a stop. */
export const ROLL_START_FRAME = (PAT_COUNT - 1) * PAT_FRAMES + PAT_FRAMES * PAW_LANDS_SHARE;
export const ROLL_FRAMES = 60;
/** Radius of the car's wheels (rig px), to turn them as the car rolls. */
const WHEEL_RADIUS_PX = 7;
const DEGREES_PER_RADIAN = 180 / Math.PI;

/** Peeking: when it starts, how long Mochi takes to creep up and bow, and the final pose. */
export const PEEK_START_FRAME = ROLL_START_FRAME + ROLL_FRAMES;
const PEEK_FRAMES = 30;
const PEEK_SHIFT_PX = -36;
const PEEK_BOW_PX = 34;
const PEEK_TILT_DEG = -20;
/** Gentle curious sway of the head while peeking (frames per full sway, degrees). */
const PEEK_SWAY_PERIOD_FRAMES = 70;
const PEEK_SWAY_DEG = 4;

export interface PawOffset {
  /** Horizontal shift of the front paw (rig px, negative = forward/left). */
  dx: number;
  /** Lift of the front paw (rig px, up is positive). */
  lift: number;
}

export interface PeekPose {
  /** Mochi's horizontal shift towards the sofa (rig px). */
  x: number;
  /** How far the head is lowered (rig px). */
  bow: number;
  /** Head tilt towards the sofa (degrees). */
  tilt: number;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function smooth(progress: number): number {
  const p = clamp01(progress);
  return p * p * (3 - 2 * p);
}

function easeOut(progress: number): number {
  const p = clamp01(progress);
  return 1 - (1 - p) * (1 - p);
}

/** Progress 0..1 within the current pat, or null once all pats are done. */
function patProgress(elapsed: number): number | null {
  if (elapsed < 0 || elapsed >= PAT_COUNT * PAT_FRAMES) return null;
  return (elapsed % PAT_FRAMES) / PAT_FRAMES;
}

/** Forward reach of the paw within one pat: out, held on the car, then back. */
function patReach(t: number): number {
  if (t < PAW_LANDS_SHARE) return smooth(t / PAW_LANDS_SHARE);
  if (t < PAW_RETURNS_SHARE) return 1;
  return 1 - smooth((t - PAW_RETURNS_SHARE) / (1 - PAW_RETURNS_SHARE));
}

/** The front paw lifting and tapping down on the car `elapsed` frames after the action started. */
export function patPaw(elapsed: number): PawOffset {
  const t = patProgress(elapsed);
  if (t === null) return { dx: 0, lift: 0 };
  const reach = patReach(t);
  const arc = t < PAW_LANDS_SHARE ? Math.sin((t / PAW_LANDS_SHARE) * Math.PI) * PAW_LIFT_PX : 0;
  return { dx: -reach * PAW_REACH_PX, lift: reach * PAW_ON_CAR_PX + arc };
}

/** Sum of the soft nudges of the pats before the last one. */
function nudgeOffset(elapsed: number): number {
  let offset = 0;
  for (let pat = 0; pat < PAT_COUNT - 1; pat++) {
    const landsAt = pat * PAT_FRAMES + PAT_FRAMES * PAW_LANDS_SHARE;
    const nudgeFrames = PAT_FRAMES * (PAW_RETURNS_SHARE - PAW_LANDS_SHARE);
    offset += smooth((elapsed - landsAt) / nudgeFrames) * CAR_NUDGE_PX;
  }
  return offset;
}

/** Centre of the toy car (rig x): nudged by the pats, then rolling slowly under the sofa. */
export function carX(elapsed: number): number {
  const nudged = CAR_START_X - nudgeOffset(elapsed);
  const roll = easeOut((elapsed - ROLL_START_FRAME) / ROLL_FRAMES);
  return nudged + (CAR_HIDDEN_X - nudged) * roll;
}

/** Turn of the wheels (degrees) for the distance the car has rolled. */
export function wheelTurn(elapsed: number): number {
  return ((carX(elapsed) - CAR_START_X) / WHEEL_RADIUS_PX) * DEGREES_PER_RADIAN;
}

/** Mochi creeping up to the sofa and bowing its head to peek under it, swaying gently with curiosity. */
export function peekPose(elapsed: number): PeekPose {
  const p = smooth((elapsed - PEEK_START_FRAME) / PEEK_FRAMES);
  const sway = Math.sin(((elapsed - PEEK_START_FRAME) / PEEK_SWAY_PERIOD_FRAMES) * 2 * Math.PI) * PEEK_SWAY_DEG;
  return { x: PEEK_SHIFT_PX * p, bow: PEEK_BOW_PX * p, tilt: (PEEK_TILT_DEG + sway) * p };
}
