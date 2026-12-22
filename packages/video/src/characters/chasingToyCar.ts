// Motion of Mochi chasing a toy car and tumbling (action 'chasing-toy-car-and-tumbling'): a little red toy car glides
// over the grass to the left, Mochi trots after it, reaches out to pat it with a front paw just as the car rolls away,
// loses its balance and tumbles slowly onto its side, lies there a moment, gets back up and shakes its head.
// Pure functions of `elapsed` = frames since the action started, in Mochi's rig coordinates (240×400, floor y≈392).
import type { Expression } from '@kantor/shared/types';
import type { PawOffset } from './pushingToyCar';

/** Frames Mochi trots after the car (2 s at 30 fps), and the frames of one trotting step. */
export const RUN_FRAMES = 60;
const STEP_FRAMES = 14;
/** How far Mochi trots to the left (rig px), and the soft bounce of each step (rig px). */
export const RUN_DISTANCE_PX = 60;
const TROT_BOUNCE_PX = 5;
/** Little lunge forward while reaching for the car (rig px). */
const LUNGE_PX = 14;

/** The pat: starts when the trot ends; the paw lands at this share of it. */
export const PAT_START_FRAME = RUN_FRAMES;
const PAT_FRAMES = 24;
const PAW_LANDS_SHARE = 0.6;
export const PAW_LANDS_FRAME = PAT_START_FRAME + PAT_FRAMES * PAW_LANDS_SHARE;
/** Paw raised high before swatting down, then where it lands just past the car (rig px). */
const PAW_RAISED = { dx: -26, lift: 34 };
const PAW_LANDED = { dx: -40, lift: 8 };

/** Car centre at the start, where the paw just misses it, and where it finally rolls to a stop (rig x). */
export const CAR_START_X = 70;
const CAR_AT_PAT_X = -14;
export const CAR_END_X = -130;
/** Frames the car takes to roll away after slipping from under the paw. */
const CAR_ESCAPE_FRAMES = 50;
/** Radius of the car's wheels (rig px), to turn them as it rolls. */
const WHEEL_RADIUS_PX = 7;
const DEGREES_PER_RADIAN = 180 / Math.PI;

/** Short surprised look when the car slips away (frames). */
const SURPRISE_FRAMES = 16;
/** Tumble: starts a moment after the miss, rolls slowly over, lies still, gets up again. */
export const TUMBLE_START_FRAME = PAW_LANDS_FRAME + 6;
const TUMBLE_FRAMES = 30;
const LIE_FRAMES = 20;
const GET_UP_START_FRAME = TUMBLE_START_FRAME + TUMBLE_FRAMES + LIE_FRAMES;
const GET_UP_FRAMES = 30;
/** Lean of the body lying on its side (degrees, negative = rolled to the left, the way it reached). */
export const TUMBLE_DEG = -70;
/** Head shake once standing again: as far as this to each side (degrees), one shake every this many frames. */
export const HEAD_SHAKE_START_FRAME = GET_UP_START_FRAME + GET_UP_FRAMES;
export const HEAD_SHAKE_FRAMES = 45;
const HEAD_SHAKE_DEG = 12;
const HEAD_SHAKE_PERIOD_FRAMES = 15;
/** Frame after which the whole action is over. */
export const END_FRAME = HEAD_SHAKE_START_FRAME + HEAD_SHAKE_FRAMES;

const FULL_TURN = 2 * Math.PI;

