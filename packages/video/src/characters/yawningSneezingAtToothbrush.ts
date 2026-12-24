// Motion of Mochi yawning and sneezing at the toothbrush (action 'yawning-and-sneezing-at-toothbrush'): Mochi stretches
// long and low with a front paw reaching out, then yawns wide "Hoaaam" with the head tipped up and the eyes shut, walks
// left up to the toothbrush lying on Mamas's knee, sniffs it with small bobs of the nose, and gives a funny "Hatchi!"
// sneeze: the head jerks back softly, the whiskers wiggle and the toothbrush gives a little wobble. Pure functions of
// `elapsed` = frames since the action started, in Mochi's rig coordinates (240×400, floor at y≈392).

/** The stretch: easing into it, holding it, easing out of it (2.3 s at 30 fps). */
const STRETCH_EASE_FRAMES = 20;
const STRETCH_HOLD_FRAMES = 30;
export const STRETCH_END_FRAME = STRETCH_EASE_FRAMES * 2 + STRETCH_HOLD_FRAMES;
/** The yawn: the mouth opening, held wide, closing again (2 s). */
const YAWN_EASE_FRAMES = 20;
const YAWN_HOLD_FRAMES = 20;
export const YAWN_START_FRAME = STRETCH_END_FRAME;
export const YAWN_END_FRAME = YAWN_START_FRAME + YAWN_EASE_FRAMES * 2 + YAWN_HOLD_FRAMES;
/** Walking up to the toothbrush (1.2 s). */
const WALK_FRAMES = 36;
export const SNIFF_START_FRAME = YAWN_END_FRAME + WALK_FRAMES;
/** Bowing the nose down to the brush, then sniffing it (1.6 s in all). */
const NOSE_DOWN_FRAMES = 12;
const SNIFF_FRAMES = 36;
/** Frame of the sneeze: the head jerks back. */
export const SNEEZE_FRAME = SNIFF_START_FRAME + NOSE_DOWN_FRAMES + SNIFF_FRAMES;
/** Frames the head takes to jerk back up, and to settle again afterwards. */
const JERK_FRAMES = 6;
const SETTLE_FRAMES = 16;
/** Eyes squeeze shut from just before the sneeze until shortly after it (frames). */
const EYES_SHUT_BEFORE_FRAMES = 4;
const EYES_SHUT_AFTER_FRAMES = 14;
/** Mochi looks surprised (round eyes, open mouth) for this long after the sneeze (frames). */
const SURPRISED_AFTER_SNEEZE_FRAMES = JERK_FRAMES + SETTLE_FRAMES;

/** At full stretch: the body this much longer and lower, tipped front-down, the front paw reaching out (rig px). */
export const STRETCH_WIDEN_X = 0.3;
export const STRETCH_LOWER_Y = 0.2;
export const STRETCH_TILT_DEG = -8;
export const STRETCH_PAW_REACH_PX = 40;
const STRETCH_HEAD_BOW_PX = 18;
/** Past this much of the stretch Mochi shuts its eyes, enjoying it. */
const STRETCH_EYES_SHUT_AT = 0.5;
/** Tail swish while stretching: once every second, this far each way (degrees). */
const SWISH_PERIOD_FRAMES = 30;
const SWISH_DEG = 20;

/** While yawning the head lifts this far (rig px) and tips this far to the side (degrees). */
const YAWN_HEAD_RAISE_PX = 12;
const YAWN_HEAD_TILT_DEG = 6;

/** Where Mochi stands to sniff the brush: this far to the left of its place (rig px). */
export const SNIFF_X_PX = -80;
/** Leg swing per frame while walking (radians). */
const STEP_SPEED = 0.3;
/** How far the head bows so the nose reaches the brush (rig px), and the small sniffing bobs. */
export const SNIFF_BOW_PX = 30;
const SNIFF_BOB_PX = 3;
const SNIFF_PERIOD_FRAMES = 8;
/** Little twitch of the whiskers while sniffing (degrees). */
const SNIFF_WHISKER_DEG = 4;
/** How far the head jerks back above its normal place on the sneeze (rig px, negative = up). */
export const SNEEZE_JERK_PX = -14;
/** Whisker wiggle after the sneeze: at most this far (degrees), one wiggle every this many frames, this long. */
export const WHISKER_WIGGLE_DEG = 12;
const WHISKER_PERIOD_FRAMES = 10;
export const WHISKER_WIGGLE_FRAMES = 45;
/** The toothbrush wobbles softly on the knee after the sneeze: at most this far (degrees), this long. */
export const BRUSH_WOBBLE_DEG = 6;
const BRUSH_WOBBLE_PERIOD_FRAMES = 10;
export const BRUSH_WOBBLE_FRAMES = 24;

