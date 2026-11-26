// Motion of a cross child lifting a water dipper (action 'lifting-water-dipper'): he stands frowning with tense,
// raised shoulders, holding a dipper of water low by its handle with both hands, then slowly lifts it to chest
// height and aims its cup at a row of ants on the ground, as if about to pour (the water never spills). Both
// hands stay on the handle, so the arm poses are solved from the shoulders to the grip points.
// One-off motion: pure functions of the frames since the action started, unit-tested.
import type { ArmPose } from './motion';
import { reachPose, type Point } from './swingRopeGrip';

/** The shoulders tense up during the first frames (frames, rig px). */
export const TENSE_FRAMES = 18;
export const SHOULDER_RAISE_PX = 6;
/** The dipper is lifted between these frames, then held aimed at the ants. */
export const LIFT_START_FRAME = 24;
export const LIFT_END_FRAME = 60;
/** Held aimed, the dipper hovers softly (rig px, frames per radian). */
const HOVER_PX = 1.5;
const HOVER_PERIOD_FRAMES = 18;

/** Shoulders of the child rig at rest (rig px): the back arm on the left, the front arm on the right. */
const BACK_SHOULDER: Point = { x: 76, y: 216 };
const FRONT_SHOULDER: Point = { x: 164, y: 216 };

/** Both hands on the handle: held low in front of the belly at first, within reach of the raised shoulders (rig px). */
export const LOW_BACK_GRIP: Point = { x: 136, y: 286 };
export const LOW_FRONT_GRIP: Point = { x: 178, y: 286 };
/** Lifted to chest height, the handle sloping down towards the ants on the right (rig px). */
export const AIM_BACK_GRIP: Point = { x: 140, y: 252 };
export const AIM_FRONT_GRIP: Point = { x: 184, y: 262 };

/** The cup sits this far past the front hand along the handle (rig px). */
export const CUP_REACH_PX = 34;
/** Extra forward tip of the cup towards the ants once aimed; small, so the water stays in (degrees). */
export const CUP_TIP_DEG = 14;

/** The ants walk slowly along the ground to the right of the child (rig px, px per frame). */
export const ANT_ROW = { startX: 214, endX: 360, groundY: 389, gapPx: 24, count: 6 } as const;
const ANT_SPEED_PX = 0.35;

/** The cross look: brows down, the head bowed a little and the eyes on the ants. */
export const CROSS_LOOK = { headDuckPx: 4, headTiltDeg: 3, gazeX: 1, gazeY: 0.8 } as const;

const DEG_PER_RAD = 180 / Math.PI;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);
const mixPoint = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/** How far the shoulders have tensed up (rig px, ≥ 0). */
export function shoulderRaisePx(elapsed: number): number {
  return smooth(clamp01(elapsed / TENSE_FRAMES)) * SHOULDER_RAISE_PX;
}

/** How far the dipper has been lifted from the hips to the aim (0..1, eased). */
export function liftShare(elapsed: number): number {
  return smooth(clamp01((elapsed - LIFT_START_FRAME) / (LIFT_END_FRAME - LIFT_START_FRAME)));
}

/** The soft hover of the aimed dipper (rig px), only once it is lifted. */
function hoverPx(elapsed: number, frame: number): number {
  return liftShare(elapsed) * Math.sin(frame / HOVER_PERIOD_FRAMES) * HOVER_PX;
}

/** Where both hands hold the handle (rig px). */
export function dipperGrips(elapsed: number, frame: number): { back: Point; front: Point } {
  const t = liftShare(elapsed);
  const hover = hoverPx(elapsed, frame);
  const back = mixPoint(LOW_BACK_GRIP, AIM_BACK_GRIP, t);
  const front = mixPoint(LOW_FRONT_GRIP, AIM_FRONT_GRIP, t);
  return { back: { x: back.x, y: back.y + hover }, front: { x: front.x, y: front.y + hover } };
}

/** Both arm poses, the hands on the grip points from the (raised) shoulders. */
export function dipperArms(elapsed: number, frame: number): { kiri: ArmPose; kanan: ArmPose } {
  const raise = shoulderRaisePx(elapsed);
  const { back, front } = dipperGrips(elapsed, frame);
  return {
    kiri: reachPose({ x: BACK_SHOULDER.x, y: BACK_SHOULDER.y - raise }, back, false),
    kanan: reachPose({ x: FRONT_SHOULDER.x, y: FRONT_SHOULDER.y - raise }, front, true),
  };
}

/** The dipper: its handle between the grips and the cup past the front hand, tipped towards the ants. */
export function dipperPlacement(elapsed: number, frame: number): { cup: Point; handleDeg: number; cupDeg: number } {
  const { back, front } = dipperGrips(elapsed, frame);
  const along = Math.atan2(front.y - back.y, front.x - back.x);
  const cup = { x: front.x + Math.cos(along) * CUP_REACH_PX, y: front.y + Math.sin(along) * CUP_REACH_PX };
  const handleDeg = along * DEG_PER_RAD;
  return { cup, handleDeg, cupDeg: handleDeg + liftShare(elapsed) * CUP_TIP_DEG };
}

/** Position of one ant in the row, walking slowly to the right and coming round again (rig px). */
export function antPosition(index: number, frame: number): Point {
  const span = ANT_ROW.endX - ANT_ROW.startX;
  const travelled = index * ANT_ROW.gapPx + Math.max(0, frame) * ANT_SPEED_PX;
  return { x: ANT_ROW.startX + (travelled % span), y: ANT_ROW.groundY };
}

/** Ants fade in and out softly near both ends of the row, so they never pop in or vanish (px). */
const ANT_FADE_PX = 16;

/** Opacity of an ant at a given x (0..1). */
export function antOpacity(x: number): number {
  return clamp01(Math.min(x - ANT_ROW.startX, ANT_ROW.endX - x) / ANT_FADE_PX);
}
