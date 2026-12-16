// Motion of a child kicking a ball (action 'kicking-ball'): the front leg swings back to wind up, then kicks
// forward hard; the ball flies up and away to the side and the child watches where it goes, pointing after it.
// One-off motion: pure functions of the frames since the action started, unit-tested.
import { lerp, mixPose, type ArmPose } from './motion';
import type { Point } from './scratchingHead';

/** Wind-up: the kicking leg swings back until this frame. */
export const WINDUP_END_FRAME = 24;
/** Kick: the leg swings forward until this frame. */
export const STRIKE_END_FRAME = 36;
/** The foot touches the ball at this frame and the ball takes off. */
export const CONTACT_FRAME = 29;
/** The leg stays up in the follow-through until this frame, then slowly comes down. */
const FOLLOW_THROUGH_END_FRAME = 48;
export const LEG_DOWN_FRAME = 78;
/** How long the ball is in the air before it has left the scene (frames). */
export const BALL_FLIGHT_FRAMES = 42;
/** The impact sparkle glows for this many frames after contact. */
export const IMPACT_GLOW_FRAMES = 12;

/** Leg angle around the hip (degrees, SVG rotation): positive swings the foot back, negative kicks it forward. */
export const BACKSWING_DEG = 30;
export const KICK_DEG = -55;
/** Leg angle at which the shoe reaches the ball. */
export const CONTACT_LEG_DEG = -25;

/** The ball rests on the floor in front of the kicking foot (rig px, ball drawn at scale 1.5 = radius 30). */
export const BALL_REST: Point = { x: 196, y: 362 };
/** The ball flies this far sideways and this high (rig px), well past the edge of the child's frame. */
const BALL_FLIGHT_DX_PX = 380;
const BALL_FLIGHT_RISE_PX = 300;
/** Share of a half turn of the sine arc the flight covers: the ball is still high when it leaves. */
const BALL_ARC_SPAN = 0.75;
/** The ball spins while flying (degrees over the whole flight). */
const BALL_SPIN_DEG = 540;
/** The ball fades out over the last part of the flight. */
const BALL_FADE_START = 0.7;

/** Gaze: down at the ball before the kick, up after the flying ball (Face lihatY, -1..1). */
const GAZE_AT_BALL = 0.8;
const GAZE_UP = -1;
/** After the kick the head tilts a little towards the flying ball (degrees). */
const HEAD_FOLLOW_TILT_DEG = 7;

/** Arm poses: balancing during the wind-up and the kick, then pointing after the ball. */
const WINDUP_ARMS = { kiri: { bahu: 38, siku: 12 }, kanan: { bahu: 22, siku: 24 } };
const KICK_ARMS = { kiri: { bahu: 62, siku: 8 }, kanan: { bahu: 34, siku: 14 } };
const WATCH_ARMS = { kiri: { bahu: 12, siku: 10 }, kanan: { bahu: 122, siku: -12 } };
/** The pointing arm sways softly while the child keeps watching (degrees, frames). */
const WATCH_SWAY_DEG = 2;
const WATCH_SWAY_PERIOD_FRAMES = 30;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);
const easeOut = (t: number) => 1 - (1 - t) * (1 - t);
/** Progress (0..1) of the time between two frames. */
const progress = (elapsed: number, start: number, end: number) => clamp01((elapsed - start) / (end - start));

/** Angle of the kicking leg around the hip (degrees). */
export function kickLegAngle(elapsed: number): number {
  if (elapsed < WINDUP_END_FRAME) return BACKSWING_DEG * smooth(progress(elapsed, 0, WINDUP_END_FRAME));
  if (elapsed < STRIKE_END_FRAME) return lerp(BACKSWING_DEG, KICK_DEG, easeOut(progress(elapsed, WINDUP_END_FRAME, STRIKE_END_FRAME)));
  return lerp(KICK_DEG, 0, smooth(progress(elapsed, FOLLOW_THROUGH_END_FRAME, LEG_DOWN_FRAME)));
}

export interface BallState {
  x: number;
  y: number;
  spinDeg: number;
  opacity: number;
}

/** Where the ball is: resting until the kick, then flying up and away to the side, fading out. */
export function kickedBall(elapsed: number): BallState {
  const t = progress(elapsed, CONTACT_FRAME, CONTACT_FRAME + BALL_FLIGHT_FRAMES);
  return {
    x: BALL_REST.x + BALL_FLIGHT_DX_PX * easeOut(t),
    y: BALL_REST.y - BALL_FLIGHT_RISE_PX * Math.sin(t * Math.PI * BALL_ARC_SPAN),
    spinDeg: BALL_SPIN_DEG * t,
    opacity: 1 - smooth(progress(t, BALL_FADE_START, 1)),
  };
}

/** Glow of the little sparkle where the foot hits the ball (0..1, a soft rise and fall). */
export function impactGlow(elapsed: number): number {
  const t = (elapsed - CONTACT_FRAME) / IMPACT_GLOW_FRAMES;
  return t < 0 || t > 1 ? 0 : Math.sin(t * Math.PI);
}

/** How far the gaze has moved from the ball on the floor to the flying ball (0..1). */
const followShare = (elapsed: number) => smooth(progress(elapsed, CONTACT_FRAME, CONTACT_FRAME + BALL_FLIGHT_FRAMES / 2));

/** Vertical gaze for the Face (down at the ball, then up after it). */
export function kickGazeY(elapsed: number): number {
  return lerp(GAZE_AT_BALL, GAZE_UP, followShare(elapsed));
}

/** Head tilt towards the flying ball (degrees). */
export function kickHeadTilt(elapsed: number): number {
  return HEAD_FOLLOW_TILT_DEG * followShare(elapsed);
}

/** Arms for the frame: balancing out to the sides, then the front hand points after the ball. */
export function kickArms(elapsed: number, frame: number): { kiri: ArmPose; kanan: ArmPose } {
  const rest = { bahu: 7, siku: 6 };
  if (elapsed < WINDUP_END_FRAME) {
    const t = smooth(progress(elapsed, 0, WINDUP_END_FRAME));
    return { kiri: mixPose(rest, WINDUP_ARMS.kiri, t), kanan: mixPose(rest, WINDUP_ARMS.kanan, t) };
  }
  if (elapsed < STRIKE_END_FRAME) {
    const t = easeOut(progress(elapsed, WINDUP_END_FRAME, STRIKE_END_FRAME));
    return { kiri: mixPose(WINDUP_ARMS.kiri, KICK_ARMS.kiri, t), kanan: mixPose(WINDUP_ARMS.kanan, KICK_ARMS.kanan, t) };
  }
  const t = smooth(progress(elapsed, STRIKE_END_FRAME, LEG_DOWN_FRAME));
  const sway = Math.sin(frame / WATCH_SWAY_PERIOD_FRAMES) * WATCH_SWAY_DEG * t;
  const kanan = mixPose(KICK_ARMS.kanan, WATCH_ARMS.kanan, t);
  return { kiri: mixPose(KICK_ARMS.kiri, WATCH_ARMS.kiri, t), kanan: { bahu: kanan.bahu + sway, siku: kanan.siku } };
}
