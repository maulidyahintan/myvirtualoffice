// Tugging Mother's dress (action 'tugging-mothers-dress'): Mother stands at Mamas's right; Mamas reaches out
// with his front hand, takes the hem of her abaya and tugs it gently again and again, while his whole body sways
// softly from side to side, whining, his eyes up at her. Mother is drawn inside Mamas's picture so the hem is
// always within his reach. Pure functions of the frames since the action started (child rig 240×400), unit-tested.
import { armEnd, type Point } from './interactions';
import { mixPose, type ArmPose } from './motion';

/** A short pause, then the hand reaches out to the hem (frames). */
export const TUG_DELAY_FRAMES = 6;
export const TUG_REACH_FRAMES = 20;
/** First frame the hand holds the hem and the tugging starts. */
export const TUG_START_FRAME = TUG_DELAY_FRAMES + TUG_REACH_FRAMES;
/** One gentle tug, pulled in and let go again (frames: a bit less than one second at 30 fps). */
export const TUG_PERIOD_FRAMES = 26;
/** How far the arm pulls the hem in towards the body at the strongest tug (degrees). */
export const TUG_PULL_SHOULDER_DEG = 6;
export const TUG_PULL_ELBOW_DEG = 4;

/** The whining sway of the whole body from the feet, one way and back across two tugs (degrees, frames). */
export const WHINE_SWAY_DEG = 3;
export const WHINE_SWAY_PERIOD_FRAMES = TUG_PERIOD_FRAMES * 2;
/** The head tilts against the sway, a little more each way (degrees). */
export const WHINE_HEAD_TILT_DEG = 4;
/** Mamas looks up at Mother's face, at his right (Face lihatX, lihatY). */
export const GAZE_AT_MOTHER = { x: 1, y: -0.6 } as const;

/** The front arm held out down-sideways to the hem, nearly straight (degrees). */
export const GRIP_ARM: ArmPose = { bahu: 28, siku: -8 };
/** Arms hanging relaxed before reaching; the back arm stays hanging limp while whining (degrees). */
const REST_ARM: ArmPose = { bahu: 7, siku: 6 };
const LIMP_ARM: ArmPose = { bahu: 5, siku: -4 };

/** Child rig: the front shoulder, arm lengths, the palm's centre past the wrist, and the feet the body sways on. */
const FRONT_SHOULDER: Point = { x: 164, y: 216 };
const UPPER_ARM_PX = 50;
const FOREARM_PX = 44;
const PALM_PAST_WRIST_PX = 7;
const RIG_WIDTH = 240;
export const RIG_CENTRE_X = 120;
export const SWAY_PIVOT: Point = { x: RIG_CENTRE_X, y: 392 };

/** Mother stands at Mamas's right, her rig drawn this much bigger than his (CHARACTER_SCALE mother 1.22 / mamas 0.82). */
export const MOTHER_BESIDE_X = 310;
export const MOTHER_TO_CHILD_SCALE = 1.22 / 0.82;
/** The whole pair (Mamas and Mother beside him) is centred where Mamas alone would stand (Mamas's rig px). */
export const TUG_PICTURE_SHIFT_X = (MOTHER_BESIDE_X - RIG_CENTRE_X) / 2;
/** The spot on the left edge of Mother's abaya hem that Mamas holds (Mamas's rig px). */
export const HEM_GRIP_POINT: Point = { x: 212, y: 308 };
/** Mother's abaya outline, left edge (her rig px, see Mother.tsx: M80 186 Q64 290 44 386, without its sway). */
export const ABAYA_LEFT_EDGE = { top: { x: 80, y: 186 }, control: { x: 64, y: 290 }, bottom: { x: 44, y: 386 } } as const;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);
const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

/** How far the hand has reached out to the hem (0..1, eased). */
export function tugReach(elapsed: number): number {
  return smoothstep(clamp01((elapsed - TUG_DELAY_FRAMES) / TUG_REACH_FRAMES));
}

/** Whether the hand is at the hem and holds it. */
export function holdsHem(elapsed: number): boolean {
  return elapsed >= TUG_START_FRAME;
}

