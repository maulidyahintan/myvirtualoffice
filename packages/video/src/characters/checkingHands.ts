// Mother checking the child's hands (action 'checking-child-hands'): she kneels at the child's height with the
// child standing at her right, brings her right hand under the child's hands, gently lifts them to chest height and
// then slowly turns them over, so the palms and the chocolate-smeared fingers face up. The child's arms follow her
// hand; her left hand rests in her lap. Pure functions of the frames since the action started, unit-tested.
// Mother's points are in her kneeling rig (inside her kneel drop), the child's in the child's rig (240×400).
import type { Point } from './interactions';
import { mixPose, type ArmPose } from './motion';
import { LAP_POSE, MOTHER_RIGHT_SHOULDER, SHOULDERS_REST_POSE } from './holdingShoulders';
import { MOTHER_FOREARM, MOTHER_UPPER_ARM, reachPose } from './towelMotion';

/** The child stands this far to the right of Mother's centre (Mother's rig units): clear of her kneeling body. */
export const CHECK_CHILD_OFFSET_RIG = 150;
/** Mother's head leans this far (degrees) towards the hands she looks at. */
export const CHECK_LEAN_DEG = 7;

/** Frames for Mother's hand to come under the child's hands, which come forward a little to meet it. */
export const CHECK_REACH_FRAMES = 30;
/** Frames to lift the hands gently from the waist to chest height, once her hand is under them. */
export const CHECK_LIFT_FRAMES = 36;
/** A short look before the hands are turned over, then the slow turn itself (frames). */
const FLIP_PAUSE_FRAMES = 8;
export const CHECK_FLIP_FRAMES = 30;
export const CHECK_LIFT_END = CHECK_REACH_FRAMES + CHECK_LIFT_FRAMES;
export const CHECK_FLIP_START = CHECK_LIFT_END + FLIP_PAUSE_FRAMES;
export const CHECK_FLIP_END = CHECK_FLIP_START + CHECK_FLIP_FRAMES;
/** While she looks at the fingers, the hands sway up and down very slowly (frames, child rig units). */
const SWAY_PERIOD_FRAMES = 120;
export const SWAY_RIG = 3;

/** The child's shoulders and arm lengths (child rig, see Mamas.tsx). */
export const CHILD_LEFT_SHOULDER: Point = { x: 76, y: 216 };
export const CHILD_RIGHT_SHOULDER: Point = { x: 164, y: 216 };
export const CHILD_UPPER_ARM = 50;
export const CHILD_FOREARM = 44;

/**
 * Where the child's wrists are (child rig): held low in front of the waist, then lifted to chest height towards
 * Mother. The screen-left hand reaches out towards her, the other one comes across the chest beside it.
 */
const LEFT_WRIST_LOW: Point = { x: 48, y: 290 };
const LEFT_WRIST_HIGH: Point = { x: 22, y: 246 };
const RIGHT_WRIST_LOW: Point = { x: 114, y: 290 };
const RIGHT_WRIST_HIGH: Point = { x: 84, y: 254 };
/** Mother's palm holds the child's hands from below, just under the near wrist (child rig offset from the wrist). */
const SUPPORT_BELOW_WRIST: Point = { x: 26, y: 20 };

/** The child's arms hanging relaxed before Mother takes the hands. */
export const CHILD_REST_ARM: ArmPose = { bahu: 7, siku: 6 };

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
export function childToMotherRig(point: Point): Point {
  return {
    x: RIG_CENTRE_X + CHECK_CHILD_OFFSET_RIG + (point.x - RIG_CENTRE_X) * CHILD_TO_MOTHER_SCALE,
    y: RIG_HEIGHT - (RIG_HEIGHT - point.y) * CHILD_TO_MOTHER_SCALE - KNEEL_DROP_RIG,
  };
}

/** How far Mother's hand has come under the child's hands, 0 (resting) .. 1 (holding them). */
export function checkReach(elapsed: number): number {
  return smoothstep(clamp01(elapsed / CHECK_REACH_FRAMES));
}

/** How far the hands are lifted, 0 (at the waist) .. 1 (at chest height). */
export function checkLift(elapsed: number): number {
  return smoothstep(clamp01((elapsed - CHECK_REACH_FRAMES) / CHECK_LIFT_FRAMES));
}

/** How far the child's hands are turned over, 0 (backs up) .. 1 (palms up, the chocolate fingers showing). */
export function handFlip(elapsed: number): number {
  return smoothstep(clamp01((elapsed - CHECK_FLIP_START) / CHECK_FLIP_FRAMES));
}

/** Very slow up-and-down sway of the held hands once they are turned over (child rig units, down positive). */
export function handSway(elapsed: number): number {
  const looking = Math.max(0, elapsed - CHECK_FLIP_END);
  return Math.sin((looking / SWAY_PERIOD_FRAMES) * 2 * Math.PI) * SWAY_RIG;
}

/** Where the child's two wrists are now (child rig). */
export function childWrists(elapsed: number): { left: Point; right: Point } {
  const lift = checkLift(elapsed);
  const sway = handSway(elapsed);
  const left = between(LEFT_WRIST_LOW, LEFT_WRIST_HIGH, lift);
  const right = between(RIGHT_WRIST_LOW, RIGHT_WRIST_HIGH, lift);
  return { left: { x: left.x, y: left.y + sway }, right: { x: right.x, y: right.y + sway } };
}

/** The child's arms: from hanging, to held out to Mother, then following her hand up. */
export function checkedChildArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const { left, right } = childWrists(elapsed);
  const leftHeld = reachPose(CHILD_LEFT_SHOULDER, left, CHILD_UPPER_ARM, CHILD_FOREARM);
  // the right arm is drawn mirrored: mirror the target around the shoulder to use the unmirrored convention
  const rightMirrored = { x: 2 * CHILD_RIGHT_SHOULDER.x - right.x, y: right.y };
  const rightHeld = reachPose(CHILD_RIGHT_SHOULDER, rightMirrored, CHILD_UPPER_ARM, CHILD_FOREARM);
  const reach = checkReach(elapsed);
  return { kiri: mixPose(CHILD_REST_ARM, leftHeld, reach), kanan: mixPose(CHILD_REST_ARM, rightHeld, reach) };
}

/** Where Mother's right hand is now (her kneeling rig): just under the child's near wrist. */
export function supportTarget(elapsed: number): Point {
  const { left } = childWrists(elapsed);
  return childToMotherRig({ x: left.x + SUPPORT_BELOW_WRIST.x, y: left.y + SUPPORT_BELOW_WRIST.y });
}

/** Mother's arms: the right one comes under the child's hands and lifts them, the left one rests in her lap. */
export function checkingHandsArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const target = supportTarget(elapsed);
  const mirrored = { x: 2 * MOTHER_RIGHT_SHOULDER.x - target.x, y: target.y };
  const holding = reachPose(MOTHER_RIGHT_SHOULDER, mirrored, MOTHER_UPPER_ARM, MOTHER_FOREARM);
  const reach = checkReach(elapsed);
  return { kiri: mixPose(SHOULDERS_REST_POSE, LAP_POSE, reach), kanan: mixPose(SHOULDERS_REST_POSE, holding, reach) };
}
