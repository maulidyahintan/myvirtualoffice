// The swing seen from the side: Ali sitting on it while it swings, Mamas standing behind pushing Ali's back with
// both hands each time it comes back ('pushing-swing'), and both boys tugging its rope from either side
// ('tugging-swing-rope'). All in Mamas's rig (feet at y≈390, he faces screen right); pure functions of the
// frames since the action started.
import type { Point, ProfileSkeleton } from './ProfileChild';

const DEG = Math.PI / 180;

/** Where the ropes hang from the top bar and how long they are (rig px). */
export const SWING_PIVOT: Point = { x: 380, y: -20 };
export const ROPE_PX = 300;
/** One swing there and back takes this long (frames), out this far each way (degrees): calm, for children. */
export const SWING_PERIOD_FRAMES = 90;
export const SWING_AMPLITUDE_DEG = 20;
/** Arm segments of the side-view child (rig px). */
const UPPER_ARM_PX = 50;
const FOREARM_PX = 46;
const ARM_REACH_PX = UPPER_ARM_PX + FOREARM_PX - 1;

const rotate = (p: Point, deg: number): Point => {
  const a = deg * DEG;
  return { x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) };
};
const add = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y });
const lerp = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Swing angle (degrees; negative = back towards Mamas on the left). It starts at Mamas's hands. */
export function swingAngle(elapsed: number): number {
  return -SWING_AMPLITUDE_DEG * Math.cos((2 * Math.PI * Math.max(0, elapsed)) / SWING_PERIOD_FRAMES);
}

/** The seat at the end of the rope hanging at `angleDeg`. */
export function seatAt(angleDeg: number): Point {
  return { x: SWING_PIVOT.x + ROPE_PX * Math.sin(angleDeg * DEG), y: SWING_PIVOT.y + ROPE_PX * Math.cos(angleDeg * DEG) };
}

/**
 * Elbow of a two-joint arm from `shoulder` to `hand` (the hand brought within reach), bending downwards
 * (`bendDown`) or upwards.
 */
export function solveArm(shoulder: Point, target: Point, bendDown = true): { elbow: Point; hand: Point } {
  const dx = target.x - shoulder.x;
  const dy = target.y - shoulder.y;
  const dist = Math.hypot(dx, dy) || 1;
  const reach = Math.min(dist, ARM_REACH_PX);
  const hand = { x: shoulder.x + (dx / dist) * reach, y: shoulder.y + (dy / dist) * reach };
  const along = (UPPER_ARM_PX ** 2 - FOREARM_PX ** 2 + reach ** 2) / (2 * reach);
  const up = Math.sqrt(Math.max(0, UPPER_ARM_PX ** 2 - along ** 2));
  const ux = dx / dist;
  const uy = dy / dist;
  // the perpendicular pointing down the screen when bending down
  const side = (bendDown ? 1 : -1) * (ux >= 0 ? 1 : -1);
  return { elbow: { x: shoulder.x + ux * along - uy * up * side, y: shoulder.y + uy * along + ux * up * side }, hand };
}

/** Ali's body follows the rope's swing only a little, so his head stays clear of Mamas's at the push. */
const RIDER_TILT = 0.25;
/** Ali holds the rope this share of the way down from the top bar (about a forearm above his shoulder). */
const RIDER_GRIP_SHARE = 0.58;

/** Ali sitting on the seat facing right, holding the rope with both hands; his legs swing with the ride. */
export function riderSkeleton(angleDeg: number, legSwing: number): ProfileSkeleton {
  const seat = seatAt(angleDeg);
  // the body leans with the rope a little; the legs stretch forward going forward and tuck going back
  const tilt = angleDeg * RIDER_TILT;
  const at = (p: Point) => add(seat, rotate(p, tilt));
  const stretch = clamp01((legSwing + 1) / 2);
  const shoulder = at({ x: -8, y: -92 });
  // the hands hold the rope itself, wherever the ride swings it
  const hand = lerp(SWING_PIVOT, seat, RIDER_GRIP_SHARE);
  const farHand = lerp(SWING_PIVOT, seat, RIDER_GRIP_SHARE + 0.03);
  // the hands hold the rope above the shoulder: the elbows bend upwards
  const nearArm = solveArm(shoulder, hand, false);
  return {
    hip: at({ x: 0, y: -6 }),
    knee: at({ x: 48, y: -2 }),
    ankle: at({ x: 56 + 24 * stretch, y: 46 - 26 * stretch }),
    toe: at({ x: 78 + 26 * stretch, y: 54 - 34 * stretch }),
    shoulder,
    elbow: nearArm.elbow,
    hand: nearArm.hand,
    farElbow: solveArm(shoulder, farHand, false).elbow,
    farHand,
    head: at({ x: 4, y: -164 }),
    headTurnDeg: tilt,
  };
}

/** Where Mamas pushes: the middle of Ali's back (left side of his body). */
export function riderBack(angleDeg: number): Point {
  return add(seatAt(angleDeg), rotate({ x: -42, y: -56 }, angleDeg * RIDER_TILT));
}

/** Mamas's feet and hips, standing behind the swing facing it (rig px). */
const PUSHER_HIP: Point = { x: 130, y: 304 };
/** His hands wait in front of his chest while the swing is away (from the shoulder, rig px). */
const WAITING_HANDS: Point = { x: 46, y: 34 };
/** He leans in this much while his hands are on Ali's back (degrees, forward). */
const PUSH_LEAN_DEG = 7;
const STAND_LEAN_DEG = 3;
/** The hands reach for Ali once his back comes within this many arm lengths. */
const CONTACT_START_REACH = 1.45;

