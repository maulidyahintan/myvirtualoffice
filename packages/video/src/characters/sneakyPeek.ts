// A child sneakily peeking into a cake box (action 'peeking-into-box-sneakily'): a closed cake box stands on a
// little stool in front of him. Again and again he glances to the right, then to the left, as if afraid of being
// caught, and only then, eyes back on the box, lifts the lid a little further with the front hand while the back
// hand steadies the box. Once the lid is open he ducks a little to peek in, still glancing round now and then.
// Pure functions of the frames since the action started.
import type { ArmPose } from './motion';
import { reachFrontArm, type Point } from './scratchingHead';

/** One round of looking around and lifting the lid (frames, 3 s). */
export const PEEK_CYCLE_FRAMES = 90;
/** The lid is lifted in this many slow steps, one per round. */
export const LID_STEPS = 2;
/** Within a round the lid moves only between these frames, while he looks at the box. */
export const LID_LIFT_START_FRAME = 58;
export const LID_LIFT_END_FRAME = 86;
/** The fully opened lid stands this far up from the box (degrees). */
export const LID_OPEN_DEG = 42;

/** Where the eyes are during a round: right = 1, left = -1, the box = 0 (frame in the round, gaze). */
const GLANCE_KEYS: readonly { at: number; x: number }[] = [
  { at: 0, x: 0 },
  { at: 12, x: 1 },
  { at: 24, x: 1 },
  { at: 40, x: -1 },
  { at: 50, x: -1 },
  { at: 58, x: 0 },
  { at: PEEK_CYCLE_FRAMES, x: 0 },
];
/** Looking at the box the eyes go down this far (Face lihatY). */
export const BOX_GAZE_DOWN = 0.7;
/** The head tilts a little towards the side he glances at (degrees). */
export const GLANCE_TILT_DEG = 6;
/** Peeking into the opened box the head ducks towards it (rig px). */
export const PEEK_DUCK_PX = 7;

/** Cake box on its stool, in the child's body coordinates (rig px). */
export const BOX = { left: 96, top: 296, width: 80, height: 46 } as const;
/** The lid swings up round its left (hinge) corner. */
export const LID_HINGE: Point = { x: BOX.left, y: BOX.top };
/** The front hand holds the lid this far in from its free edge and just above it (rig px). */
const LID_GRIP_INSET_PX = 6;
const LID_GRIP_RISE_PX = 4;
/** The back hand rests on the left side of the box (rig px, body coordinates). */
const BOX_STEADY_HAND: Point = { x: 106, y: 306 };

/** Rig geometry: front shoulder, and the centre line used to mirror the back arm onto the front one. */
const FRONT_SHOULDER: Point = { x: 164, y: 216 };
const BACK_SHOULDER: Point = { x: 76, y: 216 };
const BODY_CENTRE_X = 120;

const DEG = 180 / Math.PI;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);

/** Frame within the current round (works for any frame, also negative ones). */
function frameInCycle(elapsed: number): number {
  return ((elapsed % PEEK_CYCLE_FRAMES) + PEEK_CYCLE_FRAMES) % PEEK_CYCLE_FRAMES;
}

/** Sideways gaze: 1 = glancing right, -1 = glancing left, 0 = eyes on the box; eased between the keys. */
export function glanceX(elapsed: number): number {
  const t = frameInCycle(elapsed);
  const next = GLANCE_KEYS.findIndex((key) => key.at > t);
  const from = GLANCE_KEYS[next - 1];
  const to = GLANCE_KEYS[next];
  return from.x + (to.x - from.x) * smoothstep((t - from.at) / (to.at - from.at));
}

/** How far the lid is open: 0 = closed .. 1 = fully open, lifted a step per round. */
export function lidOpen(elapsed: number): number {
  if (elapsed <= 0) return 0;
  const stepsDone = Math.floor(elapsed / PEEK_CYCLE_FRAMES);
  const step = smoothstep(clamp01((frameInCycle(elapsed) - LID_LIFT_START_FRAME) / (LID_LIFT_END_FRAME - LID_LIFT_START_FRAME)));
  return Math.min(1, (stepsDone + step) / LID_STEPS);
}

/** Lid angle above the box (degrees, positive = lifted). */
export function lidAngle(elapsed: number): number {
  return lidOpen(elapsed) * LID_OPEN_DEG;
}

/** Where the front hand holds the lid's free edge (body coordinates). */
export function lidGrip(elapsed: number): Point {
  const angle = lidAngle(elapsed) / DEG;
  const reach = BOX.width - LID_GRIP_INSET_PX;
  return { x: LID_HINGE.x + reach * Math.cos(angle), y: LID_HINGE.y - reach * Math.sin(angle) - LID_GRIP_RISE_PX };
}

/** Mirror a point across the body's centre line (the back arm is the front arm seen in a mirror). */
function mirror(point: Point): Point {
  return { x: 2 * BODY_CENTRE_X - point.x, y: point.y };
}

/** Arms: the front hand lifts the lid by its edge, the back hand steadies the box. */
export function peekArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  return {
    kiri: reachFrontArm(mirror(BACK_SHOULDER), mirror(BOX_STEADY_HAND)),
    kanan: reachFrontArm(FRONT_SHOULDER, lidGrip(elapsed)),
  };
}

export interface PeekLook {
  /** Face lihatX: the eyes glance sideways. */
  gazeX: number;
  /** Face lihatY: down at the box when not glancing. */
  gazeY: number;
  /** Head tilt towards the glance (degrees). */
  headTiltDeg: number;
  /** Head ducking to peek into the opened box (rig px). */
  headDuckPx: number;
}

/** Eyes and head: glancing round carefully, then peeking down into the box as the lid opens. */
export function peekLook(elapsed: number): PeekLook {
  const x = glanceX(elapsed);
  const atBox = 1 - Math.abs(x);
  return {
    gazeX: x,
    gazeY: atBox * BOX_GAZE_DOWN,
    headTiltDeg: x * GLANCE_TILT_DEG,
    headDuckPx: atBox * lidOpen(elapsed) * PEEK_DUCK_PX,
  };
}

/** A soft warm glow rises from the opening as the lid lifts (opacity). */
export const TREAT_GLOW_OPACITY = 0.55;

export function treatGlow(elapsed: number): number {
  return lidOpen(elapsed) * TREAT_GLOW_OPACITY;
}
