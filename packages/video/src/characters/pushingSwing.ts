// Motion of Mamas pushing Ali on a swing (action 'pushing-swing'): the swing hangs at Mamas's right (screen
// right) and sways like a slow pendulum. Each time it comes back, both of Mamas's palms meet Ali's back, follow
// it for a moment as he gives a soft push, leaning in a little, then return to wait; with every push the head
// gives a small nod, as if counting. All rig coordinates (240 × 400, feet at y 392), pure functions of the frames
// since the action started.
import { lerp, type ArmPose } from './motion';

export interface Point {
  x: number;
  y: number;
}

/** One full swing, there and back (frames): slow and calm. */
export const SWING_PERIOD_FRAMES = 96;
/** How far the swing goes out each way from hanging straight down (degrees). */
export const SWING_AMPLITUDE_DEG = 13;
/** Where the ropes hang from the top bar, and how long they are (rig px). */
export const SWING_PIVOT: Point = { x: 270, y: -12 };
export const ROPE_LENGTH_PX = 330;
/** Ali on the swing is drawn a little smaller than Mamas, a step further back. */
export const RIDER_SCALE = 0.72;
/** In Ali's own rig: the seat line under his hips and the middle of his body (rig px). */
export const RIDER_SEAT_Y = 322;
export const RIDER_CENTER_X = 120;
/** In Ali's own rig: where Mamas's palms touch his back, at his left side (rig px). */
const RIDER_BACK: Point = { x: 66, y: 252 };
/** The front palm sits a little higher and further along Ali's back than the back palm (rig px). */
const FRONT_PALM_OFFSET: Point = { x: 38, y: -12 };

/** The palms stay on Ali's back while he swings away, until this share of the swing (0..1). */
export const PUSH_END_SHARE = 0.12;
/** Then the hands drift back to the waiting spot, there by this share of the swing. */
export const HANDS_BACK_SHARE = 0.45;

/** Mamas leans into the swing a little, and a little more while pushing (degrees, towards screen right). */
export const LEAN_BASE_DEG = 3;
export const LEAN_PUSH_DEG = 5;
/** The counting nod: how far the head dips and how long one nod lasts (rig px, share of the swing). */
export const NOD_DEPTH_PX = 6;
export const NOD_SHARE = 0.22;

/** Mamas's arm: shoulder points in his own rig, upper arm and forearm (rig px). */
const CHILD_SHOULDER_LEFT: Point = { x: 76, y: 216 };
const CHILD_SHOULDER_RIGHT: Point = { x: 164, y: 216 };
const UPPER_ARM_PX = 50;
const FOREARM_PX = 44;
/** The body leans around the feet (rig px). */
const LEAN_PIVOT: Point = { x: 120, y: 392 };
/** Keeps a straight arm from snapping: the reach never quite reaches the full arm length (rig px). */
const REACH_MARGIN_PX = 0.5;
const DEG = Math.PI / 180;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);
const lerpPoint = (a: Point, b: Point, t: number): Point => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });

/** Share of the current swing (0..1); 0 is the moment the swing is back at Mamas's hands. */
export function swingShare(elapsed: number): number {
  const share = elapsed / SWING_PERIOD_FRAMES;
  return share - Math.floor(share);
}

/** Swing angle (degrees, positive = away from Mamas to screen right); it starts back at his hands. */
export function swingAngleDeg(elapsed: number): number {
  return -SWING_AMPLITUDE_DEG * Math.cos(2 * Math.PI * swingShare(elapsed));
}

/** A point of Ali's own rig, carried by the swing hanging at the given angle (rig px of Mamas's rig). */
export function riderPoint(riderPt: Point, angleDeg: number): Point {
  const local = { x: (riderPt.x - RIDER_CENTER_X) * RIDER_SCALE, y: ROPE_LENGTH_PX + (riderPt.y - RIDER_SEAT_Y) * RIDER_SCALE };
  const a = angleDeg * DEG;
  return {
    x: SWING_PIVOT.x + local.x * Math.cos(a) + local.y * Math.sin(a),
    y: SWING_PIVOT.y - local.x * Math.sin(a) + local.y * Math.cos(a),
  };
}

const backAt = (share: number) => riderPoint(RIDER_BACK, -SWING_AMPLITUDE_DEG * Math.cos(2 * Math.PI * share));

/** Where the back palm is: on Ali's back while pushing, then easing back to wait where the swing returns. */
export function backPalm(elapsed: number): Point {
  const share = swingShare(elapsed);
  if (share <= PUSH_END_SHARE) return backAt(share);
  const back = smooth(clamp01((share - PUSH_END_SHARE) / (HANDS_BACK_SHARE - PUSH_END_SHARE)));
  return lerpPoint(backAt(PUSH_END_SHARE), backAt(0), back);
}

