// Mamas hiding his toothbrush under the pillow (action 'hiding-toothbrush-under-pillow'): he stands behind a bed,
// a blue toothbrush in his front hand. First he glances to the right and to the left, as if afraid of being seen;
// then the back hand lifts the near end of the pillow, the front hand slips the toothbrush into the gap and lets
// go, the pillow is lowered over it, and both hands gently pat the pillow neat again, one after the other.
// Pure functions of the frames since the action started.
import type { ArmPose } from './motion';
import { reachFrontArm, type Point } from './scratchingHead';

/** Timeline (frames since the action started, 30 fps). */
export const GLANCE_END_FRAME = 66;
const REACH_START_FRAME = 58;
const REACH_END_FRAME = 84;
const LIFT_END_FRAME = 114;
const SLIP_DOWN_END_FRAME = 142;
const PUSH_END_FRAME = 162;
/** The front hand lets go of the toothbrush here; it stays under the pillow from now on. */
export const BRUSH_RELEASE_FRAME = 166;
const LOWER_END_FRAME = 200;
const FRONT_TO_PAT_END_FRAME = 192;
const BACK_TO_PAT_END_FRAME = 216;
/** Each hand pats the pillow this many times, the back hand half a pat after the front one. */
export const PAT_COUNT = 3;
export const PAT_PERIOD_FRAMES = 24;
export const PAT_START_FRAME = 216;
const BACK_PAT_DELAY_FRAMES = PAT_PERIOD_FRAMES / 2;
export const PAT_END_FRAME = PAT_START_FRAME + PAT_COUNT * PAT_PERIOD_FRAMES + BACK_PAT_DELAY_FRAMES;
/** After patting he slowly looks up, satisfied. */
const LOOK_UP_FRAMES = 20;

/** Bed in front of him and the pillow lying on it, in the child's body coordinates (rig px). */
export const MATTRESS_TOP_Y = 306;
export const PILLOW = { length: 108, height: 26 } as const;
/** The pillow tips up round its far (screen-right) bottom corner. */
export const PILLOW_HINGE: Point = { x: 200, y: MATTRESS_TOP_Y };
/** The near end of the pillow is lifted this far (degrees). */
export const PILLOW_LIFT_DEG = 22;
/** The back hand holds the near end here (pillow coordinates: from the hinge, x to the left is negative). */
const PILLOW_GRIP_LOCAL: Point = { x: -102, y: -20 };

/** Hands at rest and on their way (body coordinates, rig px). */
const BACK_REST_PALM: Point = { x: 84, y: 308 };
const BRUSH_HOLD_PALM: Point = { x: 140, y: 272 };
const BRUSH_ENTRY_PALM: Point = { x: 120, y: 298 };
/** Pushed in, the toothbrush lies flat on the mattress under the pillow. */
export const BRUSH_HIDDEN_PALM: Point = { x: 136, y: 302 };
/** Where the palms pat the top of the lowered pillow, and how high they lift between pats (rig px). */
const FRONT_PAT_PALM: Point = { x: 166, y: 278 };
const BACK_PAT_PALM: Point = { x: 110, y: 278 };
export const PAT_LIFT_PX = 10;

/** Rig geometry: front shoulder, and the centre line used to mirror the back arm onto the front one. */
const FRONT_SHOULDER: Point = { x: 164, y: 216 };
const BACK_SHOULDER: Point = { x: 76, y: 216 };
const BODY_CENTRE_X = 120;

/** Where the eyes are while glancing round: right = 1, left = -1, the pillow = 0 (frame, gaze). */
const GLANCE_KEYS: readonly { at: number; x: number }[] = [
  { at: 0, x: 0 },
  { at: 12, x: 1 },
  { at: 26, x: 1 },
  { at: 42, x: -1 },
  { at: 54, x: -1 },
  { at: GLANCE_END_FRAME, x: 0 },
];
/** Looking at the pillow the eyes go down this far (Face lihatY). */
export const PILLOW_GAZE_DOWN = 0.7;
/** The head tilts a little towards the side he glances at (degrees). */
export const GLANCE_TILT_DEG = 6;

const DEG = 180 / Math.PI;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);
const progress = (elapsed: number, start: number, end: number): number => smoothstep(clamp01((elapsed - start) / (end - start)));
const mixPoint = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/** Sideways gaze while glancing round: 1 = right, -1 = left, 0 = at the pillow; eased between the keys. */
export function glanceX(elapsed: number): number {
  if (elapsed <= 0 || elapsed >= GLANCE_END_FRAME) return 0;
  const next = GLANCE_KEYS.findIndex((key) => key.at > elapsed);
  const from = GLANCE_KEYS[next - 1];
  const to = GLANCE_KEYS[next];
  return from.x + (to.x - from.x) * smoothstep((elapsed - from.at) / (to.at - from.at));
}