/** The "Hoaaam" and "Hatchi!" words stay this long (frames) and float up this far (rig px). */
const WORD_FRAMES = 40;
const WORD_RISE_PX = 30;

export interface PawReach {
  dx: number;
  lift: number;
}

export interface YawnSneezePose {
  /** sideways offset of Mochi (rig px) */
  x: number;
  scaleX: number;
  scaleY: number;
  /** tip of the whole body around the front paw (degrees, negative = front down) */
  bodyTiltDeg: number;
  frontPaw: PawReach;
  /** leg phase while walking (null = legs still) */
  step: number | null;
  /** where the eyes look: -1 left (towards the brush), 0 at the viewer */
  lookX: number;
  eyesShut: boolean;
  /** round surprised eyes and open mouth just after the sneeze */
  surprised: boolean;
  /** bow of the head (rig px, positive = down) */
  headBowPx: number;
  /** tilt of the head (degrees) */
  headTiltDeg: number;
  tailWagDeg: number;
  /** how wide the yawning mouth is open (0 shut .. 1 wide) */
  yawnOpen: number;
  /** swing of the whiskers (degrees) */
  whiskerDeg: number;
}

export interface FloatingWord {
  visible: boolean;
  /** how far the word has floated up (rig px) */
  rise: number;
  opacity: number;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Gentle ease in and out, 0..1. */
function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function lerp(from: number, to: number, progress: number): number {
  return from + (to - from) * progress;
}

/** Eased progress (0..1) through a phase starting at `start` and lasting `frames`. */
function phase(elapsed: number, start: number, frames: number): number {
  return smoothstep(clamp01((elapsed - start) / frames));
}

/** Eases in from `start`, holds, and eases out so it is back to 0 at `end` (0..1). */
function swell(elapsed: number, start: number, end: number, easeFrames: number): number {
  return phase(elapsed, start, easeFrames) - phase(elapsed, end - easeFrames, easeFrames);
}

/** How deep into the stretch Mochi is (0 standing .. 1 fully stretched). */
export function stretchAmount(elapsed: number): number {
  return swell(elapsed, 0, STRETCH_END_FRAME, STRETCH_EASE_FRAMES);
}

/** How wide the yawn is (0 mouth shut .. 1 wide open). */
export function yawnAmount(elapsed: number): number {
  return swell(elapsed, YAWN_START_FRAME, YAWN_END_FRAME, YAWN_EASE_FRAMES);
}

/** Sideways offset (rig px): stays put while stretching and yawning, then walks left up to the brush. */
export function positionX(elapsed: number): number {
  return SNIFF_X_PX * phase(elapsed, YAWN_END_FRAME, WALK_FRAMES);
}

/** Leg phase while walking (null = legs still). */
function legStep(elapsed: number): number | null {
  const walking = elapsed > YAWN_END_FRAME && elapsed < SNIFF_START_FRAME;
  return walking ? elapsed * STEP_SPEED : null;
}

/** Bow of the head before the sneeze: low in the stretch, raised in the yawn, then down to the brush and sniffing. */
function bowBeforeSneeze(elapsed: number): number {
  const stretchBow = stretchAmount(elapsed) * STRETCH_HEAD_BOW_PX - yawnAmount(elapsed) * YAWN_HEAD_RAISE_PX;
  const noseDown = phase(elapsed, SNIFF_START_FRAME, NOSE_DOWN_FRAMES);
  const sniffing = elapsed - SNIFF_START_FRAME - NOSE_DOWN_FRAMES;
  const bob = sniffing > 0 ? Math.abs(Math.sin((sniffing / SNIFF_PERIOD_FRAMES) * Math.PI)) * SNIFF_BOB_PX : 0;
  return stretchBow + noseDown * SNIFF_BOW_PX - bob;
}

/** Head bow (rig px): stretch, yawn and sniff, then a soft jerk back on the sneeze and settling to normal. */
export function headBow(elapsed: number): number {
  if (elapsed < SNEEZE_FRAME) return bowBeforeSneeze(elapsed);
  const sinceSneeze = elapsed - SNEEZE_FRAME;
  if (sinceSneeze < JERK_FRAMES) return lerp(SNIFF_BOW_PX, SNEEZE_JERK_PX, smoothstep(sinceSneeze / JERK_FRAMES));
  return lerp(SNEEZE_JERK_PX, 0, phase(sinceSneeze, JERK_FRAMES, SETTLE_FRAMES));
}

/** Whiskers: a small twitch while sniffing, a wiggle fading out after the sneeze (degrees). */
export function whiskerSwing(elapsed: number): number {
  const sinceSneeze = elapsed - SNEEZE_FRAME;
  if (sinceSneeze >= 0) {
    if (sinceSneeze >= WHISKER_WIGGLE_FRAMES) return 0;
    const fade = 1 - sinceSneeze / WHISKER_WIGGLE_FRAMES;
    return Math.sin((sinceSneeze / WHISKER_PERIOD_FRAMES) * Math.PI * 2) * WHISKER_WIGGLE_DEG * fade;
  }
  const sniffing = elapsed - SNIFF_START_FRAME - NOSE_DOWN_FRAMES;
  if (sniffing < 0) return 0;
  return Math.sin((sniffing / SNIFF_PERIOD_FRAMES) * Math.PI * 2) * SNIFF_WHISKER_DEG;
}

/** Soft wobble of the toothbrush on the knee right after the sneeze (degrees). */
export function brushWobble(elapsed: number): number {
  const since = elapsed - SNEEZE_FRAME;
  if (since < 0 || since >= BRUSH_WOBBLE_FRAMES) return 0;
  const fade = 1 - since / BRUSH_WOBBLE_FRAMES;
  return Math.sin((since / BRUSH_WOBBLE_PERIOD_FRAMES) * Math.PI * 2) * BRUSH_WOBBLE_DEG * fade;
}

/** Eyes shut while enjoying the stretch, through the yawn, and squeezed around the sneeze. */
export function eyesShut(elapsed: number): boolean {
  const stretching = stretchAmount(elapsed) > STRETCH_EYES_SHUT_AT;
  const yawning = elapsed >= YAWN_START_FRAME && elapsed < YAWN_END_FRAME;
  const sneezing = elapsed >= SNEEZE_FRAME - EYES_SHUT_BEFORE_FRAMES && elapsed < SNEEZE_FRAME + EYES_SHUT_AFTER_FRAMES;
  return stretching || yawning || sneezing;
}

/** Where Mochi is and how it holds itself, `elapsed` frames after the action started. */
export function yawnSneezePose(elapsed: number): YawnSneezePose {
  const stretch = stretchAmount(elapsed);
  const yawn = yawnAmount(elapsed);
  const sinceSneeze = elapsed - SNEEZE_FRAME;
  return {
    x: positionX(elapsed),
    scaleX: 1 + stretch * STRETCH_WIDEN_X,
    scaleY: 1 - stretch * STRETCH_LOWER_Y,
    bodyTiltDeg: stretch * STRETCH_TILT_DEG,
    frontPaw: { dx: -stretch * STRETCH_PAW_REACH_PX, lift: 0 },
    step: legStep(elapsed),
    lookX: elapsed >= YAWN_END_FRAME ? -1 : 0,
    eyesShut: eyesShut(elapsed),
    surprised: sinceSneeze >= 0 && sinceSneeze < SURPRISED_AFTER_SNEEZE_FRAMES,
    headBowPx: headBow(elapsed),
    headTiltDeg: yawn * YAWN_HEAD_TILT_DEG,
    tailWagDeg: Math.sin((elapsed / SWISH_PERIOD_FRAMES) * Math.PI * 2) * SWISH_DEG * stretch,
    yawnOpen: yawn,
    whiskerDeg: whiskerSwing(elapsed),
  };
}

/** A word that pops up at `start`, floats up softly and fades out. */
function floatingWord(elapsed: number, start: number): FloatingWord {
  const since = elapsed - start;
  if (since < 0 || since >= WORD_FRAMES) return { visible: false, rise: 0, opacity: 0 };
  const progress = since / WORD_FRAMES;
  return { visible: true, rise: progress * WORD_RISE_PX, opacity: Math.sin(progress * Math.PI) };
}

/** The "Hoaaam" word, rising as the mouth opens wide. */
export function yawnWord(elapsed: number): FloatingWord {
  return floatingWord(elapsed, YAWN_START_FRAME + YAWN_EASE_FRAMES / 2);
}

/** The "Hatchi!" word, popping up on the sneeze. */
export function sneezeWord(elapsed: number): FloatingWord {
  return floatingWord(elapsed, SNEEZE_FRAME);
}
