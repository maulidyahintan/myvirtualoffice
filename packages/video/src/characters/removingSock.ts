// Motion of a child taking a sock off Mochi's head (action 'removing-sock-from-cat'): he squats down in front of
// Mochi, whose head is stuck in a blue sock, takes the sock's sides in both hands and slowly, gently draws it up
// while Mochi ducks out of it; the sock bunches up and comes off, and he lowers it to his side. Mochi shakes its
// head for a moment, then happily rubs its body to and fro against his legs. Pure functions of `elapsed` (frames
// since the action started) in the standing child's rig (240×400, floor coordinates, the floor at y 392).
import { lerp, mixPose, type ArmPose } from './motion';
import { CROUCH_DEPTH_PX, CROUCH_DOWN_END } from './puttingToysAway';
import { digCrouchPx } from './diggingPotWithSpoon';
import { reachRightArm, type Point } from './stackingBlocks';
import { reachPose } from './towelMotion';

/** Where Mochi sits on the floor in front of the squatting child, and how small it is drawn there (rig px, scale). */
export const SOCK_CAT_SPOT: Point = { x: 120, y: 392 };
export const SOCK_CAT_SCALE = 0.5;

/**
 * The sock as a shape: the middle of the line where the hands hold it, its half width, and how far it reaches above
 * and below that line (rig px).
 */
export interface SockShape {
  center: Point;
  halfWidth: number;
  topPx: number;
  bottomPx: number;
}

/** Pulled down over Mochi's head and ears. */
export const SOCK_ON_HEAD: SockShape = { center: { x: 120, y: 321 }, halfWidth: 40, topPx: 54, bottomPx: 22 };
/** Bunched up in both hands just above Mochi's ears: off. */
export const SOCK_PULLED: SockShape = { center: { x: 120, y: 278 }, halfWidth: 40, topPx: 18, bottomPx: 6 };
/** Hanging limp by its toe from the front hand at his side. */
export const SOCK_ASIDE: SockShape = { center: { x: 204, y: 318 }, halfWidth: 18, topPx: 6, bottomPx: 48 };
const FULL_SOCK_LENGTH_PX = SOCK_ON_HEAD.topPx + SOCK_ON_HEAD.bottomPx;
/** The hands hold the sock this far in from its sides (rig px). */
export const GRIP_INSET_PX = 8;
/** While pulling, the sock wiggles softly from side to side (rig px, frames per radian). */
export const SOCK_WIGGLE_PX = 2;
const WIGGLE_FRAMES_PER_RADIAN = 6;

/**
 * Timeline (frames at 30 fps): squat (0.8 s), take hold of the sock (1 s), draw it off slowly (3.5 s), lower it to
 * his side (1 s). Mochi shakes its head for 1.5 s once free, then rubs against his legs.
 */
export const SQUAT_END = CROUCH_DOWN_END;
export const REACH_END = SQUAT_END + 30;
export const PULL_END = REACH_END + 105;
export const ASIDE_END = PULL_END + 30;
export const SHAKE_END = PULL_END + 45;
const RUB_EASE_FRAMES = 30;

/** Shoulders of the standing child, the relaxed hands below them, and the arm lengths up to the grip (rig px). */
const LEFT_SHOULDER: Point = { x: 76, y: 216 };
const RIGHT_SHOULDER: Point = { x: 164, y: 216 };
const REST_HAND_DROP_PX = 94;
const REST_HAND_SPREAD_PX = 4;
const UPPER_ARM_PX = 50;
const FOREARM_TO_GRIP_PX = 48;
/** Once the sock is off, the back hand rests on the knee (degrees). */
const KNEE_ARM: ArmPose = { bahu: -6, siku: -50 };

/** Squatting, the head bows a little towards Mochi; the eyes on Mochi (degrees, rig px, Face gaze). */
const HEAD_TILT_DEG = 4;
const HEAD_BOW_PX = 3;
const GAZE_DOWN = 0.7;
/** Glad once the sock is off: the head bobs softly with a giggle (rig px, frames per radian). */
export const GIGGLE_BOB_PX = 1.5;
const GIGGLE_FRAMES_PER_RADIAN = 3;