/** How much Mamas's hands are on Ali's back (0 waiting .. 1 pushing). */
export function pushContact(elapsed: number): number {
  const lean0 = rotate({ x: 6, y: -82 }, STAND_LEAN_DEG);
  const shoulder = add(PUSHER_HIP, lean0);
  const back = riderBack(swingAngle(elapsed));
  const dist = Math.hypot(back.x - shoulder.x, back.y - shoulder.y);
  return smooth(clamp01((ARM_REACH_PX * CONTACT_START_REACH - dist) / (ARM_REACH_PX * (CONTACT_START_REACH - 0.85))));
}

/** Mamas pushing: both palms on Ali's back as it comes back, leaning in; waiting with hands up otherwise. */
export function pusherSkeleton(elapsed: number): ProfileSkeleton {
  const contact = pushContact(elapsed);
  const lean = STAND_LEAN_DEG + (PUSH_LEAN_DEG - STAND_LEAN_DEG) * contact;
  const shoulder = add(PUSHER_HIP, rotate({ x: 6, y: -82 }, lean));
  const back = riderBack(swingAngle(elapsed));
  const waiting = add(shoulder, WAITING_HANDS);
  const near = solveArm(shoulder, lerp(waiting, back, contact));
  // the far palm a little higher on Ali's back: two hands pushing
  const far = solveArm(shoulder, lerp(add(waiting, { x: -4, y: -12 }), add(back, { x: 4, y: -22 }), contact));
  return {
    hip: PUSHER_HIP,
    knee: { x: PUSHER_HIP.x + 6, y: 346 },
    ankle: { x: PUSHER_HIP.x + 8, y: 380 },
    toe: { x: PUSHER_HIP.x + 38, y: 388 },
    farKnee: { x: PUSHER_HIP.x - 12, y: 346 },
    farAnkle: { x: PUSHER_HIP.x - 24, y: 380 },
    farToe: { x: PUSHER_HIP.x + 4, y: 388 },
    shoulder,
    elbow: near.elbow,
    hand: near.hand,
    farElbow: far.elbow,
    farHand: far.hand,
    head: add(shoulder, rotate({ x: 8, y: -72 }, lean * 0.8)),
    headTurnDeg: lean * 0.8,
  };
}

// ---------------------------------------------------------------- tugging the ropes

/**
 * For the tug the swing is seen from the front: the top bar across the picture with a rope at each end of the
 * seat, Mamas pulling the left rope, Ali the right one (pulling the same rope put their heads together).
 */
export const TUG_CENTER_X = 300;
export const TUG_BAR_Y = -20;
/** Half the distance between the two ropes (rig px). */
export const TUG_ROPE_GAP_PX = 80;
/** One pull and give-back takes this long (frames); the seat is dragged this far towards the stronger boy (rig px). */
export const TUG_PERIOD_FRAMES = 60;
export const TUG_SHIFT_PX = 34;
/** Where each boy's hips are, from the picture's left: an arm's length outside his rope. */
export const TUGGER_HIP_X = TUG_CENTER_X - TUG_ROPE_GAP_PX - 62;

/** How far the seat is dragged (rig px; negative = towards Mamas on the left). */
export function tugShift(elapsed: number): number {
  return TUG_SHIFT_PX * Math.sin((2 * Math.PI * Math.max(0, elapsed)) / TUG_PERIOD_FRAMES);
}

/** The top of a rope (side -1 = Mamas's left rope, 1 = Ali's right rope). */
export function tugRopeTop(side: -1 | 1): Point {
  return { x: TUG_CENTER_X + side * TUG_ROPE_GAP_PX, y: TUG_BAR_Y };
}

/** A point along a rope, `share` of the way down, while the seat is dragged `shiftPx` sideways. */
export function tugRopePoint(side: -1 | 1, shiftPx: number, share: number): Point {
  const top = tugRopeTop(side);
  return { x: top.x + shiftPx * share, y: top.y + ROPE_PX * share };
}

/**
 * A boy tugging the rope from the left side, facing right: feet planted, leaning back more when pulling
 * harder (`pull` 0..1), both hands on the rope one above the other. Ali uses the same pose mirrored.
 */
export function tuggerSkeleton(hipX: number, grip: Point, pull: number): ProfileSkeleton {
  const lean = -6 - 12 * pull;
  const hip = { x: hipX, y: 300 };
  const shoulder = add(hip, rotate({ x: 6, y: -82 }, lean));
  const near = solveArm(shoulder, grip);
  const far = solveArm(shoulder, add(grip, { x: -2, y: -18 }));
  return {
    hip,
    knee: { x: hipX + 22, y: 342 },
    ankle: { x: hipX + 34, y: 380 },
    toe: { x: hipX + 62, y: 388 },
    farKnee: { x: hipX - 6, y: 344 },
    farAnkle: { x: hipX - 16, y: 380 },
    farToe: { x: hipX + 12, y: 388 },
    shoulder,
    elbow: near.elbow,
    hand: near.hand,
    farElbow: far.elbow,
    farHand: far.hand,
    head: add(shoulder, rotate({ x: 8, y: -72 }, lean * 0.6)),
    headTurnDeg: lean * 0.6,
  };
}

/** Mirror a point of a left-side skeleton to the right side of the tug (around the middle of the swing). */
export const mirrorX = (p: Point): Point => ({ x: 2 * TUG_CENTER_X - p.x, y: p.y });
