// Motion of a child pressing both palms against a rain-wet window pane (action 'pressing-hands-on-window'), seen
// from outside through the glass: both hands rise slowly and rest flat on the pane beside the shoulders, the
// shoulders sink with a long quiet sigh, the head droops a little and the eyes look out (towards a friend outside).
// The breath fogs the glass softly around the palms while raindrops trickle down the pane.
// Pure functions of the frames since the action started (and the clip frame for the slow breathing).
import { lerp, mixPose, random, type ArmPose } from './motion';

/** The palms reach the glass at this frame (frames since the action started): a slow, soft rise. */
export const PRESS_END_FRAME = 30;
/** The shoulders finish sinking with the sigh at this frame. */
export const SIGH_END_FRAME = 75;

/** Hands hanging relaxed beside the body (degrees). */
export const REST_ARM: ArmPose = { bahu: 7, siku: 6 };
/** Elbows bent down and out, forearms up, the palms flat on the glass at shoulder height (degrees). */
export const PRESSED_ARM: ArmPose = { bahu: 35, siku: 110 };

/** How far the shoulders sink with the sigh (rig px). */
export const SHOULDER_DROP_PX = 6;
/** The head droops and tilts a little, sad (rig px, degrees). */
export const HEAD_DROOP_PX = 5;
export const HEAD_TILT_DEG = -4;
/** The eyes look out through the glass, a little to the side and down to the yard (Face gaze, -1..1). */
export const GAZE_SIDE = 0.35;
export const GAZE_DOWN = 0.25;

/** Slow breathing while waiting at the window: the shoulders rise and fall this much once per period. */
export const BREATH_PX = 1.2;
export const BREATH_PERIOD_FRAMES = 96;

/** The fogged patch around each palm grows slowly to this opacity, over this many frames after pressing. */
export const FOG_MAX_OPACITY = 0.35;
export const FOG_GROW_FRAMES = 60;

/** Arm geometry of the child rig: shoulder points and arm lengths (rig px). */
export const CHILD_SHOULDER_Y = 216;
export const CHILD_LEFT_SHOULDER_X = 76;
export const CHILD_RIGHT_SHOULDER_X = 164;
export const UPPER_ARM_PX = 50;
/** From the elbow to the middle of the palm: the forearm plus most of the hand (rig px). */
export const FOREARM_TO_PALM_PX = 51;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** How far the palms have come up onto the glass (0..1, eased). */
export function pressShare(elapsed: number): number {
  return smooth(clamp01(elapsed / PRESS_END_FRAME));
}

/** How far the sigh has gone (0..1, eased): it starts once the palms rest on the glass. */
export function sighShare(elapsed: number): number {
  return smooth(clamp01((elapsed - PRESS_END_FRAME) / (SIGH_END_FRAME - PRESS_END_FRAME)));
}

/** Both arms the same: rising from the sides until the palms lie flat on the glass. */
export function windowArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const pose = mixPose(REST_ARM, PRESSED_ARM, pressShare(elapsed));
  return { kiri: pose, kanan: pose };
}

/** How far the shoulders hang down (rig px): sunk by the sigh, with a slow soft breath on top. */
export function windowShoulderDropPx(elapsed: number, f: number): number {
  const breath = (BREATH_PX * (1 - Math.cos((2 * Math.PI * f) / BREATH_PERIOD_FRAMES))) / 2;
  return SHOULDER_DROP_PX * sighShare(elapsed) + breath * pressShare(elapsed);
}

export interface WindowLook {
  headTiltDeg: number;
  headDropPx: number;
  gazeX: number;
  gazeY: number;
}

/** Head and eyes: the head droops with the sigh, the eyes turn out through the glass as the hands go up. */
export function windowLook(elapsed: number): WindowLook {
  const out = pressShare(elapsed);
  const sigh = sighShare(elapsed);
  return { headTiltDeg: HEAD_TILT_DEG * sigh, headDropPx: HEAD_DROOP_PX * sigh, gazeX: GAZE_SIDE * out, gazeY: GAZE_DOWN * out };
}

/** Opacity of the soft fog around the palms: none until they touch the glass, then slowly misting up. */
export function fogOpacity(elapsed: number): number {
  return FOG_MAX_OPACITY * smooth(clamp01((elapsed - PRESS_END_FRAME) / FOG_GROW_FRAMES));
}

export interface Point {
  x: number;
  y: number;
}

export type ArmSide = 'left' | 'right';

/**
 * Middle of the palm for an arm pose (rig px), following the child's Arm: the screen-left arm turns away from the
 * body towards −x, the mirrored screen-right arm towards +x.
 */
export function palmPoint(pose: ArmPose, side: ArmSide, shoulderDropPx: number): Point {
  const outward = side === 'left' ? -1 : 1;
  const shoulderX = side === 'left' ? CHILD_LEFT_SHOULDER_X : CHILD_RIGHT_SHOULDER_X;
  const upper = toRad(pose.bahu);
  const fore = toRad(pose.bahu + pose.siku);
  return {
    x: shoulderX + outward * (UPPER_ARM_PX * Math.sin(upper) + FOREARM_TO_PALM_PX * Math.sin(fore)),
    y: CHILD_SHOULDER_Y + shoulderDropPx + UPPER_ARM_PX * Math.cos(upper) + FOREARM_TO_PALM_PX * Math.cos(fore),
  };
}

/** Direction the fingers point on screen (degrees for SVG rotate, 0 = straight down), along the forearm. */
export function fingerAngleDeg(pose: ArmPose, side: ArmSide): number {
  const turn = pose.bahu + pose.siku;
  return side === 'left' ? turn : -turn;
}

/** Number of raindrops trickling down the pane at once. */
export const RAINDROP_COUNT = 9;
/** One drop takes this many frames to trickle from the top of the pane to the bottom: slow and calm. */
export const RAINDROP_FALL_FRAMES = 150;
/** Each drop strays this share of its lane sideways, so the drops don't line up evenly. */
export const RAINDROP_JITTER_SHARE = 0.6;

export interface Pane {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface Raindrop {
  x: number;
  y: number;
  opacity: number;
}

/** A raindrop trickling down the pane: each starts at its own place and time, fading in at the top and out at the bottom. */
export function raindrop(index: number, f: number, pane: Pane): Raindrop {
  const offset = random(index + 1) * RAINDROP_FALL_FRAMES;
  const t = ((f + offset) % RAINDROP_FALL_FRAMES) / RAINDROP_FALL_FRAMES;
  return {
    x: lerp(pane.left, pane.right, (index + 0.5 + (random(index + 31) - 0.5) * RAINDROP_JITTER_SHARE) / RAINDROP_COUNT),
    y: lerp(pane.top, pane.bottom, t),
    opacity: Math.sin(t * Math.PI),
  };
}
