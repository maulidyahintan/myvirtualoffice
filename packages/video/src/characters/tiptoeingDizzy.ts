// Motion of a child tiptoeing to the door and getting dizzy (action 'tiptoeing-dizzy'): he creeps slowly on tiptoe
// towards a door at his right, arms bent for balance; then his steps falter, he sways gently, puts his front hand to
// the side of his head, and slowly sinks down until he sits on the floor, a few little stars circling over his head.
// One-off motion: pure functions of the frames since the action started, unit-tested. Points are in the standing
// child's rig (240×400, the floor at y 392).
import { lerp, mixPose, type ArmPose } from './motion';
import { headPointOnBody, reachFrontArm, type Point } from './scratchingHead';

/** Phases (frames since the action started, 30 fps): creeping on tiptoe, swaying dizzy, sinking to the floor. */
export const TIPTOE_RISE_END = 12;
export const CREEP_END = 96;
export const HAND_ON_HEAD = 120;
export const SINK_START = 186;
export const SEATED = 240;

/** How far he creeps towards the door, and the door itself at his right (rig px). */
export const CREEP_PX = 40;
/** Up on tiptoe, with a small soft bob at every step (rig px); one step takes this many frames. */
export const TIPTOE_LIFT_PX = 8;
export const STEP_BOB_PX = 3;
const STEP_FRAMES = 30;
/** The legs swing a little with every careful step (degrees). */
export const STEP_SWING_DEG = 6;

/** The dizzy sway of the whole body from the feet: a slow, gentle rocking (degrees, frames per sway). */
export const WOBBLE_DEG = 5;
const WOBBLE_FRAMES = 45;
/** Sitting on the floor the body has sunk this far (rig px). */
export const SIT_DROP_PX = 56;

/** The feet the body sways on (rig px). */
const FEET_PIVOT: Point = { x: 120, y: 392 };
/** Front (screen right) shoulder of the child and how far it shrugs up to reach the big head (rig px). */
const FRONT_SHOULDER: Point = { x: 164, y: 216 };
export const HEAD_HOLD_SHOULDER_LIFT_PX = 12;
/** The palm rests on the side of the head, just below the cap brim (head drawing coordinates). */
const TEMPLE: Point = { x: 176, y: 112 };

/** Arm poses (degrees): hanging relaxed, bent forward for balance on tiptoe, held out while swaying, on the floor. */
const REST_ARM: ArmPose = { bahu: 7, siku: 6 };
const SNEAK_ARM: ArmPose = { bahu: 30, siku: -62 };
const BALANCE_ARM: ArmPose = { bahu: 36, siku: 20 };
const FLOOR_ARM: ArmPose = { bahu: 24, siku: 6 };

/** Dizzy head: tilted towards the holding hand, ducked, rocking slowly (degrees, rig px, frames per radian). */
const HEAD_TILT_DEG = 10;
const HEAD_DUCK_PX = 6;
const HEAD_ROCK_DEG = 3;
const HEAD_ROCK_PERIOD_FRAMES = 20;
/** Eyes half closed while dizzy; looking towards the door while creeping, a little down while dizzy (-1..1). */
const DIZZY_EYELID = 0.45;
const DOOR_GAZE_X = 1;
const DIZZY_GAZE_Y = 0.3;

/** Little stars circling over the head while dizzy: count, slow orbit (frames per round). */
export const STAR_COUNT = 3;
const STAR_ORBIT_FRAMES = 90;

/** Leg joints while sinking (rig px): hips and ankles, how far the knees spread and rise when seated. */
const HIP_X = [103, 137] as const;
const ANKLE_X = [101, 141] as const;
const STANDING_HIP_Y = 340;
const SEATED_HIP_Y = 380;
const ANKLE_Y = 372;
const KNEE_SPREAD_PX = 22;
const SEATED_KNEE_Y = 332;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
const progress = (frames: number, start: number, end: number) => clamp01((frames - start) / (end - start));
/** Frames since the start; without a known start he already sits on the floor. */
const framesOf = (elapsed: number) => (Number.isFinite(elapsed) ? Math.max(0, elapsed) : SEATED);

/** How dizzy he is (0 creeping .. 1 holding his head), eased. */
export function dizzyShare(elapsed: number): number {
  return smooth(progress(framesOf(elapsed), CREEP_END, HAND_ON_HEAD));
}

/** How far he has sunk towards the floor (0 standing .. 1 seated), eased. */
export function sinkShare(elapsed: number): number {
  return smooth(progress(framesOf(elapsed), SINK_START, SEATED));
}

/** Whether he is past standing: the legs bend under him from here on. */
export const isSinking = (elapsed: number): boolean => framesOf(elapsed) >= SINK_START;

/** Sideways distance crept towards the door (rig px). */
export function creepPx(elapsed: number): number {
  return CREEP_PX * smooth(framesOf(elapsed) / CREEP_END);
}

