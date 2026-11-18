// Motion of a child praying in a hurry (action 'praying-hastily'): standing with folded hands, bowing (rukuk)
// and prostrating (sujud) follow each other very quickly, and now and then the head turns towards the outside
// as if he remembers the playground. Pure functions of the frames since the action started, unit-tested.
import type { ArmPose } from './motion';
import { lerp } from './motion';
import { reachFrontArm, type Point } from './scratchingHead';
import { reachBackArm } from './wudhu';

export const HASTY_POSTURES = ['standing', 'bowing', 'standing', 'prostrating'] as const;
export type HastyPosture = (typeof HASTY_POSTURES)[number];

/** How long each posture lasts (frames; about half a second at 30 fps): hurried on purpose. */
export const HASTY_POSTURE_FRAMES = 16;
/** The body glides from one posture to the next over this many frames, so it never snaps. */
const POSTURE_BLEND_FRAMES = 12;

/** Child rig front shoulder (see Mamas.tsx). */
const FRONT_SHOULDER: Point = { x: 164, y: 216 };

interface PostureTargets {
  back: Point;
  front: Point;
  /** Vertical squash of the whole body around the feet (1 = upright). */
  bodyScaleY: number;
  headDuckPx: number;
  /** How far the eyes look down (0..1). */
  gazeDown: number;
}

const POSTURE_TARGETS: Record<HastyPosture, PostureTargets> = {
  // hands folded on the chest, front hand over the back one
  standing: { back: { x: 112, y: 252 }, front: { x: 128, y: 248 }, bodyScaleY: 1, headDuckPx: 0, gazeDown: 0.4 },
  // palms on the thighs, the body bent and lower
  bowing: { back: { x: 96, y: 304 }, front: { x: 144, y: 304 }, bodyScaleY: 0.9, headDuckPx: 14, gazeDown: 0.8 },
  // palms spread low beside the body, the whole child crouched down towards the mat
  prostrating: { back: { x: 62, y: 306 }, front: { x: 178, y: 306 }, bodyScaleY: 0.82, headDuckPx: 26, gazeDown: 1 },
};

/** Every so often the head turns towards the outside (frames between the starts of two glances). */
export const GLANCE_PERIOD_FRAMES = 96;
/** One glance outside lasts this long (frames), easing out and back in. */
export const GLANCE_FRAMES = 36;
/** How far the head tilts and the eyes turn during a glance (degrees, and -1..1 gaze). */
export const GLANCE_TILT_DEG = 10;
const GLANCE_GAZE_X = 1;

/** Current posture, the one before it, and how far (0..1, eased) the body has moved from the previous one. */
export function hastyPosture(elapsed: number): { posture: HastyPosture; previous: HastyPosture; blend: number } {
  const frames = Math.max(0, elapsed);
  const count = HASTY_POSTURES.length;
  const index = Math.floor(frames / HASTY_POSTURE_FRAMES) % count;
  const t = Math.min(1, (frames % HASTY_POSTURE_FRAMES) / POSTURE_BLEND_FRAMES);
  return { posture: HASTY_POSTURES[index], previous: HASTY_POSTURES[(index + count - 1) % count], blend: t * t * (3 - 2 * t) };
}

/** How far the head is turned outside (0..1): a smooth bell at the start of each glance period. */
export function glanceAmount(elapsed: number): number {
  const phase = Math.max(0, elapsed) % GLANCE_PERIOD_FRAMES;
  if (phase >= GLANCE_FRAMES) return 0;
  return Math.sin((Math.PI * phase) / GLANCE_FRAMES) ** 2;
}

const mixPoint = (a: Point, b: Point, t: number): Point => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });

export interface HastyPrayerMotion {
  posture: HastyPosture;
  kiri: ArmPose;
  kanan: ArmPose;
  bodyScaleY: number;
  headDuckPx: number;
  headTiltDeg: number;
  gazeX: number;
  gazeDown: number;
}

/** Where each palm aims for the frame (exported for tests). */
export function hastyHandTargets(elapsed: number): { back: Point; front: Point } {
  const { posture, previous, blend } = hastyPosture(elapsed);
  const from = POSTURE_TARGETS[previous];
  const to = POSTURE_TARGETS[posture];
  return { back: mixPoint(from.back, to.back, blend), front: mixPoint(from.front, to.front, blend) };
}

/** Arms, body squash, head and gaze for the frame (frames since the action started). */
export function hastyPrayerMotion(elapsed: number): HastyPrayerMotion {
  const { posture, previous, blend } = hastyPosture(elapsed);
  const from = POSTURE_TARGETS[previous];
  const to = POSTURE_TARGETS[posture];
  const { back, front } = hastyHandTargets(elapsed);
  const glance = glanceAmount(elapsed);
  return {
    posture,
    kiri: reachBackArm(back),
    kanan: reachFrontArm(FRONT_SHOULDER, front),
    bodyScaleY: lerp(from.bodyScaleY, to.bodyScaleY, blend),
    headDuckPx: lerp(from.headDuckPx, to.headDuckPx, blend),
    headTiltDeg: glance * GLANCE_TILT_DEG,
    gazeX: glance * GLANCE_GAZE_X,
    gazeDown: lerp(from.gazeDown, to.gazeDown, blend) * (1 - glance),
  };
}

/** Feet line of the child rig (rig px): the body squashes towards it so the feet stay on the floor. */
const FEET_Y = 392;
const RIG_CENTRE_X = 120;

/** SVG transform that squashes the body down around the feet for a posture. */
export function hastyBodyTransform(bodyScaleY: number): string {
  return `translate(${RIG_CENTRE_X} ${FEET_Y}) scale(1 ${bodyScaleY}) translate(${-RIG_CENTRE_X} ${-FEET_Y})`;
}
