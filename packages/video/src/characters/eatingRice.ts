// Motion of a child eating rice with a spoon in his right hand (action 'eating-rice-right-hand'): he sits behind a
// low table with a plate of rice, scoops a little rice, slowly brings the spoon to his mouth while the head bows a
// little to meet it, takes the bite, lowers the empty spoon and chews happily; then again. The left hand rests still on
// the table. Pure functions of the frames since the action started, unit-tested. Coordinates are in the child's rig
// (before the sitting shift).
import { lerp, type ArmPose, type Mouth } from './motion';
import { headPointOnBody, type Point } from './scratchingHead';
import { reachRightArm } from './stackingBlocks';

/** Phases of one spoonful (frames at 30 fps): scoop 1 s, lift 1.3 s, bite 0.6 s, lower 1.1 s, chew on 0.9 s. */
export const SCOOP_FRAMES = 30;
export const LIFT_FRAMES = 40;
export const BITE_FRAMES = 18;
export const LOWER_FRAMES = 34;
export const REST_FRAMES = 28;
export const LIFT_START = SCOOP_FRAMES;
export const BITE_START = LIFT_START + LIFT_FRAMES;
export const LOWER_START = BITE_START + BITE_FRAMES;
export const REST_START = LOWER_START + LOWER_FRAMES;
export const CYCLE_FRAMES = REST_START + REST_FRAMES;

/** Share of the scoop spent dipping the spoon down into the rice; the rest drags it through the rice. */
const DIP_SHARE = 0.35;
/** The rice is on the spoon once the drag through the rice is this far along. */
const RICE_PICKED_SHARE = 0.6;
/** Share of the lift before the mouth starts opening for the spoon. */
const MOUTH_OPENS_SHARE = 0.55;
/** Share of the bite after which the lips close round the spoon and the rice is in the mouth. */
const LIPS_CLOSE_SHARE = 0.5;

/** The low table's top surface and the plate on it (rig px). */
export const TABLE = { topY: 284, frontY: 296, apronBottomY: 304, left: 30, right: 222, legWidth: 12 } as const;
export const PLATE = { x: 160, y: 288, rx: 36, ry: 9 } as const;
/** The rice mound on the plate, full size (rig px). */
export const RICE = { x: 158, y: 281, rx: 22, ry: 10 } as const;

/** Spoon length from the grip under the palm to the middle of its bowl (rig px). */
export const SPOON_LENGTH_PX = 34;
/** Spoon angle (degrees clockwise from pointing straight down): dipping into the plate, and at the mouth. */
export const SPOON_SCOOP_DEG = 70;
export const SPOON_MOUTH_DEG = 140;

/** Spoon bowl positions (rig px): hovering over the plate, dipped into the rice, and the end of the scoop. */
const HOVER_TIP: Point = { x: 148, y: 266 };
const DIP_TIP: Point = { x: 146, y: 281 };
const SCOOP_END_TIP: Point = { x: 164, y: 277 };
/** The spoon sinks this deep into the rice halfway through the drag (rig px). */
const SCOOP_DIP_PX = 3;

/** The mouth on the head drawing (head coordinates: the face is drawn at 120/132, the mouth 38 px below). */
const MOUTH_ON_HEAD: Point = { x: 120, y: 170 };
/** The spoon's bowl stops just right of the lips' middle (rig px). */
const BOWL_AT_LIPS: Point = { x: 3, y: 0 };
/** At the bite the head bows and tilts a little towards the spoon (rig px, degrees). */
const BITE_BOW_PX = 6;
const BITE_TILT_DEG = 5;

/** Mouth opening for the spoon (rounded), and while chewing (0..1, Face `mulut.buka`). */
const BITE_OPEN = 0.65;
const CHEW_OPEN = 0.3;
/** One slow, soft chew (frames). */
const CHEW_PERIOD_FRAMES = 16;
/** The head bobs this little with each chew (rig px). */
const CHEW_BOB_PX = 1.2;

/** The left hand lies still on the table in front of the tummy (degrees). */
export const TABLE_ARM: ArmPose = { bahu: 6, siku: -64 };

/** Gaze (Face lihatX/lihatY, -1..1): down at the plate while scooping, at the spoon as it comes near. */
const GAZE_PLATE: Point = { x: 0.5, y: 0.9 };
const GAZE_SPOON: Point = { x: 0.3, y: 0.4 };

/** Every spoonful the rice mound gets a little smaller, down to this share of its size. */
const RICE_PER_BITE = 0.08;
const MIN_RICE = 0.45;

const DEG = 180 / Math.PI;
const TWO_PI = 2 * Math.PI;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smooth = (t: number): number => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
const blend = (a: Point, b: Point, t: number): Point => ({ x: lerp(a.x, b.x, smooth(t)), y: lerp(a.y, b.y, smooth(t)) });

/** Frames since the start; without a known start he is resting between spoonfuls. */
const framesOf = (elapsed: number): number => (Number.isFinite(elapsed) ? Math.max(0, elapsed) : REST_START);
const inCycle = (elapsed: number): number => framesOf(elapsed) % CYCLE_FRAMES;
const share = (frame: number, start: number, length: number): number => clamp01((frame - start) / length);

/** How far the spoon has come from the plate to the mouth (0 = at the plate, 1 = at the lips). */
export function spoonNearMouth(elapsed: number): number {
  const t = inCycle(elapsed);
  if (t < LIFT_START) return 0;
  if (t < BITE_START) return smooth(share(t, LIFT_START, LIFT_FRAMES));
  if (t < LOWER_START) return 1;
  return 1 - smooth(share(t, LOWER_START, LOWER_FRAMES));
}

