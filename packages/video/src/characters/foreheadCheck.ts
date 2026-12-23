// Mother checking the child's forehead for a fever (action 'checking-forehead'): she kneels at the child's height
// with the child standing at her right, slowly brings her right hand up beside the child's face, then gently lays
// the back of her hand on the forehead and keeps it there, feeling the warmth, while the hand rises and falls very
// softly with her breath. Her left hand rests in her lap. Pure functions of the frames since the action started,
// in Mother's kneeling rig (inside her kneel drop), unit-tested.
import type { Point } from './interactions';
import { mixPose, type ArmPose } from './motion';
import { LAP_POSE, MOTHER_RIGHT_SHOULDER, SHOULDERS_REST_POSE } from './holdingShoulders';
import { MOTHER_FOREARM, MOTHER_UPPER_ARM, reachPose } from './towelMotion';

/** The child stands this far to the right of Mother's centre (Mother's rig units): clear of her kneeling body. */
export const FOREHEAD_CHILD_OFFSET_RIG = 140;
/** Mother's head leans this far (degrees) towards the child whose forehead she feels. */
export const FOREHEAD_LEAN_DEG = 6;

/** Frames to bring the hand from her knee up beside the child's face. */
export const FOREHEAD_REACH_FRAMES = 40;
/** Frames to lay the hand slowly on the forehead, once it hovers beside the face. */
export const FOREHEAD_TOUCH_FRAMES = 26;
export const FOREHEAD_TOUCH_END = FOREHEAD_REACH_FRAMES + FOREHEAD_TOUCH_FRAMES;
/** While she feels the warmth, the hand rises and falls very softly with her breath (frames, rig units). */
const BREATH_PERIOD_FRAMES = 110;
export const BREATH_RIG = 1.5;

/** The middle of the child's forehead, just under the cap's fringe, a little towards Mother (child rig). */
const CHILD_FOREHEAD: Point = { x: 112, y: 106 };
/** Before touching, the hand hovers this far from the forehead, towards Mother and a little lower (child rig). */
const HOVER_OFFSET: Point = { x: -22, y: 10 };

const RIG_HEIGHT = 400;
const RIG_CENTRE_X = 120;
/** Mother is drawn this much lower while kneeling (same as MOTHER_KNEEL_DROP, rig units). */
const KNEEL_DROP_RIG = 80;
/** The child's size relative to Mother. */
const CHILD_TO_MOTHER_SCALE = 0.82 / 1.22;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);
const between = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/** A point of the child's rig in Mother's kneeling rig (the child stands on the same floor at her right). */
function fromChildRig(point: Point): Point {
  return {
    x: RIG_CENTRE_X + FOREHEAD_CHILD_OFFSET_RIG + (point.x - RIG_CENTRE_X) * CHILD_TO_MOTHER_SCALE,
    y: RIG_HEIGHT - (RIG_HEIGHT - point.y) * CHILD_TO_MOTHER_SCALE - KNEEL_DROP_RIG,
  };
}

/** The child's forehead in Mother's kneeling rig. */
export function childForehead(): Point {
  return fromChildRig(CHILD_FOREHEAD);
}

/** Where the hand waits beside the child's face before touching (Mother's kneeling rig). */
export function hoverPoint(): Point {
  return fromChildRig({ x: CHILD_FOREHEAD.x + HOVER_OFFSET.x, y: CHILD_FOREHEAD.y + HOVER_OFFSET.y });
}

/** How far the hand has come up from her knee, 0 (resting) .. 1 (beside the face). */
export function foreheadReach(elapsed: number): number {
  return smoothstep(clamp01(elapsed / FOREHEAD_REACH_FRAMES));
}

/** How far the hand is laid on the forehead, 0 (hovering beside it) .. 1 (resting on it). */
export function foreheadTouch(elapsed: number): number {
  return smoothstep(clamp01((elapsed - FOREHEAD_REACH_FRAMES) / FOREHEAD_TOUCH_FRAMES));
}

/** Very soft rise and fall of the resting hand with her breath (rig units, down positive). */
export function breathSway(elapsed: number): number {
  const feeling = Math.max(0, elapsed - FOREHEAD_TOUCH_END);
  return Math.sin((feeling / BREATH_PERIOD_FRAMES) * 2 * Math.PI) * BREATH_RIG;
}

/** Where Mother's right hand is now (her kneeling rig): hovering beside the face, then on the forehead. */
export function foreheadHandTarget(elapsed: number): Point {
  const point = between(hoverPoint(), childForehead(), foreheadTouch(elapsed));
  return { x: point.x, y: point.y + breathSway(elapsed) };
}

/** Mother's arms: the right one lays the back of the hand on the child's forehead, the left one rests in her lap. */
export function checkingForeheadArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const target = foreheadHandTarget(elapsed);
  // the right arm is drawn mirrored: mirror the target around the shoulder to use the unmirrored convention
  const mirrored = { x: 2 * MOTHER_RIGHT_SHOULDER.x - target.x, y: target.y };
  const onForehead = reachPose(MOTHER_RIGHT_SHOULDER, mirrored, MOTHER_UPPER_ARM, MOTHER_FOREARM);
  const reach = foreheadReach(elapsed);
  return { kiri: mixPose(SHOULDERS_REST_POSE, LAP_POSE, reach), kanan: mixPose(SHOULDERS_REST_POSE, onForehead, reach) };
}
