// Motion of a brave little child shooing the waves (action 'waving-shovel-at-waves'): standing tall with the back
// fist on the hip, he thrusts a small plastic shovel up towards the sea, then swings it to and fro as if chasing the
// waves away, while his knees tremble just a little. Pure functions of the frames since the action started.
import { mixPose, type ArmPose } from './motion';

/** The shovel is up and pointed at the waves at this frame (frames since the action started). */
export const THRUST_END_FRAME = 20;

/** Arms hanging at rest, before he raises the shovel (degrees). */
const REST_ARM: ArmPose = { bahu: 7, siku: 6 };
/** Front arm thrust up and out to the screen right, the shovel aimed at the waves (degrees). */
export const THRUST_ARM: ArmPose = { bahu: 124, siku: -4 };
/** Back arm with the fist on the hip, the elbow out: a proud, upright stance (solved for the 50 + 44 px arm). */
export const HIP_ARM: ArmPose = { bahu: 40, siku: -80 };
/** The whole arm sweeps this far to each side of THRUST_ARM while shooing (degrees). */
export const SHOO_ARM_SWING_DEG = 16;
/** The forearm whips a little further than the upper arm, so the shovel swings like a shooing hand (degrees). */
export const SHOO_FOREARM_SWING_DEG = 12;
/** Frames per radian of the shooing swing: one to-and-fro sweep takes about one second. */
const SHOO_PERIOD_FRAMES = 5;

/** The knees tremble in a tiny, soft quiver (degrees of leg rotation at the hip). */
export const KNEE_TREMBLE_DEG = 1.4;
/** Frames per radian of the knee tremble: a soft quiver of about three shakes per second. */
const KNEE_TREMBLE_PERIOD_FRAMES = 1.6;

/** Standing tall: the chin lifts and the front shoulder rises with the thrust (rig px). */
export const CHIN_LIFT_PX = 3;
export const SHOO_SHOULDER_LIFT_PX = 5;
/** The head follows the swinging shovel just a little (degrees). */
export const HEAD_SWAY_DEG = 2.5;
/** The eyes look out to the screen right and a little up, at the waves the shovel points to (Face lihatX / lihatY). */
const GAZE_SIDE = 1;
const GAZE_UP = -0.3;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** How far the shovel has been thrust up (0..1, eased). */
export function thrustShare(elapsed: number): number {
  return smooth(clamp01(elapsed / THRUST_END_FRAME));
}

/** Phase of the shooing swing, -1..1; it starts from the middle once the shovel is up. */
export function shooPhase(elapsed: number): number {
  const shooing = Math.max(0, elapsed - THRUST_END_FRAME);
  return Math.sin(shooing / SHOO_PERIOD_FRAMES);
}

/** Arm poses: the front hand thrusts the shovel up and swings it, the back fist rests on the hip. */
export function shovelArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const t = thrustShare(elapsed);
  const raised = mixPose(REST_ARM, THRUST_ARM, t);
  const phase = shooPhase(elapsed);
  return {
    kiri: mixPose(REST_ARM, HIP_ARM, t),
    kanan: { bahu: raised.bahu + phase * SHOO_ARM_SWING_DEG, siku: raised.siku + phase * SHOO_FOREARM_SWING_DEG },
  };
}

/** Rotation of each leg at the hip (degrees): the two knees quiver towards and away from each other. */
export function kneeTremble(elapsed: number): number {
  return thrustShare(elapsed) * KNEE_TREMBLE_DEG * Math.sin(elapsed / KNEE_TREMBLE_PERIOD_FRAMES);
}

export interface ShooLook {
  headTiltDeg: number;
  headLiftPx: number;
  shoulderLiftPx: number;
  gazeX: number;
  gazeY: number;
}

/** Head, gaze and front shoulder: chin up, eyes on the waves where the shovel points, the head sways with it. */
export function shooLook(elapsed: number): ShooLook {
  const t = thrustShare(elapsed);
  return {
    headTiltDeg: shooPhase(elapsed) * HEAD_SWAY_DEG * t,
    headLiftPx: CHIN_LIFT_PX * t,
    shoulderLiftPx: SHOO_SHOULDER_LIFT_PX * t,
    gazeX: GAZE_SIDE * t,
    gazeY: GAZE_UP * t,
  };
}
