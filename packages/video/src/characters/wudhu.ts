// Motion of a child doing wudhu at a tap (action 'doing-wudhu'): washing the hands, rinsing the mouth, washing the
// face with both palms, then washing the feet; the steps follow each other slowly and loop. Pure functions of the
// frames since the action started, unit-tested.
import type { ArmPose } from './motion';
import { lerp } from './motion';
import { reachFrontArm, type Point } from './scratchingHead';

export const WUDHU_STEPS = ['hands', 'mouth', 'face', 'feet'] as const;
export type WudhuStep = (typeof WUDHU_STEPS)[number];

/** How long each step lasts (frames; 3 s at 30 fps). */
export const WUDHU_STEP_FRAMES = 90;
/** The arms glide from one step's pose to the next over this many frames. */
const STEP_BLEND_FRAMES = 36;

/** Horizontal position of the water falling from the tap (rig px), just in front of the front foot. */
export const WATER_X = 140;
/** How high the front foot is lifted under the water (rig px). */
export const FOOT_LIFT_PX = 48;
/** The front shoulder dips towards the lifted foot so the short arm reaches it (rig px). */
const FEET_SHOULDER_DROP_PX = 6;

/** Child rig shoulders (see Mamas.tsx); the back arm is solved as the mirror image of the front arm. */
const FRONT_SHOULDER: Point = { x: 164, y: 216 };
const BACK_SHOULDER: Point = { x: 76, y: 216 };
/** Sum of the two shoulder x positions: mirrors a point across the body's centre line. */
const MIRROR_SUM_X = FRONT_SHOULDER.x + BACK_SHOULDER.x;

/** Hands rub each other gently under the water. */
const RUB_PX = 4;
const RUB_PERIOD_FRAMES = 6;
/** Palms stroke the face slowly from the forehead down to the chin. */
const FACE_MID_Y = 150;
const FACE_STROKE_PX = 18;
const FACE_STROKE_PERIOD_FRAMES = 14;
/** The cupped hand bobs a little at the mouth while rinsing. */
const MOUTH_BOB_PX = 2;
const MOUTH_BOB_PERIOD_FRAMES = 10;

/** Where a resting hand hangs beside the body (back arm, rig px). */
const BACK_HAND_REST: Point = { x: 70, y: 306 };

/** The head bows a little over the water for each step (rig px down) and leans towards the foot (degrees). */
const HEAD_DUCK_PX: Record<WudhuStep, number> = { hands: 5, mouth: 2, face: 3, feet: 8 };
const FEET_HEAD_TILT_DEG = 5;

interface StepTargets {
  back: Point;
  front: Point;
  footLift: number;
}

/** Both palms under the water, the back one just behind the stream (rig px). */
const BACK_PALM_IN_WATER: Point = { x: WATER_X - 12, y: 292 };
const FRONT_PALM_IN_WATER: Point = { x: WATER_X + 6, y: 288 };
/** The cupped front hand brings water to the mouth (rig px). */
const PALM_AT_MOUTH: Point = { x: 126, y: 172 };
/** Palms flat on the left and right half of the face (rig px). */
const BACK_PALM_FACE_X = 94;
const FRONT_PALM_FACE_X = 146;
/** The front palm rubs the top of the lifted foot under the water (rig px). */
const PALM_ON_FOOT: Point = { x: WATER_X + 2, y: 318 };

const shiftX = (point: Point, dx: number): Point => ({ x: point.x + dx, y: point.y });