export interface ChaseTumblePose {
  /** Mochi's shift to the left while chasing (rig px, negative = left) */
  x: number;
  /** height of the trotting bounce (rig px, up is positive) */
  lift: number;
  /** step phase while trotting, null when standing still */
  step: number | null;
  /** front paw reaching for the car */
  paw: PawOffset;
  /** roll of the whole body onto its side (degrees) */
  rollDeg: number;
  /** sideways shake of the head (degrees) */
  headTiltDeg: number;
  /** eyes looking along at the car (-1 = left), 0 = straight ahead */
  lookX: number;
  /** eyes squeezed shut while lying on its side */
  eyesShut: boolean;
  /** surprised look as the car slips away */
  surprised: boolean;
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

function isRunning(elapsed: number): boolean {
  return elapsed >= 0 && elapsed < RUN_FRAMES;
}

/** The car's centre (rig x): glides ahead of Mochi, slows a little, then slips away under the paw. */
export function carX(elapsed: number): number {
  if (elapsed < PAW_LANDS_FRAME) return lerp(CAR_START_X, CAR_AT_PAT_X, clamp01(elapsed / PAW_LANDS_FRAME));
  return lerp(CAR_AT_PAT_X, CAR_END_X, easeOut((elapsed - PAW_LANDS_FRAME) / CAR_ESCAPE_FRAMES));
}

/** How far the wheels have turned (degrees), from the distance the car has rolled. */
export function wheelTurn(elapsed: number): number {
  return ((CAR_START_X - carX(elapsed)) / WHEEL_RADIUS_PX) * DEGREES_PER_RADIAN;
}

/** Mochi's shift to the left: trotting after the car, then a small lunge as it reaches. */
export function chaseX(elapsed: number): number {
  const run = smooth(elapsed / RUN_FRAMES) * RUN_DISTANCE_PX;
  const lunge = smooth((elapsed - PAT_START_FRAME) / (PAW_LANDS_FRAME - PAT_START_FRAME)) * LUNGE_PX;
  return -(run + lunge);
}

function stepPhase(elapsed: number): number {
  return (elapsed / STEP_FRAMES) * FULL_TURN;
}

/** Soft bounce of the trot, fading in and out at the start and end of the run (rig px). */
function trotLift(elapsed: number): number {
  if (!isRunning(elapsed)) return 0;
  const envelope = Math.sin((elapsed / RUN_FRAMES) * Math.PI);
  return Math.abs(Math.sin(stepPhase(elapsed))) * TROT_BOUNCE_PX * envelope;
}

/** The front paw: rises, swats down where the car was, then eases back home during the tumble. */
export function reachPaw(elapsed: number): PawOffset {
  const t = (elapsed - PAT_START_FRAME) / PAT_FRAMES;
  if (t <= 0) return { dx: 0, lift: 0 };
  if (t < PAW_LANDS_SHARE / 2) {
    const p = smooth(t / (PAW_LANDS_SHARE / 2));
    return { dx: PAW_RAISED.dx * p, lift: PAW_RAISED.lift * p };
  }
  if (t < PAW_LANDS_SHARE) {
    const p = smooth((t - PAW_LANDS_SHARE / 2) / (PAW_LANDS_SHARE / 2));
    return { dx: lerp(PAW_RAISED.dx, PAW_LANDED.dx, p), lift: lerp(PAW_RAISED.lift, PAW_LANDED.lift, p) };
  }
  const back = 1 - smooth((elapsed - PAW_LANDS_FRAME) / TUMBLE_FRAMES);
  return { dx: PAW_LANDED.dx * back, lift: PAW_LANDED.lift * back };
}

/** Roll onto the side (degrees): slowly over, lying still a moment, then slowly back up. */
export function tumbleAngle(elapsed: number): number {
  if (elapsed < GET_UP_START_FRAME) return TUMBLE_DEG * smooth((elapsed - TUMBLE_START_FRAME) / TUMBLE_FRAMES);
  return TUMBLE_DEG * (1 - smooth((elapsed - GET_UP_START_FRAME) / GET_UP_FRAMES));
}

/** Head shake after getting up (degrees): grows in softly and settles again; 0 outside the shake. */
export function headShake(elapsed: number): number {
  const since = elapsed - HEAD_SHAKE_START_FRAME;
  if (since <= 0 || since >= HEAD_SHAKE_FRAMES) return 0;
  const envelope = Math.sin((since / HEAD_SHAKE_FRAMES) * Math.PI);
  return Math.sin((since / HEAD_SHAKE_PERIOD_FRAMES) * FULL_TURN) * HEAD_SHAKE_DEG * envelope;
}

/** Eyes shut while lying on its side, a little dazed, until it starts getting up. */
export function eyesShutWhileTumbled(elapsed: number): boolean {
  return elapsed >= TUMBLE_START_FRAME + TUMBLE_FRAMES && elapsed < GET_UP_START_FRAME;
}

/** Eyes follow the car while chasing it and while it rolls away; straight ahead once Mochi is down. */
function lookAtCar(elapsed: number): number {
  return elapsed < TUMBLE_START_FRAME ? -1 : 0;
}

/** How Mochi holds itself, `elapsed` frames after the action started. */
export function chaseTumblePose(elapsed: number): ChaseTumblePose {
  return {
    x: chaseX(elapsed),
    lift: trotLift(elapsed),
    step: isRunning(elapsed) ? stepPhase(elapsed) : null,
    paw: reachPaw(elapsed),
    rollDeg: tumbleAngle(elapsed),
    headTiltDeg: headShake(elapsed),
    lookX: lookAtCar(elapsed),
    eyesShut: eyesShutWhileTumbled(elapsed),
    surprised: elapsed >= PAW_LANDS_FRAME && elapsed < PAW_LANDS_FRAME + SURPRISE_FRAMES,
  };
}

/**
 * Mochi's face during the chase: surprised for a moment as the car slips away; a happy face is shown calm,
 * because the happy hop would bounce the cat while it lies on its side.
 */
export function chaseExpression(base: Expression, surprised: boolean): Expression {
  if (surprised) return 'surprised';
  if (base === 'happy') return 'calm';
  return base;
}
