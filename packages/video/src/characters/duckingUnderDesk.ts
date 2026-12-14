// Ducking under a desk (action 'ducking-under-desk'): Mamas crouches under a sturdy wooden study desk, his head
// ducked low; one hand slowly comes up to cover his head while the other grips the desk's leg tightly. Mother
// kneels beside the desk, ducking her head too with both hands over it. Pure functions of the frames since the
// action started, in Mamas's 240×400 rig (Mother's arms in her own rig), unit-tested.
import { mixPose, type ArmPose } from './motion';
import { reachFrontArm } from './scratchingHead';
import { MOTHER_FOREARM, MOTHER_UPPER_ARM, reachPose } from './towelMotion';

export interface Point {
  x: number;
  y: number;
}

/** Without a known start both are already ducked down. */
export const FULLY_DUCKED = Number.POSITIVE_INFINITY;
/** Frames to duck down and bring the hands into place, slowly. */
export const DUCK_FRAMES = 24;

/** A head drawing: the point it turns and scales around, and how much bigger it is drawn. */
export interface HeadRig {
  pivot: Point;
  scale: number;
}

/** The child's head and shoulders (see Mamas.tsx), arms hanging relaxed before ducking. */
export const CHILD_HEAD: HeadRig = { pivot: { x: 120, y: 196 }, scale: 1.14 };
export const CHILD_BACK_SHOULDER: Point = { x: 76, y: 216 };
export const CHILD_FRONT_SHOULDER: Point = { x: 164, y: 216 };
const CHILD_REST_POSE: ArmPose = { bahu: 7, siku: 6 };
/** Crouched, the child's body is drawn this much lower, as when sitting (rig px, see Mamas.tsx). */
export const CHILD_CROUCH_DROP_PX = 64;
/** Fully ducked: the head sinks and tilts towards the covering hand, whose shoulder shrugs up (px, degrees). */
export const CHILD_HEAD_DUCK_PX = 26;
export const CHILD_HEAD_TILT_DEG = 12;
export const CHILD_SHOULDER_LIFT_PX = 12;
/** Spot on the side of the cap the front hand covers (head drawing coordinates). */
export const CAP_COVER_SPOT: Point = { x: 172, y: 86 };

/** The study desk in Mamas's rig: its top above his ducked head, a leg either side of him (rig px). */
export const DESK = { left: -10, right: 262, topY: 70, topThicknessPx: 20, legWidthPx: 22, floorY: 392 } as const;
export const DESK_LEFT_LEG_X = DESK.left + 30;
export const DESK_RIGHT_LEG_X = DESK.right - 30;
/** Where the back hand grips the left desk leg (Mamas's rig px, on stage). */
export const DESK_GRIP_Y = 318;

/** Mother kneels to the right of the desk; her rig is drawn this much bigger than Mamas's (1.22 / 0.82). */
export const MOTHER_BESIDE_X = 400;
const RIG_CENTRE_X = 120;
export const MOTHER_TO_CHILD_SCALE = 1.22 / 0.82;
/** Mother's head and shoulders (see Mother.tsx), and how far her palm's centre lies past the wrist. */
export const MOTHER_HEAD: HeadRig = { pivot: { x: 120, y: 180 }, scale: 1.12 };
export const MOTHER_LEFT_SHOULDER: Point = { x: 74, y: 196 };
export const MOTHER_RIGHT_SHOULDER: Point = { x: 166, y: 196 };
const MOTHER_FOREARM_TO_PALM = MOTHER_FOREARM + 8;
const MOTHER_REST_POSE: ArmPose = { bahu: 6, siku: 8 };
export const MOTHER_HEAD_DUCK_PX = 24;
/** Spots on top of her headscarf her two hands cover (head drawing coordinates). */
export const MOTHER_HEAD_LEFT_SPOT: Point = { x: 94, y: 62 };
export const MOTHER_HEAD_RIGHT_SPOT: Point = { x: 146, y: 62 };

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);
const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

/** How far down they have ducked, 0 (upright, hands down) .. 1 (ducked, hands in place). */
export function duckProgress(elapsed: number): number {
  return smoothstep(clamp01(elapsed / DUCK_FRAMES));
}

