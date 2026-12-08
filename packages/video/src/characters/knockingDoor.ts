// Motion of a child knocking politely on a closed door (action 'knocking-door'): the front hand rises to the
// door, the knuckles tap it softly three times (tok, tok, tok) while the head bows a little, then the hand
// comes back down beside the body and the child waits. Pure functions of the frames since the action started.
import { mixPose, type ArmPose } from './motion';

/** The hand has reached the door at this frame (frames since the action started). */
export const RAISE_END_FRAME = 18;
/** One soft knock (away from the door, onto it and back) takes this many frames: about half a second.
 * Even, so the knuckles touch the door on a whole frame. */
export const KNOCK_PERIOD_FRAMES = 16;
export const KNOCK_COUNT = 3;
/** The knocks are done at this frame. */
export const KNOCKS_END_FRAME = RAISE_END_FRAME + KNOCK_COUNT * KNOCK_PERIOD_FRAMES;
/** Lowering the hand back beside the body takes this many frames. */
const LOWER_FRAMES = 18;
/** The hand hangs beside the body again at this frame; from here the child just waits. */
export const LOWER_END_FRAME = KNOCKS_END_FRAME + LOWER_FRAMES;

/** Hands hanging relaxed beside the body (degrees). */
export const REST_ARM: ArmPose = { bahu: 7, siku: 6 };
/** Front arm held up at the door: upper arm out to the side, forearm up, knuckles just off the door (degrees). */
export const READY_ARM: ArmPose = { bahu: 60, siku: 95 };
/** The forearm tips this far towards the door for each knock (degrees). */
export const KNOCK_SWING_DEG = 25;

/** The polite little bow: the head ducks and tilts towards the door (rig px, degrees). */
export const BOW_DUCK_PX = 5;
export const BOW_TILT_DEG = 4;
/** While waiting afterwards the child keeps only part of the bow. */
export const WAITING_BOW_SHARE = 0.4;

/** A "tok" mark stays visible this many frames after the knuckles touch the door. */
export const TOK_FADE_FRAMES = 12;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** How far the hand is raised towards the door (0..1, eased): up, held while knocking, then down again. */
export function raiseShare(elapsed: number): number {
  const up = smooth(clamp01(elapsed / RAISE_END_FRAME));
  const down = smooth(clamp01((elapsed - KNOCKS_END_FRAME) / LOWER_FRAMES));
  return up * (1 - down);
}

/** Index of the knock in progress (0..KNOCK_COUNT-1), or -1 before and after the knocks. */
export function knockIndex(elapsed: number): number {
  if (elapsed < RAISE_END_FRAME || elapsed >= KNOCKS_END_FRAME) return -1;
  return Math.floor((elapsed - RAISE_END_FRAME) / KNOCK_PERIOD_FRAMES);
}

/** How far the knuckles have swung onto the door (0 = held off it, 1 = touching), a soft rise and fall. */
export function knockShare(elapsed: number): number {
  if (knockIndex(elapsed) < 0) return 0;
  const t = ((elapsed - RAISE_END_FRAME) % KNOCK_PERIOD_FRAMES) / KNOCK_PERIOD_FRAMES;
  return (1 - Math.cos(2 * Math.PI * t)) / 2;
}

/** Arm poses: the front hand knocks on the door at the child's right, the back arm hangs relaxed. */
export function knockingArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const raised = mixPose(REST_ARM, READY_ARM, raiseShare(elapsed));
  return { kiri: REST_ARM, kanan: { bahu: raised.bahu, siku: raised.siku - knockShare(elapsed) * KNOCK_SWING_DEG } };
}

/** How deep the polite bow is (0..1): it follows the raised hand, then a little of it stays while waiting. */
export function bowShare(elapsed: number): number {
  const waiting = WAITING_BOW_SHARE * smooth(clamp01((elapsed - KNOCKS_END_FRAME) / LOWER_FRAMES));
  return Math.max(raiseShare(elapsed), waiting);
}

export interface KnockLook {
  headTiltDeg: number;
  headDuckPx: number;
}

/** Head while knocking: bowed a little towards the door. */
export function knockLook(elapsed: number): KnockLook {
  const bow = bowShare(elapsed);
  return { headTiltDeg: BOW_TILT_DEG * bow, headDuckPx: BOW_DUCK_PX * bow };
}

/** Frame (since the action started) at which the knuckles touch the door for the given knock. */
export function knockContactFrame(index: number): number {
  return RAISE_END_FRAME + (index + 0.5) * KNOCK_PERIOD_FRAMES;
}

/** Opacity of the "tok" mark of a knock (0..1): it appears softly at the touch, then fades away. */
export function tokOpacity(elapsed: number, index: number): number {
  const since = elapsed - knockContactFrame(index);
  if (since < 0 || since > TOK_FADE_FRAMES) return 0;
  return Math.sin((since / TOK_FADE_FRAMES) * Math.PI);
}
