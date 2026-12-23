// Motion of Mochi sleeping on the cold compress (action 'sleeping-on-cold-compress'): Mochi reaches up to the edge of
// the bed, takes the wet compress cloth in its mouth, tugs it down and lays it on the floor, curls up asleep on it,
// then startles at the cold with its fur puffing up and gives a small "Hatchi!" sneeze, its whiskers wiggling.
// Pure functions of `elapsed` = frames since the action started, in Mochi's rig coordinates (240×400, floor y≈392).

export interface Point {
  x: number;
  y: number;
}

/** Frames Mochi takes to reach up to the cloth on the bed edge (0.8 s at 30 fps). */
const REACH_FRAMES = 24;
/** Frame the cloth is in Mochi's mouth, after a short hold at the bed edge. */
export const BITE_FRAME = REACH_FRAMES + 12;
/** Frame Mochi has tugged the cloth off the bed and stands back in its place. */
export const TUG_END_FRAME = BITE_FRAME + 48;
/** Frame the cloth lies flat on the floor. */
export const DROP_END_FRAME = TUG_END_FRAME + 26;
/** Frames the standing cat softly fades into the curled-up sleeping cat. */
const CURL_FRAMES = 18;
/** Frame Mochi lies curled up asleep on the cloth. */
export const ASLEEP_FRAME = DROP_END_FRAME + CURL_FRAMES;
/** Frame Mochi startles at the cold (about 3 s of sleep). */
export const STARTLE_FRAME = ASLEEP_FRAME + 90;
/** Frames the sleeping cat turns back into the standing, startled cat. */
const STARTLE_FADE_FRAMES = 6;
/** Frames of the small startled jump, and its height (rig px). */
const JUMP_FRAMES = 18;
const JUMP_HEIGHT_PX = 26;
/** Frames the fur takes to puff up, and to settle again much later. */
const FLUFF_IN_FRAMES = 8;
const FLUFF_OUT_FRAMES = 30;
/** Frame of the sneeze. */
export const SNEEZE_FRAME = STARTLE_FRAME + 46;
/** The fur starts settling this long after the sneeze (frames). */
const FLUFF_HOLD_AFTER_SNEEZE_FRAMES = 50;
/** Eyes squeeze shut from just before the sneeze until shortly after it (frames). */
const EYES_SHUT_BEFORE_FRAMES = 4;
const EYES_SHUT_AFTER_FRAMES = 14;
/** Mochi stays surprised (wide eyes, open mouth) until this long after the sneeze (frames). */
const SURPRISED_AFTER_SNEEZE_FRAMES = 20;
/** The head dips softly forward with the sneeze: how far (rig px) and for how long (frames). */
const SNEEZE_DIP_PX = 12;
const SNEEZE_DIP_FRAMES = 14;
/** Whisker wiggle after the sneeze: at most this far (degrees), one wiggle every this many frames, this long. */
const WHISKER_WIGGLE_DEG = 12;
const WHISKER_PERIOD_FRAMES = 10;
export const WHISKER_WIGGLE_FRAMES = 45;
/** The "Hatchi!" word stays this long (frames) and floats up this far (rig px). */
const SNEEZE_WORD_FRAMES = 36;
const SNEEZE_WORD_RISE_PX = 30;

/** Mochi slides this far to the left to reach the bed edge, and lifts its head this much (rig px). */
export const REACH_SHIFT_PX = 50;
const REACH_HEAD_RAISE_PX = 24;
/** How far the head bows to lay the cloth on the floor (rig px). */
const LAY_DOWN_BOW_PX = 50;
/** Walking pace while backing away with the cloth (step phase per frame). */
const TUG_STEP_PER_FRAME = 0.35;
/** Mochi's mouth when standing normally (rig px). */
export const MOUTH_REST: Point = { x: 120, y: 264 };

/** The compress cloth, drawn as a soft band from the end Mochi bites to the far end, bending through `bend`. */
export interface ClothShape {
  grip: Point;
  bend: Point;
  far: Point;
}

/** The cloth lying on the mattress, its near end draping over the bed edge where Mochi's mouth reaches. */
export const CLOTH_ON_BED: ClothShape = {
  grip: { x: MOUTH_REST.x - REACH_SHIFT_PX, y: MOUTH_REST.y - REACH_HEAD_RAISE_PX },
  bend: { x: 60, y: 226 },
  far: { x: -70, y: 226 },
};
/** The cloth hanging from Mochi's mouth, its far end dragging on the floor (offsets from the mouth, rig px). */
const HANGING_BEND_OFFSET: Point = { x: -16, y: 66 };
const HANGING_FAR_OFFSET: Point = { x: -20, y: 122 };
/** The cloth lying flat on the floor under the sleeping cat. */
export const CLOTH_ON_FLOOR: ClothShape = {
  grip: { x: 200, y: 392 },
  bend: { x: 105, y: 392 },
  far: { x: 10, y: 392 },
};

