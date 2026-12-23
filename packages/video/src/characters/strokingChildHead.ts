// Mother stroking the sleeping child's head (action 'stroking-child-head'): she sits on the edge of a bed, Mamas
// asleep on it at her right with his head on the pillow next to her, and her right hand slowly strokes his head
// again and again, from the crown towards the forehead, lifting softly on the way back. Pure functions of the frames
// since the action started, in Mother's rig, unit-tested.
import type { Point } from './interactions';
import { mixPose, type ArmPose } from './motion';
import { MOTHER_FOREARM, MOTHER_UPPER_ARM, TOWEL_SHOULDER, reachPose } from './towelMotion';

/** The sleeping child is drawn at a child's size relative to Mother (0.82 / 1.22). */
export const BEDSIDE_CHILD_SCALE = 0.82 / 1.22;
/** Where the child's rig origin lands in Mother's rig, so his head lies just right of her (rig px). */
export const BEDSIDE_CHILD_ORIGIN: Point = { x: 330, y: 76 };
/** The bed and child reach far to her right: the whole picture moves left to stay centred (rig px). */
export const STROKE_PICTURE_SHIFT_X = -110;

/** The bed she sits on: mattress top, its left and right ends, thickness and legs, in Mother's rig (px). */
export const BEDSIDE_BED = { left: 150, right: 490, mattressTop: 342, mattressHeight: 30, floorY: 392 } as const;

/** Mother sits this much lower than standing, as when kneeling (same as MOTHER_KNEEL_DROP, rig px). */
const SITTING_DROP_RIG = 80;
/** Her head leans this far (degrees) towards the child. */
export const STROKE_LEAN_DEG = 8;

/**
 * The stroked part of the lying child's head (the hair under the cap, facing up), in the child's lying rig: the
 * middle of the stroke, how far it goes each way, and how much lower the round head is at the ends (px).
 */
const HEAD_STROKE_CENTRE: Point = { x: -118, y: 230 };
const HEAD_STROKE_HALF_LENGTH = 26;
const HEAD_CURVE_DROP = 12;
/** On the way back the hand lifts a little off the hair (child rig px). */
const STROKE_LIFT = 8;

/** Frames to bring the hand from her lap to his head. */
export const STROKE_REACH_FRAMES = 30;
/** One slow stroke there and back (about three seconds at 30 fps). */
export const STROKE_PERIOD_FRAMES = 96;

/** Her arm hanging relaxed before reaching, and the left hand resting in her lap. */
export const STROKE_REST_POSE: ArmPose = { bahu: 6, siku: 8 };
export const LAP_REST_POSE: ArmPose = { bahu: 10, siku: -34 };

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);

/** A point of the lying child's rig in Mother's rig (outside her sitting drop). */
export function childToMother(point: Point): Point {
  return { x: BEDSIDE_CHILD_ORIGIN.x + point.x * BEDSIDE_CHILD_SCALE, y: BEDSIDE_CHILD_ORIGIN.y + point.y * BEDSIDE_CHILD_SCALE };
}

/** SVG transform that places the child's picture on the bed beside Mother. */
export function bedsideChildTransform(): string {
  return `translate(${BEDSIDE_CHILD_ORIGIN.x} ${BEDSIDE_CHILD_ORIGIN.y}) scale(${BEDSIDE_CHILD_SCALE})`;
}

/** How far the hand has come to his head, 0 (in her lap) .. 1 (on the hair). */
export function strokeReach(elapsed: number): number {
  return smoothstep(clamp01(elapsed / STROKE_REACH_FRAMES));
}

/** Angle (radians) within the current stroke, 0 at the crown when the hand arrives. */
function strokeAngle(elapsed: number): number {
  return (Math.max(0, elapsed - STROKE_REACH_FRAMES) / STROKE_PERIOD_FRAMES) * 2 * Math.PI;
}

/** Where along the head the hand is: -1 (crown) .. 1 (forehead), easing in and out at both ends. */
export function strokePosition(elapsed: number): number {
  return -Math.cos(strokeAngle(elapsed));
}

/** How far the hand is lifted off the hair, 0 (on it, stroking forwards) .. 1 (lifted, halfway back). */
export function strokeLift(elapsed: number): number {
  const sine = Math.sin(strokeAngle(elapsed));
  return sine < 0 ? sine * sine : 0;
}

/** The hand on the child's head, in the lying child's rig. */
export function strokeTargetOnChild(elapsed: number): Point {
  const along = strokePosition(elapsed);
  return {
    x: HEAD_STROKE_CENTRE.x + along * HEAD_STROKE_HALF_LENGTH,
    y: HEAD_STROKE_CENTRE.y + along * along * HEAD_CURVE_DROP - strokeLift(elapsed) * STROKE_LIFT,
  };
}

/** Mother's right (mirrored) arm stroking the child's head, in her sitting rig. */
export function strokeArm(elapsed: number): ArmPose {
  const onStage = childToMother(strokeTargetOnChild(elapsed));
  // the arms are drawn inside her sitting drop; the right arm is mirrored around the shoulder
  const target = { x: 2 * TOWEL_SHOULDER.x - onStage.x, y: onStage.y - SITTING_DROP_RIG };
  const onHead = reachPose(TOWEL_SHOULDER, target, MOTHER_UPPER_ARM, MOTHER_FOREARM);
  return mixPose(STROKE_REST_POSE, onHead, strokeReach(elapsed));
}

/** Both arms: the right one strokes the child's head, the left one rests in her lap. */
export function strokeArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  return { kiri: LAP_REST_POSE, kanan: strokeArm(elapsed) };
}