/** Where the lips are on the body, with the head bowing towards the spoon as it comes near (rig px). */
export function mouthPoint(near: number): Point {
  return headPointOnBody(MOUTH_ON_HEAD, BITE_TILT_DEG * near, BITE_BOW_PX * near);
}

const LIPS_TIP = ((): Point => {
  const lips = mouthPoint(1);
  return { x: lips.x + BOWL_AT_LIPS.x, y: lips.y + BOWL_AT_LIPS.y };
})();

/** The spoon bowl while scooping: down into the rice, then dragged through it along a shallow dip. */
function scoopTip(t: number): Point {
  const p = t / SCOOP_FRAMES;
  if (p < DIP_SHARE) return blend(HOVER_TIP, DIP_TIP, p / DIP_SHARE);
  const drag = (p - DIP_SHARE) / (1 - DIP_SHARE);
  const along = blend(DIP_TIP, SCOOP_END_TIP, drag);
  return { x: along.x, y: along.y + Math.sin(Math.PI * smooth(drag)) * SCOOP_DIP_PX };
}

/** Where the middle of the spoon's bowl is (rig px). */
export function spoonTip(elapsed: number): Point {
  const t = inCycle(elapsed);
  if (t < LIFT_START) return scoopTip(t);
  if (t < BITE_START) return blend(SCOOP_END_TIP, LIPS_TIP, share(t, LIFT_START, LIFT_FRAMES));
  if (t < LOWER_START) return LIPS_TIP;
  if (t < REST_START) return blend(LIPS_TIP, HOVER_TIP, share(t, LOWER_START, LOWER_FRAMES));
  return HOVER_TIP;
}

/** Spoon angle (degrees clockwise from pointing down): tipping up from the plate to the mouth and back. */
export function spoonAngle(elapsed: number): number {
  return lerp(SPOON_SCOOP_DEG, SPOON_MOUTH_DEG, spoonNearMouth(elapsed));
}

/** Offset from the grip under the palm to the spoon bowl for a spoon angle (rig px). */
export function spoonReach(angleDeg: number): Point {
  const a = angleDeg / DEG;
  return { x: -Math.sin(a) * SPOON_LENGTH_PX, y: Math.cos(a) * SPOON_LENGTH_PX };
}

/** Whether a little heap of rice lies in the spoon's bowl: from the scoop until the lips close round it. */
export function riceOnSpoon(elapsed: number): boolean {
  const t = inCycle(elapsed);
  const picked = SCOOP_FRAMES * (DIP_SHARE + (1 - DIP_SHARE) * RICE_PICKED_SHARE);
  return t >= picked && t < BITE_START + BITE_FRAMES * LIPS_CLOSE_SHARE;
}

/** Both arms: the left hand still on the table, the right hand guiding the spoon. */
export function eatingRiceArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const tip = spoonTip(elapsed);
  const reach = spoonReach(spoonAngle(elapsed));
  return { kiri: TABLE_ARM, kanan: reachRightArm({ x: tip.x - reach.x, y: tip.y - reach.y }) };
}

/** How far the mouth is open for the coming spoon (0..1): opening late in the lift, closing round the spoon. */
function biteOpening(t: number): number {
  if (t < LIFT_START || t >= LOWER_START) return 0;
  if (t < BITE_START) return BITE_OPEN * smooth((share(t, LIFT_START, LIFT_FRAMES) - MOUTH_OPENS_SHARE) / (1 - MOUTH_OPENS_SHARE));
  return BITE_OPEN * (1 - smooth((share(t, BITE_START, BITE_FRAMES) - LIPS_CLOSE_SHARE) / (1 - LIPS_CLOSE_SHARE)));
}

/** Chewing (0..1, one soft open-and-close per chew) from the bite until the next scoop; still while scooping. */
export function chewAmount(elapsed: number): number {
  const t = inCycle(elapsed);
  if (t < LOWER_START) return 0;
  return 0.5 - 0.5 * Math.cos((TWO_PI * (t - LOWER_START)) / CHEW_PERIOD_FRAMES);
}

/** The mouth: rounded open for the spoon, then chewing softly. */
export function eatingMouth(elapsed: number): Mouth {
  const bite = biteOpening(inCycle(elapsed));
  if (bite > 0) return { buka: bite, bulat: 1 };
  return { buka: CHEW_OPEN * chewAmount(elapsed), bulat: 0 };
}

export interface EatingLook {
  gazeX: number;
  gazeY: number;
  headTiltDeg: number;
  headDropPx: number;
}

/** The head bows towards the coming spoon and bobs gently with each chew; the eyes go from the plate to the spoon. */
export function eatingLook(elapsed: number): EatingLook {
  const near = spoonNearMouth(elapsed);
  return {
    gazeX: lerp(GAZE_PLATE.x, GAZE_SPOON.x, near),
    gazeY: lerp(GAZE_PLATE.y, GAZE_SPOON.y, near),
    headTiltDeg: BITE_TILT_DEG * near,
    headDropPx: BITE_BOW_PX * near + CHEW_BOB_PX * chewAmount(elapsed),
  };
}

/** Spoonfuls already eaten (the lips have closed round the spoon). */
export function bitesTaken(elapsed: number): number {
  const eatenAt = BITE_START + BITE_FRAMES * LIPS_CLOSE_SHARE;
  const frames = framesOf(elapsed);
  if (frames < eatenAt) return 0;
  return Math.floor((frames - eatenAt) / CYCLE_FRAMES) + 1;
}

/** Size of the rice mound on the plate (1 = full), a little smaller after every spoonful. */
export function riceLeft(elapsed: number): number {
  return Math.max(MIN_RICE, 1 - RICE_PER_BITE * bitesTaken(elapsed));
}
