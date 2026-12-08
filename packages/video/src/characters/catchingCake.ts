// Motion of a child catching a falling cake (action 'catching-falling-cake'): an open cake box at his right rattles,
// a slice of cake pops out and arcs over towards him, he quickly holds out both hands and catches it in front of his
// tummy, then takes a deep breath and lets out a long sigh of relief. One-off motion: pure functions of the frames
// since the action started, unit-tested.
import { lerp, mixPose, type ArmPose } from './motion';
import type { Point } from './scratchingHead';

/** The box rattles softly from this frame until the cake pops out (frames since the action started). */
export const RATTLE_START_FRAME = 4;
/** The cake leaves the box at this frame... */
export const POP_FRAME = 15;
/** ...and lands in the child's hands at this frame (a little over a second of flight at 30 fps). */
export const CATCH_FRAME = 51;
/** The child notices and the hands shoot out, ready, by this frame. */
const REACT_START_FRAME = 18;
const READY_FRAME = 30;
/** After the catch the hands dip softly under the weight of the cake for this many frames. */
const CATCH_DIP_FRAMES = 12;
/** The sigh of relief: a deep breath in, then a long breath out. */
export const INHALE_START_FRAME = 68;
export const EXHALE_START_FRAME = 86;
export const EXHALE_END_FRAME = 118;

/** Shoulder rig points (Mamas's back and front shoulder, rig px) and the arm lengths up to the middle of the palm. */
const BACK_SHOULDER: Point = { x: 76, y: 216 };
const FRONT_SHOULDER: Point = { x: 164, y: 216 };
const UPPER_ARM_PX = 50;
const FOREARM_TO_PALM_PX = 51;

/** Arm poses (degrees): hanging relaxed, spread open in front of the chest ready to catch, closed into a cradle. */
const REST_ARM: ArmPose = { bahu: 7, siku: 6 };
export const READY_ARM: ArmPose = { bahu: 40, siku: -128 };
export const CATCH_ARM: ArmPose = { bahu: 4, siku: -76 };
/** The forearms give a little under the cake right after the catch (degrees). */
const CATCH_DIP_DEG = 8;

/** The open box stands on a stool at the child's right; the cake starts at its opening (rig px). */
export const BOX_OPENING: Point = { x: 300, y: 282 };
/** The cake rests this far above the middle of the palms (rig px; cake drawn at scale 1.5). */
const CAKE_ABOVE_PALMS_PX = 27;
/** How high the arc of the flying cake rises above the straight line from box to hands (rig px). */
const FLIGHT_ARC_PX = 100;
/** The cake turns over once on its way, slowing to upright as it lands (degrees, counter-clockwise). */
const TUMBLE_DEG = -360;
/** The rattling box tilts at most this far, one soft rattle every few frames (degrees, frames per radian). */
const RATTLE_DEG = 4;
const RATTLE_PERIOD_FRAMES = 1.2;

/** Shoulders rise with the breath in and sink lower with the breath out (rig px, positive is down). */
export const INHALE_LIFT_PX = 5;
export const RELIEVED_DROP_PX = 3;
/** The head sinks a little with the breath out (rig px) and the eyes close gently (0..1). */
const RELIEF_HEAD_DROP_PX = 4;
const RELIEF_EYELID = 0.9;

/** Gaze (Face lihatX/lihatY, -1..1): at the box, following the cake, then down at the cake in the hands. */
const GAZE_AT_BOX = { x: 1, y: 0.5 };
const GAZE_AT_HANDS = { x: 0, y: 0.9 };
/** Rig point the head looks out from, and the distance that turns the gaze fully to one side (rig px). */
const EYE_POINT: Point = { x: 120, y: 150 };
const GAZE_RANGE_PX = 140;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const clamp01 = (t: number) => clamp(t, 0, 1);
const smooth = (t: number) => t * t * (3 - 2 * t);
const easeOut = (t: number) => 1 - (1 - t) * (1 - t);
/** Progress (0..1) of the time between two frames. */
const progress = (elapsed: number, start: number, end: number) => clamp01((elapsed - start) / (end - start));

const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Middle of the palm for an arm hanging from a shoulder; the front arm is mirrored, as in the Arm drawing. */
export function palmPoint(shoulder: Point, pose: ArmPose, mirrored: boolean): Point {
  const side = mirrored ? -1 : 1;
  const upper = toRad(pose.bahu);
  const fore = toRad(pose.bahu + pose.siku);
  return {
    x: shoulder.x - side * (UPPER_ARM_PX * Math.sin(upper) + FOREARM_TO_PALM_PX * Math.sin(fore)),
    y: shoulder.y + UPPER_ARM_PX * Math.cos(upper) + FOREARM_TO_PALM_PX * Math.cos(fore),
  };
}

/** Both arms for the frame: relaxed, shooting out ready, closing round the cake, a soft dip, then holding it. */
export function catchArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const arm = catchArm(elapsed);
  return { kiri: arm, kanan: arm };
}

