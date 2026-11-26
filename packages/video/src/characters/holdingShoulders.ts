// Mother holding the child's shoulder (action 'holding-shoulders'): she kneels at the child's height with the
// child standing beside her at her right, clear of her body, slowly brings her right hand up and rests it on the
// child's near shoulder with a slow, soft rub while she talks quietly; her other hand stays in her lap (reaching
// across her chest for the far shoulder looked odd from the front, and the child stood half hidden behind her).
// Pure functions of the frames since the action started, in Mother's kneeling rig (inside her kneel drop),
// unit-tested.
import type { Point } from './interactions';
import { mixPose, type ArmPose } from './motion';
import { MOTHER_FOREARM, MOTHER_UPPER_ARM, reachPose } from './towelMotion';

/**
 * The child stands this far to the right of Mother's centre, in Mother's rig units (240×400 rig): clear of her
 * kneeling body, yet within reach of her right arm.
 */
export const SHOULDERS_CHILD_OFFSET_RIG = 150;
/** The hand rests just on the outer shoulder (Mother's rig units). */
const HAND_ON_SHOULDER: Point = { x: 4, y: 0 };
/** Mother's head leans this far (degrees) towards the child she holds. */
export const SHOULDERS_LEAN_DEG = 5;

/** Mother's shoulders in her rig (see Mother.tsx). */
export const MOTHER_LEFT_SHOULDER: Point = { x: 74, y: 196 };
export const MOTHER_RIGHT_SHOULDER: Point = { x: 166, y: 196 };

const RIG_HEIGHT = 400;
const RIG_CENTRE_X = 120;
/** Mother is drawn this much lower while kneeling (same as MOTHER_KNEEL_DROP, rig units). */
const KNEEL_DROP_RIG = 80;
/**
 * Where Mother holds the child, in the child's rig: the outer edge of the near shoulder, where it meets the upper
 * arm. The top of the shoulder lies under the child's big cheek seen from the front, so a hand there sat on the
 * face. The child's size relative to Mother is 0.82 / 1.22.
 */
const CHILD_NEAR_SHOULDER: Point = { x: 66, y: 228 };
const CHILD_FAR_SHOULDER: Point = { x: 160, y: 208 };
const CHILD_TO_MOTHER_SCALE = 0.82 / 1.22;

/** Frames to bring both hands slowly from her lap to the child's shoulders. */
export const SHOULDERS_REACH_FRAMES = 30;
/** A slow, soft rub of the hands on the shoulders (frames, rig units). */
const RUB_PERIOD_FRAMES = 90;
export const RUB_RIG = 3;

/** Both arms resting on her knees before she reaches out. */
export const SHOULDERS_REST_POSE: ArmPose = { bahu: 10, siku: -30 };
/** The hand that stays behind rests in her lap: the elbow bent and the forearm turned in over her knees. */
export const LAP_POSE: ArmPose = { bahu: -4, siku: -72 };

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);

/** A point of the child's rig in Mother's kneeling rig (the child stands on the same floor at her right). */
function fromChildRig(point: Point): Point {
  return {
    x: RIG_CENTRE_X + SHOULDERS_CHILD_OFFSET_RIG + (point.x - RIG_CENTRE_X) * CHILD_TO_MOTHER_SCALE,
    y: RIG_HEIGHT - (RIG_HEIGHT - point.y) * CHILD_TO_MOTHER_SCALE - KNEEL_DROP_RIG,
  };
}

/** The child's two shoulders in Mother's kneeling rig: the one nearer to Mother and the far one. */
export function childShoulders(): { near: Point; far: Point } {
  return { near: fromChildRig(CHILD_NEAR_SHOULDER), far: fromChildRig(CHILD_FAR_SHOULDER) };
}

/** How far the hands have come to the shoulders, 0 (resting) .. 1 (on the shoulders). */
export function shouldersReach(elapsed: number): number {
  return smoothstep(clamp01(elapsed / SHOULDERS_REACH_FRAMES));
}

/** Small slow sideways rub of the hands once they rest on the shoulders (rig units). */
export function shoulderRub(elapsed: number): number {
  const holding = Math.max(0, elapsed - SHOULDERS_REACH_FRAMES);
  return Math.sin((holding / RUB_PERIOD_FRAMES) * 2 * Math.PI) * RUB_RIG;
}

/** Where the right hand rests now: on top of the child's near shoulder, rubbing softly. */
export function handTarget(elapsed: number): Point {
  const { near } = childShoulders();
  return { x: near.x + HAND_ON_SHOULDER.x + shoulderRub(elapsed), y: near.y + HAND_ON_SHOULDER.y };
}

/** The right arm (towards the child) reaches for the near shoulder; the left hand stays resting in her lap. */
export function holdingShouldersArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const target = handTarget(elapsed);
  // the right arm is drawn mirrored: mirror the target around the shoulder to use the unmirrored convention
  const mirrored = { x: 2 * MOTHER_RIGHT_SHOULDER.x - target.x, y: target.y };
  const rightOnShoulder = reachPose(MOTHER_RIGHT_SHOULDER, mirrored, MOTHER_UPPER_ARM, MOTHER_FOREARM);
  const reach = shouldersReach(elapsed);
  return { kiri: mixPose(SHOULDERS_REST_POSE, LAP_POSE, reach), kanan: mixPose(SHOULDERS_REST_POSE, rightOnShoulder, reach) };
}
