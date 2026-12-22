// Motion of a child petting Mochi (action 'petting-cat'): giggling softly he squats down beside Mochi, who stands at
// his right, then reaches out with the front hand and slowly strokes its back from the neck down, lifts the hand a
// little and strokes again. Mochi shuts its eyes, leaning its head into the hand. His cap is speckled with droplets
// from Mochi's sneeze. Pure functions of `elapsed` (frames since the action started) and the frame, in the standing
// child's rig (240×400, the floor at y 392); the squat moves the body down.
import { lerp, mixPose, type ArmPose } from './motion';
import { CROUCH_DEPTH_PX, CROUCH_DOWN_END } from './puttingToysAway';
import { digCrouchPx } from './diggingPotWithSpoon';
import { reachRightArm, type Point } from './stackingBlocks';

/** Where Mochi stands on the floor at the child's right, and how small it is drawn there (rig px, scale). */
export const CAT_SPOT: Point = { x: 262, y: 392 };
export const CAT_SCALE = 0.7;

/** The palm strokes along the top of Mochi's back, from the neck down towards its side (rig px, floor coordinates). */
export const STROKE_FROM: Point = { x: 238, y: 305 };
export const STROKE_TO: Point = { x: 215, y: 322 };
/** Going back to the neck the hand lifts off the fur in a small arc (rig px). */
export const RETURN_LIFT_PX = 10;

/** Timeline (frames at 30 fps): squat (0.8 s), reach out to Mochi (1 s), then slow strokes of 2.8 s each. */
export const REACH_END = CROUCH_DOWN_END + 30;
export const STROKE_CYCLE_FRAMES = 84;
/** Share of a stroke cycle spent stroking along the back; the rest the hand floats back to the neck. */
export const STROKE_SHARE = 0.65;

/** Front (screen right) shoulder of the standing child, and the relaxed hand below it (rig px). */
const SHOULDER: Point = { x: 164, y: 216 };
const REST_HAND_OFFSET: Point = { x: 4, y: 94 };
/** The back hand hangs relaxed standing and rests on the knee in the squat (degrees). */
const REST_ARM: ArmPose = { bahu: 7, siku: 6 };
const KNEE_ARM: ArmPose = { bahu: -6, siku: -50 };

/** Giggling: the head bobs softly (rig px, frames per radian); full while squatting, softer once stroking. */
export const GIGGLE_BOB_PX = 2;
const GIGGLE_FRAMES_PER_RADIAN = 2.4;
export const GIGGLE_SOFT_SHARE = 0.4;
/** Squatting, the head tilts and bows a little towards Mochi; the eyes on Mochi (degrees, rig px, Face gaze). */
const HEAD_TILT_DEG = 6;
const HEAD_BOW_PX = 3;
const GAZE_X = 0.9;
const GAZE_DOWN = 0.6;

/** Mochi leans its head into the stroking hand (degrees, negative = towards the child) and wags its tail slowly. */
export const CAT_LEAN_DEG = -7;
const TAIL_WAG_DEG = 8;
const TAIL_FRAMES_PER_RADIAN = 20;

/** The droplets on the cap glisten slowly (opacity, frames per radian): never a quick blink. */
const DROPLET_OPACITY = 0.8;
const DROPLET_SHINE_SWING = 0.15;
const DROPLET_SHINE_FRAMES_PER_RADIAN = 24;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
/** Progress (0..1) of the time between two frames. */
const progress = (frames: number, start: number, end: number) => clamp01((frames - start) / (end - start));
const blend = (a: Point, b: Point, t: number): Point => ({ x: lerp(a.x, b.x, smooth(t)), y: lerp(a.y, b.y, smooth(t)) });

/** Frames since the start (never negative). */
const framesOf = (elapsed: number) => Math.max(0, elapsed);

/** How far the body has sunk into the squat (rig px): down once, then he stays squatting. */
export const petCrouchPx = (elapsed: number) => digCrouchPx(framesOf(elapsed));

/** Where the relaxed front hand hangs (rig px, floor coordinates). */
const restHand = (crouch: number): Point => ({ x: SHOULDER.x + REST_HAND_OFFSET.x, y: SHOULDER.y + crouch + REST_HAND_OFFSET.y });

/** Position within the current stroke (0..1), counted from the end of the reach. */
export function strokeCycle(elapsed: number): number {
  const since = framesOf(elapsed) - REACH_END;
  return since <= 0 ? 0 : (since % STROKE_CYCLE_FRAMES) / STROKE_CYCLE_FRAMES;
}

/** Where the stroking palm is (rig px, floor coordinates, the squat included). */
export function strokeHand(elapsed: number): Point {
  const frames = framesOf(elapsed);
  if (frames < REACH_END) return blend(restHand(petCrouchPx(frames)), STROKE_FROM, progress(frames, CROUCH_DOWN_END, REACH_END));
  const t = strokeCycle(frames);
  if (t < STROKE_SHARE) return blend(STROKE_FROM, STROKE_TO, t / STROKE_SHARE);
  const back = (t - STROKE_SHARE) / (1 - STROKE_SHARE);
  const p = blend(STROKE_TO, STROKE_FROM, back);
  return { x: p.x, y: p.y - Math.sin(smooth(back) * Math.PI) * RETURN_LIFT_PX };
}

/** Both arms: the back hand rests on the knee, the front hand strokes Mochi's back. */
export function pettingArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const crouch = petCrouchPx(elapsed);
  const hand = strokeHand(elapsed);
  return {
    kiri: mixPose(REST_ARM, KNEE_ARM, crouch / CROUCH_DEPTH_PX),
    kanan: reachRightArm({ x: hand.x, y: hand.y - crouch }),
  };
}

/** How strongly he giggles (1 while squatting down, softer once his hand is on Mochi). */
export function giggleStrength(elapsed: number): number {
  return lerp(1, GIGGLE_SOFT_SHARE, smooth(progress(framesOf(elapsed), CROUCH_DOWN_END, REACH_END)));
}

export interface PetLook {
  gazeX: number;
  gazeY: number;
  headTiltDeg: number;
  /** head lowered (rig px, positive = down): the bow towards Mochi plus the soft giggle bob */
  headDropPx: number;
}

/** The eyes on Mochi, the head bowed towards it and bobbing softly with the giggle. */
export function petLook(elapsed: number, frame: number): PetLook {
  const squat = petCrouchPx(elapsed) / CROUCH_DEPTH_PX;
  const giggle = Math.sin(frame / GIGGLE_FRAMES_PER_RADIAN) * GIGGLE_BOB_PX * giggleStrength(elapsed);
  return {
    gazeX: GAZE_X * squat,
    gazeY: GAZE_DOWN * squat,
    headTiltDeg: HEAD_TILT_DEG * squat,
    headDropPx: HEAD_BOW_PX * squat + giggle,
  };
}

/** Mochi's head leans into the hand while it strokes, and eases back as the hand floats back to the neck. */
export function catLeanDeg(elapsed: number): number {
  if (framesOf(elapsed) < REACH_END) return 0;
  return CAT_LEAN_DEG * Math.sin(strokeCycle(elapsed) * Math.PI);
}

/** Mochi's slow, contented tail wag (degrees). */
export const catTailWagDeg = (frame: number) => Math.sin(frame / TAIL_FRAMES_PER_RADIAN) * TAIL_WAG_DEG;

/** Opacity of the sneeze droplets on the cap, glistening slowly. */
export const dropletShine = (frame: number) => DROPLET_OPACITY + Math.sin(frame / DROPLET_SHINE_FRAMES_PER_RADIAN) * DROPLET_SHINE_SWING;
