// Motion of Mochi sneezing and rolling over (action 'sneezing-and-rolling'): Mochi crouches, pounces down until its
// nose touches the ground, sniffs, then its head jerks back in a funny "hacih" sneeze; it rolls slowly over onto its
// side in the grass, gets back up and shakes its head. Pure functions of `elapsed` = frames since the action started,
// in Mochi's rig coordinates (240×400, floor at y≈392).

/** Frames of the little crouch before the pounce (0.4 s at 30 fps). */
const CROUCH_FRAMES = 12;
/** Frames Mochi is in the air during the pounce (0.6 s at 30 fps). */
const POUNCE_FRAMES = 18;
/** Frame at which the pounce lands with the nose on the ground. */
export const NOSE_DOWN_FRAME = CROUCH_FRAMES + POUNCE_FRAMES;
/** Frames Mochi sniffs the ground before sneezing. */
const SNIFF_FRAMES = 18;
/** Frame of the sneeze: the head jerks back. */
export const SNEEZE_FRAME = NOSE_DOWN_FRAME + SNIFF_FRAMES;
/** Frames the head takes to jerk back up, and to settle again afterwards. */
const JERK_FRAMES = 8;
const SETTLE_FRAMES = 14;
/** Eyes squeeze shut from just before the sneeze until shortly after it. */
const EYES_SHUT_BEFORE_FRAMES = 4;
const EYES_SHUT_AFTER_FRAMES = 14;
/** The "Hacih!" word stays on screen this long (frames). */
const SNEEZE_WORD_FRAMES = 36;
/** Frame at which Mochi starts rolling over, how long the roll takes, and how long it lies on its side. */
export const ROLL_START_FRAME = SNEEZE_FRAME + JERK_FRAMES + SETTLE_FRAMES + 2;
const ROLL_FRAMES = 30;
const LIE_FRAMES = 18;
/** Frame at which Mochi starts getting back up, and how long that takes. */
const GET_UP_START_FRAME = ROLL_START_FRAME + ROLL_FRAMES + LIE_FRAMES;
const GET_UP_FRAMES = 30;
/** Frame at which Mochi stands again and starts shaking its head, and how long the shake lasts. */
export const HEAD_SHAKE_START_FRAME = GET_UP_START_FRAME + GET_UP_FRAMES;
export const HEAD_SHAKE_FRAMES = 45;

/** Soft squash of the crouch (fraction of the height). */
const CROUCH_SQUASH = 0.08;
/** Peak height of the pounce (rig px). */
const POUNCE_HEIGHT_PX = 28;
/** How far the head bows so the nose reaches the ground (rig px). */
export const NOSE_DOWN_BOW_PX = 105;
/** Small sniffing bob of the head while the nose is down (rig px), one bob every this many frames. */
const SNIFF_BOB_PX = 4;
const SNIFF_PERIOD_FRAMES = 9;
/** How far the head jerks back above its normal place on the sneeze (rig px, negative = up). */
const SNEEZE_JERK_PX = -14;
/** Lean of the body when lying on its side (degrees, positive = rolled to the right). */
export const ROLL_DEG = 75;
/** Head shake while standing again: at most this far to each side (degrees), one shake every this many frames. */
const HEAD_SHAKE_DEG = 12;
const HEAD_SHAKE_PERIOD_FRAMES = 15;
/** How high the "Hacih!" word floats up while it fades (rig px). */
const SNEEZE_WORD_RISE_PX = 30;

export interface SneezeRollPose {
  /** height above the ground (rig px, up is positive) */
  lift: number;
  /** vertical squash of the whole body (1 = normal) */
  scaleY: number;
  /** how far the head is bowed down (rig px, negative = raised) */
  headBowPx: number;
  /** sideways shake of the head (degrees) */
  headTiltDeg: number;
  /** roll of the whole body onto its side (degrees) */
  rollDeg: number;
  /** eyes squeezed shut for the sneeze */
  eyesShut: boolean;
  /** mouth open in the middle of the sneeze */
  sneezing: boolean;
}