/** How far the near end of the pillow is lifted (degrees): up while slipping the brush in, then down again. */
export function pillowLiftDeg(elapsed: number): number {
  const up = progress(elapsed, REACH_END_FRAME, LIFT_END_FRAME);
  const down = progress(elapsed, BRUSH_RELEASE_FRAME, LOWER_END_FRAME);
  return PILLOW_LIFT_DEG * up * (1 - down);
}

/** Where the back hand holds the near end of the (lifted) pillow, in body coordinates. */
export function pillowGrip(elapsed: number): Point {
  const angle = pillowLiftDeg(elapsed) / DEG;
  const { x, y } = PILLOW_GRIP_LOCAL;
  return {
    x: PILLOW_HINGE.x + x * Math.cos(angle) - y * Math.sin(angle),
    y: PILLOW_HINGE.y + x * Math.sin(angle) + y * Math.cos(angle),
  };
}

/** Whether the toothbrush has been let go and lies hidden under the pillow. */
export function isBrushHidden(elapsed: number): boolean {
  return elapsed >= BRUSH_RELEASE_FRAME;
}

/** Height of one gentle pat: 0 on the pillow .. PAT_LIFT_PX at the top, over the hand's own pat window. */
export function patLiftPx(elapsed: number, delayFrames: number): number {
  const t = elapsed - PAT_START_FRAME - delayFrames;
  if (t <= 0 || t >= PAT_COUNT * PAT_PERIOD_FRAMES) return 0;
  return (PAT_LIFT_PX * (1 - Math.cos((2 * Math.PI * t) / PAT_PERIOD_FRAMES))) / 2;
}

const lifted = (palm: Point, liftPx: number): Point => ({ x: palm.x, y: palm.y - liftPx });

/** The front palm: holds the brush at the chest, slips it under the pillow, then pats the pillow. */
export function frontPalmTarget(elapsed: number): Point {
  const down = mixPoint(BRUSH_HOLD_PALM, BRUSH_ENTRY_PALM, progress(elapsed, LIFT_END_FRAME, SLIP_DOWN_END_FRAME));
  const pushed = mixPoint(down, BRUSH_HIDDEN_PALM, progress(elapsed, SLIP_DOWN_END_FRAME, PUSH_END_FRAME));
  const toPat = mixPoint(pushed, FRONT_PAT_PALM, progress(elapsed, BRUSH_RELEASE_FRAME, FRONT_TO_PAT_END_FRAME));
  return lifted(toPat, patLiftPx(elapsed, 0));
}

/** The back palm: hangs, takes the near end of the pillow and lifts it, lowers it, then pats the pillow. */
export function backPalmTarget(elapsed: number): Point {
  const onPillow = mixPoint(BACK_REST_PALM, pillowGrip(elapsed), progress(elapsed, REACH_START_FRAME, REACH_END_FRAME));
  const toPat = mixPoint(onPillow, BACK_PAT_PALM, progress(elapsed, LOWER_END_FRAME, BACK_TO_PAT_END_FRAME));
  return lifted(toPat, patLiftPx(elapsed, BACK_PAT_DELAY_FRAMES));
}

/** Mirror a point across the body's centre line (the back arm is the front arm seen in a mirror). */
function mirror(point: Point): Point {
  return { x: 2 * BODY_CENTRE_X - point.x, y: point.y };
}

/** Arms: the back hand lifts the pillow's end and later pats, the front hand hides the brush and then pats. */
export function hidingBrushArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  return {
    kiri: reachFrontArm(mirror(BACK_SHOULDER), mirror(backPalmTarget(elapsed))),
    kanan: reachFrontArm(FRONT_SHOULDER, frontPalmTarget(elapsed)),
  };
}

export interface HidingLook {
  /** Face lihatX: the eyes glance sideways. */
  gazeX: number;
  /** Face lihatY: down at the pillow, up again once it is neat. */
  gazeY: number;
  /** Head tilt towards the glance (degrees). */
  headTiltDeg: number;
}

/** Eyes and head: glancing right and left, then on the pillow, then looking up satisfied after patting. */
export function hidingLook(elapsed: number): HidingLook {
  const x = glanceX(elapsed);
  const lookUp = progress(elapsed, PAT_END_FRAME, PAT_END_FRAME + LOOK_UP_FRAMES);
  return {
    gazeX: x,
    gazeY: (1 - Math.abs(x)) * PILLOW_GAZE_DOWN * (1 - lookUp),
    headTiltDeg: x * GLANCE_TILT_DEG,
  };
}
