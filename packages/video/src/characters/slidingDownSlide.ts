// A child sliding down a tall slide (action 'sliding-down-slide'): the slide is seen from the front at an angle,
// its chute running from a platform up at the child's left down towards the viewer at the right. He sits perched at
// the top for a moment, both hands holding the side rails, then slides down slowly with the body leaning back a
// little, growing as he comes closer. At the end of the chute he slips softly off onto the sand, sits up straight
// and cheers with both arms up, bobbing gently with joy while a little puff of sand settles.
// Pure functions of the frames since the action started.
import { mixPose, type ArmPose } from './motion';
import type { Point } from './scratchingHead';

/** Sitting perched at the top before letting go (frames, 0.8 s). */
export const PERCH_FRAMES = 24;
/** The slow slide from the top of the chute to its end (frames, 2.8 s). */
export const SLIDE_FRAMES = 84;
/** Slipping off the end of the chute onto the sand (frames, ~0.5 s). */
export const HOP_OFF_FRAMES = 14;
/** From this frame on he sits on the sand. */
export const LANDED_AT = PERCH_FRAMES + SLIDE_FRAMES + HOP_OFF_FRAMES;

/** Where the seat is in the child's own drawing when sitting (body px): between the hips, on the ground. */
export const BODY_SEAT: Point = { x: 120, y: 328 };
/** The seat at the top of the chute, up at the screen left (rig px), drawn smaller because it is further away. */
export const TOP_SEAT: Point = { x: -60, y: 180 };
export const TOP_SCALE = 0.78;
/** The seat at the end of the chute (rig px) and the size there. */
export const LIP_SEAT: Point = { x: 78, y: 352 };
export const LIP_SCALE = 0.94;
/** Sitting on the sand at the usual spot (rig px), full size. */
export const SAND_SEAT: Point = { x: 120, y: 392 };

/** Each hand holds a side rail this far beside and above the seat (body px). */
export const RAIL_OFFSET: Point = { x: 70, y: -15 };

/** On the slide the body leans back a little, towards the top of the slide (degrees, negative = screen left). */
export const SLIDE_LEAN_DEG = -9;

/** Both hands down at the hips, holding the rails beside them. */
export const RAIL_GRIP: ArmPose = { bahu: 20, siku: -10 };
/** Cheering on the sand: both arms up in a V, swaying slowly. */
export const CHEER: ArmPose = { bahu: 140, siku: 15 };
const CHEER_SWAY_DEG = 8;
const CHEER_SWAY_PERIOD_FRAMES = 8;
/** The arms go up over this many frames after landing. */
export const CHEER_IN_FRAMES = 18;
/** A gentle happy bob while sitting on the sand (rig px, frames per radian). */
export const CHEER_BOB_PX = 4;
const CHEER_BOB_PERIOD_FRAMES = 7;

/** Sliding, the eyes look ahead down the chute (Face lihatX / lihatY) and the head tips with the lean. */
const SLIDE_GAZE: Point = { x: 0.4, y: 0.5 };
const SLIDE_HEAD_TILT_DEG = -4;

/** The little puff of sand when he lands (frames). */
export const PUFF_FRAMES = 24;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Progress of the slide down the chute (0 at the top, 1 at its end), eased. */
export function slideProgress(elapsed: number): number {
  return smoothstep(clamp01((elapsed - PERCH_FRAMES) / SLIDE_FRAMES));
}

/** Progress of slipping off the chute onto the sand (0..1), eased. */
export function hopOffProgress(elapsed: number): number {
  return smoothstep(clamp01((elapsed - PERCH_FRAMES - SLIDE_FRAMES) / HOP_OFF_FRAMES));
}

/** Whether he already sits on the sand. */
export const hasLanded = (elapsed: number): boolean => elapsed >= LANDED_AT;

export interface SeatPlace extends Point {
  /** Size of the child here (1 = usual). */
  scale: number;
}