/** Drips falling from the wet cloth while it is carried: how far they fall (rig px) and how often (frames). */
const DRIP_FALL_PX = 40;
const DRIP_PERIOD_FRAMES = 20;
const DRIP_COUNT = 2;

export interface ColdCompressPose {
  /** sideways shift of the standing cat (rig px, negative = left) */
  bodyX: number;
  /** height of the startled jump (rig px) */
  lift: number;
  /** head bow (rig px, negative = raised) */
  headBowPx: number;
  /** walking step phase, or null when standing still */
  step: number | null;
  /** opacity of the standing cat; the curled-up sleeping cat gets the rest */
  standingOpacity: number;
  /** fur puffed up with the cold, 0..1 */
  fluff: number;
  surprised: boolean;
  eyesShut: boolean;
  /** whisker swing (degrees) */
  whiskerDeg: number;
}

export interface SneezeWord {
  visible: boolean;
  rise: number;
  opacity: number;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Gentle ease in and out, 0..1. */
function smoothstep(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

function lerp(from: number, to: number, progress: number): number {
  return from + (to - from) * progress;
}

function lerpPoint(from: Point, to: Point, progress: number): Point {
  return { x: lerp(from.x, to.x, progress), y: lerp(from.y, to.y, progress) };
}

/** Progress (eased 0..1) through the frames from `start` to `end`. */
function phase(elapsed: number, start: number, end: number): number {
  return smoothstep((elapsed - start) / (end - start));
}

/** Sideways shift: over to the bed edge, then backing away with the cloth to its own place. */
export function bodyShift(elapsed: number): number {
  if (elapsed < BITE_FRAME) return -REACH_SHIFT_PX * phase(elapsed, 0, REACH_FRAMES);
  return -REACH_SHIFT_PX * (1 - phase(elapsed, BITE_FRAME, TUG_END_FRAME));
}

/** Small forward dip of the head with the sneeze (rig px). */
function sneezeDip(elapsed: number): number {
  const since = elapsed - SNEEZE_FRAME;
  if (since < 0 || since >= SNEEZE_DIP_FRAMES) return 0;
  return Math.sin((since / SNEEZE_DIP_FRAMES) * Math.PI) * SNEEZE_DIP_PX;
}

/** Head bow: raised to the bed edge, lowered back while tugging, bowing to lay the cloth down, a dip on the sneeze. */
export function headBow(elapsed: number): number {
  if (elapsed < BITE_FRAME) return -REACH_HEAD_RAISE_PX * phase(elapsed, 0, REACH_FRAMES);
  if (elapsed < TUG_END_FRAME) return -REACH_HEAD_RAISE_PX * (1 - phase(elapsed, BITE_FRAME, TUG_END_FRAME));
  if (elapsed < DROP_END_FRAME) return Math.sin(phase(elapsed, TUG_END_FRAME, DROP_END_FRAME) * Math.PI) * LAY_DOWN_BOW_PX;
  return sneezeDip(elapsed);
}

/** Where Mochi's mouth is (rig px). */
export function mouthPosition(elapsed: number): Point {
  return { x: MOUTH_REST.x + bodyShift(elapsed), y: MOUTH_REST.y + headBow(elapsed) };
}

function hangingCloth(mouth: Point): ClothShape {
  return {
    grip: mouth,
    bend: { x: mouth.x + HANGING_BEND_OFFSET.x, y: mouth.y + HANGING_BEND_OFFSET.y },
    far: { x: mouth.x + HANGING_FAR_OFFSET.x, y: mouth.y + HANGING_FAR_OFFSET.y },
  };
}

function blendCloth(from: ClothShape, to: ClothShape, progress: number): ClothShape {
  return {
    grip: lerpPoint(from.grip, to.grip, progress),
    bend: lerpPoint(from.bend, to.bend, progress),
    far: lerpPoint(from.far, to.far, progress),
  };
}

/** The cloth: on the bed, pulled off and hanging from the mouth, then laid flat on the floor. */
export function clothShape(elapsed: number): ClothShape {
  if (elapsed < BITE_FRAME) return CLOTH_ON_BED;
  const hanging = hangingCloth(mouthPosition(elapsed));
  if (elapsed < TUG_END_FRAME) {
    // the bitten end stays in the mouth; the rest slides off the mattress until it hangs down
    return { ...blendCloth(CLOTH_ON_BED, hanging, phase(elapsed, BITE_FRAME, TUG_END_FRAME)), grip: hanging.grip };
  }
  return blendCloth(hanging, CLOTH_ON_FLOOR, phase(elapsed, TUG_END_FRAME, DROP_END_FRAME));
}

/** Whether the cloth is in Mochi's mouth (from the bite until it lies flat on the floor). */
export function isClothCarried(elapsed: number): boolean {
  return elapsed >= BITE_FRAME && elapsed < DROP_END_FRAME;
}

/** How far each drip has fallen below the cloth while it is carried (rig px); none otherwise. */
export function dripFalls(elapsed: number): number[] {
  if (!isClothCarried(elapsed)) return [];
  return Array.from({ length: DRIP_COUNT }, (_, i) => {
    const offset = (i * DRIP_PERIOD_FRAMES) / DRIP_COUNT;
    return (((elapsed - BITE_FRAME + offset) % DRIP_PERIOD_FRAMES) / DRIP_PERIOD_FRAMES) * DRIP_FALL_PX;
  });
}

/** Opacity of the standing cat: fading into the curled-up cat, and back again on the startle. */
export function standingOpacity(elapsed: number): number {
  if (elapsed < STARTLE_FRAME) return 1 - phase(elapsed, DROP_END_FRAME, ASLEEP_FRAME);
  return phase(elapsed, STARTLE_FRAME, STARTLE_FRAME + STARTLE_FADE_FRAMES);
}

/** Height of the small startled jump (rig px). */
export function startleLift(elapsed: number): number {
  const since = elapsed - STARTLE_FRAME;
  if (since < 0 || since >= JUMP_FRAMES) return 0;
  return Math.sin((since / JUMP_FRAMES) * Math.PI) * JUMP_HEIGHT_PX;
}

/** Fur puffing up with the cold (0..1): up on the startle, staying through the sneeze, then settling. */
export function furFluff(elapsed: number): number {
  const settleStart = SNEEZE_FRAME + FLUFF_HOLD_AFTER_SNEEZE_FRAMES;
  if (elapsed < settleStart) return phase(elapsed, STARTLE_FRAME, STARTLE_FRAME + FLUFF_IN_FRAMES);
  return 1 - phase(elapsed, settleStart, settleStart + FLUFF_OUT_FRAMES);
}

/** Whisker swing after the sneeze (degrees): growing in softly and settling; 0 outside the wiggle. */
export function whiskerWiggle(elapsed: number): number {
  const since = elapsed - SNEEZE_FRAME;
  if (since <= 0 || since >= WHISKER_WIGGLE_FRAMES) return 0;
  const envelope = Math.sin((since / WHISKER_WIGGLE_FRAMES) * Math.PI);
  return Math.sin((since / WHISKER_PERIOD_FRAMES) * Math.PI * 2) * WHISKER_WIGGLE_DEG * envelope;
}

/** Eyes squeezed shut around the sneeze. */
export function eyesShutForSneeze(elapsed: number): boolean {
  return elapsed >= SNEEZE_FRAME - EYES_SHUT_BEFORE_FRAMES && elapsed < SNEEZE_FRAME + EYES_SHUT_AFTER_FRAMES;
}

function walkingStep(elapsed: number): number | null {
  if (elapsed < BITE_FRAME || elapsed >= TUG_END_FRAME) return null;
  return (elapsed - BITE_FRAME) * TUG_STEP_PER_FRAME;
}

/** How Mochi holds itself, `elapsed` frames after the action started. */
export function coldCompressPose(elapsed: number): ColdCompressPose {
  return {
    bodyX: bodyShift(elapsed),
    lift: startleLift(elapsed),
    headBowPx: headBow(elapsed),
    step: walkingStep(elapsed),
    standingOpacity: standingOpacity(elapsed),
    fluff: furFluff(elapsed),
    surprised: elapsed >= STARTLE_FRAME && elapsed < SNEEZE_FRAME + SURPRISED_AFTER_SNEEZE_FRAMES,
    eyesShut: eyesShutForSneeze(elapsed),
    whiskerDeg: whiskerWiggle(elapsed),
  };
}

/** The "Hatchi!" word: pops up on the sneeze, floats up softly and fades out. */
export function sneezeWord(elapsed: number): SneezeWord {
  const since = elapsed - SNEEZE_FRAME;
  if (since < 0 || since >= SNEEZE_WORD_FRAMES) return { visible: false, rise: 0, opacity: 0 };
  const p = since / SNEEZE_WORD_FRAMES;
  return { visible: true, rise: p * SNEEZE_WORD_RISE_PX, opacity: Math.sin(p * Math.PI) };
}
