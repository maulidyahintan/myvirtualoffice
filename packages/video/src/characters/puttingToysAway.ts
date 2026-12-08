// Motion of a child tidying up (action 'putting-toys-in-box'): he squats down, picks his toys up off the floor one by
// one (a toy car, a block, a wooden elephant), sets each neatly into an open toy box at his right, closes its lid and
// stands up again, smiling and satisfied. One-off motion: pure functions of the frames since the action started,
// unit-tested. Points are in the standing child's rig (the floor at y 392); the squat moves the body down.
import { lerp, mixPose, type ArmPose } from './motion';
import { reachRightArm, type Point } from './stackingBlocks';

/** The floor the toys lie on and the box stands on (rig px). */
export const FLOOR_Y = 392;
/** How far the body sinks in the squat (rig px). */
export const CROUCH_DEPTH_PX = 68;

/** Squatting down takes this many frames (0.8 s at 30 fps). */
export const CROUCH_DOWN_END = 24;
/** One toy picked up and set into the box: 2.8 s at 30 fps, slow and calm. */
export const TOY_CYCLE_FRAMES = 84;
/** Phases within one toy cycle (fractions): reach the toy, close the fingers, carry it over, then let go. */
const PHASE = { reach: 0.36, grab: 0.46, release: 0.86 } as const;
/** The toy is in the hand from the moment the fingers close, halfway through the grip. */
const FINGERS_CLOSED = 0.41;
/** After the last toy the hand moves to the lid, closes it, then he stands up and gives a small satisfied nod. */
export const TOYS_DONE = CROUCH_DOWN_END + 3 * TOY_CYCLE_FRAMES;
export const LID_CLOSE_START = TOYS_DONE + 20;
export const LID_CLOSED = LID_CLOSE_START + 30;
export const STAND_END = LID_CLOSED + 30;
export const NOD_END = STAND_END + 30;

export type ToyKind = 'toy-car' | 'block' | 'toy-elephant';

export interface Toy {
  kind: ToyKind;
  /** Where the toy lies on the floor in front of his feet (center x, rig px). */
  floorX: number;
  /** Its place in the box (center x, rig px). */
  boxX: number;
  /** How far its top and bottom reach above and below its center (rig px). */
  topPx: number;
  bottomPx: number;
}

/** The toys in the order he picks them up: the car on top of the little heap first, the elephant last. */
export const TOYS: readonly Toy[] = [
  { kind: 'toy-car', floorX: 158, boxX: 234, topPx: 20, bottomPx: 15 },
  { kind: 'block', floorX: 132, boxX: 198, topPx: 13, bottomPx: 13 },
  { kind: 'toy-elephant', floorX: 106, boxX: 216, topPx: 22, bottomPx: 19 },
];

/** The toy box stands on the floor at his right (rig px); its lid stands open behind it until he closes it. */
export const BOX = { centerX: 220, width: 80, height: 54 } as const;
export const BOX_RIM_Y = FLOOR_Y - BOX.height;
/** Height of the open lid above the rim, and of the closed lid seen from the front (rig px). */
export const LID_OPEN_PX = 42;
export const LID_CLOSED_PX = 8;
/** Toys in the box peek this far over its rim until the lid closes (rig px). */
export const PEEK_PX = 8;

/** Front (screen right) shoulder of the standing child (rig px). */
const SHOULDER: Point = { x: 164, y: 216 };
/** The relaxed hand hangs here below the shoulder (rig px). */
const REST_HAND_OFFSET: Point = { x: 4, y: 94 };
/** The carried toy arcs this high above the straight line to the box; the hand lifts this much after letting go. */
const CARRY_ARC_PX = 30;
const RELEASE_LIFT_PX = 14;

/** The back hand hangs relaxed standing and rests on the knee in the squat (degrees). */
const REST_ARM: ArmPose = { bahu: 7, siku: 6 };
const KNEE_ARM: ArmPose = { bahu: -6, siku: -50 };