/** How far into the push the hands are (0 waiting .. 1 at the end of the push). */
export function pushExtension(elapsed: number): number {
  const waiting = backAt(0).x;
  return clamp01((backPalm(elapsed).x - waiting) / (backAt(PUSH_END_SHARE).x - waiting));
}

/** Lean of the body into the swing (degrees). */
export function pushLeanDeg(elapsed: number): number {
  return LEAN_BASE_DEG + LEAN_PUSH_DEG * pushExtension(elapsed);
}

/** SVG transform leaning the child's body into the swing, around the feet. */
export function pushLeanTransform(elapsed: number): string {
  return `rotate(${pushLeanDeg(elapsed)} ${LEAN_PIVOT.x} ${LEAN_PIVOT.y})`;
}

/** The counting nod: the head dips once, softly, at the start of every push (rig px, ≥ 0). */
export function countingNodPx(elapsed: number): number {
  const share = swingShare(elapsed);
  if (share >= NOD_SHARE) return 0;
  return Math.sin((share / NOD_SHARE) * Math.PI) * NOD_DEPTH_PX;
}

/** A point of the leaned body back in the body's own (upright) rig. */
function unlean(pt: Point, leanDeg: number): Point {
  const a = -leanDeg * DEG;
  const dx = pt.x - LEAN_PIVOT.x;
  const dy = pt.y - LEAN_PIVOT.y;
  return { x: LEAN_PIVOT.x + dx * Math.cos(a) - dy * Math.sin(a), y: LEAN_PIVOT.y + dx * Math.sin(a) + dy * Math.cos(a) };
}

/**
 * Two-joint arm reaching for a point, the elbow kept low. `away` is the target's offset from the shoulder
 * measured away from the body (the rig's convention), `down` its drop below the shoulder.
 */
export function reachArm(away: number, down: number): ArmPose {
  const reach = Math.min(Math.hypot(away, down), UPPER_ARM_PX + FOREARM_PX - REACH_MARGIN_PX);
  const aim = Math.atan2(away, down);
  const bendCos = (reach * reach - UPPER_ARM_PX ** 2 - FOREARM_PX ** 2) / (2 * UPPER_ARM_PX * FOREARM_PX);
  const shoulderCos = (UPPER_ARM_PX ** 2 + reach * reach - FOREARM_PX ** 2) / (2 * UPPER_ARM_PX * reach);
  const bend = Math.acos(Math.max(-1, Math.min(1, bendCos)));
  const open = Math.acos(Math.max(-1, Math.min(1, shoulderCos)));
  const side = Math.sign(aim) || 1;
  return { bahu: (aim - side * open) / DEG, siku: (side * bend) / DEG };
}

/** Where the hand of an arm in this pose ends up, in the child's own rig (the inverse of reachArm). */
export function childHand(pose: ArmPose, front: boolean): Point {
  const shoulder = front ? CHILD_SHOULDER_RIGHT : CHILD_SHOULDER_LEFT;
  const upper = pose.bahu * DEG;
  const fore = (pose.bahu + pose.siku) * DEG;
  const away = UPPER_ARM_PX * Math.sin(upper) + FOREARM_PX * Math.sin(fore);
  const down = UPPER_ARM_PX * Math.cos(upper) + FOREARM_PX * Math.cos(fore);
  return { x: shoulder.x + (front ? away : -away), y: shoulder.y + down };
}

/** Palm targets on Ali's back (rig px of Mamas's rig, before his lean). */
export function palmTargets(elapsed: number): { back: Point; front: Point } {
  const back = backPalm(elapsed);
  return { back, front: { x: back.x + FRONT_PALM_OFFSET.x, y: back.y + FRONT_PALM_OFFSET.y } };
}

/** Arm poses: both palms on Ali's back (or waiting for him), solved inside the leaning body. */
export function pushingArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const lean = pushLeanDeg(elapsed);
  const { back, front } = palmTargets(elapsed);
  const backLocal = unlean(back, lean);
  const frontLocal = unlean(front, lean);
  return {
    kiri: reachArm(CHILD_SHOULDER_LEFT.x - backLocal.x, backLocal.y - CHILD_SHOULDER_LEFT.y),
    kanan: reachArm(frontLocal.x - CHILD_SHOULDER_RIGHT.x, frontLocal.y - CHILD_SHOULDER_RIGHT.y),
  };
}

/** A palm target as it lands in the leaned body's own rig (for checking the reach). */
export function palmInBody(pt: Point, elapsed: number): Point {
  return unlean(pt, pushLeanDeg(elapsed));
}