/** Height of the body on tiptoe (rig px, ≥ 0): up while creeping, settling down flat as the dizziness comes. */
export function tiptoeLiftPx(elapsed: number): number {
  const frames = framesOf(elapsed);
  const up = smooth(frames / TIPTOE_RISE_END) * (1 - dizzyShare(frames));
  const bob = Math.abs(Math.sin((frames / STEP_FRAMES) * Math.PI));
  return up * (TIPTOE_LIFT_PX + STEP_BOB_PX * bob);
}

/** Swing of the legs with each careful step (degrees); still once the dizziness comes. */
export function stepSwingDeg(elapsed: number): number {
  const frames = framesOf(elapsed);
  return STEP_SWING_DEG * Math.sin((frames / STEP_FRAMES) * Math.PI) * (1 - dizzyShare(frames));
}

/** The dizzy rocking of the whole body (degrees): it fades in and out, so he is upright again when he sinks. */
export function swayDeg(elapsed: number): number {
  const frames = framesOf(elapsed);
  const envelope = Math.sin(Math.PI * progress(frames, CREEP_END, SINK_START));
  return WOBBLE_DEG * envelope * Math.sin((2 * Math.PI * (frames - CREEP_END)) / WOBBLE_FRAMES);
}

/** How far the body has sunk towards the floor (rig px). */
export function sinkPx(elapsed: number): number {
  return SIT_DROP_PX * sinkShare(elapsed);
}

/** Whole-body transform: crept towards the door, up on tiptoe or sunk down, rocking on the feet. */
export function dizzyBodyTransform(elapsed: number): string {
  const y = sinkPx(elapsed) - tiptoeLiftPx(elapsed);
  return `translate(${creepPx(elapsed)} ${y}) rotate(${swayDeg(elapsed)} ${FEET_PIVOT.x} ${FEET_PIVOT.y})`;
}

export interface DizzyLook {
  gazeX: number;
  gazeY: number;
  headTiltDeg: number;
  headDuckPx: number;
  eyelid: number;
  shoulderLiftPx: number;
}

/** Head tilt while dizzy (degrees): towards the holding hand, rocking slowly. */
function headTilt(frames: number): number {
  const rock = Math.sin(frames / HEAD_ROCK_PERIOD_FRAMES) * HEAD_ROCK_DEG;
  return (HEAD_TILT_DEG + rock) * dizzyShare(frames);
}

/** Gaze, head, eyelids and the front shoulder: eyes on the door while creeping, then dizzy and drowsy. */
export function dizzyLook(elapsed: number): DizzyLook {
  const frames = framesOf(elapsed);
  const dizzy = dizzyShare(frames);
  return {
    gazeX: lerp(DOOR_GAZE_X, 0, dizzy),
    gazeY: lerp(0, DIZZY_GAZE_Y, dizzy),
    headTiltDeg: headTilt(frames),
    headDuckPx: HEAD_DUCK_PX * dizzy,
    eyelid: DIZZY_EYELID * dizzy,
    shoulderLiftPx: HEAD_HOLD_SHOULDER_LIFT_PX * dizzy,
  };
}

/** The front arm reaching the side of the head, which follows the dizzy tilt. */
function headHoldArm(frames: number): ArmPose {
  const temple = headPointOnBody(TEMPLE, headTilt(frames), HEAD_DUCK_PX * dizzyShare(frames));
  const shoulder = { x: FRONT_SHOULDER.x, y: FRONT_SHOULDER.y - HEAD_HOLD_SHOULDER_LIFT_PX };
  return reachFrontArm(shoulder, temple);
}

/** Arm poses: bent for balance on tiptoe, then the front hand holds the head and the back hand steadies him. */
export function dizzyArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const frames = framesOf(elapsed);
  const sneak = mixPose(REST_ARM, SNEAK_ARM, smooth(frames / TIPTOE_RISE_END));
  const dizzy = dizzyShare(frames);
  const backArm = mixPose(mixPose(sneak, BALANCE_ARM, dizzy), FLOOR_ARM, sinkShare(frames));
  return { kiri: backArm, kanan: mixPose(sneak, headHoldArm(frames), dizzy) };
}

export interface LegJoints {
  hip: Point;
  knee: Point;
  ankle: Point;
}

/** Both legs (floor coordinates): straight when standing; seated, the hips are down and the knees up and apart. */
export function sinkingLegs(elapsed: number): LegJoints[] {
  const share = sinkShare(elapsed);
  const hipY = lerp(STANDING_HIP_Y, SEATED_HIP_Y, share);
  return HIP_X.map((hipX, i) => {
    const ankle = { x: ANKLE_X[i], y: ANKLE_Y };
    const outward = i === 0 ? -1 : 1;
    const knee = {
      x: lerp((hipX + ankle.x) / 2, hipX + outward * KNEE_SPREAD_PX, share),
      y: lerp((hipY + ankle.y) / 2, SEATED_KNEE_Y, share),
    };
    return { hip: { x: hipX, y: hipY }, knee, ankle };
  });
}

/** Angle of each little star on its orbit over the head (radians), evenly spread and turning slowly. */
export function starAngle(elapsed: number, index: number): number {
  return (2 * Math.PI * framesOf(elapsed)) / STAR_ORBIT_FRAMES + (2 * Math.PI * index) / STAR_COUNT;
}