/** Mochi ducks its head down out of the sock while it is pulled (Mochi rig px), and comes back up when free. */
export const CAT_DUCK_PX = 24;
const DUCK_RETURN_FRAMES = 15;
/** The head shake once free: how far, how quick (degrees, frames per radian); it swells in and fades out. */
export const SHAKE_DEG = 12;
const SHAKE_FRAMES_PER_RADIAN = 2.5;
/** Rubbing against his legs: the body sways sideways and leans in, the head pressed in (rig px, degrees). */
export const RUB_SWAY_PX = 12;
export const RUB_LEAN_DEG = 6;
export const RUB_HEAD_TILT_DEG = -8;
const RUB_FRAMES_PER_RADIAN = 16;
/** A slow contented tail wag (degrees, frames per radian). */
const TAIL_WAG_DEG = 10;
const TAIL_FRAMES_PER_RADIAN = 20;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
/** Progress (0..1) of the time between two frames. */
const progress = (frames: number, start: number, end: number) => clamp01((frames - start) / (end - start));
const blend = (a: Point, b: Point, t: number): Point => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
const framesOf = (elapsed: number) => Math.max(0, elapsed);

const mixShape = (a: SockShape, b: SockShape, t: number): SockShape => ({
  center: blend(a.center, b.center, t),
  halfWidth: lerp(a.halfWidth, b.halfWidth, t),
  topPx: lerp(a.topPx, b.topPx, t),
  bottomPx: lerp(a.bottomPx, b.bottomPx, t),
});

/** How far the body has sunk into the squat (rig px): down once, then he stays squatting. */
export const sockCrouchPx = (elapsed: number) => digCrouchPx(framesOf(elapsed));

/** Whether the sock has come off Mochi's head. */
export const isSockOff = (elapsed: number) => framesOf(elapsed) >= PULL_END;

/** How far the sock has been drawn up (0 on the head .. 1 off). */
export const pullProgress = (elapsed: number) => smooth(progress(framesOf(elapsed), REACH_END, PULL_END));

/** Where the sock is and how bunched it is: on the head, drawn up and off, then lowered to his side. */
export function sockShape(elapsed: number): SockShape {
  const frames = framesOf(elapsed);
  if (frames >= PULL_END) return mixShape(SOCK_PULLED, SOCK_ASIDE, smooth(progress(frames, PULL_END, ASIDE_END)));
  const pulled = pullProgress(frames);
  const shape = mixShape(SOCK_ON_HEAD, SOCK_PULLED, pulled);
  const wiggle = Math.sin(frames / WIGGLE_FRAMES_PER_RADIAN) * SOCK_WIGGLE_PX * Math.sin(pulled * Math.PI);
  return { ...shape, center: { x: shape.center.x + wiggle, y: shape.center.y } };
}

/** How bunched up the sock is (0 = its full length, 1 = squashed flat). */
export const sockBunch = (shape: SockShape) => clamp01(1 - (shape.topPx + shape.bottomPx) / FULL_SOCK_LENGTH_PX);

/** Where the hands hold the sock: on its two sides, and once off only the front hand, at its toe. */
export function sockGrips(elapsed: number): { left: Point; right: Point } {
  const shape = sockShape(elapsed);
  const aside = smooth(progress(framesOf(elapsed), PULL_END, ASIDE_END));
  const span = (shape.halfWidth - GRIP_INSET_PX) * (1 - aside);
  return { left: { x: shape.center.x - span, y: shape.center.y }, right: { x: shape.center.x + span, y: shape.center.y } };
}

/** Where a relaxed hand hangs below its shoulder (rig px, floor coordinates). */
const restHand = (shoulder: Point, side: number, crouch: number): Point => ({
  x: shoulder.x + side * REST_HAND_SPREAD_PX,
  y: shoulder.y + crouch + REST_HAND_DROP_PX,
});

/** Where both hands are (rig px, floor coordinates): hanging, reaching for the sock, then holding it. */
export function sockHands(elapsed: number): { left: Point; right: Point } {
  const frames = framesOf(elapsed);
  const grips = sockGrips(frames);
  const reach = smooth(progress(frames, SQUAT_END, REACH_END));
  const crouch = sockCrouchPx(frames);
  return {
    left: blend(restHand(LEFT_SHOULDER, -1, crouch), grips.left, reach),
    right: blend(restHand(RIGHT_SHOULDER, 1, crouch), grips.right, reach),
  };
}

