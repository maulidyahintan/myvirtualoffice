// Motion of Mochi pushing a ball to a friend (action 'pushing-ball-to-friend'): a small ball lies in front of Mochi on
// its left; Mochi bows its head and nudges the ball with its head and front paw, creeping after it, three gentle times.
// The third nudge sends the ball rolling slowly away to the left until it stops (at the feet of the friend sitting
// there). Mochi watches it go, then tumbles comically onto its other side, lies there a moment and sits up again.
// Pure functions of `elapsed` = frames since the action started, in Mochi's rig coordinates (240×400, floor y≈392).
import type { PawOffset } from './pushingToyCar';

/** Frames of one gentle nudge, and how many nudges Mochi gives (the last one sends the ball rolling). */
export const NUDGE_FRAMES = 30;
export const NUDGE_COUNT = 3;
export const NUDGES_END_FRAME = NUDGE_FRAMES * NUDGE_COUNT;
/** Share of a nudge where the push itself begins and how long it lasts (the rest is bowing in and easing back). */
const PUSH_START_SHARE = 0.3;
const PUSH_SHARE = 0.4;
/** How far each nudge moves the ball, and Mochi creeps after it just as far so its paw stays at the ball (rig px). */
const NUDGE_PUSH_PX = 22;
export const CREEP_PER_NUDGE_PX = NUDGE_PUSH_PX;
/** Head bowed down to the ball and tilted towards it at the peak of a nudge (rig px, degrees). */
const NUDGE_HEAD_BOW_PX = 26;
const NUDGE_HEAD_TILT_DEG = -10;
/** Front paw reaching forward to the ball, lifted just a little (rig px). */
const NUDGE_PAW_REACH_PX = 20;
const NUDGE_PAW_LIFT_PX = 6;

/** Ball centre at the start, and where it rolls to a stop at the friend's feet (rig x). */
export const BALL_START_X = 28;
export const BALL_END_X = -170;
/** Radius of the ball (rig px), to turn it as it rolls. */
export const BALL_RADIUS_PX = 22;
/** The long roll begins when the last nudge starts pushing, and takes this many frames to slow down and stop. */
export const ROLL_START_FRAME = NUDGE_FRAMES * (NUDGE_COUNT - 1) + NUDGE_FRAMES * PUSH_START_SHARE;
const ROLL_FRAMES = 75;
export const BALL_STOP_FRAME = ROLL_START_FRAME + ROLL_FRAMES;
const DEGREES_PER_RADIAN = 180 / Math.PI;

/** Tumble: a short pause after the ball stops, roll slowly over, lie still, sit up again. */
export const TUMBLE_START_FRAME = BALL_STOP_FRAME + 10;
const TUMBLE_FRAMES = 28;
const LIE_FRAMES = 22;
const SIT_UP_START_FRAME = TUMBLE_START_FRAME + TUMBLE_FRAMES + LIE_FRAMES;
const SIT_UP_FRAMES = 32;
/** Lean of the body lying on its side (degrees, positive = rolled to the right, away from the ball). */
export const TUMBLE_DEG = 75;
/** Little settle after sitting up again: head tilts playfully and back (frames, degrees). */
export const SIT_UP_END_FRAME = SIT_UP_START_FRAME + SIT_UP_FRAMES;
const SETTLE_FRAMES = 30;
const SETTLE_TILT_DEG = 8;
/** Frame after which the whole action is over. */
export const END_FRAME = SIT_UP_END_FRAME + SETTLE_FRAMES;

