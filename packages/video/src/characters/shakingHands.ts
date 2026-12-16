// Two children shaking hands (action 'shaking-hands'): Mamas holds out his hand to his friend, the friend takes
// it, both lean in a little, cheerfully, and the clasped hands bob gently up and down twice, then stay clasped.
// Pure functions of the frames since the action started (child rig 240×400), unit-tested.
import { armEnd, type Point } from './interactions';
import { mixPose, type ArmPose } from './motion';

/** A short pause before reaching out, then the hand comes forward and the body leans in (frames). */
export const HANDSHAKE_DELAY_FRAMES = 10;
export const HANDSHAKE_REACH_FRAMES = 22;
/** One gentle pump of the clasped hands (frames), done this many times. */
export const SHAKE_PERIOD_FRAMES = 22;
export const SHAKE_COUNT = 2;
/** First frame of the shaking and the frame the hands rest clasped again. */
export const SHAKE_START_FRAME = HANDSHAKE_DELAY_FRAMES + HANDSHAKE_REACH_FRAMES;
export const SHAKE_END_FRAME = SHAKE_START_FRAME + SHAKE_PERIOD_FRAMES * SHAKE_COUNT;

/** The reaching arm: upper arm a little out, forearm held forward towards the friend (degrees). */
export const GRIP_ARM: ArmPose = { bahu: 34, siku: 46 };
/** How far the forearm swings up and down in one pump (degrees). */
export const SHAKE_ELBOW_DEG = 9;
/** Both arms hanging relaxed before reaching, and the free arm resting softly at the side (degrees). */
const REST_ARM: ArmPose = { bahu: 7, siku: 6 };
const FREE_ARM: ArmPose = { bahu: 9, siku: -16 };

/** Both children lean towards each other this much once the hands meet (degrees). */
export const HANDSHAKE_LEAN_DEG = 4;

/** Child rig: the shoulder of the arm on the screen-left side, the arm lengths, the feet and the hand's centre. */
const CHILD_LEFT_SHOULDER: Point = { x: 76, y: 216 };
const CHILD_UPPER_ARM = 50;
const CHILD_FOREARM = 44;
/** The palm's centre lies this far past the end of the forearm (Arm: 0.55 × hand radius of the 23 px arm). */
const HAND_CENTRE_PAST_WRIST = 7;
const RIG_CENTRE_X = 120;
const RIG_FEET_Y = 392;
const RIG_HEIGHT = 400;

/** Side the friend stands on, seen from the one reaching: -1 screen left, 1 screen right. */
export type HandshakeSide = -1 | 1;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);
const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

/** How far the hand has come forward and the body leaned in (0..1, eased). */
export function reachShare(elapsed: number): number {
  return smoothstep(clamp01((elapsed - HANDSHAKE_DELAY_FRAMES) / HANDSHAKE_REACH_FRAMES));
}

/** Up-and-down bob of the clasped hands, -1..1: two soft pumps, still before and after. */
export function shakeBob(elapsed: number): number {
  if (elapsed < SHAKE_START_FRAME || elapsed >= SHAKE_END_FRAME) return 0;
  return Math.sin(((elapsed - SHAKE_START_FRAME) / SHAKE_PERIOD_FRAMES) * 2 * Math.PI);
}

/** The reaching arm: from hanging to held out, then pumping gently with the friend's hand. */
export function handshakeArm(elapsed: number): ArmPose {
  const reached = mixPose(REST_ARM, GRIP_ARM, reachShare(elapsed));
  return { bahu: reached.bahu, siku: reached.siku + shakeBob(elapsed) * SHAKE_ELBOW_DEG };
}

/** Arm poses: the arm on the friend's side reaches to shake hands, the other one rests at the side. */
export function handshakeArms(elapsed: number, side: HandshakeSide): { kiri: ArmPose; kanan: ArmPose } {
  const shaking = handshakeArm(elapsed);
  return side === 1 ? { kiri: FREE_ARM, kanan: shaking } : { kiri: shaking, kanan: FREE_ARM };
}

/** Lean of the whole body towards the friend (degrees, positive = towards the screen right). */
export function handshakeLean(elapsed: number, side: HandshakeSide): number {
  return reachShare(elapsed) * HANDSHAKE_LEAN_DEG * side;
}

/** How far the palm of the fully reached, leaning arm sticks out sideways from the body's centre (rig units). */
export function handReachRig(): number {
  const wrist = armEnd(CHILD_LEFT_SHOULDER, GRIP_ARM, CHILD_UPPER_ARM, CHILD_FOREARM + HAND_CENTRE_PAST_WRIST);
  const out = RIG_CENTRE_X - wrist.x;
  const up = RIG_FEET_Y - wrist.y;
  const lean = toRadians(HANDSHAKE_LEAN_DEG);
  return out * Math.cos(lean) + up * Math.sin(lean);
}

/**
 * Where the two children stand (stage x of their centres) so their reaching hands meet, keeping the pair
 * centred where they were. `heights` are their drawn heights in stage px.
 */
export function handshakePair(
  giverX: number,
  partnerX: number,
  heights: { giver: number; partner: number },
): { giverX: number; partnerX: number; side: HandshakeSide; partnerSide: HandshakeSide } {
  const side: HandshakeSide = partnerX >= giverX ? 1 : -1;
  const partnerSide: HandshakeSide = side === 1 ? -1 : 1;
  const giverReach = (handReachRig() * heights.giver) / RIG_HEIGHT;
  const partnerReach = (handReachRig() * heights.partner) / RIG_HEIGHT;
  const meet = (giverX + partnerX) / 2 + (side * (giverReach - partnerReach)) / 2;
  return { giverX: meet - side * giverReach, partnerX: meet + side * partnerReach, side, partnerSide };
}