/** Strength of the tug now, 0 (let go a little) .. 1 (pulled in), softly in and out; 0 before the hand holds. */
export function tugPull(elapsed: number): number {
  if (!holdsHem(elapsed)) return 0;
  const phase = ((elapsed - TUG_START_FRAME) / TUG_PERIOD_FRAMES) * 2 * Math.PI;
  return (1 - Math.cos(phase)) / 2;
}

/** Arms: the front one reaches to the hem and tugs it in and out, the back one hangs limp. */
export function tugArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const reached = mixPose(REST_ARM, GRIP_ARM, tugReach(elapsed));
  const pull = tugPull(elapsed);
  const front = { bahu: reached.bahu - pull * TUG_PULL_SHOULDER_DEG, siku: reached.siku - pull * TUG_PULL_ELBOW_DEG };
  return { kiri: mixPose(REST_ARM, LIMP_ARM, tugReach(elapsed)), kanan: front };
}

/** Sway of the whole body from the feet (degrees, positive = towards the screen right), growing in with the reach. */
export function whineSway(elapsed: number): number {
  const phase = (elapsed / WHINE_SWAY_PERIOD_FRAMES) * 2 * Math.PI;
  return tugReach(elapsed) * WHINE_SWAY_DEG * Math.sin(phase);
}

/** The head tilts softly against the sway; the eyes look up at Mother. */
export function whineLook(elapsed: number): { headTiltDeg: number; gazeX: number; gazeY: number } {
  const share = tugReach(elapsed);
  const tilt = (-whineSway(elapsed) / WHINE_SWAY_DEG) * WHINE_HEAD_TILT_DEG;
  return { headTiltDeg: tilt, gazeX: GAZE_AT_MOTHER.x * share, gazeY: GAZE_AT_MOTHER.y * share };
}

/** Rotates a point of the body around the feet by the sway. */
function swayed(p: Point, swayDeg: number): Point {
  const cos = Math.cos(toRadians(swayDeg));
  const sin = Math.sin(toRadians(swayDeg));
  const dx = p.x - SWAY_PIVOT.x;
  const dy = p.y - SWAY_PIVOT.y;
  return { x: SWAY_PIVOT.x + dx * cos - dy * sin, y: SWAY_PIVOT.y + dx * sin + dy * cos };
}

/** Centre of the front palm for an arm pose, the body upright (front arm is mirrored, so it reaches right). */
export function frontPalm(pose: ArmPose): Point {
  const mirroredShoulder = { x: RIG_WIDTH - FRONT_SHOULDER.x, y: FRONT_SHOULDER.y };
  const end = armEnd(mirroredShoulder, pose, UPPER_ARM_PX, FOREARM_PX + PALM_PAST_WRIST_PX);
  return { x: RIG_WIDTH - end.x, y: end.y };
}

/** Where the palm holding the hem is now, with the body's sway (Mamas's rig px). */
export function tugHand(elapsed: number): Point {
  return swayed(frontPalm(tugArms(elapsed).kanan), whineSway(elapsed));
}

/** A point of Mother's rig seen in Mamas's rig, she standing at MOTHER_BESIDE_X on the same floor. */
export function motherToChild(p: Point): Point {
  return {
    x: MOTHER_BESIDE_X + (p.x - RIG_CENTRE_X) * MOTHER_TO_CHILD_SCALE,
    y: SWAY_PIVOT.y + (p.y - SWAY_PIVOT.y) * MOTHER_TO_CHILD_SCALE,
  };
}

/** SVG transform that draws Mother's rig at her place beside Mamas. */
export const MOTHER_BESIDE_TRANSFORM = `translate(${MOTHER_BESIDE_X} ${SWAY_PIVOT.y}) scale(${MOTHER_TO_CHILD_SCALE}) translate(${-RIG_CENTRE_X} ${-SWAY_PIVOT.y})`;

/** A point along the left edge of Mother's abaya (t 0 = shoulder, 1 = hem), in Mamas's rig. */
export function abayaEdgePoint(t: number): Point {
  const { top, control, bottom } = ABAYA_LEFT_EDGE;
  const u = 1 - t;
  const p = {
    x: u * u * top.x + 2 * u * t * control.x + t * t * bottom.x,
    y: u * u * top.y + 2 * u * t * control.y + t * t * bottom.y,
  };
  return motherToChild(p);
}
