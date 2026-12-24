// Mamas sitting at the top of a tall slide, seen from the side facing screen right (action 'sitting-on-slide-top'):
// he sits on the platform edge with both legs stretched straight out along the chute, both hands gripping the side
// rails beside his hips, and takes slow deep breaths getting ready to slide: breathing in, his chest rises and he
// leans back a little with the chin up; breathing out, he leans forward again looking down the slide.
// Pure functions of `elapsed` = frames since the action started, in the child's rig coordinates (feet on y≈392).
import type { Point, ProfileSkeleton } from './ProfileChild';
import { solveArm } from './sideSwingMotion';

const DEG_TO_RAD = Math.PI / 180;
const FULL_TURN_RAD = 2 * Math.PI;

/** Top of the platform the child sits on (rig px, y), and where the chute starts at its edge (rig px, x). */
export const DECK_TOP_Y = 134;
export const CHUTE_START_X = 30;
/** The top part of the chute runs straight at this gentle slope (degrees down) for this far (rig px, x). */
export const CHUTE_TILT_DEG = 12;
export const CHUTE_STRAIGHT_PX = 110;
/** The side rails run this high above the chute bed (rig px). */
export const RAIL_HEIGHT_PX = 20;
/** The hands grip the rails this far down the chute from its start, just beside the hips (rig px, x). */
const GRIP_FORWARD_PX = 14;

/** Half the leg thickness of the side-view child: the legs rest on the chute, not in it (rig px). */
export const LEG_RADIUS_PX = 14;
/** Thigh and shin length of the side-view child (rig px). */
const THIGH_PX = 48;
const SHIN_PX = 46;
/** The feet point up, soles facing down the slide: a little forward, mostly up from the ankle (rig px). */
const FOOT_FORWARD_PX = 6;
const FOOT_UP_PX = 18;
/** From the hips to the shoulders, and from the shoulders to the head, upright (rig px). */
const TORSO: Point = { x: -8, y: -92 };
const NECK_TO_HEAD: Point = { x: 8, y: -72 };
/** The head follows the body's lean only partly. */
const HEAD_LEAN_SHARE = 0.6;

/** One slow deep breath, in and out (frames, 4 s at 30 fps): calm, for children. */
export const BREATH_PERIOD_FRAMES = 120;
/** Ready to slide: the body leans forward this much while breathing out (degrees). */
export const READY_LEAN_DEG = 8;
/** Breathing in he leans back this much, the chest rises this far and the chin lifts this much. */
const INHALE_LEAN_BACK_DEG = 4;
export const INHALE_LIFT_PX = 3;
const INHALE_CHIN_UP_DEG = 8;
/** Breathing out he looks down the slide with the head bowed this much (degrees). */
const LOOK_DOWN_DEG = 10;

const TILT_SLOPE = Math.tan(CHUTE_TILT_DEG * DEG_TO_RAD);
/** Along the chute, and square to it pointing up (unit vectors). */
const ALONG_CHUTE: Point = { x: Math.cos(CHUTE_TILT_DEG * DEG_TO_RAD), y: Math.sin(CHUTE_TILT_DEG * DEG_TO_RAD) };
const UP_FROM_CHUTE: Point = { x: ALONG_CHUTE.y, y: -ALONG_CHUTE.x };

const add = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y });
const scaled = (p: Point, by: number): Point => ({ x: p.x * by, y: p.y * by });
const rotate = (p: Point, deg: number): Point => {
  const a = deg * DEG_TO_RAD;
  return { x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) };
};

/** Height of the chute bed (or the platform before it) at `x`, along its straight top part (rig px, y). */
export function bedTopY(x: number): number {
  return DECK_TOP_Y + Math.max(0, x - CHUTE_START_X) * TILT_SLOPE;
}

/** Height of the top of the side rail at `x` (rig px, y). */
export function railTopY(x: number): number {
  return bedTopY(x) - RAIL_HEIGHT_PX;
}

/** Where the near hand grips the rail. */
export const GRIP_POINT: Point = { x: CHUTE_START_X + GRIP_FORWARD_PX, y: railTopY(CHUTE_START_X + GRIP_FORWARD_PX) };
/** The hips rest on the platform edge, right where the chute starts. */
export const HIP_POINT: Point = { x: CHUTE_START_X, y: DECK_TOP_Y - LEG_RADIUS_PX };

/** How far into a deep breath he is (0 breathed out .. 1 breathed in), softly in and out, starting breathed out. */
export function breathIn(elapsed: number): number {
  return (1 - Math.cos((Math.max(0, elapsed) / BREATH_PERIOD_FRAMES) * FULL_TURN_RAD)) / 2;
}

/** Forward lean of the body (degrees, positive = towards the chute). */
export function bodyLean(elapsed: number): number {
  return READY_LEAN_DEG - breathIn(elapsed) * INHALE_LEAN_BACK_DEG;
}

function straightLegs(): Pick<ProfileSkeleton, 'hip' | 'knee' | 'ankle' | 'toe'> {
  const knee = add(HIP_POINT, scaled(ALONG_CHUTE, THIGH_PX));
  const ankle = add(knee, scaled(ALONG_CHUTE, SHIN_PX));
  const toe = add(ankle, add(scaled(ALONG_CHUTE, FOOT_FORWARD_PX), scaled(UP_FROM_CHUTE, FOOT_UP_PX)));
  return { hip: HIP_POINT, knee, ankle, toe };
}

/** Mamas at the top of the slide, `elapsed` frames after the action started (the far limbs mirror the near ones). */
export function slideTopSkeleton(elapsed: number): ProfileSkeleton {
  const breath = breathIn(elapsed);
  const lean = bodyLean(elapsed);
  const shoulder = add(add(HIP_POINT, rotate(TORSO, lean)), { x: 0, y: -breath * INHALE_LIFT_PX });
  const arm = solveArm(shoulder, GRIP_POINT);
  return {
    ...straightLegs(),
    shoulder,
    elbow: arm.elbow,
    hand: arm.hand,
    head: add(shoulder, rotate(NECK_TO_HEAD, lean * HEAD_LEAN_SHARE)),
    headTurnDeg: LOOK_DOWN_DEG - breath * INHALE_CHIN_UP_DEG,
  };
}