/** The back (screen left) arm reaching a point given in floor coordinates. */
const leftArmTo = (hand: Point, crouch: number): ArmPose =>
  reachPose(LEFT_SHOULDER, { x: hand.x, y: hand.y - crouch }, UPPER_ARM_PX, FOREARM_TO_GRIP_PX);

/** Both arms: both hands draw the sock off; then the back hand lets go and rests on the knee, the front one keeps it. */
export function removingSockArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const frames = framesOf(elapsed);
  const crouch = sockCrouchPx(frames);
  const hands = sockHands(frames);
  const letGo = sockHands(Math.min(frames, PULL_END)).left;
  const toKnee = smooth(progress(frames, PULL_END, ASIDE_END));
  return {
    kiri: mixPose(leftArmTo(letGo, crouch), KNEE_ARM, toKnee),
    kanan: reachRightArm({ x: hands.right.x, y: hands.right.y - crouch }),
  };
}

export interface SockLook {
  gazeY: number;
  headTiltDeg: number;
  /** head lowered (rig px, positive = down): the bow towards Mochi plus a soft giggle once the sock is off */
  headDropPx: number;
}

/** The eyes on Mochi in front of him, the head bowed; a soft giggle bob once Mochi is free. */
export function sockLook(elapsed: number, frame: number): SockLook {
  const squat = sockCrouchPx(elapsed) / CROUCH_DEPTH_PX;
  const giggle = isSockOff(elapsed) ? Math.sin(frame / GIGGLE_FRAMES_PER_RADIAN) * GIGGLE_BOB_PX : 0;
  return { gazeY: GAZE_DOWN * squat, headTiltDeg: HEAD_TILT_DEG * squat, headDropPx: HEAD_BOW_PX * squat + giggle };
}

export interface SockCatPose {
  /** head ducked down (Mochi rig px) */
  headBowPx: number;
  headTiltDeg: number;
  /** the whole cat slid sideways (rig px) and leaning round its feet (degrees) */
  shiftPx: number;
  leanDeg: number;
  eyesShut: boolean;
  tailWagDeg: number;
}

/** Mochi ducking out of the sock, back up once free. */
function catDuckPx(frames: number): number {
  if (frames < PULL_END) return CAT_DUCK_PX * pullProgress(frames);
  return CAT_DUCK_PX * (1 - smooth(progress(frames, PULL_END, PULL_END + DUCK_RETURN_FRAMES)));
}

/** The short head shake once the sock is off (degrees), swelling in and fading out. */
export function catShakeDeg(elapsed: number): number {
  const frames = framesOf(elapsed);
  if (frames < PULL_END || frames > SHAKE_END) return 0;
  const envelope = Math.sin(progress(frames, PULL_END, SHAKE_END) * Math.PI);
  return envelope * SHAKE_DEG * Math.sin((frames - PULL_END) / SHAKE_FRAMES_PER_RADIAN);
}

/** How far into the rubbing Mochi is (0 before, easing in to 1). */
export const rubStrength = (elapsed: number) => smooth(progress(framesOf(elapsed), SHAKE_END, SHAKE_END + RUB_EASE_FRAMES));

/** Mochi's pose: stuck in the sock, ducking out, shaking its head, then rubbing against his legs. */
export function sockCatPose(elapsed: number, frame: number): SockCatPose {
  const frames = framesOf(elapsed);
  const rub = rubStrength(frames);
  const rubPhase = Math.max(0, frames - SHAKE_END) / RUB_FRAMES_PER_RADIAN;
  return {
    headBowPx: catDuckPx(frames),
    headTiltDeg: catShakeDeg(frames) + RUB_HEAD_TILT_DEG * rub,
    shiftPx: -Math.sin(rubPhase) * RUB_SWAY_PX * rub,
    leanDeg: -Math.cos(rubPhase) * RUB_LEAN_DEG * rub,
    eyesShut: rub > 0,
    tailWagDeg: Math.sin(frame / TAIL_FRAMES_PER_RADIAN) * TAIL_WAG_DEG,
  };
}
