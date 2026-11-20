// Motion of a child on a swing (action 'swinging'), seen from the front: the child sits on the seat holding both
// ropes and swings slowly towards the viewer and back. Swinging forward the swing comes closer (a little bigger)
// and rises at both ends of the arc; the legs stretch out on the way forward and tuck under the seat on the way
// back. The swing starts at rest and gently builds up. Pure functions of the frames since the action started.
import type { ArmPose } from './motion';

/** One full swing, forward and back (frames): slow and calm. */
export const SWING_PERIOD_FRAMES = 96;
/** The swing builds up from rest to its full arc over this many frames. */
export const SWING_RAMP_FRAMES = 60;
/** How high the seat rises at both ends of the arc (rig px). */
export const SWING_RISE_PX = 14;
/** How much bigger the swing looks at the front of the arc, smaller at the back (share of its size). */
export const SWING_SCALE_SHARE = 0.06;
/** The point the swing scales around: the middle of the seat (rig px). */
export const SEAT_CENTER = { x: 120, y: 326 };

/** Shin angle stretched out towards the viewer, and tucked back under the seat (degrees from hanging). */
export const SHIN_STRETCH_DEG = 70;
export const SHIN_TUCK_DEG = 30;
/** The legs stretch out a little before the front of the arc, as children pump a swing (radians ahead). */
const LEG_LEAD_RAD = Math.PI / 4;
/** Shin length of the child seen hanging straight down (rig px). */
export const SHIN_PX = 44;

/** Both hands grip a rope beside the shoulders: elbow low at the side, forearm up and out (degrees). */
export const ROPE_GRIP_ARM: ArmPose = { bahu: 8, siku: 124 };
/** Where the ropes hang, left and right of the child (rig px, x); the hands grip them. */
export const ROPE_X = { left: 36, right: 204 };

const FULL_TURN_RAD = 2 * Math.PI;
const DEG_TO_RAD = Math.PI / 180;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** How wide the swing goes (0 at rest .. 1 full arc), building up softly. */
export function swingAmplitude(elapsed: number): number {
  return smooth(clamp01(elapsed / SWING_RAMP_FRAMES));
}

function swingPhase(elapsed: number): number {
  return (Math.max(0, elapsed) / SWING_PERIOD_FRAMES) * FULL_TURN_RAD;
}

/** Where the swing is on its arc: +1 front (towards the viewer), -1 back, 0 hanging straight down. */
export function swingPosition(elapsed: number): number {
  return swingAmplitude(elapsed) * Math.sin(swingPhase(elapsed));
}

/** Shin angle: positive stretched out forward, negative tucked back (degrees). */
export function shinAngle(elapsed: number): number {
  const legSwing = swingAmplitude(elapsed) * Math.sin(swingPhase(elapsed) + LEG_LEAD_RAD);
  if (legSwing > 0) return legSwing * SHIN_STRETCH_DEG;
  return legSwing * SHIN_TUCK_DEG;
}

/** How long the shin looks from the front: shorter the more it points at the viewer (rig px). */
export function visibleShin(shinDeg: number): number {
  return SHIN_PX * Math.cos(shinDeg * DEG_TO_RAD);
}

/** How much of the shoe sole faces the viewer (0..1): only while the leg is stretched out. */
export function soleShare(shinDeg: number): number {
  return clamp01(shinDeg / SHIN_STRETCH_DEG);
}

/** SVG transform of the whole child and swing: rising at both ends, bigger at the front of the arc. */
export function swingTransform(elapsed: number): string {
  const position = swingPosition(elapsed);
  const rise = SWING_RISE_PX * position * position;
  const scale = 1 + SWING_SCALE_SHARE * position;
  return `translate(0 ${-rise}) translate(${SEAT_CENTER.x} ${SEAT_CENTER.y}) scale(${scale}) translate(${-SEAT_CENTER.x} ${-SEAT_CENTER.y})`;
}

/** Arm poses: both hands hold the ropes the whole time. */
export function swingingArms(): { kiri: ArmPose; kanan: ArmPose } {
  return { kiri: ROPE_GRIP_ARM, kanan: ROPE_GRIP_ARM };
}