export interface BallPushPose {
  /** Mochi's creep to the left after the ball (rig px, negative = left) */
  x: number;
  /** front paw nudging the ball */
  paw: PawOffset;
  /** head bowed down to the ball (rig px, positive = down) */
  headBowPx: number;
  /** tilt of the head (degrees, negative = towards the ball on the left) */
  headTiltDeg: number;
  /** roll of the whole body onto its side (degrees) */
  rollDeg: number;
  /** eyes looking at the ball (-1 = left), 0 = straight ahead */
  lookX: number;
  /** eyes squeezed shut while lying on its side */
  eyesShut: boolean;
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

function lerp(from: number, to: number, progress: number): number {
  return from + (to - from) * progress;
}

/** Progress (0–1) through the nudge going on at `elapsed`, or null outside the nudges. */
function nudgeProgress(elapsed: number): number | null {
  if (elapsed < 0 || elapsed >= NUDGES_END_FRAME) return null;
  return (elapsed % NUDGE_FRAMES) / NUDGE_FRAMES;
}

/** Soft rise and fall over one nudge (0 at its start and end, 1 in the middle). */
function nudgeSwell(elapsed: number): number {
  const t = nudgeProgress(elapsed);
  return t === null ? 0 : Math.sin(t * Math.PI);
}

/** How much of nudge `index`'s push is done at `elapsed` (0–1). */
function pushDone(elapsed: number, index: number): number {
  const pushStart = index * NUDGE_FRAMES + NUDGE_FRAMES * PUSH_START_SHARE;
  return smooth((elapsed - pushStart) / (NUDGE_FRAMES * PUSH_SHARE));
}

/** Total of the pushes done by the first `count` nudges at `elapsed` (0–count). */
function pushesDone(elapsed: number, count: number): number {
  let total = 0;
  for (let index = 0; index < count; index++) total += pushDone(elapsed, index);
  return total;
}

/** Ball centre after the small nudges, where the long roll starts (rig x). */
const BALL_ROLL_FROM_X = BALL_START_X - NUDGE_PUSH_PX * (NUDGE_COUNT - 1);

/** The ball's centre (rig x): nudged a little at a time, then rolling away and slowing to a stop. */
export function ballX(elapsed: number): number {
  if (elapsed < ROLL_START_FRAME) return BALL_START_X - NUDGE_PUSH_PX * pushesDone(elapsed, NUDGE_COUNT - 1);
  return lerp(BALL_ROLL_FROM_X, BALL_END_X, easeOut((elapsed - ROLL_START_FRAME) / ROLL_FRAMES));
}

/** How far the ball has turned (degrees, negative = rolling to the left), from the distance it has rolled. */
export function ballTurn(elapsed: number): number {
  return -((BALL_START_X - ballX(elapsed)) / BALL_RADIUS_PX) * DEGREES_PER_RADIAN;
}

/** Mochi's creep to the left after the ball, a little with every nudge. */
export function creepX(elapsed: number): number {
  return -CREEP_PER_NUDGE_PX * pushesDone(elapsed, NUDGE_COUNT);
}

/** The front paw reaching out to nudge the ball, home again between nudges. */
export function nudgePaw(elapsed: number): PawOffset {
  const swell = nudgeSwell(elapsed);
  return { dx: -NUDGE_PAW_REACH_PX * swell, lift: NUDGE_PAW_LIFT_PX * swell };
}

/** Roll onto the side (degrees): slowly over, lying still a moment, then slowly back up to sitting. */
export function tumbleAngle(elapsed: number): number {
  if (elapsed < SIT_UP_START_FRAME) return TUMBLE_DEG * smooth((elapsed - TUMBLE_START_FRAME) / TUMBLE_FRAMES);
  return TUMBLE_DEG * (1 - smooth((elapsed - SIT_UP_START_FRAME) / SIT_UP_FRAMES));
}

/** Head tilt: towards the ball with each nudge, and a playful tilt once sitting up again (degrees). */
export function headTilt(elapsed: number): number {
  const settle = (elapsed - SIT_UP_END_FRAME) / SETTLE_FRAMES;
  const settleTilt = settle > 0 && settle < 1 ? Math.sin(settle * Math.PI) * SETTLE_TILT_DEG : 0;
  return NUDGE_HEAD_TILT_DEG * nudgeSwell(elapsed) + settleTilt;
}

/** Eyes shut while lying on its side, until it starts sitting up. */
export function eyesShutWhileLying(elapsed: number): boolean {
  return elapsed >= TUMBLE_START_FRAME + TUMBLE_FRAMES && elapsed < SIT_UP_START_FRAME;
}

/** Eyes on the ball while nudging it and watching it roll; straight ahead from the tumble on. */
function lookAtBall(elapsed: number): number {
  return elapsed < TUMBLE_START_FRAME ? -1 : 0;
}

/** How Mochi holds itself, `elapsed` frames after the action started. */
export function ballPushPose(elapsed: number): BallPushPose {
  return {
    x: creepX(elapsed),
    paw: nudgePaw(elapsed),
    headBowPx: NUDGE_HEAD_BOW_PX * nudgeSwell(elapsed),
    headTiltDeg: headTilt(elapsed),
    rollDeg: tumbleAngle(elapsed),
    lookX: lookAtBall(elapsed),
    eyesShut: eyesShutWhileLying(elapsed),
  };
}