export interface SneezeWord {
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

/** Height of the crouch-and-pounce (rig px). */
function pounceLift(elapsed: number): number {
  const t = clamp01((elapsed - CROUCH_FRAMES) / POUNCE_FRAMES);
  return Math.sin(t * Math.PI) * POUNCE_HEIGHT_PX;
}

/** Squash of the little crouch before the pounce. */
function crouchScaleY(elapsed: number): number {
  if (elapsed >= CROUCH_FRAMES) return 1;
  return 1 - Math.sin(clamp01(elapsed / CROUCH_FRAMES) * Math.PI) * CROUCH_SQUASH;
}

/** Bow of the head before the sneeze: going down during the pounce, then sniffing the ground. */
function bowBeforeSneeze(elapsed: number): number {
  if (elapsed < NOSE_DOWN_FRAME) {
    return NOSE_DOWN_BOW_PX * smoothstep(clamp01((elapsed - CROUCH_FRAMES) / POUNCE_FRAMES));
  }
  const sniff = Math.sin(((elapsed - NOSE_DOWN_FRAME) / SNIFF_PERIOD_FRAMES) * Math.PI * 2);
  return NOSE_DOWN_BOW_PX - Math.abs(sniff) * SNIFF_BOB_PX;
}

/** Head bow (rig px): down to the ground, a quick but soft jerk back on the sneeze, then settling to normal. */
export function headBow(elapsed: number): number {
  if (elapsed < SNEEZE_FRAME) return bowBeforeSneeze(elapsed);
  const sinceSneeze = elapsed - SNEEZE_FRAME;
  if (sinceSneeze < JERK_FRAMES) return lerp(NOSE_DOWN_BOW_PX, SNEEZE_JERK_PX, smoothstep(sinceSneeze / JERK_FRAMES));
  return lerp(SNEEZE_JERK_PX, 0, smoothstep(clamp01((sinceSneeze - JERK_FRAMES) / SETTLE_FRAMES)));
}

/** Roll onto the side (degrees): slowly over, lying still a moment, then slowly back up. */
export function rollAngle(elapsed: number): number {
  if (elapsed < GET_UP_START_FRAME) return ROLL_DEG * smoothstep(clamp01((elapsed - ROLL_START_FRAME) / ROLL_FRAMES));
  return ROLL_DEG * (1 - smoothstep(clamp01((elapsed - GET_UP_START_FRAME) / GET_UP_FRAMES)));
}

/** Head shake after getting up (degrees): grows in softly and settles again; 0 outside the shake. */
export function headShake(elapsed: number): number {
  const since = elapsed - HEAD_SHAKE_START_FRAME;
  if (since <= 0 || since >= HEAD_SHAKE_FRAMES) return 0;
  const envelope = Math.sin((since / HEAD_SHAKE_FRAMES) * Math.PI);
  return Math.sin((since / HEAD_SHAKE_PERIOD_FRAMES) * Math.PI * 2) * HEAD_SHAKE_DEG * envelope;
}

/** Eyes squeezed shut around the sneeze. */
export function eyesShutForSneeze(elapsed: number): boolean {
  return elapsed >= SNEEZE_FRAME - EYES_SHUT_BEFORE_FRAMES && elapsed < SNEEZE_FRAME + EYES_SHUT_AFTER_FRAMES;
}

/** How Mochi holds itself, `elapsed` frames after the action started. */
export function sneezeRollPose(elapsed: number): SneezeRollPose {
  return {
    lift: pounceLift(elapsed),
    scaleY: crouchScaleY(elapsed),
    headBowPx: headBow(elapsed),
    headTiltDeg: headShake(elapsed),
    rollDeg: rollAngle(elapsed),
    eyesShut: eyesShutForSneeze(elapsed),
    sneezing: elapsed >= SNEEZE_FRAME && elapsed < SNEEZE_FRAME + JERK_FRAMES + SETTLE_FRAMES,
  };
}

/** The "Hacih!" word: pops up on the sneeze, floats up softly and fades out. */
export function sneezeWord(elapsed: number): SneezeWord {
  const since = elapsed - SNEEZE_FRAME;
  if (since < 0 || since >= SNEEZE_WORD_FRAMES) return { visible: false, rise: 0, opacity: 0 };
  const p = since / SNEEZE_WORD_FRAMES;
  return { visible: true, rise: p * SNEEZE_WORD_RISE_PX, opacity: Math.sin(p * Math.PI) };
}
