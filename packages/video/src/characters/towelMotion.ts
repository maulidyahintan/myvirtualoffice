// Mother drying the child's face with a small towel (action 'drying-face-with-towel'): she kneels at the
// child's height with the child at her right, reaches her right hand to the child's cheek, then pats it
// softly while the towel slowly wanders between cheek and forehead. Pure functions of the frames since the
// action started, in Mother's kneeling rig (inside her kneel drop), unit-tested.
import { hangingAngle, type Point } from './interactions';
import { mixPose, type ArmPose } from './motion';

/** The child stands this far to the right of Mother's centre, in Mother's rig units (240×400 rig). */
export const TOWEL_CHILD_OFFSET_RIG = 140;
/** Mother's rig height, to turn the offset into stage pixels. */
export const MOTHER_RIG_HEIGHT = 400;

/** Mother's right shoulder and arm lengths in her rig (see Mother.tsx). */
export const TOWEL_SHOULDER: Point = { x: 166, y: 196 };
export const MOTHER_UPPER_ARM = 66;
export const MOTHER_FOREARM = 58;
/** Mother is drawn this much lower while kneeling (same as MOTHER_KNEEL_DROP, rig units). */
const KNEEL_DROP_RIG = 80;

/** The child's cheek on Mother's side, in the child's rig, and the child's size relative to Mother (0.82 / 1.22). */
const CHILD_CHEEK: Point = { x: 86, y: 130 };
const CHILD_TO_MOTHER_SCALE = 0.82 / 1.22;
const RIG_CENTRE_X = 120;

/** Frames to bring the towel from her side up to the child's cheek. */
export const TOWEL_REACH_FRAMES = 24;
/** One soft pat: the towel lifts off the cheek and comes back, slowly (frames, rig units). */
export const PAT_PERIOD_FRAMES = 26;
export const PAT_DEPTH_RIG = 7;
/** The towel drifts slowly up and down over the face (frames, rig units). */
const DRIFT_PERIOD_FRAMES = 150;
export const DRIFT_RIG = 12;

/** Her arm hanging relaxed before reaching, and the other arm resting on her knee. */
export const TOWEL_REST_POSE: ArmPose = { bahu: 6, siku: 8 };
const KNEE_REST_POSE: ArmPose = { bahu: 10, siku: -30 };

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);
const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;
const toDegrees = (radians: number): number => (radians * 180) / Math.PI;

/** The child's cheek in Mother's kneeling rig (the child stands on the same floor at her right). */
export function childCheek(): Point {
  return {
    x: RIG_CENTRE_X + TOWEL_CHILD_OFFSET_RIG + (CHILD_CHEEK.x - RIG_CENTRE_X) * CHILD_TO_MOTHER_SCALE,
    y: MOTHER_RIG_HEIGHT - (MOTHER_RIG_HEIGHT - CHILD_CHEEK.y) * CHILD_TO_MOTHER_SCALE - KNEEL_DROP_RIG,
  };
}

/** How far the towel has been brought to the face, 0 (at her side) .. 1 (on the cheek). */
export function towelReach(elapsed: number): number {
  return smoothstep(clamp01(elapsed / TOWEL_REACH_FRAMES));
}

/** How far the towel is lifted off the cheek in a pat, 0 (pressed on) .. 1 (lifted). */
export function patLift(elapsed: number): number {
  const patting = Math.max(0, elapsed - TOWEL_REACH_FRAMES);
  return (1 - Math.cos((patting / PAT_PERIOD_FRAMES) * 2 * Math.PI)) / 2;
}

/** Where the towel is on the child's face: on the cheek, lifted back towards Mother in each pat, drifting slowly. */
export function towelTarget(elapsed: number): Point {
  const cheek = childCheek();
  const drift = Math.sin((Math.max(0, elapsed - TOWEL_REACH_FRAMES) / DRIFT_PERIOD_FRAMES) * 2 * Math.PI) * DRIFT_RIG;
  return { x: cheek.x - patLift(elapsed) * PAT_DEPTH_RIG, y: cheek.y + drift };
}

const FULL_TURN_DEG = 360;
const HALF_TURN_DEG = 180;
/** The same angle within -180..180 degrees. */
const wrapDegrees = (degrees: number): number => ((((degrees + HALF_TURN_DEG) % FULL_TURN_DEG) + FULL_TURN_DEG) % FULL_TURN_DEG) - HALF_TURN_DEG;

function pointAlong(from: Point, angleDeg: number, length: number): Point {
  const radians = toRadians(angleDeg);
  return { x: from.x - Math.sin(radians) * length, y: from.y + Math.cos(radians) * length };
}

/**
 * Two-part arm (unmirrored Arm convention) at `shoulder` whose hand lands on `target`, the elbow bending
 * downwards. A target out of reach gets the arm stretched straight towards it.
 */
export function reachPose(shoulder: Point, target: Point, upper: number, lower: number): ArmPose {
  const distance = Math.min(Math.hypot(target.x - shoulder.x, target.y - shoulder.y), upper + lower);
  const cosine = (upper * upper + distance * distance - lower * lower) / (2 * upper * distance);
  const spread = toDegrees(Math.acos(Math.min(1, Math.max(-1, cosine))));
  const aim = hangingAngle(shoulder, target);
  const poseWith = (bahu: number): ArmPose => ({ bahu, siku: wrapDegrees(hangingAngle(pointAlong(shoulder, bahu, upper), target) - bahu) });
  const [first, second] = [poseWith(aim + spread), poseWith(aim - spread)];
  const elbowY = (pose: ArmPose) => pointAlong(shoulder, pose.bahu, upper).y;
  return elbowY(first) >= elbowY(second) ? first : second;
}

/** Mother's right (mirrored) arm holding the towel on the child's face. */
export function towelArm(elapsed: number): ArmPose {
  const target = towelTarget(elapsed);
  // the right arm is drawn mirrored: mirror the target around the shoulder to use the unmirrored convention
  const mirrored = { x: 2 * TOWEL_SHOULDER.x - target.x, y: target.y };
  const onFace = reachPose(TOWEL_SHOULDER, mirrored, MOTHER_UPPER_ARM, MOTHER_FOREARM);
  return mixPose(TOWEL_REST_POSE, onFace, towelReach(elapsed));
}

/** Both arms: the right one dries the child's face, the left one rests on her knee. */
export function towelArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  return { kiri: KNEE_REST_POSE, kanan: towelArm(elapsed) };
}
