// Motion of a child pointing in surprise at Mochi (action 'pointing-at-cat'): at the wudhu place, with the shirt
// sleeves rolled up, the child sees Mochi lapping water from a dipper (gayung) on the floor at his right. He gives a
// small startled hop backwards, leaning back a little, and points at the cat with the front hand while the other hand
// lifts in surprise; then he holds still, the pointing hand bobbing softly ("look!").
// Pure functions of `elapsed` (frames since the action started) and the frame, in the child's rig (240×400).
import { lerp, mixPose, type ArmPose } from './motion';
import { reachFrontArm, type Point } from './scratchingHead';

/** The sleeves are rolled up for wudhu: shorter than the usual 36 px sleeve (rig px). */
export const ROLLED_SLEEVE_PX = 24;

/** Where the dipper stands on the floor at the child's right, and how small Mochi is drawn there (rig px, scale). */
export const DIPPER_SPOT: Point = { x: 330, y: 392 };
export const CAT_SCALE = 0.55;
/** Mochi's head bowed into the dipper: the spot the finger points at (rig px). */
export const CAT_HEAD: Point = { x: 322, y: 344 };

/** The startle: a small hop backwards that eases in, never a snap (frames, rig px, degrees). */
export const STARTLE_FRAMES = 16;
export const STEP_BACK_PX = 12;
const HOP_PX = 6;
export const LEAN_BACK_DEG = 5;
/** After the startle the lean sways very slowly (degrees, frames per radian). */
const LEAN_SWAY_DEG = 0.8;
const LEAN_SWAY_PERIOD_FRAMES = 40;
/** Pivot of the lean: between the shoes on the floor (rig px). */
const LEAN_PIVOT: Point = { x: 120, y: 392 };

/** The pointing arm rises during and just after the hop (frames). */
const ARM_RAISE_START_FRAME = 4;
export const ARM_RAISE_END_FRAME = 24;
/** The pointing hand bobs softly up and down (rig px, frames per radian). */
const POINT_BOB_PX = 6;
const POINT_BOB_PERIOD_FRAMES = 7;
/** Front shoulder of the child (rig px, see Mamas.tsx). */
const FRONT_SHOULDER: Point = { x: 164, y: 216 };
/** Aim point distance from the shoulder: longer than the arm, so the elbow stays almost straight (rig px). */
const POINT_REACH_PX = 140;
const REST_ARM: ArmPose = { bahu: 7, siku: 6 };
/** The back hand lifts out to the side in surprise (degrees). */
const SURPRISED_BACK_ARM: ArmPose = { bahu: 30, siku: 80 };

/** Head: tilted back away from the cat and lifted a little; the eyes on Mochi (degrees, rig px, Face gaze). */
export const HEAD_TILT_DEG = -5;
export const HEAD_LIFT_PX = 3;
const GAZE_X = 1;
const GAZE_DOWN = 0.5;

const DEG = 180 / Math.PI;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Progress (0..1) of the time between two frames. */
const progress = (elapsed: number, start: number, end: number) => clamp01((elapsed - start) / (end - start));

/** How far the startled step back has gone (0 = standing, 1 = stepped back). */
export function startleShare(elapsed: number): number {
  return smooth(progress(elapsed, 0, STARTLE_FRAMES));
}

export interface BodyShift {
  /** sideways shift (rig px, negative = away from the cat) */
  x: number;
  /** lift of the little hop (rig px, negative = up) */
  y: number;
  /** lean of the whole body around the feet (degrees, negative = leaning back, away from the cat) */
  leanDeg: number;
}

/** Whole-body motion: a soft hop backwards, then leaning back a little and swaying slowly. */
export function bodyShift(elapsed: number, frame: number): BodyShift {
  const share = startleShare(elapsed);
  const hop = Math.sin(Math.PI * progress(elapsed, 0, STARTLE_FRAMES)) * HOP_PX;
  const sway = Math.sin(frame / LEAN_SWAY_PERIOD_FRAMES) * LEAN_SWAY_DEG * share;
  return { x: -STEP_BACK_PX * share, y: -hop, leanDeg: -LEAN_BACK_DEG * share + sway };
}

/** SVG transform of the body for a shift. */
export function bodyTransform(shift: BodyShift): string {
  return `translate(${shift.x} ${shift.y}) rotate(${shift.leanDeg} ${LEAN_PIVOT.x} ${LEAN_PIVOT.y})`;
}

/** A point of the scene expressed in the shifted body's own coordinates (inverse of `bodyTransform`). */
export function toBody(point: Point, shift: BodyShift): Point {
  const dx = point.x - shift.x - LEAN_PIVOT.x;
  const dy = point.y - shift.y - LEAN_PIVOT.y;
  const cos = Math.cos(shift.leanDeg / DEG);
  const sin = Math.sin(shift.leanDeg / DEG);
  return { x: LEAN_PIVOT.x + dx * cos + dy * sin, y: LEAN_PIVOT.y - dx * sin + dy * cos };
}

/** Spot the finger points at: Mochi's head, bobbing softly once the arm is up. */
export function pointTarget(elapsed: number, frame: number): Point {
  const bob = Math.sin(frame / POINT_BOB_PERIOD_FRAMES) * POINT_BOB_PX * armRaise(elapsed);
  return { x: CAT_HEAD.x, y: CAT_HEAD.y + bob };
}

/** How far the arms have risen (0 = hanging, 1 = pointing / lifted in surprise). */
export function armRaise(elapsed: number): number {
  return smooth(progress(elapsed, ARM_RAISE_START_FRAME, ARM_RAISE_END_FRAME));
}

/** A spot on the line from the shoulder through the target, past the arm's reach, so the arm points straight. */
function beyondReach(target: Point): Point {
  const dx = target.x - FRONT_SHOULDER.x;
  const dy = target.y - FRONT_SHOULDER.y;
  const scale = POINT_REACH_PX / Math.hypot(dx, dy);
  return { x: FRONT_SHOULDER.x + dx * scale, y: FRONT_SHOULDER.y + dy * scale };
}

/** Arms: the front arm points at Mochi (solved in the shifted body), the back hand lifts in surprise. */
export function pointingAtCatArms(elapsed: number, frame: number): { kiri: ArmPose; kanan: ArmPose } {
  const target = toBody(pointTarget(elapsed, frame), bodyShift(elapsed, frame));
  const aim = reachFrontArm(FRONT_SHOULDER, beyondReach(target));
  const raise = armRaise(elapsed);
  return { kiri: mixPose(REST_ARM, SURPRISED_BACK_ARM, raise), kanan: mixPose(REST_ARM, aim, raise) };
}

/** Head tilted back and lifted, the eyes turning to Mochi, easing in with the startle. */
export function surprisedLook(elapsed: number): { headTiltDeg: number; headLiftPx: number; gazeX: number; gazeY: number } {
  const share = startleShare(elapsed);
  return {
    headTiltDeg: HEAD_TILT_DEG * share,
    headLiftPx: HEAD_LIFT_PX * share,
    gazeX: lerp(0, GAZE_X, share),
    gazeY: GAZE_DOWN * share,
  };
}
