// Lifting a plate carefully (action 'lifting-plate-carefully'): Mother crouches down behind a small mat, reaches
// both hands slowly to the rim of a plate of biscuits lying on it, lifts it a little, then stands up holding it
// in front of her and looks down at the row of ants that keeps marching safely across the mat. Pure functions of
// the frames since the action started, in Mother's 240×400 rig, unit-tested.
import type { Point } from './interactions';
import { mixPose, type ArmPose } from './motion';
import { MOTHER_FOREARM, MOTHER_UPPER_ARM, reachPose } from './towelMotion';

/** Mother's shoulders standing upright (see Mother.tsx), and how far the palm's centre lies past the wrist. */
export const PLATE_LEFT_SHOULDER: Point = { x: 74, y: 196 };
export const PLATE_RIGHT_SHOULDER: Point = { x: 166, y: 196 };
export const PLATE_UPPER_ARM = MOTHER_UPPER_ARM;
export const PLATE_FOREARM_TO_PALM = MOTHER_FOREARM + 8;

/** How far her body sinks when fully crouched (rig px). */
export const CROUCH_DROP_PX = 80;
/** The plate's centre x, the hands' distance from it (on the rim), and its heights (rig px, on stage). */
export const PLATE_CENTRE_X = 120;
export const PLATE_GRIP_HALF_WIDTH_PX = 30;
export const PLATE_ON_MAT_Y = 380;
export const PLATE_LIFTED_Y = 342;
export const PLATE_HELD_Y = 300;

/** Timeline (frames since the action started): pause, crouch, reach, lift, stand up, then hold. */
export const PLATE_START_FRAMES = 12;
export const CROUCH_FRAMES = 40;
export const PLATE_REACH_FRAMES = 30;
export const PLATE_LIFT_FRAMES = 42;
export const STAND_UP_FRAMES = 54;

const CROUCH_STARTS = PLATE_START_FRAMES;
export const REACH_STARTS = CROUCH_STARTS + CROUCH_FRAMES;
export const LIFT_STARTS = REACH_STARTS + PLATE_REACH_FRAMES;
export const STAND_STARTS = LIFT_STARTS + PLATE_LIFT_FRAMES;
export const STANDING_FRAME = STAND_STARTS + STAND_UP_FRAMES;

/** Arms hanging relaxed before she reaches for the plate. */
export const PLATE_REST_POSE: ArmPose = { bahu: 6, siku: 8 };

/** Face gaze downwards (0.6 = ahead as usual, 1 = down) and the head's tilt (degrees) once she looks at the ants. */
export const GAZE_AHEAD = 0.6;
export const GAZE_DOWN = 1;
export const ANTS_HEAD_TILT_DEG = 5;
export const LOOK_DOWN_FRAMES = 30;

/** The row of ants marching across the mat: how many, their spacing, pace and where the row runs (rig px). */
export const ANT_COUNT = 9;
export const ANT_SPACING_PX = 20;
export const ANT_SPEED_PX_PER_FRAME = 0.3;
export const ANT_ROW_START_X = 34;
export const ANT_ROW_Y = 383;
/** Near either end of the row an ant fades in or out over this distance (rig px), so none pops up. */
export const ANT_FADE_PX = 14;
const ANT_ROW_LENGTH = ANT_COUNT * ANT_SPACING_PX;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);
const phase = (elapsed: number, start: number, length: number): number => smoothstep(clamp01((elapsed - start) / length));

/** How far her body is lowered now (rig px): sinks into the crouch, stays down, then rises again. */
export function crouchDropPx(elapsed: number): number {
  const down = phase(elapsed, CROUCH_STARTS, CROUCH_FRAMES);
  const up = phase(elapsed, STAND_STARTS, STAND_UP_FRAMES);
  return CROUCH_DROP_PX * down * (1 - up);
}

/** How far her hands have gone to the plate's rim, 0 (hanging) .. 1 (holding it). */
export function plateReach(elapsed: number): number {
  return phase(elapsed, REACH_STARTS, PLATE_REACH_FRAMES);
}

/** The plate's centre on stage: on the mat, lifted a little while crouched, then carried up as she stands. */
export function plateCentre(elapsed: number): Point {
  const lifted = phase(elapsed, LIFT_STARTS, PLATE_LIFT_FRAMES);
  const carried = phase(elapsed, STAND_STARTS, STAND_UP_FRAMES);
  const y = PLATE_ON_MAT_Y + (PLATE_LIFTED_Y - PLATE_ON_MAT_Y) * lifted + (PLATE_HELD_Y - PLATE_LIFTED_Y) * carried;
  return { x: PLATE_CENTRE_X, y };
}

/** One arm reaching (unmirrored Arm convention) from its lowered shoulder to a grip point on stage. */
function gripPose(shoulder: Point, grip: Point, drop: number): ArmPose {
  return reachPose({ x: shoulder.x, y: shoulder.y + drop }, grip, PLATE_UPPER_ARM, PLATE_FOREARM_TO_PALM);
}

/** Both arms: hanging while she crouches, then both hands slowly to the rim and holding the plate. */
export function plateArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const drop = crouchDropPx(elapsed);
  const plate = plateCentre(elapsed);
  const left = gripPose(PLATE_LEFT_SHOULDER, { x: plate.x - PLATE_GRIP_HALF_WIDTH_PX, y: plate.y }, drop);
  // the right arm is drawn mirrored: mirror its grip point around the shoulder to use the unmirrored convention
  const rightGrip = { x: 2 * PLATE_RIGHT_SHOULDER.x - (plate.x + PLATE_GRIP_HALF_WIDTH_PX), y: plate.y };
  const right = gripPose(PLATE_RIGHT_SHOULDER, rightGrip, drop);
  const reach = plateReach(elapsed);
  return { kiri: mixPose(PLATE_REST_POSE, left, reach), kanan: mixPose(PLATE_REST_POSE, right, reach) };
}

/** How much she looks down at the ants: only once she is standing, turning gently. */
export function antsGaze(elapsed: number): number {
  return phase(elapsed, STANDING_FRAME, LOOK_DOWN_FRAMES);
}

/** One ant in the row: its x on stage and how visible it is (0..1). */
export interface Ant {
  x: number;
  opacity: number;
}

/** The ants marching slowly to the right in a steady row, wrapping round with a soft fade at the ends. */
export function antRow(elapsed: number): Ant[] {
  return Array.from({ length: ANT_COUNT }, (_, i) => {
    const along = (((i * ANT_SPACING_PX + elapsed * ANT_SPEED_PX_PER_FRAME) % ANT_ROW_LENGTH) + ANT_ROW_LENGTH) % ANT_ROW_LENGTH;
    const opacity = clamp01(Math.min(along, ANT_ROW_LENGTH - along) / ANT_FADE_PX);
    return { x: ANT_ROW_START_X + along, opacity };
  });
}
