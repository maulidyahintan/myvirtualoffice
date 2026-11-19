// Motion of Mochi grooming its tail (action 'grooming-tail'): sitting, it pulls its orange tail round to the
// front with a front paw, then slowly licks it, acting nonchalant, and now and then pauses to glance at Mamas as
// if nothing happened. Pure functions of the frames since the action started, in Mochi's rig (240 x 400).

/** Frames to pull the tail round to the front (1 s at 30 fps). */
export const TAIL_PULL_FRAMES = 30;
/** One slow lick stroke, tongue out and back in (1.2 s at 30 fps). */
export const LICK_STROKE_FRAMES = 36;
/** Lick strokes before each glance. */
const LICKS_PER_ROUND = 2;
/** Frames of licking in one round. */
export const LICKING_FRAMES = LICK_STROKE_FRAMES * LICKS_PER_ROUND;
/** Frames of one sideways glance at Mamas (1.6 s at 30 fps). */
export const GLANCE_FRAMES = 48;
/** One round: a few licks, then a glance. */
export const ROUND_FRAMES = LICKING_FRAMES + GLANCE_FRAMES;
/** Makes the glance reach full and hold there for a moment instead of peaking only briefly. */
const GLANCE_HOLD_GAIN = 1.6;
/** Glance amount above which the eyes are open (otherwise half-shut and content while licking). */
const EYES_OPEN_GLANCE = 0.3;

/** How far the head bows to the tail while grooming (rig px), plus a little more on every stroke. */
const HEAD_BOW_PX = 12;
const LICK_BOW_PX = 5;
/** Head tilt towards the tail while grooming (degrees, negative = to the left of the rig). */
const HEAD_TILT_DEG = -8;
/** The tail tip rises a little under each lick (rig px). */
const TIP_LICK_LIFT_PX = 4;

type Point = readonly [number, number];

/** Tail joints hanging behind, up to the right (like the usual sitting tail). */
const TAIL_BEHIND: readonly Point[] = [
  [184, 352],
  [204, 336],
  [218, 312],
  [224, 284],
  [220, 256],
];
/** Tail joints wrapped round the front of the body, the tip held up below the chin. */
const TAIL_FRONT: readonly Point[] = [
  [184, 352],
  [188, 384],
  [146, 392],
  [92, 362],
  [106, 310],
];
/** Front paw resting on the floor, and holding the tail up. */
const PAW_REST: Point = [88, 378];
const PAW_HOLD: Point = [96, 344];

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Gentle ease in and out, 0..1. */
function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

/** Frame within the current lick-and-glance round, or -1 while the tail is still being pulled. */
function roundFrame(elapsed: number): number {
  if (elapsed < TAIL_PULL_FRAMES) return -1;
  return (elapsed - TAIL_PULL_FRAMES) % ROUND_FRAMES;
}

/** How far the tail has been pulled to the front, 0 (behind) .. 1 (in front). */
export function tailPull(elapsed: number): number {
  return smoothstep(clamp01(elapsed / TAIL_PULL_FRAMES));
}

/** Tongue out during a slow lick stroke, 0 (in) .. 1 (fully out); 0 while pulling or glancing. */
export function lickStroke(elapsed: number): number {
  const t = roundFrame(elapsed);
  if (t < 0 || t >= LICKING_FRAMES) return 0;
  return (1 - Math.cos((t / LICK_STROKE_FRAMES) * Math.PI * 2)) / 2;
}

/** How much Mochi looks up at Mamas, 0 (busy with the tail) .. 1 (looking at him). */
export function glance(elapsed: number): number {
  const t = roundFrame(elapsed);
  if (t < LICKING_FRAMES) return 0;
  return clamp01(Math.sin(((t - LICKING_FRAMES) / GLANCE_FRAMES) * Math.PI) * GLANCE_HOLD_GAIN);
}

/** Eyes are open while pulling the tail and while glancing, half-shut and content while licking. */
export function eyesOpen(elapsed: number): boolean {
  return elapsed < TAIL_PULL_FRAMES || glance(elapsed) > EYES_OPEN_GLANCE;
}

export interface HeadPose {
  /** downwards (rig px) */
  bow: number;
  /** degrees */
  tilt: number;
}

/** Head bowed and tilted to the tail, lifted again during a glance. */
export function groomingHead(elapsed: number): HeadPose {
  const busy = tailPull(elapsed) * (1 - glance(elapsed));
  return {
    bow: busy * HEAD_BOW_PX + lickStroke(elapsed) * LICK_BOW_PX,
    tilt: busy * HEAD_TILT_DEG,
  };
}

/** Tail joints (rig px) for this moment, from behind the body to wrapped round the front. */
export function tailJoints(elapsed: number): Point[] {
  const pull = tailPull(elapsed);
  const lift = lickStroke(elapsed) * TIP_LICK_LIFT_PX;
  const last = TAIL_FRONT.length - 1;
  return TAIL_FRONT.map(([x, y], i) => {
    const [bx, by] = TAIL_BEHIND[i];
    const tipLift = i === last ? lift : 0;
    return [lerp(bx, x, pull), lerp(by, y, pull) - tipLift];
  });
}

/** Where the front paw is (rig px): raised with the tail as it is pulled round. */
export function pawPosition(elapsed: number): Point {
  const pull = tailPull(elapsed);
  return [lerp(PAW_REST[0], PAW_HOLD[0], pull), lerp(PAW_REST[1], PAW_HOLD[1], pull)];
}

/** Smooth SVG path through the joints (quadratic curves via the midpoints). */
export function tailPath(joints: readonly Point[]): string {
  const [first] = joints;
  const parts = [`M${first[0]} ${first[1]}`];
  for (let i = 1; i < joints.length - 1; i++) {
    const [x, y] = joints[i];
    const [nx, ny] = joints[i + 1];
    parts.push(`Q${x.toFixed(1)} ${y.toFixed(1)} ${((x + nx) / 2).toFixed(1)} ${((y + ny) / 2).toFixed(1)}`);
  }
  const [lx, ly] = joints[joints.length - 1];
  parts.push(`L${lx.toFixed(1)} ${ly.toFixed(1)}`);
  return parts.join(' ');
}