/** Leg joints (rig px): hips and ankles of both legs, how far the knees spread out and rise in the squat. */
const HIP_X = [103, 137] as const;
const ANKLE_X = [101, 141] as const;
const STANDING_HIP_Y = 340;
const SQUAT_HIP_Y = 372;
const ANKLE_Y = 372;
const KNEE_SPREAD_PX = 24;
const SQUAT_KNEE_Y = 328;

/** Gaze (Face lihatX/lihatY, -1..1) follows the hand; the eyes and the distance for a full turn (rig px). */
const EYE_POINT: Point = { x: 120, y: 150 };
const GAZE_RANGE_PX = 140;
/** Standing again he looks out at the viewer, the head tilting a little and nodding once (degrees, rig px). */
const SATISFIED_TILT_DEG = 4;
const NOD_DROP_PX = 5;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const clamp01 = (t: number) => clamp(t, 0, 1);
const smooth = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
/** Progress (0..1) of the time between two frames. */
const progress = (frames: number, start: number, end: number) => clamp01((frames - start) / (end - start));
const blend = (a: Point, b: Point, t: number): Point => ({ x: lerp(a.x, b.x, smooth(t)), y: lerp(a.y, b.y, smooth(t)) });

/** Frames since the start; without a known start everything is already tidied away. */
const framesOf = (elapsed: number) => (Number.isFinite(elapsed) ? Math.max(0, elapsed) : NOD_END);

/** How far the body has sunk into the squat (rig px): down, staying low while tidying, then up again. */
export function crouchPx(elapsed: number): number {
  const frames = framesOf(elapsed);
  if (frames < CROUCH_DOWN_END) return CROUCH_DEPTH_PX * smooth(frames / CROUCH_DOWN_END);
  return CROUCH_DEPTH_PX * (1 - smooth(progress(frames, LID_CLOSED, STAND_END)));
}

/** Where the toy's top is gripped as it lies on the floor, and as it sits in the box. */
export const pickPoint = (toy: Toy): Point => ({ x: toy.floorX, y: FLOOR_Y - toy.bottomPx - toy.topPx });
export const dropPoint = (toy: Toy): Point => ({ x: toy.boxX, y: BOX_RIM_Y - PEEK_PX });
const liftedPoint = (toy: Toy): Point => ({ x: toy.boxX, y: BOX_RIM_Y - PEEK_PX - RELEASE_LIFT_PX });

/** How far the lid has closed (0 open .. 1 shut). */
export function lidClosing(elapsed: number): number {
  return smooth(progress(framesOf(elapsed), LID_CLOSE_START, LID_CLOSED));
}

/** Top edge of the lid in the middle, where the hand pushes it shut (rig px). */
export function lidEdge(closing: number): Point {
  return { x: BOX.centerX, y: BOX_RIM_Y - lerp(LID_OPEN_PX, LID_CLOSED_PX, closing) };
}

const restHand = (crouch: number): Point => ({ x: SHOULDER.x + REST_HAND_OFFSET.x, y: SHOULDER.y + crouch + REST_HAND_OFFSET.y });

export type ToyPlace = 'floor' | 'hand' | 'box';

/** Index of the toy being handled and how far its cycle has come (0..1). */
function toyCycle(frames: number): { index: number; t: number } {
  const index = Math.floor((frames - CROUCH_DOWN_END) / TOY_CYCLE_FRAMES);
  return { index, t: (frames - CROUCH_DOWN_END - index * TOY_CYCLE_FRAMES) / TOY_CYCLE_FRAMES };
}

/** Where a toy is: still on the floor, in the hand, or set in the box. */
export function toyPlace(index: number, elapsed: number): ToyPlace {
  const t = (framesOf(elapsed) - CROUCH_DOWN_END - index * TOY_CYCLE_FRAMES) / TOY_CYCLE_FRAMES;
  if (t < FINGERS_CLOSED) return 'floor';
  return t < PHASE.release ? 'hand' : 'box';
}

/** The toy in the hand right now, if any. */
export function heldToy(elapsed: number): Toy | null {
  return TOYS.find((_, i) => toyPlace(i, elapsed) === 'hand') ?? null;
}

