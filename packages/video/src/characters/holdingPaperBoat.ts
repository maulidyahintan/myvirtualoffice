// Mamas sitting on the bed with a get-well paper boat (action 'holding-paper-boat'): the boat rests in his front
// hand on the knees, he slowly lifts it to his chest in both hands and looks at it smiling, swaying it a little;
// then the front hand carries it out to the pillow beside him and sets it down gently, and both hands come back to
// rest on the knees while he keeps smiling at it. Pure functions of the frames since the action started, unit-tested.
import { mixPose, type ArmPose } from './motion';

/** Timeline (frames since the action started): a short pause, the slow lift, looking at it, carrying it to the pillow. */
export const BOAT_START_FRAMES = 12;
export const BOAT_LIFT_FRAMES = 36;
export const BOAT_LOOK_FRAMES = 84;
export const BOAT_CARRY_FRAMES = 48;
/** The hand stays still on the pillow for a moment before letting go, then slowly comes back to the knee. */
export const BOAT_SETTLE_FRAMES = 14;
export const BOAT_RETURN_FRAMES = 36;
const LOOK_STARTS = BOAT_START_FRAMES + BOAT_LIFT_FRAMES;
const CARRY_STARTS = LOOK_STARTS + BOAT_LOOK_FRAMES;
/** The frame the boat leaves the hand and lies on its own beside the pillow. */
export const BOAT_RELEASE_FRAME = CARRY_STARTS + BOAT_CARRY_FRAMES + BOAT_SETTLE_FRAMES;
export const BOAT_END_FRAME = BOAT_RELEASE_FRAME + BOAT_RETURN_FRAMES;

/** Sitting, the hands rest on the knees (degrees). */
export const KNEE_REST_ARM: ArmPose = { bahu: 4, siku: -60 };
/** Both forearms raised so the hands meet under the boat in front of the chest (degrees). */
export const BOAT_HOLD_ARM: ArmPose = { bahu: -10, siku: -100 };
/** The front arm reaching out and down to the pillow at his side (degrees). */
export const BOAT_PLACE_ARM: ArmPose = { bahu: 48, siku: -8 };
/** While he looks at it the boat sways only a little (degrees, frames per radian). */
const LOOK_SWAY_DEG = 1.5;
const LOOK_SWAY_PERIOD_FRAMES = 30;

/** The front (screen-right) shoulder of the child rig and its arm lengths (rig px). */
const FRONT_SHOULDER = { x: 164, y: 216 } as const;
const UPPER_ARM_PX = 50;
const FOREARM_PX = 44;
/** A held item sits this far past the end of the forearm, in front of the palm (rig px, as in Arm). */
const HELD_ITEM_OFFSET_PX = 4;

/** Looking at the boat: eyes down at the chest, then following it to the pillow (Face lihatX/lihatY, -1..1). */
const HOLD_GAZE = { x: 0, y: 0.8 } as const;
const PILLOW_GAZE = { x: 1, y: 0.6 } as const;
/** The head bows a little over the boat and turns towards the pillow (degrees, rig px). */
const HOLD_HEAD_TILT_DEG = 3;
const PILLOW_HEAD_TILT_DEG = 6;
const HOLD_HEAD_DROP_PX = 4;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);
const progress = (elapsed: number, start: number, frames: number): number => smoothstep(clamp01((elapsed - start) / frames));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** How far the boat has been lifted to the chest: 0 (on the knees) .. 1 (held in both hands). */
export function boatLift(elapsed: number): number {
  return progress(elapsed, BOAT_START_FRAMES, BOAT_LIFT_FRAMES);
}

/** How far the front hand has carried the boat to the pillow: 0 (at the chest) .. 1 (on the pillow). */
export function boatCarry(elapsed: number): number {
  return progress(elapsed, CARRY_STARTS, BOAT_CARRY_FRAMES);
}

/** How far the empty front hand has come back to the knee after letting go: 0 .. 1. */
export function handReturn(elapsed: number): number {
  return progress(elapsed, BOAT_RELEASE_FRAME, BOAT_RETURN_FRAMES);
}

/** Whether the boat has been let go and now lies on its own beside the pillow. */
export function isBoatPlaced(elapsed: number): boolean {
  return elapsed >= BOAT_RELEASE_FRAME;
}

function frontArm(elapsed: number, sway: number): ArmPose {
  const held = mixPose(KNEE_REST_ARM, { bahu: BOAT_HOLD_ARM.bahu + sway, siku: BOAT_HOLD_ARM.siku }, boatLift(elapsed));
  const carried = mixPose(held, BOAT_PLACE_ARM, boatCarry(elapsed));
  return mixPose(carried, KNEE_REST_ARM, handReturn(elapsed));
}

/** Both arms: lifting the boat to the chest together, then the front hand alone carries it to the pillow. */
export function boatArms(elapsed: number, f: number): { kiri: ArmPose; kanan: ArmPose } {
  const holding = boatLift(elapsed) * (1 - boatCarry(elapsed));
  const sway = Math.sin(f / LOOK_SWAY_PERIOD_FRAMES) * LOOK_SWAY_DEG * holding;
  const back = mixPose(KNEE_REST_ARM, { bahu: BOAT_HOLD_ARM.bahu + sway, siku: BOAT_HOLD_ARM.siku }, holding);
  return { kiri: back, kanan: frontArm(elapsed, sway) };
}

/** Where an item held in the front hand sits for an arm pose (rig px), matching how Arm draws it. */
export function frontHandItemPoint(pose: ArmPose): { x: number; y: number } {
  const shoulderRad = (pose.bahu * Math.PI) / 180;
  const forearmRad = ((pose.bahu + pose.siku) * Math.PI) / 180;
  const reach = FOREARM_PX + HELD_ITEM_OFFSET_PX;
  return {
    x: FRONT_SHOULDER.x + UPPER_ARM_PX * Math.sin(shoulderRad) + reach * Math.sin(forearmRad),
    y: FRONT_SHOULDER.y + UPPER_ARM_PX * Math.cos(shoulderRad) + reach * Math.cos(forearmRad),
  };
}

/** Where the boat lies once set down: exactly where the hand let go of it beside the pillow (rig px). */
export const PLACED_BOAT_POINT = frontHandItemPoint(BOAT_PLACE_ARM);

export interface BoatLook {
  gazeX: number;
  gazeY: number;
  /** Added to the head tilt (degrees). */
  headTiltDeg: number;
  /** Added to the head's downward offset (rig px). */
  headDropPx: number;
}

/** Eyes and head: bowed over the boat at the chest, then following it to the pillow and staying on it. */
export function boatLook(elapsed: number): BoatLook {
  const lift = boatLift(elapsed);
  const carry = boatCarry(elapsed);
  return {
    gazeX: lerp(HOLD_GAZE.x, PILLOW_GAZE.x, carry),
    gazeY: lerp(0, HOLD_GAZE.y, lift) + (PILLOW_GAZE.y - HOLD_GAZE.y) * carry,
    headTiltDeg: lerp(HOLD_HEAD_TILT_DEG * lift, PILLOW_HEAD_TILT_DEG, carry),
    headDropPx: HOLD_HEAD_DROP_PX * lift,
  };
}