/** Where the seat is and how big the child is drawn: down the chute, then off it onto the sand. */
export function seatPlace(elapsed: number): SeatPlace {
  const slide = slideProgress(elapsed);
  const hop = hopOffProgress(elapsed);
  const onChute = { x: lerp(TOP_SEAT.x, LIP_SEAT.x, slide), y: lerp(TOP_SEAT.y, LIP_SEAT.y, slide), scale: lerp(TOP_SCALE, LIP_SCALE, slide) };
  return { x: lerp(onChute.x, SAND_SEAT.x, hop), y: lerp(onChute.y, SAND_SEAT.y, hop), scale: lerp(onChute.scale, 1, hop) };
}

/** How far the body leans back (degrees): leaning on the slide, sitting up straight on the sand. */
export function slideLean(elapsed: number): number {
  return SLIDE_LEAN_DEG * (1 - hopOffProgress(elapsed));
}

/** How far the cheer has come in after landing (0..1), eased. */
export function cheerProgress(elapsed: number): number {
  return smoothstep(clamp01((elapsed - LANDED_AT) / CHEER_IN_FRAMES));
}

/** Gentle happy bob on the sand (rig px up), smooth at the bottom so it never bumps. */
export function cheerBobPx(elapsed: number, frame: number): number {
  return cheerProgress(elapsed) * CHEER_BOB_PX * ((1 - Math.cos(frame / CHEER_BOB_PERIOD_FRAMES)) / 2);
}

/** SVG transform of the child's body: placed on the seat, sized for the distance, leaning back on the slide. */
export function slideTransform(elapsed: number, frame: number): string {
  const seat = seatPlace(elapsed);
  const bob = cheerBobPx(elapsed, frame);
  return `translate(${seat.x} ${seat.y - bob}) rotate(${slideLean(elapsed)}) scale(${seat.scale}) translate(${-BODY_SEAT.x} ${-BODY_SEAT.y})`;
}

/** Arms: holding the side rails on the slide, then raised in a slow cheer on the sand (both sides alike). */
export function slidingArms(elapsed: number, frame: number): { kiri: ArmPose; kanan: ArmPose } {
  const sway = Math.sin(frame / CHEER_SWAY_PERIOD_FRAMES) * CHEER_SWAY_DEG;
  const cheer = cheerProgress(elapsed);
  return {
    kiri: mixPose(RAIL_GRIP, { bahu: CHEER.bahu + sway, siku: CHEER.siku }, cheer),
    kanan: mixPose(RAIL_GRIP, { bahu: CHEER.bahu - sway, siku: CHEER.siku }, cheer),
  };
}

export interface SlideLook {
  /** Face lihatX / lihatY. */
  gazeX: number;
  gazeY: number;
  /** Head tilt (degrees). */
  headTiltDeg: number;
}

/** Eyes and head: watching ahead down the chute, then looking out happily from the sand. */
export function slideLook(elapsed: number): SlideLook {
  const onSlide = 1 - hopOffProgress(elapsed);
  return { gazeX: SLIDE_GAZE.x * onSlide, gazeY: SLIDE_GAZE.y * onSlide, headTiltDeg: SLIDE_HEAD_TILT_DEG * onSlide };
}

/** Where one side rail runs (rig px), from the top of the chute to its end; side -1 = screen left, 1 = right. */
export function railLine(side: -1 | 1): { from: Point; to: Point } {
  const at = (seat: Point, scale: number): Point => ({ x: seat.x + side * RAIL_OFFSET.x * scale, y: seat.y + RAIL_OFFSET.y * scale });
  return { from: at(TOP_SEAT, TOP_SCALE), to: at(LIP_SEAT, LIP_SCALE) };
}

/** The puff of sand after landing: how far it has spread (0..1) and how visible it is, or null when none. */
export function sandPuff(elapsed: number): { spread: number; opacity: number } | null {
  const t = (elapsed - LANDED_AT) / PUFF_FRAMES;
  if (t < 0 || t >= 1) return null;
  return { spread: smoothstep(t), opacity: 1 - t };
}