function catchArm(elapsed: number): ArmPose {
  if (elapsed < READY_FRAME) return mixPose(REST_ARM, READY_ARM, easeOut(progress(elapsed, REACT_START_FRAME, READY_FRAME)));
  if (elapsed < CATCH_FRAME) return mixPose(READY_ARM, CATCH_ARM, smooth(progress(elapsed, READY_FRAME, CATCH_FRAME)));
  const dip = Math.sin(progress(elapsed, CATCH_FRAME, CATCH_FRAME + CATCH_DIP_FRAMES) * Math.PI) * CATCH_DIP_DEG;
  return { bahu: CATCH_ARM.bahu, siku: CATCH_ARM.siku + dip };
}

/** Shoulder offset of the sigh (rig px, positive is down): up with the breath in, sinking lower with the breath out. */
export function sighShoulderPx(elapsed: number): number {
  if (elapsed < EXHALE_START_FRAME) return -INHALE_LIFT_PX * smooth(progress(elapsed, INHALE_START_FRAME, EXHALE_START_FRAME));
  return lerp(-INHALE_LIFT_PX, RELIEVED_DROP_PX, smooth(progress(elapsed, EXHALE_START_FRAME, EXHALE_END_FRAME)));
}

/** How far the long breath out has come (0..1). */
export function exhaleProgress(elapsed: number): number {
  return progress(elapsed, EXHALE_START_FRAME, EXHALE_END_FRAME);
}

/** Strength of the breath out: 0 before it, swelling and fading back to 0 when it ends. */
export function exhaleSwell(elapsed: number): number {
  return Math.sin(exhaleProgress(elapsed) * Math.PI);
}

export interface CakeState {
  x: number;
  y: number;
  spinDeg: number;
  /** Still in the box (drawn behind its front wall), not yet flying. */
  inBox: boolean;
}

/** Middle of the cake held on both palms, following the arms and the sigh. */
function cakeOnPalms(elapsed: number): Point {
  const { kiri, kanan } = catchArms(elapsed);
  const drop = sighShoulderPx(elapsed);
  const back = palmPoint(BACK_SHOULDER, kiri, false);
  const front = palmPoint(FRONT_SHOULDER, kanan, true);
  return { x: (back.x + front.x) / 2, y: Math.max(back.y, front.y) + drop - CAKE_ABOVE_PALMS_PX };
}

/** Where the cake is: in the box, flying in a tumbling arc to the hands, then held on the palms. */
export function cakeFlight(elapsed: number): CakeState {
  if (elapsed < POP_FRAME) return { ...BOX_OPENING, spinDeg: 0, inBox: true };
  const landing = cakeOnPalms(CATCH_FRAME);
  if (elapsed >= CATCH_FRAME) return { ...cakeOnPalms(elapsed), spinDeg: 0, inBox: false };
  const t = progress(elapsed, POP_FRAME, CATCH_FRAME);
  const arc = 4 * FLIGHT_ARC_PX * t * (1 - t);
  return {
    x: lerp(BOX_OPENING.x, landing.x, t),
    y: lerp(BOX_OPENING.y, landing.y, t) - arc,
    spinDeg: TUMBLE_DEG * (1 - easeOut(t)),
    inBox: false,
  };
}

/** Tilt of the rattling box (degrees): soft rattles that grow until the cake pops out, then still. */
export function boxRattleDeg(elapsed: number): number {
  if (elapsed < RATTLE_START_FRAME || elapsed >= POP_FRAME) return 0;
  const grow = progress(elapsed, RATTLE_START_FRAME, POP_FRAME);
  return Math.sin((elapsed - RATTLE_START_FRAME) / RATTLE_PERIOD_FRAMES) * RATTLE_DEG * grow;
}

export interface CatchLook {
  gazeX: number;
  gazeY: number;
  eyelid: number;
  headDropPx: number;
  shoulderDropPx: number;
}

function catchGaze(elapsed: number): Point {
  if (elapsed < POP_FRAME) return GAZE_AT_BOX;
  if (elapsed >= CATCH_FRAME) return GAZE_AT_HANDS;
  const cake = cakeFlight(elapsed);
  return { x: clamp((cake.x - EYE_POINT.x) / GAZE_RANGE_PX, -1, 1), y: clamp((cake.y - EYE_POINT.y) / GAZE_RANGE_PX, -1, 1) };
}

/** Eyes following the cake, then the relieved sigh: shoulders and head sink, eyes close gently and open again. */
export function catchLook(elapsed: number): CatchLook {
  const gaze = catchGaze(elapsed);
  const swell = exhaleSwell(elapsed);
  const settled = smooth(exhaleProgress(elapsed));
  return {
    gazeX: gaze.x,
    gazeY: gaze.y,
    eyelid: RELIEF_EYELID * swell,
    headDropPx: RELIEF_HEAD_DROP_PX * settled,
    shoulderDropPx: sighShoulderPx(elapsed),
  };
}
