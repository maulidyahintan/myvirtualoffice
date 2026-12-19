// Motion of a child about to dig in a flower pot (action 'digging-pot-with-spoon'): he squats down in front of a
// small pot at his right, slowly raises a little spoon, aims it at the soil with a tiny hover, then lowers it gently
// until the tip of the spoon just touches the soil, and holds it there. One-off motion: pure functions of the frames
// since the action started, unit-tested. Points are in the standing child's rig (the floor at y 392).
import { lerp, mixPose, type ArmPose } from './motion';
import { CROUCH_DEPTH_PX, CROUCH_DOWN_END, FLOOR_Y, crouchPx } from './puttingToysAway';
import { reachRightArm, type Point } from './stackingBlocks';

/** The little pot stands on the floor at his right (rig px). */
export const POT = { centerX: 198, height: 46, topWidth: 58, bottomWidth: 40 } as const;
export const POT_RIM_Y = FLOOR_Y - POT.height;
/** The soil surface lies just under the rim (rig px). */
export const SOIL_Y = POT_RIM_Y + 6;
/** Where the spoon tip touches the soil (rig px). */
export const DIG_POINT: Point = { x: 206, y: SOIL_Y };
/** The tip of the raised spoon, aimed above the dig point (rig px). */
const RAISED_TIP: Point = { x: 214, y: SOIL_Y - 38 };

/** Tip of the spoon relative to the gripping point under the palm (rig px): the bowl points down at the soil. */
export const SPOON_TIP: Point = { x: 8, y: 32 };

/** Timeline (frames at 30 fps): squat (0.8 s), a breath, raise the spoon (1.2 s), aim (1 s), lower slowly (1.5 s). */
export const RAISE_START = CROUCH_DOWN_END + 6;
export const RAISE_END = RAISE_START + 36;
export const AIM_END = RAISE_END + 30;
export const TOUCH_FRAME = AIM_END + 45;

/** While aiming the tip drifts this far sideways and back once (rig px), as if picking the spot. */
const AIM_SWAY_PX = 3;

/** Front (screen right) shoulder of the standing child, and the relaxed hand below it (rig px). */
const SHOULDER: Point = { x: 164, y: 216 };
const REST_HAND_OFFSET: Point = { x: 4, y: 94 };

/** The back hand hangs relaxed standing and rests on the knee in the squat (degrees). */
const REST_ARM: ArmPose = { bahu: 7, siku: 6 };
const KNEE_ARM: ArmPose = { bahu: -6, siku: -50 };

/** Gaze (Face lihatX/lihatY, -1..1) follows the spoon tip; the eyes and the distance for a full turn (rig px). */
const EYE_POINT: Point = { x: 120, y: 150 };
const GAZE_RANGE_PX = 140;
/** Squatting, the head tilts and bows a little towards the pot (degrees, rig px). */
const HEAD_TILT_DEG = 5;
const HEAD_BOW_PX = 4;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const clamp01 = (t: number) => clamp(t, 0, 1);
const smooth = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
/** Progress (0..1) of the time between two frames. */
const progress = (frames: number, start: number, end: number) => clamp01((frames - start) / (end - start));
const blend = (a: Point, b: Point, t: number): Point => ({ x: lerp(a.x, b.x, smooth(t)), y: lerp(a.y, b.y, smooth(t)) });

/** Frames since the start; without a known start the spoon already rests on the soil. */
const framesOf = (elapsed: number) => (Number.isFinite(elapsed) ? Math.max(0, elapsed) : TOUCH_FRAME);

/** Frames to give the shared squat (it only goes down here: he stays squatting). */
export const squatFrames = (elapsed: number) => Math.min(framesOf(elapsed), CROUCH_DOWN_END);

/** How far the body has sunk into the squat (rig px). */
export const digCrouchPx = (elapsed: number) => crouchPx(squatFrames(elapsed));

/** Where the spoon tip would be with the hand hanging relaxed (rig px, floor coordinates). */
function restTip(crouch: number): Point {
  return { x: SHOULDER.x + REST_HAND_OFFSET.x + SPOON_TIP.x, y: SHOULDER.y + crouch + REST_HAND_OFFSET.y + SPOON_TIP.y };
}

/** Where the spoon tip is (rig px, floor coordinates, the squat included). */
export function spoonTip(elapsed: number): Point {
  const frames = framesOf(elapsed);
  if (frames < RAISE_START) return restTip(digCrouchPx(frames));
  if (frames < RAISE_END) return blend(restTip(digCrouchPx(frames)), RAISED_TIP, progress(frames, RAISE_START, RAISE_END));
  if (frames < AIM_END) {
    const p = progress(frames, RAISE_END, AIM_END);
    return { x: RAISED_TIP.x + AIM_SWAY_PX * Math.sin(2 * Math.PI * p) * Math.sin(Math.PI * p), y: RAISED_TIP.y };
  }
  return blend(RAISED_TIP, DIG_POINT, progress(frames, AIM_END, TOUCH_FRAME));
}

/** Both arms: the back hand rests on the knee, the front hand holds the spoon so its tip follows `spoonTip`. */
export function diggingArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const crouch = digCrouchPx(elapsed);
  const tip = spoonTip(elapsed);
  return {
    kiri: mixPose(REST_ARM, KNEE_ARM, crouch / CROUCH_DEPTH_PX),
    kanan: reachRightArm({ x: tip.x - SPOON_TIP.x, y: tip.y - SPOON_TIP.y - crouch }),
  };
}

export interface DigLook {
  gazeX: number;
  gazeY: number;
  headTiltDeg: number;
  headDropPx: number;
}

/** The eyes follow the spoon tip; squatting, the head tilts and bows a little towards the pot. */
export function digLook(elapsed: number): DigLook {
  const crouch = digCrouchPx(elapsed);
  const tip = spoonTip(elapsed);
  const squat = crouch / CROUCH_DEPTH_PX;
  return {
    gazeX: clamp((tip.x - EYE_POINT.x) / GAZE_RANGE_PX, -1, 1),
    gazeY: clamp((tip.y - EYE_POINT.y - crouch) / GAZE_RANGE_PX, -1, 1),
    headTiltDeg: HEAD_TILT_DEG * squat,
    headDropPx: HEAD_BOW_PX * squat,
  };
}