/** Where a point drawn on a head ends up on the body, after the head's scale, tilt and duck. */
export function headPointOnBody(point: Point, head: HeadRig, tiltDeg: number, duckPx: number): Point {
  const dx = (point.x - head.pivot.x) * head.scale;
  const dy = (point.y - head.pivot.y) * head.scale;
  const cos = Math.cos(toRadians(tiltDeg));
  const sin = Math.sin(toRadians(tiltDeg));
  return { x: head.pivot.x + dx * cos - dy * sin, y: head.pivot.y + dx * sin + dy * cos + duckPx };
}

/** The child's ducked head and shrugged front shoulder now. */
export interface ChildDuck {
  dropPx: number;
  tiltDeg: number;
  shoulderLiftPx: number;
}

export function childDuck(elapsed: number): ChildDuck {
  const t = duckProgress(elapsed);
  return { dropPx: CHILD_HEAD_DUCK_PX * t, tiltDeg: CHILD_HEAD_TILT_DEG * t, shoulderLiftPx: CHILD_SHOULDER_LIFT_PX * t };
}

/** Where the front hand covers the cap, following the ducking head (body coordinates). */
export function capCoverTarget(elapsed: number): Point {
  const duck = childDuck(elapsed);
  return headPointOnBody(CAP_COVER_SPOT, CHILD_HEAD, duck.tiltDeg, duck.dropPx);
}

/** Where the back hand grips the desk leg, in the crouched body's coordinates. */
export function deskGripOnBody(): Point {
  return { x: DESK_LEFT_LEG_X, y: DESK_GRIP_Y - CHILD_CROUCH_DROP_PX };
}

/** Both arms: the front hand covers the head, the back hand grips the desk leg, coming up slowly. */
export function duckingChildArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const t = duckProgress(elapsed);
  const shoulder = { x: CHILD_FRONT_SHOULDER.x, y: CHILD_FRONT_SHOULDER.y - childDuck(elapsed).shoulderLiftPx };
  const cover = reachFrontArm(shoulder, capCoverTarget(elapsed));
  // the back arm is drawn unmirrored: mirror its grip around the shoulder to use the front arm's reach
  const grip = deskGripOnBody();
  const hold = reachFrontArm(CHILD_BACK_SHOULDER, { x: 2 * CHILD_BACK_SHOULDER.x - grip.x, y: grip.y });
  return { kiri: mixPose(CHILD_REST_POSE, hold, t), kanan: mixPose(CHILD_REST_POSE, cover, t) };
}

/** How far Mother's head sinks now (rig px). */
export function motherDuckPx(elapsed: number): number {
  return MOTHER_HEAD_DUCK_PX * duckProgress(elapsed);
}

/** Where Mother's two hands rest on her ducking head (her rig, body coordinates). */
export function motherHandTargets(elapsed: number): { left: Point; right: Point } {
  const duckPx = motherDuckPx(elapsed);
  return {
    left: headPointOnBody(MOTHER_HEAD_LEFT_SPOT, MOTHER_HEAD, 0, duckPx),
    right: headPointOnBody(MOTHER_HEAD_RIGHT_SPOT, MOTHER_HEAD, 0, duckPx),
  };
}

/** Mother's arms: both hands come up slowly and cover the top of her head. */
export function motherDuckArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const { left, right } = motherHandTargets(elapsed);
  const leftPose = reachPose(MOTHER_LEFT_SHOULDER, left, MOTHER_UPPER_ARM, MOTHER_FOREARM_TO_PALM);
  // the right arm is drawn mirrored: mirror its target around the shoulder to use the unmirrored convention
  const mirrored = { x: 2 * MOTHER_RIGHT_SHOULDER.x - right.x, y: right.y };
  const rightPose = reachPose(MOTHER_RIGHT_SHOULDER, mirrored, MOTHER_UPPER_ARM, MOTHER_FOREARM_TO_PALM);
  const t = duckProgress(elapsed);
  return { kiri: mixPose(MOTHER_REST_POSE, leftPose, t), kanan: mixPose(MOTHER_REST_POSE, rightPose, t) };
}

/** Where Mother's rig sits in Mamas's rig: beside the desk, scaled to her size around her feet. */
export function motherBesideTransform(): string {
  return `translate(${MOTHER_BESIDE_X} ${DESK.floorY}) scale(${MOTHER_TO_CHILD_SCALE}) translate(${-RIG_CENTRE_X} ${-DESK.floorY})`;
}