/** Hand path within one toy cycle: to the toy, a moment to grip it, a soft arc to the box, then lifting off. */
function handInCycle(index: number, t: number): Point {
  const toy = TOYS[index];
  const from = index === 0 ? restHand(CROUCH_DEPTH_PX) : liftedPoint(TOYS[index - 1]);
  if (t < PHASE.reach) return blend(from, pickPoint(toy), t / PHASE.reach);
  if (t < PHASE.grab) return pickPoint(toy);
  if (t >= PHASE.release) return blend(dropPoint(toy), liftedPoint(toy), (t - PHASE.release) / (1 - PHASE.release));
  const carry = (t - PHASE.grab) / (PHASE.release - PHASE.grab);
  const p = blend(pickPoint(toy), dropPoint(toy), carry);
  return { x: p.x, y: p.y - Math.sin(smooth(carry) * Math.PI) * CARRY_ARC_PX };
}

/** Where the front hand's gripping point is (rig px, the squat included). */
export function handPoint(elapsed: number): Point {
  const frames = framesOf(elapsed);
  if (frames < CROUCH_DOWN_END) return restHand(crouchPx(frames));
  if (frames < TOYS_DONE) {
    const { index, t } = toyCycle(frames);
    return handInCycle(index, t);
  }
  if (frames < LID_CLOSE_START) return blend(liftedPoint(TOYS[TOYS.length - 1]), lidEdge(0), progress(frames, TOYS_DONE, LID_CLOSE_START));
  if (frames < LID_CLOSED) return lidEdge(lidClosing(frames));
  return blend(lidEdge(1), restHand(crouchPx(frames)), progress(frames, LID_CLOSED, STAND_END));
}

/** Both arms: the back hand rests on the knee in the squat, the front hand reaches for the toys, the box and its lid. */
export function tidyingArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const crouch = crouchPx(elapsed);
  const hand = handPoint(elapsed);
  return {
    kiri: mixPose(REST_ARM, KNEE_ARM, crouch / CROUCH_DEPTH_PX),
    kanan: reachRightArm({ x: hand.x, y: hand.y - crouch }),
  };
}

export interface LegJoints {
  hip: Point;
  knee: Point;
  ankle: Point;
}

/** Both legs: straight when standing; in the squat the hips sink to the heels and the knees rise and spread out. */
export function crouchLegs(elapsed: number): LegJoints[] {
  const squat = crouchPx(elapsed) / CROUCH_DEPTH_PX;
  const hipY = lerp(STANDING_HIP_Y, SQUAT_HIP_Y, squat);
  return HIP_X.map((hipX, i) => {
    const ankle = { x: ANKLE_X[i], y: ANKLE_Y };
    const outward = i === 0 ? -1 : 1;
    const knee = {
      x: lerp((hipX + ankle.x) / 2, hipX + outward * KNEE_SPREAD_PX, squat),
      y: lerp((hipY + ankle.y) / 2, SQUAT_KNEE_Y, squat),
    };
    return { hip: { x: hipX, y: hipY }, knee, ankle };
  });
}

export interface TidyLook {
  gazeX: number;
  gazeY: number;
  headTiltDeg: number;
  headDropPx: number;
  /** Standing up again, done: he smiles, satisfied. */
  satisfied: boolean;
}

/** The eyes follow the busy hand; standing again they turn to the viewer and the head nods once, satisfied. */
export function tidyLook(elapsed: number): TidyLook {
  const frames = framesOf(elapsed);
  const hand = handPoint(frames);
  const eyeY = EYE_POINT.y + crouchPx(frames);
  const away = 1 - smooth(progress(frames, LID_CLOSED, STAND_END));
  const nod = progress(frames, STAND_END, NOD_END);
  return {
    gazeX: clamp((hand.x - EYE_POINT.x) / GAZE_RANGE_PX, -1, 1) * away,
    gazeY: clamp((hand.y - eyeY) / GAZE_RANGE_PX, -1, 1) * away,
    headTiltDeg: SATISFIED_TILT_DEG * smooth(nod),
    headDropPx: NOD_DROP_PX * Math.sin(nod * Math.PI),
    satisfied: frames >= STAND_END,
  };
}
