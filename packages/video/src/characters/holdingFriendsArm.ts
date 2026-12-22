// Ali holding Mamas back by the arm (action 'holding-friends-arm'): Mamas stands at Ali's right, wanting to walk
// on towards the fence, his back arm stretched back to Ali. Ali takes that forearm gently with both hands and
// leans back a little, hesitant, swaying softly as if unsure. Mamas's held forearm is also drawn in Ali's picture
// (over Ali's shirt, under Ali's hands), so the hands really wrap around it. Pure functions of the frames since
// the action started (child rig 240×400), unit-tested.
import { armEnd, type Point } from './interactions';
import { mixPose, type ArmPose } from './motion';
import { reachPose, toLeaningBody } from './swingRopeGrip';

/** A short pause, then the hands reach out and take hold while the body starts leaning back (frames). */
export const HOLD_DELAY_FRAMES = 8;
export const HOLD_REACH_FRAMES = 26;

/** Ali leans back from the feet, away from Mamas, and sways a little more and less, unsure (degrees). */
export const LEAN_BACK_DEG = 5;
export const HESITANT_SWAY_DEG = 1;
/** Slow hesitant sway (frames per radian: one sway takes about 4.5 s at 30 fps). */
const SWAY_FRAMES_PER_RADIAN = 22;

/** The head tilts back with the lean and wavers softly, unsure (degrees, frames per radian). */
export const HEAD_BACK_TILT_DEG = 4;
export const HEAD_WAVER_DEG = 2;
const HEAD_WAVER_FRAMES_PER_RADIAN = 30;
/** Ali looks at Mamas, at his right, and a little down at the held arm (Face lihatX, lihatY). */
const GAZE_AT_FRIEND = { x: 1, y: 0.3 } as const;

/** Mamas's centre stands this far right of Ali's centre (Ali's rig px). */
export const HELD_CHILD_OFFSET_RIG = 124;
/** Mamas is drawn this much smaller than Ali (CHARACTER_SCALE mamas 0.82 / friend 0.86). */
export const HELD_TO_HOLDER_SCALE = 0.82 / 0.86;
const RIG_CENTRE_X = 120;
const RIG_HEIGHT = 400;

/** Mamas's back arm stretched back towards Ali, nearly straight (degrees). */
export const HELD_ARM: ArmPose = { bahu: 55, siku: -5 };
/** Arms hanging at rest before the hold (degrees). */
const REST_ARM: ArmPose = { bahu: 7, siku: 6 };

/** Child rig: shoulders (back arm on the screen left, front arm on the right) and arm lengths (rig px). */
const BACK_SHOULDER: Point = { x: 76, y: 216 };
const FRONT_SHOULDER: Point = { x: 164, y: 216 };
const UPPER_ARM_PX = 50;
const FOREARM_PX = 44;
/** Where along Mamas's forearm (0 = elbow, 1 = wrist) Ali's back hand and front hand hold it. */
export const BACK_GRIP_ALONG = 0.8;
export const FRONT_GRIP_ALONG = 0.25;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);

/** How far Ali has taken hold and leaned back (0..1, eased). */
export function holdShare(elapsed: number): number {
  return smoothstep(clamp01((elapsed - HOLD_DELAY_FRAMES) / HOLD_REACH_FRAMES));
}

/** Lean of Ali's whole body (degrees, SVG rotation around the feet; negative = back, away from Mamas). */
export function holdLean(elapsed: number, frame: number): number {
  const sway = (1 + Math.sin(frame / SWAY_FRAMES_PER_RADIAN)) / 2;
  return -holdShare(elapsed) * (LEAN_BACK_DEG + HESITANT_SWAY_DEG * sway);
}

/** Mamas's back arm: from hanging to stretched back to Ali as Ali takes hold. */
export function heldArmPose(elapsed: number): ArmPose {
  return mixPose(REST_ARM, HELD_ARM, holdShare(elapsed));
}

/** A point of Mamas's rig seen in Ali's (upright) rig, Mamas standing at HELD_CHILD_OFFSET_RIG on the same floor. */
export function heldToHolder(p: Point): Point {
  return {
    x: RIG_CENTRE_X + HELD_CHILD_OFFSET_RIG + (p.x - RIG_CENTRE_X) * HELD_TO_HOLDER_SCALE,
    y: RIG_HEIGHT + (p.y - RIG_HEIGHT) * HELD_TO_HOLDER_SCALE,
  };
}

/** SVG transform that draws a shape of Mamas's rig at its place in Ali's upright rig. */
export const HELD_TO_HOLDER_TRANSFORM = `translate(${RIG_CENTRE_X + HELD_CHILD_OFFSET_RIG} ${RIG_HEIGHT}) scale(${HELD_TO_HOLDER_SCALE}) translate(${-RIG_CENTRE_X} ${-RIG_HEIGHT})`;

/** The two points of Mamas's forearm Ali holds, in Ali's upright rig: the back hand nearer the wrist. */
export function gripPoints(heldArm: ArmPose): { back: Point; front: Point } {
  const elbow = armEnd(BACK_SHOULDER, heldArm, UPPER_ARM_PX, 0);
  const wrist = armEnd(BACK_SHOULDER, heldArm, UPPER_ARM_PX, FOREARM_PX);
  const along = (t: number): Point => heldToHolder({ x: elbow.x + (wrist.x - elbow.x) * t, y: elbow.y + (wrist.y - elbow.y) * t });
  return { back: along(BACK_GRIP_ALONG), front: along(FRONT_GRIP_ALONG) };
}

/** Ali's arms: from hanging, both hands come onto Mamas's forearm and stay on it while leaning back. */
export function holdingArms(elapsed: number, frame: number): { kiri: ArmPose; kanan: ArmPose } {
  const lean = holdLean(elapsed, frame);
  const grips = gripPoints(heldArmPose(elapsed));
  const share = holdShare(elapsed);
  const back = reachPose(BACK_SHOULDER, toLeaningBody(grips.back, lean), false);
  const front = reachPose(FRONT_SHOULDER, toLeaningBody(grips.front, lean), true);
  return { kiri: mixPose(REST_ARM, back, share), kanan: mixPose(REST_ARM, front, share) };
}

/** Ali's head and eyes: tilted back with the lean, wavering softly, looking at Mamas and the held arm. */
export function holdLook(elapsed: number, frame: number): { headTiltDeg: number; gazeX: number; gazeY: number } {
  const share = holdShare(elapsed);
  const waver = HEAD_WAVER_DEG * Math.sin(frame / HEAD_WAVER_FRAMES_PER_RADIAN);
  return { headTiltDeg: share * (waver - HEAD_BACK_TILT_DEG), gazeX: GAZE_AT_FRIEND.x, gazeY: GAZE_AT_FRIEND.y * share };
}

/**
 * Where the two children stand (stage x of their centres): Ali on the left, Mamas at his right close enough for
 * his stretched-back arm to reach Ali's hands, keeping the pair centred where they were. `holderHeight` is Ali's
 * drawn height in stage px.
 */
export function armHoldPair(holderX: number, heldX: number, holderHeight: number): { holderX: number; heldX: number } {
  const middle = (holderX + heldX) / 2;
  const gap = (HELD_CHILD_OFFSET_RIG * holderHeight) / RIG_HEIGHT;
  return { holderX: middle - gap / 2, heldX: middle + gap / 2 };
}