function stepTargets(step: WudhuStep, frame: number): StepTargets {
  const rub = Math.sin(frame / RUB_PERIOD_FRAMES) * RUB_PX;
  switch (step) {
    case 'hands':
      return { back: shiftX(BACK_PALM_IN_WATER, -rub), front: shiftX(FRONT_PALM_IN_WATER, rub), footLift: 0 };
    case 'mouth': {
      const bob = Math.sin(frame / MOUTH_BOB_PERIOD_FRAMES) * MOUTH_BOB_PX;
      return { back: BACK_HAND_REST, front: { x: PALM_AT_MOUTH.x, y: PALM_AT_MOUTH.y + bob }, footLift: 0 };
    }
    case 'face': {
      const y = FACE_MID_Y + Math.sin(frame / FACE_STROKE_PERIOD_FRAMES) * FACE_STROKE_PX;
      return { back: { x: BACK_PALM_FACE_X, y }, front: { x: FRONT_PALM_FACE_X, y }, footLift: 0 };
    }
    case 'feet':
      return { back: BACK_HAND_REST, front: shiftX(PALM_ON_FOOT, rub), footLift: 1 };
  }
}

/** Current step, the one before it, and how far (0..1, eased) the body has moved from the previous one. */
export function wudhuStep(elapsed: number): { step: WudhuStep; previous: WudhuStep; blend: number } {
  const frames = Math.max(0, elapsed);
  const index = Math.floor(frames / WUDHU_STEP_FRAMES) % WUDHU_STEPS.length;
  const within = frames % WUDHU_STEP_FRAMES;
  const t = Math.min(1, within / STEP_BLEND_FRAMES);
  return {
    step: WUDHU_STEPS[index],
    previous: WUDHU_STEPS[(index + WUDHU_STEPS.length - 1) % WUDHU_STEPS.length],
    blend: t * t * (3 - 2 * t),
  };
}

const mixPoint = (a: Point, b: Point, t: number): Point => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });

/** Front shoulder for a foot lift (0..1): it dips a little towards the lifted foot. */
export function wudhuFrontShoulder(lift: number): Point {
  return { x: FRONT_SHOULDER.x, y: FRONT_SHOULDER.y + lift * FEET_SHOULDER_DROP_PX };
}

/** Back arm (not mirrored) reaching a target: solved as the front arm's mirror image. */
export function reachBackArm(target: Point): ArmPose {
  return reachFrontArm({ x: MIRROR_SUM_X - BACK_SHOULDER.x, y: BACK_SHOULDER.y }, { x: MIRROR_SUM_X - target.x, y: target.y });
}

export interface WudhuMotion {
  step: WudhuStep;
  kiri: ArmPose;
  kanan: ArmPose;
  /** How high the front foot is lifted (rig px). */
  footLiftPx: number;
  /** How far the front shoulder dips (rig px). */
  shoulderDropPx: number;
  headDuckPx: number;
  headTiltDeg: number;
}

/** Arms, front foot and head for the frame (frames since the action started). */
export function wudhuMotion(elapsed: number): WudhuMotion {
  const { step, previous, blend } = wudhuStep(elapsed);
  const lift = lerp(stepTargets(previous, elapsed).footLift, stepTargets(step, elapsed).footLift, blend);
  const { back, front } = wudhuHandTargets(elapsed);
  return {
    step,
    kiri: reachBackArm(back),
    kanan: reachFrontArm(wudhuFrontShoulder(lift), front),
    footLiftPx: lift * FOOT_LIFT_PX,
    shoulderDropPx: lift * FEET_SHOULDER_DROP_PX,
    headDuckPx: lerp(HEAD_DUCK_PX[previous], HEAD_DUCK_PX[step], blend),
    headTiltDeg: lift * FEET_HEAD_TILT_DEG,
  };
}

/** Where the target of each palm is for the frame (exported for tests). */
export function wudhuHandTargets(elapsed: number): { back: Point; front: Point } {
  const { step, previous, blend } = wudhuStep(elapsed);
  const from = stepTargets(previous, elapsed);
  const to = stepTargets(step, elapsed);
  return { back: mixPoint(from.back, to.back, blend), front: mixPoint(from.front, to.front, blend) };
}

const WATER_WOBBLE_PX = 1.2;
const WATER_WOBBLE_PERIOD_FRAMES = 9;

/** The falling water sways very slightly sideways (rig px). */
export function waterWobble(frame: number): number {
  return Math.sin(frame / WATER_WOBBLE_PERIOD_FRAMES) * WATER_WOBBLE_PX;
}
