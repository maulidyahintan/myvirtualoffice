// Motion of Mochi covering its head with its front paws (action 'covering-head-with-paws'): curled up with the
// tail wrapped round, Mochi slowly lifts both front paws over its head and ducks it down, like an earthquake drill;
// now and then it lifts one paw a little, raises its head and peeks out with one eye, then hides again.
// Pure functions of `elapsed` = frames since the action started, in Mochi's rig coordinates (240×400, floor y≈392).

/** Frames Mochi stays curled before lifting its paws (0.4 s at 30 fps). */
export const COVER_START_FRAME = 12;
/** Frames the paws take to rise over the head (0.8 s). */
const COVER_FRAMES = 24;
/** Frame at which the paws are fully over the head. */
export const COVERED_FRAME = COVER_START_FRAME + COVER_FRAMES;
/** Frames Mochi stays hidden before the first peek (1 s). */
const HIDE_BEFORE_PEEK_FRAMES = 30;
/** Frame at which the first peek starts. */
export const FIRST_PEEK_FRAME = COVERED_FRAME + HIDE_BEFORE_PEEK_FRAMES;
/** A peek starts every this many frames (3.5 s) and lasts this long (1.5 s). */
export const PEEK_PERIOD_FRAMES = 105;
export const PEEK_FRAMES = 45;
/** The peeking eye is open while the peek is at least this far along (0..1). */
const EYE_OPEN_FROM = 0.5;

/** How far the head ducks down under the paws (rig px). */
const DUCK_PX = 14;
/** How far the head comes up again while peeking (rig px). */
const PEEK_RISE_PX = 8;
/** Tilt of the head towards the lifted paw while peeking (degrees). */
const PEEK_TILT_DEG = 8;
/** How far the peeking (right) paw lifts up and out (rig px). */
const PEEK_PAW_LIFT_PX = 18;
const PEEK_PAW_OUT_PX = 12;

export type Side = 'left' | 'right';

export interface Point {
  x: number;
  y: number;
}

/** Shoulder, bend and paw of one front leg (rig px). */
export interface Foreleg {
  shoulder: Point;
  bend: Point;
  paw: Point;
}

export interface CoveringHeadPose {
  /** how far the paws are over the head (0 = resting on the floor, 1 = covering) */
  cover: number;
  /** how far into a peek (0 = hidden, 1 = peeking most) */
  peek: number;
  /** how far the head is lowered (rig px, positive = down) */
  headDropPx: number;
  /** tilt of the head (degrees, positive = towards the right) */
  headTiltDeg: number;
  /** the eye under the lifted paw looks out */
  peekEyeOpen: boolean;
}

/** Where each leg starts, rests on the floor and covers the head (rig px). */
const LEG_POINTS: Record<Side, { shoulder: Point; rest: Point; cover: Point; bendOut: Point }> = {
  left: { shoulder: { x: 44, y: 382 }, rest: { x: 40, y: 386 }, cover: { x: 50, y: 300 }, bendOut: { x: 8, y: 340 } },
  right: { shoulder: { x: 104, y: 382 }, rest: { x: 104, y: 386 }, cover: { x: 94, y: 298 }, bendOut: { x: 134, y: 340 } },
};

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

function lerpPoint(from: Point, to: Point, progress: number): Point {
  return { x: lerp(from.x, to.x, progress), y: lerp(from.y, to.y, progress) };
}

/** How far the paws have risen over the head (0..1), eased. */
export function coverProgress(elapsed: number): number {
  return smoothstep(clamp01((elapsed - COVER_START_FRAME) / COVER_FRAMES));
}

/** How far into a peek (0..1): rises and falls softly, once every PEEK_PERIOD_FRAMES; 0 between peeks. */
export function peekProgress(elapsed: number): number {
  if (elapsed < FIRST_PEEK_FRAME) return 0;
  const sincePeek = (elapsed - FIRST_PEEK_FRAME) % PEEK_PERIOD_FRAMES;
  if (sincePeek >= PEEK_FRAMES) return 0;
  return Math.sin((sincePeek / PEEK_FRAMES) * Math.PI);
}

/** How Mochi holds itself, `elapsed` frames after the action started. */
export function coveringHeadPose(elapsed: number): CoveringHeadPose {
  const cover = coverProgress(elapsed);
  const peek = peekProgress(elapsed);
  return {
    cover,
    peek,
    headDropPx: cover * DUCK_PX - peek * PEEK_RISE_PX,
    headTiltDeg: peek * PEEK_TILT_DEG,
    peekEyeOpen: peek >= EYE_OPEN_FROM,
  };
}

/** One front leg: from resting on the floor up round the side of the head; the right paw lifts while peeking. */
export function foreleg(side: Side, pose: CoveringHeadPose): Foreleg {
  const points = LEG_POINTS[side];
  const paw = lerpPoint(points.rest, points.cover, pose.cover);
  const lift = side === 'right' ? pose.peek : 0;
  const restBend = lerpPoint(points.shoulder, points.rest, 0.5);
  return {
    shoulder: points.shoulder,
    bend: lerpPoint(restBend, points.bendOut, pose.cover),
    paw: { x: paw.x + lift * PEEK_PAW_OUT_PX, y: paw.y + pose.headDropPx - lift * PEEK_PAW_LIFT_PX },
  };
}
